import type { Metadata } from 'next';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { ArrowLeft } from 'lucide-react';
import { ArticleBody } from '@/components/blog/ArticleBody';
import { ArticleShare } from '@/components/blog/ArticleShare';
import { Footer } from '@/components/layout/Footer';
import { Link } from '@/i18n/navigation';
import { articleCover } from '@/lib/blog/covers';
import { blogLocale, displayDate, readingMinutes } from '@/lib/blog/model';
import { publicPosts } from '@/lib/blog/publication';
import { BASE_URL, languageAlternates, localePath } from '@/lib/seo';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ locale: string; slug: string }> };

async function article(params: Props['params']) {
  const { locale: requested, slug } = await params;
  const locale = blogLocale(requested);
  const posts = await publicPosts(undefined, slug);
  const post = posts.find((item) => item.slug === slug && item.locale === locale);
  if (!post) notFound();
  const hasTranslation = posts.some((item) => item.slug === slug && item.locale !== locale);
  return { post, hasTranslation };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { post, hasTranslation } = await article(params);
  const path = `/blog/${post.slug}`;
  const canonical = localePath(post.locale, path);
  const cover = articleCover(post);
  const url = BASE_URL + (cover?.src ?? '/og.png');
  return {
    title: post.title,
    description: post.description,
    alternates: { canonical, languages: hasTranslation ? languageAlternates(path) : undefined },
    openGraph: {
      type: 'article', url: canonical, title: post.title, description: post.description,
      publishedTime: post.published_at, modifiedTime: post.updated_at, section: post.category,
      images: [{ url, alt: cover?.alt || post.title }],
    },
    twitter: { card: 'summary_large_image', title: post.title, description: post.description, images: [url] },
  };
}

export default async function BlogArticlePage({ params }: Props) {
  setRequestLocale((await params).locale);
  const { post } = await article(params);
  const id = post.locale === 'id';
  const cover = articleCover(post);
  return (
    <>
      <a href="#article-content" className="sr-only z-50 rounded-md bg-card px-4 py-3 text-foreground focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:outline focus:outline-2 focus:outline-ring">
        {id ? 'Langsung ke artikel' : 'Skip to article'}
      </a>
      <main id="article-content" tabIndex={-1} className="mx-auto max-w-content scroll-mt-20 px-6 pb-24 pt-12 md:px-8 md:pt-16">
        <div className="mx-auto max-w-[72ch]">
          <Link href="/#blog" className="inline-flex min-h-11 items-center gap-2 rounded-md text-body-sm text-muted-foreground transition-colors duration-150 hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            {id ? 'Kembali ke blog' : 'Back to blog'}
          </Link>
        </div>
        <article className="mx-auto max-w-[72ch]">
          <header className="mb-8 mt-6 md:mb-10">
            <p className="font-mono text-label font-semibold uppercase tracking-wider text-accent">{post.category}</p>
            <h1 className="mt-3 break-words font-heading text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl md:text-5xl">{post.title}</h1>
            <p className="mt-4 break-words text-body-lg text-muted-foreground">{post.description}</p>
            <p className="mt-5 text-body-sm text-muted-foreground">
              <time dateTime={post.published_at}>{displayDate(post.published_at, post.locale)}</time>
              <span aria-hidden="true"> · </span>
              {readingMinutes(post.body)} {id ? 'menit baca' : 'min read'}
            </p>
          </header>
          {cover && (
            <div className="relative mb-10 aspect-video overflow-hidden rounded-2xl border border-border bg-muted">
              <Image src={cover.src} alt={cover.alt} fill sizes="(min-width: 768px) 72ch, 100vw" className="object-cover" priority />
            </div>
          )}
          <ArticleBody body={post.body} locale={post.locale} />
          <ArticleShare key={post.id} title={post.title} url={localePath(post.locale, `/blog/${post.slug}`)} locale={post.locale} />
        </article>
      </main>
      <Footer />
    </>
  );
}
