'use client';

import dynamic from 'next/dynamic';
import Image from 'next/image';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowUpRight, ChevronRight, FileText, LogOut, Plus, Search, ImagePlus, Trash2, Undo2 } from 'lucide-react';
import { ArticleBody } from './ArticleBody';
import { articlePath, coverPath, displayDate, SLUG, type BlogLocale, type StudioPost } from '@/lib/blog/model';

const RichArticleEditor = dynamic(() => import('./RichArticleEditor'), {
  ssr: false,
  loading: () => <p role="status" className="p-5 text-sm text-muted-foreground">Memuat editor…</p>,
});

const ENDPOINT = '/api/studio/blog';
const CONTROL = 'min-h-11 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring';
const BUTTON = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border px-4 py-2 text-sm font-semibold transition-colors duration-150 hover:border-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50';
const PRIMARY = `${BUTTON} border-transparent bg-accent-solid text-accent-foreground hover:bg-accent-solid/90`;

type Result = { error?: string; posts?: StudioPost[]; saved?: boolean };
type Notice = { text: string; error?: boolean } | null;
type Action = 'save' | 'publish' | 'unpublish';

const ERRORS: Record<string, string> = {
  unauthorized: 'Email atau kata sandi salah, atau akun ini belum punya akses Studio.',
  unavailable: 'Studio belum bisa terhubung. Coba lagi sebentar.',
  invalid: 'Periksa kolom formulir. Untuk terbit, judul, slug, kategori, ringkasan, dan isi wajib diisi.',
  cover_invalid: 'Pilih gambar JPG, PNG, atau WebP berukuran maksimal 2 MB.',
  cover_unavailable: 'Penyimpanan cover belum tersedia. Coba lagi sebentar.',
  slug_taken: 'Slug ini sudah dipakai di bahasa tersebut. Pilih slug lain.',
  save_failed: 'Tulisan belum tersimpan. Coba lagi.',
  publication_failed: 'Daftar artikel publik belum berubah. Coba lagi.',
};

// Encode once on upload. Some share crawlers cannot display WebP, and the
// Pages edge runtime has no image optimizer. Keep the original if unsupported.
async function compatibleCover(file: File): Promise<Blob> {
  if (file.type !== 'image/webp') return file;
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    const scale = Math.min(1, 1920 / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    if (!context) return file;
    context.fillStyle = 'white';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const jpeg = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.9));
    return jpeg && jpeg.size <= 2 * 1024 * 1024 ? jpeg : file;
  } finally {
    bitmap.close();
  }
}

async function studioRequest(form?: FormData) {
  const response = await fetch(ENDPOINT, form ? { method: 'POST', body: form } : { cache: 'no-store' });
  return { status: response.status, data: await response.json() as Result };
}

function postStatus(post: StudioPost) {
  if (!post.publication) return 'Draf';
  if (post.publication.updated_at !== post.updated_at) return 'Tayang · ada revisi draf';
  return 'Tayang';
}

function emptyPost(locale: BlogLocale = 'id'): StudioPost {
  return {
    id: crypto.randomUUID(), locale, title: '', slug: '', description: '', category: '', body: '',
    cover_key: null, cover_alt: '', updated_at: '', publication: null,
  };
}

export function Studio() {
  const [posts, setPosts] = useState<StudioPost[] | null>(null);
  const [view, setView] = useState<'loading' | 'login' | 'ready' | 'unavailable'>('loading');
  const [notice, setNotice] = useState<Notice>(null);
  const [selected, setSelected] = useState<StudioPost | null>(null);
  const [working, setWorking] = useState(false);

  const [filter, setFilter] = useState<'Semua' | 'Draf' | 'Tayang'>('Semua');
  const [query, setQuery] = useState('');
  const launcher = useRef<HTMLButtonElement | null>(null);
  const dirty = useRef(false);

  function openEditor(post: StudioPost, button: HTMLButtonElement) {
    launcher.current = button;
    dirty.current = false;
    setNotice(null);
    setSelected(post);
    requestAnimationFrame(() => document.getElementById('studio-title')?.focus());
  }

  function closeEditor() {
    if (dirty.current && !window.confirm('Tinggalkan perubahan yang belum disimpan?')) return;
    dirty.current = false;
    setNotice(null);
    setSelected(null);
    requestAnimationFrame(() => {
      const trigger = document.getElementById(launcher.current?.id ?? '');
      (trigger ?? document.getElementById('studio-create'))?.focus();
    });
  }

  async function refresh() {
    const { status, data } = await studioRequest();
    if (status === 401 || status === 403) {
      setPosts(null);
      setSelected(null);
      setView('login');
      return null;
    }
    if (!data.posts) throw new Error('unavailable');
    setPosts(data.posts);
    setView('ready');
    return data.posts;
  }

  useEffect(() => {
    refresh().catch(() => setView('unavailable'));
  }, []);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    form.set('action', 'login');
    setWorking(true);
    setNotice(null);
    try {
      const { data } = await studioRequest(form);
      if (data.error) setNotice({ text: ERRORS[data.error] ?? ERRORS.unavailable, error: true });
      else await refresh();
    } catch {
      setNotice({ text: ERRORS.unavailable, error: true });
    } finally {
      setWorking(false);
    }
  }

  async function logout() {
    if (dirty.current && !window.confirm('Keluar dan tinggalkan perubahan yang belum disimpan?')) return;
    const form = new FormData();
    form.set('action', 'logout');
    setWorking(true);
    try {
      const { data } = await studioRequest(form);
      if (data.error) throw new Error(data.error);
      setSelected(null);
      setPosts(null);
      dirty.current = false;
      setQuery('');
      setFilter('Semua');
      setNotice(null);
      setView('login');
    } catch {
      setNotice({ text: ERRORS.unavailable, error: true });
    } finally {
      setWorking(false);
    }
  }

  async function submit(form: FormData, action: Action) {
    form.set('action', action);
    setWorking(true);
    setNotice(null);
    try {
      const cover = form.get('cover');
      if (cover instanceof File) {
        const image = await compatibleCover(cover).catch(() => cover);
        if (image !== cover) form.set('cover', image, 'cover.jpg');
      }
      const { data, status } = await studioRequest(form);
      if (data.error) {
        const details = ERRORS[data.error] ?? ERRORS.unavailable;
        setNotice({ text: data.saved ? `Perubahan tersimpan, publikasi belum diperbarui. ${details}` : details, error: true });
        if (status === 401 || status === 403) await refresh();
        else if (data.saved) {
          const list = await refresh();
          const current = list?.find((post) => post.id === form.get('id'));
          if (current) {
            dirty.current = false;
            setSelected(current);
          }
        }
        return;
      }
      const list = await refresh();
      const current = list?.find((post) => post.id === form.get('id'));
      if (current) {
        dirty.current = false;
        setSelected(current);
      }
      setNotice({
        text: action === 'publish' ? 'Artikel sudah tayang.' : action === 'unpublish' ? 'Artikel ditarik dari blog.' : 'Draf tersimpan.',
      });
    } catch {
      setNotice({ text: ERRORS.unavailable, error: true });
    } finally {
      setWorking(false);
    }
  }

  const message = notice && (
    <p role={notice.error ? 'alert' : 'status'} className={`rounded-xl border px-4 py-3 text-sm ${notice.error ? 'border-destructive/40 text-destructive' : 'border-accent/30 text-foreground'}`}>{notice.text}</p>
  );

  if (view !== 'ready') {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-border bg-card p-6 sm:p-8">
        <h1 className="font-heading text-2xl font-bold">Studio blog</h1>
        {view === 'loading' && <p role="status" className="mt-3 text-sm text-muted-foreground">Memuat Studio…</p>}
        {view === 'unavailable' && (
          <div className="mt-4 space-y-4">
            <p role="alert" className="text-sm text-muted-foreground">{ERRORS.unavailable}</p>
            <button type="button" className={BUTTON} onClick={() => {
              setView('loading');
              refresh().catch(() => setView('unavailable'));
            }}>Coba lagi</button>
          </div>
        )}
        {view === 'login' && (
          <form method="post" onSubmit={login} className="mt-5 space-y-4">
            {message}
            <label className="block text-sm font-medium">Email
              <input className={`${CONTROL} mt-2`} name="email" type="email" autoComplete="username" required />
            </label>
            <label className="block text-sm font-medium">Kata sandi
              <input className={`${CONTROL} mt-2`} name="password" type="password" autoComplete="current-password" required />
            </label>
            <button className={PRIMARY} disabled={working}>{working ? 'Memeriksa…' : 'Masuk'}</button>
          </form>
        )}
      </div>
    );
  }

  const articles = posts ?? [];
  const publishedCount = articles.filter((post) => post.publication).length;
  const counts = { Semua: articles.length, Draf: articles.length - publishedCount, Tayang: publishedCount };
  const term = query.trim().toLocaleLowerCase('id');
  const visiblePosts = articles.filter((post) =>
    (filter === 'Semua' || Boolean(post.publication) === (filter === 'Tayang')) &&
    post.title.toLocaleLowerCase('id').includes(term)
  );

  return (
    <>
      <header className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h1 className="font-heading text-3xl font-bold tracking-tight">Studio blog</h1>
        <div className="flex flex-wrap items-center gap-2">
          {selected ? (
            <button type="button" className={BUTTON} onClick={closeEditor} disabled={working}>
              <ArrowLeft aria-hidden="true" size={16} /> Daftar artikel
            </button>
          ) : (
            <button id="studio-create" type="button" className={PRIMARY} onClick={(event) => openEditor(emptyPost(), event.currentTarget)}>
              <Plus aria-hidden="true" size={16} /> Artikel baru
            </button>
          )}
          <button type="button" className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={logout} disabled={working}>
            <LogOut aria-hidden="true" size={16} /> Keluar
          </button>
        </div>
      </header>
      {message && <div className="mb-5">{message}</div>}
      {selected ? (
        <Editor key={`${selected.id}:${selected.updated_at}:${selected.publication?.updated_at}`} post={selected}
          onSubmit={submit} onChange={() => { dirty.current = true; }} working={working} />
      ) : (
        <section aria-labelledby="studio-articles" className="rounded-2xl border border-border bg-card">
          <div className="flex flex-wrap items-center justify-between gap-4 px-4 pt-5 sm:px-6">
            <h2 id="studio-articles" className="font-heading text-xl font-bold tracking-tight">Daftar artikel</h2>
            <label className="relative w-full sm:w-64">
              <Search aria-hidden="true" size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <span className="sr-only">Cari judul artikel</span>
              <input type="search" value={query} onChange={(event) => setQuery(event.target.value)}
                placeholder="Cari judul artikel" className={`${CONTROL} pl-10 placeholder:text-muted-foreground`} />
            </label>
          </div>
          <div role="group" aria-label="Filter status artikel" className="mt-3 flex flex-wrap gap-x-3 border-b border-border px-4 sm:gap-x-5 sm:px-6">
            {(['Semua', 'Draf', 'Tayang'] as const).map((item) => (
              <button type="button" key={item} aria-pressed={filter === item} onClick={() => setFilter(item)}
                className="inline-flex min-h-11 items-center gap-1.5 border-b-2 border-transparent px-1 text-sm font-semibold text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring aria-pressed:border-accent aria-pressed:text-accent motion-reduce:transition-none">
                {item}<span className="text-xs tabular-nums">{counts[item]}</span>
              </button>
            ))}
          </div>
          {visiblePosts.length ? (
            <ul className="divide-y divide-border">
              {visiblePosts.map((post) => (
                <li key={post.id} className="last:rounded-b-2xl">
                  <button type="button" id={`studio-post-${post.id}`}
                    onClick={(event) => openEditor(post, event.currentTarget)}
                    className="group grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 rounded-[inherit] px-4 py-4 text-left transition-colors duration-150 hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring motion-reduce:transition-none sm:px-6 md:grid-cols-[minmax(0,1fr)_10rem_8rem_1rem]">
                    <span className="min-w-0">
                      <span className="sr-only">Edit artikel </span>
                      <span className="block break-words font-heading font-semibold leading-snug">{post.title}</span>
                      <span className="mt-1 block break-words text-xs leading-relaxed text-muted-foreground">
                        {post.locale === 'id' ? 'Indonesia' : 'English'}{post.category && ` · ${post.category}`}
                      </span>
                    </span>
                    <span className={`col-start-1 row-start-2 inline-flex w-fit items-center gap-2 rounded-md px-2 py-1 text-xs font-semibold md:col-start-auto md:row-start-auto ${post.publication ? 'bg-accent/10 text-foreground' : 'bg-muted text-muted-foreground'}`}>
                      <span aria-hidden="true" className={`h-1.5 w-1.5 shrink-0 rounded-full ${post.publication ? 'bg-accent' : 'bg-muted-foreground'}`} />
                      {postStatus(post)}
                    </span>
                    <span className="col-span-2 row-start-3 text-xs leading-relaxed text-muted-foreground md:col-span-1 md:row-start-auto">
                      Diperbarui <time className="md:block" dateTime={post.updated_at}>{displayDate(post.updated_at, 'id')}</time>
                    </span>
                    <ChevronRight aria-hidden="true" size={16} className="col-start-2 row-start-1 text-muted-foreground group-hover:text-accent md:col-start-auto md:row-start-auto" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
              <FileText aria-hidden="true" size={24} className="text-muted-foreground" />
              <p role="status" className="text-sm font-semibold">{articles.length ? 'Tidak ada artikel yang cocok.' : 'Belum ada artikel.'}</p>
              {articles.length ? (
                <button type="button" className={BUTTON} onClick={() => { setQuery(''); setFilter('Semua'); }}>Tampilkan semua artikel</button>
              ) : <p className="text-sm text-muted-foreground">Pilih Artikel baru untuk mulai menulis.</p>}
            </div>
          )}
        </section>
      )}
    </>
  );
}

function Editor({ post, onSubmit, onChange, working }: {
  post: StudioPost;
  onSubmit: (form: FormData, action: Action) => Promise<void>;
  onChange: () => void;
  working: boolean;
}) {
  const [body, setBody] = useState(post.body);
  const [mode, setMode] = useState<'Tulis' | 'Markdown' | 'Pratinjau'>('Tulis');
  const [sourceHint, setSourceHint] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState('');
  const [fileUrl, setFileUrl] = useState('');
  const [removed, setRemoved] = useState(false);
  const [alt, setAlt] = useState(post.cover_alt);
  const fileInput = useRef<HTMLInputElement>(null);
  const hasCover = !removed && Boolean(file || post.cover_key);
  const shownCover = file ? fileUrl : post.publication?.updated_at === post.updated_at && post.cover_key ? coverPath(post.cover_key) : '';
  const tooLong = body.length > 50000;

  useEffect(() => {
    if (!file) { setFileUrl(''); return; }
    const url = URL.createObjectURL(file);
    setFileUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function updateBody(value: string) {
    setBody(value);
    onChange();
  }

  function chooseCover(next?: File) {
    if (!next) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(next.type) || next.size > 2 * 1024 * 1024) {
      setFileError('Pilih gambar JPG, PNG, atau WebP berukuran maksimal 2 MB.');
      return;
    }
    setFileError('');
    setRemoved(false);
    setFile(next);
    onChange();
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const button = (event.nativeEvent as SubmitEvent).submitter;
    const action = button instanceof HTMLButtonElement && button.value === 'publish' ? 'publish' : 'save';
    if (tooLong || event.target !== event.currentTarget) return;
    const data = new FormData(event.currentTarget);
    data.set('body', body);
    data.set('cover_alt', hasCover ? alt : '');
    if (removed) data.set('remove_cover', 'true');
    else if (file) data.set('cover', file);
    void onSubmit(data, action);
  }

  return (
    <form method="post" onSubmit={save} onChange={onChange} className="min-w-0 rounded-2xl border border-border bg-card p-5 sm:p-7">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-heading text-xl font-bold">{post.updated_at ? 'Edit artikel' : 'Artikel baru'}</h2>
        {post.publication && (
          <a href={articlePath(post.publication)} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1 rounded-md text-sm font-semibold text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            Lihat versi tayang <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
          </a>
        )}
      </div>
      <input type="hidden" name="id" value={post.id} />
      <fieldset disabled={working} className="min-w-0 space-y-4 disabled:opacity-70">
        <label className="block text-sm font-medium">Judul
          <input id="studio-title" className={`${CONTROL} mt-2`} name="title" defaultValue={post.title} maxLength={140} required />
        </label>
        <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
          <label className="block text-sm font-medium">Slug
            <input className={`${CONTROL} mt-2`} name="slug" defaultValue={post.slug} pattern={SLUG.source} maxLength={100}
              placeholder="contoh-artikel" required />
          </label>
          <label className="block text-sm font-medium">Bahasa
            <select className={`${CONTROL} mt-2`} name="locale" defaultValue={post.locale}>
              <option value="id">Indonesia</option><option value="en">English</option>
            </select>
          </label>
        </div>
        <label className="block text-sm font-medium">Kategori
          <input className={`${CONTROL} mt-2`} name="category" defaultValue={post.category} maxLength={48} />
        </label>
        <label className="block text-sm font-medium">Ringkasan
          <textarea className={`${CONTROL} mt-2`} name="description" rows={2} defaultValue={post.description} maxLength={240} />
        </label>
        <section aria-labelledby="studio-body-label" className="min-w-0 space-y-3 border-t border-border pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 id="studio-body-label" className="font-heading text-lg font-semibold">Isi artikel</h3>
            <div role="group" aria-label="Mode penulisan" className="inline-flex flex-wrap rounded-xl bg-muted p-1">
              {(['Tulis', 'Markdown', 'Pratinjau'] as const).map((item) => (
                <button type="button" key={item} aria-pressed={mode === item}
                  onClick={() => { setMode(item); setSourceHint(false); }}
                  className="min-h-11 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none">{item}</button>
              ))}
            </div>
          </div>
          {sourceHint && <p role="status" className="text-sm text-muted-foreground">Bagian ini memakai format khusus. Kamu bisa melanjutkan di mode Markdown.</p>}
          {mode === 'Markdown' ? (
            <textarea aria-label="Sumber Markdown" className={`${CONTROL} min-h-64`} rows={12}
              value={body} onChange={(event) => updateBody(event.target.value)} />
          ) : (
            <>
              <div hidden={mode !== 'Tulis'} className="min-w-0 rounded-xl border border-border">
                <RichArticleEditor markdown={body} disabled={working} onChange={updateBody}
                  onUnsupported={() => { if (mode === 'Tulis') { setMode('Markdown'); setSourceHint(true); } }} />
              </div>
              {mode === 'Pratinjau' && <div className="min-h-44 rounded-xl border border-border p-4 sm:p-6">
                {body.trim() ? <ArticleBody body={body} locale={post.locale} /> : <p className="text-sm text-muted-foreground">Isi artikel masih kosong.</p>}
              </div>}
            </>
          )}
          {tooLong && <p role="alert" className="text-sm text-destructive">Isi artikel melebihi batas 50.000 karakter. Kurangi {body.length - 50000} karakter untuk menyimpan.</p>}
        </section>
        <section aria-labelledby="studio-cover-label" className="space-y-3 border-t border-border pt-5">
          <h3 id="studio-cover-label" className="font-heading text-lg font-semibold">Cover <span className="text-sm font-normal text-muted-foreground">(opsional)</span></h3>
          <div className="flex flex-wrap items-center gap-4 rounded-xl border border-border p-4">
            {shownCover && hasCover && <Image unoptimized src={shownCover} alt="" width={120} height={80} className="h-16 w-24 rounded-md object-cover" />}
            <div className="min-w-0 flex-1 basis-44">
              <p className="break-words text-sm font-semibold">{removed ? 'Cover akan dihapus saat disimpan.' : file?.name ?? (hasCover ? 'Cover tersimpan' : 'Pilih cover artikel')}</p>
              <p className="mt-1 text-xs text-muted-foreground">JPG, PNG, atau WebP · Maksimal 2 MB. WebP dikonversi ke JPG untuk pratinjau tautan.</p>
            </div>
            <input ref={fileInput} type="file" hidden accept="image/jpeg,image/png,image/webp" onChange={(event) => {
              chooseCover(event.target.files?.[0]); event.target.value = '';
            }} />
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => fileInput.current?.click()} className={BUTTON}><ImagePlus size={16} aria-hidden="true" />{hasCover ? 'Ganti cover' : 'Pilih gambar'}</button>
              {hasCover && <button type="button" className={`${BUTTON} text-destructive`} onClick={() => {
                setRemoved(true); setFileError(''); onChange();
              }}><Trash2 size={16} aria-hidden="true" />Hapus cover</button>}
              {removed && <button type="button" className={BUTTON} onClick={() => { setRemoved(false); onChange(); }}><Undo2 size={16} aria-hidden="true" />Urungkan</button>}
            </div>
          </div>
          {fileError && <p role="alert" className="text-sm text-destructive">{fileError}</p>}
          {hasCover && <label className="block text-sm font-medium">Teks alternatif cover
            <input className={`${CONTROL} mt-2`} value={alt} onChange={(event) => setAlt(event.target.value)} maxLength={180} placeholder="Jelaskan gambar untuk pembaca layar" />
          </label>}
        </section>
        <div className="flex flex-wrap items-center gap-2 pt-2">
          <button type="submit" disabled={tooLong} value="save" className={BUTTON}>Simpan draf</button>
          <button type="submit" disabled={tooLong} value="publish" className={PRIMARY}>{post.publication ? 'Terbitkan perubahan' : 'Terbitkan'}</button>
          {post.publication && (
            <button type="button" className={`${BUTTON} text-destructive`} onClick={() => {
              if (!window.confirm('Tarik artikel ini dari blog publik?')) return;
              const form = new FormData();
              form.set('id', post.id);
              void onSubmit(form, 'unpublish');
            }}>Tarik dari publikasi</button>
          )}
          {working && <span role="status" className="text-sm text-muted-foreground">Memproses…</span>}
        </div>
      </fieldset>
    </form>
  );
}
