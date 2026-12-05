import Image from 'next/image';
import { ArrowUpRight } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { coverPath, displayDate, readingMinutes, type PublishedPost } from '@/lib/blog/model';

export function BlogCard({ post, featured = false }: { post: PublishedPost; featured?: boolean }) {
  return (
    <article className={featured ? 'md:col-span-2' : undefined}>
      <Link href={`/blog/${post.slug}`} className={`group flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card transition-colors duration-150 hover:border-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background ${featured && post.cover_key ? 'md:grid md:grid-cols-[1.08fr_1fr]' : ''}`}>
        {post.cover_key && (
          <div className={`relative overflow-hidden bg-muted ${featured ? 'aspect-video md:h-full md:min-h-72' : 'aspect-video'}`}>
            <Image src={coverPath(post.cover_key)} alt="" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
          </div>
        )}
        <div className={`flex flex-1 flex-col justify-center ${featured ? 'p-6 md:p-10' : 'p-6'}`}>
          <div className="flex items-start justify-between gap-4">
            <p className="font-mono text-label font-semibold uppercase tracking-wider text-accent">{post.category}</p>
            <ArrowUpRight aria-hidden="true" className="h-5 w-5 shrink-0 text-accent motion-safe:transition-transform motion-safe:duration-150 motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:translate-x-0.5" />
          </div>
          <h2 className={`mt-3 break-words font-heading font-bold leading-tight text-foreground ${featured ? 'text-2xl sm:text-4xl' : 'text-xl sm:text-2xl'}`}>{post.title}</h2>
          <p className="mt-3 max-w-xl break-words text-body-sm text-muted-foreground">{post.description}</p>
          <p className="mt-6 text-xs font-medium text-muted-foreground">
            <time dateTime={post.published_at}>{displayDate(post.published_at, post.locale)}</time>
            <span aria-hidden="true"> · </span>
            {readingMinutes(post.body)} {post.locale === 'id' ? 'menit baca' : 'min read'}
          </p>
        </div>
      </Link>
    </article>
  );
}
