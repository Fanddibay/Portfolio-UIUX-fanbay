import type { MetadataRoute } from 'next';
import { coverPath } from '@/lib/blog/model';
import { publicPosts } from '@/lib/blog/publication';
import { projects } from '@/lib/data';
import { BASE_URL, CONTENT_UPDATED, languageAlternates, localePath } from '@/lib/seo';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

/**
 * Sitemap: home + every case study, in both locales, with hreflang
 * alternates so Google indexes the EN/ID pair as one page per language.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Fixed content date (see CONTENT_UPDATED), not the build time.
  const lastModified = new Date(CONTENT_UPDATED);

  const home: MetadataRoute.Sitemap = [
    {
      url: BASE_URL,
      lastModified,
      changeFrequency: 'weekly',
      priority: 1,
      alternates: { languages: languageAlternates() },
      images: [`${BASE_URL}/og.png`, `${BASE_URL}/profile.webp`],
    },
    {
      url: localePath('id'),
      lastModified,
      changeFrequency: 'weekly',
      priority: 0.9,
      alternates: { languages: languageAlternates() },
      images: [`${BASE_URL}/og.png`, `${BASE_URL}/profile.webp`],
    },
  ];

  const work: MetadataRoute.Sitemap = projects.flatMap((p) => {
    const path = `/work/${p.slug}`;
    return (['en', 'id'] as const).map((locale) => ({
      url: localePath(locale, path),
      lastModified,
      changeFrequency: 'monthly' as const,
      priority: locale === 'en' ? 0.8 : 0.7,
      alternates: { languages: languageAlternates(path) },
      images: [`${BASE_URL}${p.image}`],
    }));
  });

  const articles = await publicPosts();
  const localesBySlug = new Map<string, Set<string>>();
  for (const post of articles) {
    const locales = localesBySlug.get(post.slug) ?? new Set<string>();
    locales.add(post.locale);
    localesBySlug.set(post.slug, locales);
  }
  const blog: MetadataRoute.Sitemap = [
    ...(['en', 'id'] as const).map((locale) => ({
      url: localePath(locale, '/blog'),
      alternates: { languages: languageAlternates('/blog') },
    })),
    ...articles.map((post) => {
      const path = `/blog/${post.slug}`;
      return {
        url: localePath(post.locale, path),
        lastModified: new Date(post.updated_at),
        alternates: localesBySlug.get(post.slug)?.size === 2 ? { languages: languageAlternates(path) } : undefined,
        images: post.cover_key ? [`${BASE_URL}${coverPath(post.cover_key)}`] : undefined,
      };
    }),
  ];

  return [...home, ...work, ...blog];
}
