export const BLOG_LOCALES = ['en', 'id'] as const;
export type BlogLocale = (typeof BLOG_LOCALES)[number];
export const COVER_KEY = /^[0-9a-f-]{36}\.(webp|png|jpg)$/;
export const POST_ID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
export const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export type BlogPost = {
  id: string;
  locale: BlogLocale;
  slug: string;
  title: string;
  description: string;
  category: string;
  body: string;
  cover_key: string | null;
  cover_alt: string;
  updated_at: string;
};

export type PublishedPost = BlogPost & { published_at: string };
export type BlogHeadline = Pick<PublishedPost, 'slug' | 'locale' | 'title' | 'description' | 'category' | 'cover_key' | 'cover_alt' | 'published_at'>;
export type BlogPage = { posts: BlogHeadline[]; total: number; page: number; pages: number };
export type StudioPost = BlogPost & {
  publication: { slug: string; locale: BlogLocale; updated_at: string } | null;
};

export function blogLocale(locale: string): BlogLocale {
  return locale === 'id' ? 'id' : 'en';
}

export function articlePath(post: Pick<BlogPost, 'locale' | 'slug'>) {
  return `${post.locale === 'id' ? '/id' : ''}/blog/${post.slug}`;
}

export function coverPath(key: string) {
  return `/api/blog-cover/${key}`;
}

export function readingMinutes(body: string) {
  return Math.max(1, Math.ceil(body.trim().split(/\s+/).length / 220));
}

export function displayDate(date: string, locale: BlogLocale) {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'Asia/Jakarta' }).format(new Date(date));
}
