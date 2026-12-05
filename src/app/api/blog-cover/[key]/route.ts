import { COVER_KEY } from '@/lib/blog/model';
import { COVER_BUCKET, publicBlogClient } from '@/lib/blog/publication';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export async function GET(_: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  if (!COVER_KEY.test(key)) return new Response(null, { status: 404 });
  const client = publicBlogClient();
  const reference = await client.from('published_posts').select('id').eq('cover_key', key).limit(1);
  if (reference.error) return new Response(null, { status: 503 });
  if (!reference.data.length) return new Response(null, { status: 404 });
  const { data, error } = await client.storage.from(COVER_BUCKET).download(key);
  if (error) return new Response(null, { status: 503 });
  return new Response(data, { headers: {
    'Cache-Control': 'no-store',
    'Content-Type': key.endsWith('.jpg') ? 'image/jpeg' : key.endsWith('.png') ? 'image/png' : 'image/webp',
    'X-Content-Type-Options': 'nosniff',
  } });
}
