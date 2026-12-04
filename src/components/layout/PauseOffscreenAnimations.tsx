'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Pauses every CSS animation inside page sections that are off-screen.
 *
 * Ping dots, badge shine and marquees keep ticking even when off-screen. This
 * observer flags top-level sections and individual nested loops marked with
 * `data-pause-offscreen`. While they are out of view, globals.css sets
 * `animation-play-state: paused` on everything inside it. A 200px margin resumes
 * them just before the section scrolls in, so nothing visibly "starts".
 *
 * Renders nothing. Re-binds on route change (sections differ per page).
 */
export function PauseOffscreenAnimations() {
  const pathname = usePathname();

  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    const targets = Array.from(document.querySelectorAll<HTMLElement>('main > *, body footer, [data-pause-offscreen]'));
    if (!targets.length) return;

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) e.target.removeAttribute('data-offscreen');
          else e.target.setAttribute('data-offscreen', '');
        }
      },
      { rootMargin: '200px 0px' },
    );
    targets.forEach((t) => io.observe(t));
    return () => {
      io.disconnect();
      targets.forEach((t) => t.removeAttribute('data-offscreen'));
    };
  }, [pathname]);

  return null;
}
