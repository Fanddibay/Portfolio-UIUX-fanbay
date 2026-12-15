import { createNavigation } from 'next-intl/navigation';
import { routing } from './routing';

/**
 * Locale-aware navigation helpers. Use these instead of next/link and
 * next/navigation so the active locale is preserved across navigation.
 */
export const { Link, redirect, usePathname, useRouter, getPathname } =
  createNavigation(routing);

// Cancel an in-flight anchor scroll before the router saves the homepage
// position. Staying at the current offset also keeps Back in the right place.
export function stopPageScroll() {
  window.scrollTo({ top: window.scrollY, behavior: 'instant' });
}
