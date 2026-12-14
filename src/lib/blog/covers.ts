import { coverPath, type BlogHeadline, type BlogLocale } from './model';

type EditorialCover = { src: string; alt: Record<BlogLocale, string> };

const covers = new Map<string, EditorialCover>([
  ['qqwd', {
    src: '/blog-covers/hidup-jokowee.jpg',
    alt: {
      id: 'Buku catatan terbuka dengan penanda halaman merah-putih dan pensil grafit.',
      en: 'An open notebook with a red-and-white ribbon bookmark and a graphite pencil.',
    },
  }],
  ['figma-mcp-vs-desktop-bridge', {
    src: '/blog-covers/figma-mcp-desktop-bridge.jpg',
    alt: {
      id: 'Dua jalur biru menghubungkan komponen dashboard ke simbol kode dan sampel warna.',
      en: 'Two blue paths connect a dashboard component to code brackets and colour swatches.',
    },
  }],
]);

export function articleCover(post: Pick<BlogHeadline, 'slug' | 'locale' | 'cover_key' | 'cover_alt'>) {
  if (post.cover_key) return { src: coverPath(post.cover_key), alt: post.cover_alt };
  const cover = covers.get(post.slug);
  if (cover) return { src: cover.src, alt: cover.alt[post.locale] };

  // Keep the same illustration on the card, article and preview as posts reorder.
  const src = post.slug.length % 2 ? '/blog-writing-desk.jpg' : '/blog-developer-desk.jpg';
  return { src, alt: '' };
}
