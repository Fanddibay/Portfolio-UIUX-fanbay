import 'server-only';
import { cache } from 'react';
import { createClient } from '@supabase/supabase-js';
import { getOptionalRequestContext } from '@cloudflare/next-on-pages';
import type { BlogLocale, PublishedPost } from './model';

export const COVER_BUCKET = 'blog-covers';

export function blogConfig() {
  const env = getOptionalRequestContext()?.env as { SUPABASE_URL?: string; SUPABASE_PUBLISHABLE_KEY?: string } | undefined;
  return {
    url: env?.SUPABASE_URL ?? process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_BLOG_SUPABASE_URL,
    key: env?.SUPABASE_PUBLISHABLE_KEY ?? process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_BLOG_SUPABASE_KEY,
  };
}

// Anonymous client, independent of the Studio session even when the owner visits the public blog.
export function publicBlogClient() {
  const { url, key } = blogConfig();
  if (!url || !key) throw new Error('Blog configuration is missing');
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: 'no-store' }) },
  });
}

export const publicPosts = cache(async (locale?: BlogLocale, slug?: string) => {
  let query = publicBlogClient().from('published_posts').select('*').order('published_at', { ascending: false });
  if (locale) query = query.eq('locale', locale);
  if (slug) query = query.eq('slug', slug);
  const { data, error } = await query;
  if (error) throw new Error('Published articles are unavailable');
  return data as PublishedPost[];
});
