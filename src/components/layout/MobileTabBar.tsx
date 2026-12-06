'use client';

import { useEffect, useState } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { usePathname } from 'next/navigation';
import { Home, LayoutGrid, User, Mail, BookOpen, type LucideIcon } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { ThemeToggle } from './ThemeToggle';

/**
 * Mobile bottom tab bar (app-style). Floats above content, mobile-only.
 * Primary destinations with icon + label, an active state driven by a
 * scroll spy so the current section is highlighted like a native app.
 *
 * Home only — sections live on the landing page (ui-ux-pro-max: bottom-nav
 * max 5 items, icon + label, 44px touch targets).
 */
const TABS: { id: string; key: 'home' | 'work' | 'about' | 'contact'; icon: LucideIcon }[] = [
  { id: 'top', key: 'home', icon: Home },
  { id: 'about', key: 'about', icon: User },
  { id: 'work', key: 'work', icon: LayoutGrid },
  { id: 'contact', key: 'contact', icon: Mail },
];

export function MobileTabBar({ blog = false }: { blog?: boolean } = {}) {
  const t = useTranslations('nav');
  const locale = useLocale();
  const pathname = usePathname();
  const [active, setActive] = useState('top');

  const isHome = pathname === `/${locale}` || pathname === '/';
  const homePath = locale === 'en' ? '/' : `/${locale}`;
  const navHref = (hash: string) => isHome ? `#${hash}` : homePath + (hash === 'top' ? '' : `#${hash}`);

  // Scroll spy: highlight whichever section is closest to the top of the viewport
  useEffect(() => {
    if (blog) return;
    const sections = TABS.map((tab) => document.getElementById(tab.id)).filter(
      (el): el is HTMLElement => el !== null,
    );

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: '-45% 0px -45% 0px', threshold: 0 },
    );

    sections.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [blog]);

  return (
    // Floating group: nav pill + theme toggle, centered, mobile-only
    <div className="fixed inset-x-0 bottom-4 z-40 mx-auto flex w-fit items-center gap-2 md:hidden">
      <nav
        aria-label={locale === 'id' ? 'Navigasi utama' : 'Primary'}
        className="flex items-center gap-1 rounded-full border border-border bg-card/90 p-1.5 shadow-lg backdrop-blur-md"
      >
        {TABS.map(({ id, key, icon: Icon }) => {
          const isActive = !blog && active === id;
          return (
            <a
              key={id}
              href={navHref(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex min-h-11 min-w-11 flex-col items-center justify-center gap-0.5 rounded-full px-2 py-2 min-[370px]:min-w-[52px] transition-colors duration-150 ease-out ${
                isActive ? 'bg-accent-solid text-accent-foreground' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="font-body text-[0.625rem] font-medium leading-none">{t(key)}</span>
            </a>
          );
        })}
        <Link href="/blog" aria-current={blog ? 'page' : undefined} className="aria-[current=page]:bg-accent-solid aria-[current=page]:text-accent-foreground flex min-h-11 min-w-11 flex-col items-center justify-center gap-0.5 rounded-full px-2 py-2 text-muted-foreground transition-colors duration-150 hover:text-foreground min-[370px]:min-w-[52px]">
          <BookOpen aria-hidden="true" className="h-5 w-5" />
          <span className="font-body text-[0.625rem] font-medium leading-none">Blog</span>
        </Link>
      </nav>

      {/* Inverted theme toggle, beside the bar */}
      {!blog && <ThemeToggle variant="solid" />}
    </div>
  );
}
