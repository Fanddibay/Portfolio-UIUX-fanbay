import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { blogConfig } from './publication';

export async function createStudioClient(request: Request) {
  const { url, key } = blogConfig();
  if (!url || !key) return null;
  const jar = await cookies();

  return createServerClient(url, key, {
    cookieOptions: {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: new URL(request.url).protocol === 'https:',
    },
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (updates) => updates.forEach(({ name, value, options }) => jar.set(name, value, options)),
    },
  });
}

export async function studioAccess(client: NonNullable<Awaited<ReturnType<typeof createStudioClient>>>) {
  const { data: { user }, error } = await client.auth.getUser();
  if (error && (error.name === 'AuthRetryableFetchError' || (error.status ?? 0) >= 500)) {
    return 503;
  }
  if (!user) return 401;
  const result = await client.from('studio_admins').select('user_id').eq('user_id', user.id).maybeSingle();
  if (result.error) return 503;
  return result.data ? 200 : 403;
}
