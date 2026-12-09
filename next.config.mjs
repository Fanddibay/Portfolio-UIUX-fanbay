import { PHASE_DEVELOPMENT_SERVER } from 'next/constants.js';
import createNextIntlPlugin from 'next-intl/plugin';

// Point the plugin at our i18n request config (locale → messages resolver)
const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async redirects() {
    return [
      { source: '/blog', destination: '/#blog', permanent: true },
      { source: '/en/blog', destination: '/#blog', permanent: true },
      { source: '/id/blog', destination: '/id#blog', permanent: true },
    ];
  },
  images: {
    // Cloudflare Pages has no Next.js image optimizer; without this,
    // <Image /> emits /_next/image URLs that 404 in production.
    // Assets are pre-optimized to WebP via `npm run images`.
    unoptimized: true,
  },
};

export default function configureNext(phase) {
  // A Cloudflare Pages build uses .next even while the local preview is open.
  return withNextIntl(
    phase === PHASE_DEVELOPMENT_SERVER
      ? { ...nextConfig, distDir: '.next-dev' }
      : nextConfig,
  );
}
