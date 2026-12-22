'use client';

import { useEffect, useRef, useState } from 'react';
import { IconBrandFacebook, IconBrandLinkedin, IconBrandWhatsapp } from '@tabler/icons-react';
import { Check, ChevronDown, Link2, Share2 } from 'lucide-react';
import type { BlogLocale } from '@/lib/blog/model';

const copy = {
  id: { heading: 'Bagikan artikel', share: 'Bagikan', copy: 'Salin URL', copied: 'URL tersalin', manual: 'Salin tautan ini secara manual' },
  en: { heading: 'Share this article', share: 'Share', copy: 'Copy URL', copied: 'URL copied', manual: 'Copy this link manually' },
};

const control = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-border bg-card px-4 text-sm font-medium text-foreground hover:border-accent/50 hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-safe:transition-colors motion-safe:duration-150';

export function ArticleShare({ title, url, locale, compact = false }: { title: string; url: string; locale: BlogLocale; compact?: boolean }) {
  const t = copy[locale];
  const [status, setStatus] = useState<'idle' | 'copied' | 'manual'>('idle');
  const input = useRef<HTMLInputElement>(null);
  const encoded = encodeURIComponent(url);
  const platforms = [
    { name: 'Facebook', icon: IconBrandFacebook, href: `https://www.facebook.com/sharer/sharer.php?u=${encoded}` },
    { name: 'LinkedIn', icon: IconBrandLinkedin, href: `https://www.linkedin.com/sharing/share-offsite/?url=${encoded}` },
    { name: 'WhatsApp', icon: IconBrandWhatsapp, href: `https://wa.me/?text=${encodeURIComponent(title + '\n' + url)}` },
  ];

  useEffect(() => {
    if (status === 'copied') {
      const timer = window.setTimeout(() => setStatus('idle'), 2500);
      return () => window.clearTimeout(timer);
    }
    if (status === 'manual') {
      input.current?.focus();
      input.current?.select();
    }
  }, [status]);

  async function copyUrl() {
    try {
      await navigator.clipboard.writeText(url);
      setStatus('copied');
    } catch {
      setStatus('manual');
    }
  }

  const actions = (
    <>
      <div className={compact ? 'grid grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))] gap-2 [&>*]:px-2' : 'mt-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap'}>
        {platforms.map(({ name, icon: Icon, href }) => (
          <a key={name} href={href} target="_blank" rel="noopener noreferrer" className={control}>
            <Icon aria-hidden="true" className="size-4 shrink-0" />{name}
          </a>
        ))}
        <button type="button" onClick={copyUrl} className={control}>
          {status === 'copied' ? <Check aria-hidden="true" className="size-4 text-accent" /> : <Link2 aria-hidden="true" className="size-4" />}
          {status === 'copied' ? t.copied : t.copy}
        </button>
      </div>
      <span className="sr-only" role="status">{status === 'copied' ? t.copied : ''}</span>
      {status === 'manual' && (
        <label className="mt-4 block text-sm text-muted-foreground">
          {t.manual}
          <input ref={input} value={url} readOnly onFocus={event => event.target.select()} className="mt-2 block min-h-11 w-full rounded-md border border-border bg-card px-3 text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" />
        </label>
      )}
    </>
  );

  if (compact) return (
    <details className="group/share mx-4 border-t border-border">
      <summary className="flex min-h-11 w-fit cursor-pointer list-none items-center gap-2 rounded-md px-1 text-sm font-semibold text-muted-foreground hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
        <Share2 aria-hidden="true" className="size-4" />
        {t.share}<span className="sr-only"> {title}</span>
        <ChevronDown aria-hidden="true" className="size-4 group-open/share:rotate-180 motion-safe:transition-transform motion-safe:duration-150" />
      </summary>
      <div className="pb-4 pt-1">{actions}</div>
    </details>
  );

  return (
    <section aria-labelledby="share-heading" className="mt-12 border-t border-border pt-6">
      <h2 id="share-heading" className="font-heading text-xl font-bold">{t.heading}</h2>
      {actions}
    </section>
  );
}
