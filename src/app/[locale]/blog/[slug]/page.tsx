import type { Metadata } from 'next';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ArrowLeft } from 'lucide-react';
import { ArticleBody } from '@/components/blog/ArticleBody';
import { ArticleShare } from '@/components/blog/ArticleShare';
import { Footer } from '@/components/layout/Footer';
import { BrandWordmark } from '@/components/ui/BrandLogo';
import { CollaborateButton } from '@/components/ui/CollaborateButton';
import { Link } from '@/i18n/navigation';
import { SITE } from '@/lib/data';
import { articleCover } from '@/lib/blog/covers';
import { blogLocale, displayDate, readingMinutes } from '@/lib/blog/model';
import { publicPosts } from '@/lib/blog/publication';
import { BASE_URL, languageAlternates, localePath } from '@/lib/seo';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ locale: string; slug: string }> };

// JPEG copies of WebP covers published before Studio handled conversion.
// Match the immutable upload key so replacing a cover never reuses an old card.
const legacyPreviews = new Set([
  '15c5974c-417e-483d-9611-426bcecc738a.webp',
  '1cedcd4c-42c2-4ee9-83c7-05451bb558c9.webp',
  'd2b6d838-ec9c-48c6-b18c-8e979ffbe75c.webp',
]);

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
  const preview = post.cover_key && legacyPreviews.has(post.cover_key)
    ? `/og/blog/${post.cover_key.replace('.webp', '.jpg')}`
    : cover.src;
  const image = { url: new URL(preview, BASE_URL).href, alt: cover.alt || post.title };
  return {
    title: post.title,
    description: post.description,
    alternates: { canonical, languages: hasTranslation ? languageAlternates(path) : undefined },
    openGraph: {
      type: 'article', url: canonical, title: post.title, description: post.description,
      siteName: SITE.name, locale: post.locale === 'id' ? 'id_ID' : 'en_US',
      publishedTime: post.published_at, modifiedTime: post.updated_at, section: post.category,
      images: [{
        ...image,
        type: preview.endsWith('.png') ? 'image/png' : preview.endsWith('.webp') ? 'image/webp' : 'image/jpeg',
        ...(preview !== cover.src && { width: 1200, height: 630 }),
      }],
    },
    twitter: { card: 'summary_large_image', title: post.title, description: post.description, images: [image] },
  };
}

export default async function BlogArticlePage({ params }: Props) {
  setRequestLocale((await params).locale);
  const { post } = await article(params);
  const nav = await getTranslations('nav');
  const id = post.locale === 'id';
  const cover = articleCover(post);
  return (
    <>
      <a href="#article-content" className="fixed start-4 top-2 z-50 -translate-y-[150%] rounded-md bg-card px-4 py-3 text-foreground focus:translate-y-0 focus:outline focus:outline-2 focus:outline-ring">
        {id ? 'Langsung ke artikel' : 'Skip to article'}
      </a>
      <header className="sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur-md">
        <nav className="mx-auto flex min-h-16 max-w-content flex-wrap items-center justify-between gap-2 px-4 py-2 md:px-8 [&_a]:min-h-11">
          <Link
            href="/"
            aria-label={`${SITE.name}, ${nav('home')}`}
            className="inline-flex items-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <BrandWordmark className="h-5 w-auto sm:h-6" />
          </Link>
          <CollaborateButton href={`mailto:${SITE.email}`} label={nav('letsTalk')} />
        </nav>
      </header>
      <main id="article-content" tabIndex={-1} className="mx-auto max-w-content scroll-mt-20 px-6 pb-24 pt-6 focus:outline-none md:px-8 md:pt-10">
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
          <div className="relative mb-10 aspect-video overflow-hidden rounded-2xl border border-border bg-muted">
            <Image src={cover.src} alt={cover.alt} fill sizes="(min-width: 768px) 72ch, 100vw" className="object-cover" priority />
          </div>
          <ArticleBody body={post.body} locale={post.locale} />
          <ArticleShare key={post.id} title={post.title} url={localePath(post.locale, `/blog/${post.slug}`)} locale={post.locale} />
        </article>
      </main>
      <Footer />
    </>
  );
}
