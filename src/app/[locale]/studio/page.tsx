import { redirect } from '@/i18n/navigation';

export default async function StudioPage({ params }: { params: Promise<{ locale: string }> }) {
  redirect({ href: '/studio/blog', locale: (await params).locale });
}
