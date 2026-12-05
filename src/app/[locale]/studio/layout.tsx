import type { Metadata } from 'next';

export const runtime = 'edge';

export const metadata: Metadata = {
  title: 'Studio',
  robots: { index: false, follow: false },
  alternates: null,
};

export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return <div lang="id">{children}</div>;
}
