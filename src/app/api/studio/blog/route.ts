import { NextResponse } from 'next/server';
import { BLOG_LOCALES, POST_ID, SLUG, type BlogLocale, type BlogPost } from '@/lib/blog/model';
import { COVER_BUCKET } from '@/lib/blog/publication';
import { createStudioClient, studioAccess } from '@/lib/blog/studio-auth';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

function reply(data: object, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' },
  });
}

function denied(status: number) {
  return reply({ error: status === 503 ? 'unavailable' : 'unauthorized' }, status);
}

function imageExtension(bytes: Uint8Array) {
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return 'jpg';
  if ([137, 80, 78, 71, 13, 10, 26, 10].every((value, index) => value === bytes[index])) return 'png';
  const ascii = new TextDecoder();
  if (ascii.decode(bytes.slice(0, 4)) === 'RIFF' && ascii.decode(bytes.slice(8, 12)) === 'WEBP') return 'webp';
  return null;
}

export async function GET(request: Request) {
  try {
    const client = await createStudioClient(request);
    if (!client) return denied(503);
    const status = await studioAccess(client);
    if (status !== 200) return denied(status);
    const [{ data, error }, published] = await Promise.all([
      client.from('posts').select('*').order('updated_at', { ascending: false }),
      client.from('published_posts').select('id,slug,locale,updated_at'),
    ]);
    if (error || published.error) return denied(503);
    const publications = new Map(published.data.map(({ id, slug, locale, updated_at }) => [id, { slug, locale, updated_at }]));
    return reply({ posts: (data as BlogPost[]).map((post) => ({ ...post, publication: publications.get(post.id) ?? null })) });
  } catch {
    return denied(503);
  }
}

export async function POST(request: Request) {
  const origin = request.headers.get('origin');
  // The Pages adapter may rewrite the internal URL. Browsers set this header
  // from the visible request origin and prevent scripts from setting it.
  const sameOrigin = request.headers.get('sec-fetch-site') === 'same-origin';
  if (!origin || (!sameOrigin && origin !== new URL(request.url).origin)) return denied(403);
  if (Number(request.headers.get('content-length')) > 3 * 1024 * 1024) {
    return reply({ error: 'cover_invalid' }, 413);
  }

  const form = await request.formData().catch(() => null);
  if (!form) return reply({ error: 'invalid' }, 400);
  const value = (name: string) => String(form.get(name) ?? '').trim();
  const action = value('action');

  try {
    const client = await createStudioClient(request);
    if (!client) return denied(503);
    if (action === 'login') {
      const { error } = await client.auth.signInWithPassword({ email: value('email'), password: String(form.get('password') ?? '') });
      if (error) return denied(error.name === 'AuthRetryableFetchError' || (error.status ?? 0) >= 500 ? 503 : 401);
      const status = await studioAccess(client);
      if (status !== 200) {
        await client.auth.signOut({ scope: 'local' });
        return denied(status);
      }
      return reply({ ok: true });
    }
    if (action === 'logout') {
      const { error } = await client.auth.signOut({ scope: 'local' });
      if (error && error.name !== 'AuthSessionMissingError') return denied(503);
      return reply({ ok: true });
    }

    const status = await studioAccess(client);
    if (status !== 200) return denied(status);
    if (!['save', 'publish', 'unpublish'].includes(action)) return reply({ error: 'invalid' }, 400);

    const id = value('id');
    if (!POST_ID.test(id)) return reply({ error: 'invalid' }, 400);
    const existing = await client.from('posts').select('*').eq('id', id).maybeSingle();
    if (existing.error) return denied(503);

    if (action === 'unpublish') {
      const { error } = await client.from('published_posts').delete().eq('id', id);
      if (error) return reply({ error: 'publication_failed' }, 503);
      return reply({ ok: true });
    }

    const locale = value('locale') as BlogLocale;
    const title = value('title');
    const slug = value('slug');
    const description = value('description');
    const category = value('category');
    const body = value('body').replace(/\r\n?/g, '\n');
    const cover_alt = value('cover_alt');
    if (
      !BLOG_LOCALES.includes(locale) || !title || title.length > 140 ||
      !SLUG.test(slug) || slug.length > 100 || description.length > 240 ||
      category.length > 48 || body.length > 50000 || cover_alt.length > 180 ||
      (action === 'publish' && (!body || !description || !category))
    ) return reply({ error: 'invalid' }, 400);

    let cover_key: string | null = value('remove_cover') === 'true' ? null : existing.data?.cover_key ?? null;
    const file = form.get('cover');
    if (file instanceof File && file.size) {
      const extension = file.size <= 2 * 1024 * 1024 && imageExtension(new Uint8Array(await file.slice(0, 12).arrayBuffer()));
      if (!extension) return reply({ error: 'cover_invalid' }, 400);
      cover_key = `${crypto.randomUUID()}.${extension}`;
      const { error } = await client.storage.from(COVER_BUCKET).upload(cover_key, await file.arrayBuffer(), {
        contentType: extension === 'jpg' ? 'image/jpeg' : `image/${extension}`,
      });
      if (error) return reply({ error: 'cover_unavailable' }, 503);
    }

    const { data, error } = await client.from('posts').upsert({
      id, locale, title, slug, description, category, body, cover_alt, cover_key,
    }).select('*').single();
    if (error) return reply({ error: error.code === '23505' ? 'slug_taken' : 'save_failed' }, error.code === '23505' ? 409 : 503);

    if (action === 'publish') {
      const result = await client.rpc('publish_studio_post', { post_id: id, revision: data.updated_at });
      if (result.error) {
        const code = result.error.code === '23505' ? 'slug_taken' : 'publication_failed';
        return reply({ error: code, saved: true }, code === 'slug_taken' ? 409 : 503);
      }
    }
    return reply({ ok: true });
  } catch {
    return reply({ error: action === 'unpublish' ? 'publication_failed' : 'unavailable' }, 503);
  }
}
