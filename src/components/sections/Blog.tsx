import { getTranslations } from 'next-intl/server';
import { BlogHeadlines } from '@/components/blog/BlogHeadlines';
import type { BlogLocale } from '@/lib/blog/model';

export async function Blog({ locale }: { locale: BlogLocale }) {
  const t = await getTranslations({ locale, namespace: 'homeBlog' });
  return (
    <section id="blog" aria-labelledby="blog-title" className="section">
      <header className="mb-8 max-w-2xl md:mb-12">
        <p className="overline mb-3">Blog</p>
        <h2 id="blog-title" className="text-balance font-heading text-h2 tracking-tight md:text-h1">{t('title')}</h2>
        <p className="mt-4 text-pretty text-body-lg text-muted-foreground">{t('lead')}</p>
      </header>
      <BlogHeadlines key={locale} locale={locale} />
    </section>
  );
}
