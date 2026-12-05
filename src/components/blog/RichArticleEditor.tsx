'use client';

import { useTheme } from 'next-themes';
import {
  MDXEditor, headingsPlugin, listsPlugin, quotePlugin, linkPlugin, linkDialogPlugin,
  tablePlugin, thematicBreakPlugin, markdownShortcutPlugin, toolbarPlugin,
  codeBlockPlugin, imagePlugin, UndoRedo, BlockTypeSelect, BoldItalicUnderlineToggles,
  CodeToggle, ListsToggle, CreateLink, InsertTable, InsertThematicBreak, InsertCodeBlock,
  InsertImage, defaultSvgIcons, useCodeBlockEditorContext, type CodeBlockEditorProps,
  type Translation,
} from '@mdxeditor/editor';
import '@mdxeditor/editor/style.css';
import './studio-editor.css';

const labels: Record<string, string> = {
  'contentArea.editableMarkdown': 'Isi artikel',
  'toolbar.blockTypes.paragraph': 'Paragraf', 'toolbar.blockTypes.quote': 'Kutipan',
  'toolbar.blockTypes.heading': 'Judul {{level}}', 'toolbar.blockTypeSelect.selectBlockTypeTooltip': 'Gaya paragraf',
  'toolbar.blockTypeSelect.placeholder': 'Gaya paragraf',
  'toolbar.bold': 'Tebal', 'toolbar.removeBold': 'Hapus tebal', 'toolbar.italic': 'Miring',
  'toolbar.removeItalic': 'Hapus miring', 'toolbar.inlineCode': 'Kode dalam teks', 'toolbar.removeInlineCode': 'Hapus format kode',
  'toolbar.undo': 'Urungkan {{shortcut}}', 'toolbar.redo': 'Ulangi {{shortcut}}',
  'toolbar.bulletedList': 'Daftar berpoin', 'toolbar.numberedList': 'Daftar bernomor', 'toolbar.checkList': 'Daftar centang',
  'toolbar.link': 'Sisipkan tautan', 'toolbar.image': 'Sisipkan gambar', 'toolbar.table': 'Sisipkan tabel',
  'toolbar.thematicBreak': 'Garis pemisah', 'toolbar.codeBlock': 'Blok kode',
  'table.columnMenu': 'Opsi kolom', 'table.rowMenu': 'Opsi baris',
  'table.deleteColumn': 'Hapus kolom', 'table.deleteRow': 'Hapus baris', 'table.deleteTable': 'Hapus tabel',
  'table.insertColumnLeft': 'Tambah kolom di kiri', 'table.insertColumnRight': 'Tambah kolom di kanan',
  'table.insertRowAbove': 'Tambah baris di atas', 'table.insertRowBelow': 'Tambah baris di bawah',
  'table.alignCenter': 'Rata tengah', 'table.alignLeft': 'Rata kiri', 'table.alignRight': 'Rata kanan',
  'table.textAlignment': 'Perataan teks', 'createLink.urlPlaceholder': 'Tempel alamat tautan',
  'createLink.text': 'Teks tautan', 'createLink.title': 'Judul tautan',
  'dialog.close': 'Tutup', 'dialogControls.cancel': 'Batal', 'dialogControls.save': 'Simpan',
  'createLink.saveTooltip': 'Simpan tautan', 'createLink.cancelTooltip': 'Batalkan perubahan',
  'createLink.textTooltip': 'Teks yang dibaca pengunjung', 'createLink.titleTooltip': 'Keterangan ketika tautan disorot',
  'uploadImage.dialogTitle': 'Sisipkan gambar', 'uploadImage.dialogDescriptionNoUpload': 'Gunakan alamat gambar yang dapat diakses pembaca.',
  'uploadImage.addViaUrlInstructionsNoUpload': 'Alamat gambar', 'uploadImage.autoCompletePlaceholder': 'Tempel URL gambar',
  'uploadImage.alt': 'Teks alternatif', 'uploadImage.title': 'Judul gambar', 'uploadImage.width': 'Lebar', 'uploadImage.height': 'Tinggi',
  'imageEditor.editImage': 'Edit gambar', 'imageEditor.deleteImage': 'Hapus gambar',
  'linkPreview.edit': 'Edit tautan', 'linkPreview.remove': 'Hapus tautan', 'linkPreview.copyToClipboard': 'Salin tautan',
};

const translate: Translation = (key, fallback, values) =>
  (labels[key] ?? fallback).replace(/{{(\w+)}}/g, (_, name: string) => String(values?.[name] ?? ''));

function CodeBlock({ code }: CodeBlockEditorProps) {
  const { setCode } = useCodeBlockEditorContext();
  return <textarea aria-label="Isi blok kode" className="w-full rounded-xl border border-border bg-muted p-3 font-mono text-sm"
    rows={Math.min(12, Math.max(3, code.split('\n').length))} value={code}
    onKeyDown={(event) => event.stopPropagation()} onChange={(event) => setCode(event.target.value)} />;
}

const plugins = [
  headingsPlugin(), listsPlugin(), quotePlugin(), tablePlugin(), thematicBreakPlugin(),
  linkPlugin({ validateUrl: (url) => /^(https?:\/\/|mailto:|\/[^/]|#)/i.test(url) }), linkDialogPlugin(),
  imagePlugin({ disableImageResize: true }),
  codeBlockPlugin({ codeBlockEditorDescriptors: [{ priority: 0, match: () => true, Editor: CodeBlock }] }),
  markdownShortcutPlugin(),
  toolbarPlugin({ toolbarContents: () => <>
    <BlockTypeSelect />
    <BoldItalicUnderlineToggles options={['Bold', 'Italic']} /><CodeToggle />
    <ListsToggle /><CreateLink /><InsertTable /><InsertImage /><InsertCodeBlock /><InsertThematicBreak /><UndoRedo />
  </> }),
];

export default function RichArticleEditor({ markdown, disabled, onChange, onUnsupported }: {
  markdown: string; disabled: boolean; onChange: (value: string) => void; onUnsupported: () => void;
}) {
  const { resolvedTheme } = useTheme();
  return <MDXEditor markdown={markdown} plugins={plugins} readOnly={disabled} suppressHtmlProcessing
    className={`studio-rich ${resolvedTheme === 'dark' ? 'dark-theme' : ''}`}
    contentEditableClassName="blog-prose studio-writing"
    translation={translate} placeholder="Mulai tulis artikel…"
    iconComponentFor={(name) => {
      if (name === 'table') return <span className="inline-flex items-center gap-1">{defaultSvgIcons.table}<span>Tabel</span></span>;
      if (name === 'add_row' || name === 'add_column') return <>{defaultSvgIcons[name]}<span className="sr-only">{name === 'add_row' ? 'Tambah baris' : 'Tambah kolom'}</span></>;
      return defaultSvgIcons[name];
    }}
    onChange={(value, initial) => { if (!initial) onChange(value); }} onError={onUnsupported} />;
}
