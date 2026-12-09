import { blogLocale, type BlogHeadline } from '@/lib/blog/model';
import { publicBlogClient } from '@/lib/blog/publication';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const locale = blogLocale(new URL(request.url).searchParams.get('locale') ?? 'en');
  const { data, error } = await publicBlogClient()
    .from('published_posts')
    .select('slug,locale,title,description,category,cover_key,cover_alt,published_at')
    .order('published_at', { ascending: false });
  if (error) return new Response(null, { status: 503 });

  // A shared slug identifies translations. Show each article once, in the reader's language when available.
  const articles = new Map<string, BlogHeadline>();
  for (const post of data) {
    if (!articles.has(post.slug) || post.locale === locale) articles.set(post.slug, post);
  }
  const posts = [...articles.values()].sort((a, b) => Date.parse(b.published_at) - Date.parse(a.published_at));
  return Response.json(posts, { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=60' } });
}
