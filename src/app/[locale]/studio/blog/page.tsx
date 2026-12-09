import { Studio } from '@/components/blog/Studio';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { BrandWordmark } from '@/components/ui/BrandLogo';
import { Link } from '@/i18n/navigation';

export default function StudioBlogPage() {
  return (
    <>
      <header className="border-b border-border bg-background">
        <div className="mx-auto flex h-16 max-w-content items-center justify-between gap-3 px-6 md:px-8">
          <Link href="/" aria-label="Fandi Bayu" className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <BrandWordmark className="h-6 w-auto" />
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/#blog" className="inline-flex min-h-11 items-center rounded-md text-sm font-medium text-muted-foreground hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              Lihat blog
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-content px-6 py-10 md:px-8 md:py-14">
        <Studio />
      </main>
    </>
  );
}
