import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { BlogCard } from '@/components/blog/BlogCard';
import { Footer } from '@/components/layout/Footer';
import { MobileTabBar } from '@/components/layout/MobileTabBar';
import { Navbar } from '@/components/layout/Navbar';
import { blogLocale } from '@/lib/blog/model';
import { publicPosts } from '@/lib/blog/publication';
import { languageAlternates, localePath } from '@/lib/seo';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

const COPY = {
  id: { description: 'Catatan tentang desain produk, UI engineering, dan proses membangun produk digital.', empty: 'Belum ada artikel dalam bahasa Indonesia.' },
  en: { description: 'Notes on product design, UI engineering, and building digital products.', empty: 'There are no articles in English yet.' },
};

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = blogLocale((await params).locale);
  const description = COPY[locale].description;
  return {
    title: 'Blog',
    description,
    alternates: { canonical: localePath(locale, '/blog'), languages: languageAlternates('/blog') },
    openGraph: { type: 'website', title: 'Blog · Fandi Bayu', description, url: localePath(locale, '/blog') },
    twitter: { card: 'summary', title: 'Blog · Fandi Bayu', description },
  };
}

export default async function BlogPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = blogLocale((await params).locale);
  setRequestLocale(locale);
  const posts = await publicPosts(locale);
  return (
    <>
      <Navbar />
      <main className="mx-auto min-h-[58vh] max-w-content px-6 pb-24 pt-14 md:px-8 md:pt-20">
        <header className="mb-10 max-w-2xl md:mb-14">
          <h1 className="font-heading text-4xl font-extrabold tracking-tight sm:text-5xl md:text-6xl">Blog</h1>
          <p className="mt-4 text-body-lg text-muted-foreground">{COPY[locale].description}</p>
        </header>
        {posts.length ? (
          <div className="grid gap-5 md:grid-cols-2 md:gap-6">
            {posts.map((post, index) => <BlogCard key={post.id} post={post} featured={index === 0} />)}
          </div>
        ) : (
          <p className="rounded-2xl border border-dashed border-border px-6 py-10 text-body-sm text-muted-foreground">{COPY[locale].empty}</p>
        )}
      </main>
      <Footer />
      <MobileTabBar blog />
    </>
  );
}
