'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { ArrowLeft, ArrowRight, Search } from 'lucide-react';
import { BlogGrid } from '@/components/ui/shadcn-studio-blog-component-15';
import type { BlogLocale, BlogPage } from '@/lib/blog/model';

const button = 'inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg border border-border bg-card px-3 text-sm font-semibold enabled:hover:border-accent enabled:hover:text-accent focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40 motion-safe:transition-colors motion-safe:duration-150';

export function BlogHeadlines({ locale }: { locale: BlogLocale }) {
  const t = useTranslations('homeBlog');
  const results = useRef<HTMLDivElement>(null);
  const [data, setData] = useState<BlogPage | null>(null);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);

  // Restore the list when returning from an article.
  const [initial] = useState(() => new URLSearchParams(typeof window === 'undefined' ? '' : window.location.search));
  const [query, setQuery] = useState(initial.get('blogSearch')?.slice(0, 100) ?? '');
  const [page, setPage] = useState(Number(initial.get('blogPage')) || 1);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      const params = new URLSearchParams({ locale, page: String(page), q: query.trim() });
      const response = await fetch(`/api/blog-headlines?${params}`, { signal: controller.signal });
      if (!response.ok) throw new Error('Article list unavailable');
      const next: BlogPage = await response.json();
      if (controller.signal.aborted) return;
      setData(next);

      // Replace the current entry so Back skips the individual search keystrokes.
      const url = new URL(window.location.href);
      if (query.trim()) url.searchParams.set('blogSearch', query.trim());
      else url.searchParams.delete('blogSearch');
      if (next.page > 1) url.searchParams.set('blogPage', String(next.page));
      else url.searchParams.delete('blogPage');
      if (url.href !== window.location.href) window.history.replaceState(null, '', url);
    }
    setFailed(false);
    setLoading(true);
    const timer = window.setTimeout(() => {
      void load().catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      }).finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    }, query && page === 1 ? 300 : 0);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [locale, page, query, attempt]);

  function changePage(next: number) {
    setPage(next);
    results.current?.focus({ preventScroll: true });
    results.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
  }

  function search(value: string) {
    setLoading(true);
    setQuery(value);
    setPage(1);
  }

  function clearSearch() {
    search('');
    results.current?.querySelector('input')?.focus();
  }

  if (failed) return (
    <div className="flex items-center gap-4 text-body-sm">
      <p role="status" className="text-muted-foreground">{t('unavailable')}</p>
      <button type="button" className={button} onClick={() => setAttempt(attempt + 1)}>{t('retry')}</button>
    </div>
  );
  if (!data) return <p role="status" className="text-body-sm text-muted-foreground">{t('loading')}</p>;
  if (!data.total && !query.trim() && !loading) return <p role="status" className="text-body-sm text-muted-foreground">{t('empty')}</p>;

  return (
    <div ref={results} tabIndex={-1} className="scroll-mt-36 outline-none">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <label className="relative flex w-full items-center sm:order-last sm:w-80">
          <Search aria-hidden="true" className="pointer-events-none absolute left-4 size-4 text-muted-foreground" />
          <input
            type="search" value={query} onChange={event => search(event.target.value)} maxLength={100}
            aria-label={t('search')} placeholder={t('search')}
            className="min-h-11 w-full rounded-xl border border-border bg-card pl-11 pr-3 text-base placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
          />
        </label>
        <p role="status" className="text-body-sm font-medium tabular-nums text-muted-foreground">
          {loading ? t('loading') : t('count', { count: data.total })}
        </p>
      </div>
      {data.posts.length ? <BlogGrid posts={data.posts} locale={locale} /> : !loading && (
        <div className="rounded-2xl border border-border bg-card px-4 py-10 text-center">
          <p className="mb-4 text-muted-foreground">{t('noResults')}</p>
          <button className={button} type="button" onClick={clearSearch}>{t('clear')}</button>
        </div>
      )}
      {data.pages > 1 && (
        <nav aria-label={t('pagination')} className="mt-8 flex items-center justify-center gap-4 sm:gap-6">
          <button type="button" className={button} disabled={loading || data.page === 1} onClick={() => changePage(data.page - 1)}>
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span className="sr-only sm:not-sr-only">{t('previous')}</span>
          </button>
          <span className="text-body-sm tabular-nums text-muted-foreground">{t('page', { page: data.page, pages: data.pages })}</span>
          <button type="button" className={button} disabled={loading || data.page === data.pages} onClick={() => changePage(data.page + 1)}>
            <span className="sr-only sm:not-sr-only">{t('next')}</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </button>
        </nav>
      )}
    </div>
  );
}
