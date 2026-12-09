'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { BlogGrid } from '@/components/ui/shadcn-studio-blog-component-15';
import type { BlogHeadline, BlogLocale } from '@/lib/blog/model';

export function BlogHeadlines({ locale }: { locale: BlogLocale }) {
  const t = useTranslations('homeBlog');
  const [posts, setPosts] = useState<BlogHeadline[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      const response = await fetch(`/api/blog-headlines?locale=${locale}`, { signal: controller.signal });
      if (!response.ok) throw new Error('Article list unavailable');
      const data: BlogHeadline[] = await response.json();
      if (!controller.signal.aborted) setPosts(data);
    }
    void load().catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [locale, attempt]);

  if (failed) return (
    <div className="flex items-center gap-4 text-body-sm">
      <p role="status" className="text-muted-foreground">{t('unavailable')}</p>
      <button type="button" className="min-h-11 rounded-md px-2 font-semibold text-accent focus-visible:ring-2 focus-visible:ring-ring" onClick={() => { setFailed(false); setAttempt(attempt + 1); }}>{t('retry')}</button>
    </div>
  );
  if (!posts?.length) return <p role="status" className="text-body-sm text-muted-foreground">{t(posts ? 'empty' : 'loading')}</p>;
  return <BlogGrid posts={posts} locale={locale} />;
}
