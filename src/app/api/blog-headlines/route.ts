import { blogLocale, type BlogHeadline, type BlogPage } from '@/lib/blog/model';
import { publicBlogClient } from '@/lib/blog/publication';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

const PAGE_SIZE = 6;
const BATCH_SIZE = 500;

// Only public headlines are cached. Reuse them across searches and pages on a warm edge worker.
let cache: { posts: BlogHeadline[]; expires: number } | undefined;

async function getHeadlines() {
  if (cache && cache.expires > Date.now()) return cache;

  const client = publicBlogClient();
  const posts: BlogHeadline[] = [];
  for (let start = 0; ; start += BATCH_SIZE) {
    const { data, error } = await client
      .from('published_posts')
      .select('slug,locale,title,description,category,cover_key,cover_alt,published_at')
      .order('published_at', { ascending: false })
      .order('slug')
      .order('locale')
      .range(start, start + BATCH_SIZE - 1);
    if (error) return null;
    posts.push(...data);
    if (data.length < BATCH_SIZE) break;
  }

  cache = { posts, expires: Date.now() + 60_000 };
  return cache;
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const locale = blogLocale(params.get('locale') ?? 'en');
  const query = params.get('q')?.trim().slice(0, 100).toLowerCase();
  const headlines = await getHeadlines();
  if (!headlines) return new Response(null, { status: 503 });

  // Select the preferred translation before filtering and paging, keeping publication order.
  const preferred = new Set(headlines.posts.filter(post => post.locale === locale).map(post => post.slug));
  const posts = headlines.posts.filter(post => {
    if (post.locale !== locale && preferred.has(post.slug)) return false;
    return !query || [post.title, post.description, post.category].some(field => field.toLowerCase().includes(query));
  });
  const ttl = Math.max(0, Math.floor((headlines.expires - Date.now()) / 1000));
  const headers = { 'Cache-Control': `public, max-age=${ttl}, s-maxage=${ttl}` };
  // Keep the array response for existing clients.
  if (!params.has('page')) return Response.json(posts, { headers });

  const pages = Math.max(1, Math.ceil(posts.length / PAGE_SIZE));
  const page = Math.min(pages, Math.max(1, Math.floor(Number(params.get('page'))) || 1));
  const start = (page - 1) * PAGE_SIZE;
  return Response.json({
    posts: posts.slice(start, start + PAGE_SIZE), total: posts.length, page, pages,
  } satisfies BlogPage, { headers });
}
