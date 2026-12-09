import Image from 'next/image';
import { ArrowUpRight, CalendarDays } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { ArticleShare } from '@/components/blog/ArticleShare';
import { localePath } from '@/lib/seo';
import { articleCover } from '@/lib/blog/covers';
import { displayDate, type BlogHeadline, type BlogLocale } from '@/lib/blog/model';

const fallbackCovers = ['/blog-writing-desk.jpg', '/blog-developer-desk.jpg'];

export function BlogGrid({ posts, locale }: { posts: BlogHeadline[]; locale: BlogLocale }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2">
      {posts.map((post, index) => {
        const cover = articleCover(post);
        return (
          <article key={post.slug} className="flex min-w-0 flex-col rounded-2xl border border-border bg-card transition-colors hover:border-accent/50">
            <Link
              href={`/blog/${post.slug}`}
              locale={post.locale === locale ? undefined : post.locale}
              hrefLang={post.locale}
              aria-label={post.title}
              className="group flex flex-1 flex-col rounded-2xl p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
            >
              <div className="relative aspect-[2/1] overflow-hidden rounded-xl bg-muted">
                <Image
                  src={cover?.src ?? fallbackCovers[index % fallbackCovers.length]}
                  alt={cover?.alt ?? ''}
                  fill
                  sizes="(min-width: 1152px) 500px, (min-width: 640px) 46vw, 90vw"
                  className="object-cover motion-safe:transition-transform motion-safe:duration-250 motion-safe:group-hover:scale-[1.03] motion-safe:group-focus-visible:scale-[1.03]"
                />
              </div>
              <div className="flex flex-1 flex-col gap-3 px-1 pb-1 pt-5 sm:px-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-muted-foreground">
                  <span className="inline-flex items-center gap-2">
                    <CalendarDays className="size-4" aria-hidden="true" />
                    <time dateTime={post.published_at}>{displayDate(post.published_at, locale)}</time>
                  </span>
                  <span lang={post.locale} className="max-w-full break-words rounded-full bg-muted px-3 py-1 text-foreground">{post.category}</span>
                </div>
                <h3 lang={post.locale} className="break-words font-heading text-xl font-bold leading-snug tracking-tight sm:text-2xl">{post.title}</h3>
                <p lang={post.locale} className="line-clamp-2 break-words text-body-sm text-muted-foreground">{post.description}</p>
                <div className="mt-auto flex items-center justify-between gap-3 pt-3">
                  <span className="text-sm font-semibold">Fandi Bayu{locale !== post.locale && <span className="font-normal text-muted-foreground"> · {post.locale === 'id' ? 'Bahasa Indonesia' : 'English'}</span>}</span>
                  <span className="grid size-9 place-items-center rounded-lg border border-border transition-colors group-hover:bg-primary group-hover:text-primary-foreground group-focus-visible:bg-primary group-focus-visible:text-primary-foreground">
                    <ArrowUpRight className="size-4" aria-hidden="true" />
                  </span>
                </div>
              </div>
            </Link>
            <ArticleShare compact title={post.title} url={localePath(post.locale, `/blog/${post.slug}`)} locale={locale} />
          </article>
        );
      })}
    </div>
  );
}
