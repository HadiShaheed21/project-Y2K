'use client';

import { ImagePlus, Search, Upload, X } from 'lucide-react';
import { useEffect, useState, type ChangeEvent, type DragEvent } from 'react';
import { getRemoteMediaPreview, listRemoteMedia, uploadRemoteMedia } from '@/app/admin/cms-actions';
import type { MediaRecord } from '@/lib/media-repository';
import { ManagedImage } from '@/ui/media/ManagedImage';

type RemoteMedia = { id: string; original_filename: string; alt_text: string };
interface MediaPickerProps {
  onSelect?: (media: MediaRecord) => void;
  onRemoteSelect?: (assetId: string) => void;
  onRemoteSelectMany?: (assetIds: string[]) => void | Promise<void>;
  alt?: string;
  label?: string;
  purpose?: 'product' | 'category' | 'banner';
}

export function MediaPicker({ onRemoteSelect, onRemoteSelectMany, alt = '', label = 'Choose image', purpose = 'product' }: MediaPickerProps) {
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [items, setItems] = useState<RemoteMedia[]>([]);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState<string[]>([]);
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const refresh = async () => {
    setReady(false);
    try {
      const rows = await listRemoteMedia('image') as RemoteMedia[];
      setItems(rows);
      setUrls(Object.fromEntries(await Promise.all(rows.map(async (item) => [item.id, await getRemoteMediaPreview(item.id)] as const))));
      setReady(true);
      setError('');
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Media library unavailable.'); }
  };
  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => { void refresh(); }, 0);
    return () => window.clearTimeout(timer);
  }, [open]);
  const upload = async (files: FileList | File[] | null) => {
    if (!files?.length || !ready) return;
    setBusy(true); setError('');
    try {
      for (const file of Array.from(files)) {
        const form = new FormData();
        form.set('file', file); form.set('purpose', purpose); form.set('alt', alt);
        const assetId = (await uploadRemoteMedia(form)).assetId;
        setSelected((current) => [...new Set([...current, assetId])]);
      }
      await refresh();
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Upload failed. Some files may already have been uploaded; refresh before retrying.'); }
    finally { setBusy(false); }
  };
  const onDrop = (event: DragEvent<HTMLLabelElement>) => { event.preventDefault(); void upload(event.dataTransfer.files); };
  const picked = items.filter((item) => item.original_filename.toLowerCase().includes(query.toLowerCase()));
  const toggle = (assetId: string) => setSelected((current) => current.includes(assetId) ? current.filter((id) => id !== assetId) : [...current, assetId]);
  const confirm = () => { if (!selected.length) return; if (onRemoteSelectMany) void onRemoteSelectMany(selected); else onRemoteSelect?.(selected[0]); setOpen(false); };
  return <>
    <button type="button" onClick={() => { setSelected([]); setOpen(true); }} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-purple-200 bg-purple-50 px-3 text-sm font-bold text-purple-700"><ImagePlus className="h-4 w-4" />{label}</button>
    {open && <div role="dialog" aria-modal="true" aria-label="Media library" className="fixed inset-0 z-[100] flex items-end bg-slate-950/45 p-3 sm:items-center sm:justify-center"><section className="max-h-[90vh] w-full max-w-3xl overflow-auto rounded-2xl bg-white p-4 shadow-2xl"><header className="flex items-center justify-between"><div><h2 className="text-lg font-extrabold">Media library</h2><p className="text-xs text-slate-500">Private Supabase media</p></div><button type="button" onClick={() => setOpen(false)} aria-label="Close"><X /></button></header>
      <label onDragOver={(event) => event.preventDefault()} onDrop={onDrop} className="mt-4 block cursor-pointer rounded-xl border-2 border-dashed border-purple-200 p-4 text-center"><Upload className="mx-auto h-5 w-5" /><span className="mt-2 block text-sm font-bold">{busy ? 'Uploading…' : 'Drop images here or choose JPG, PNG, or WebP'}</span><input type="file" multiple accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={busy || !ready} onChange={(event: ChangeEvent<HTMLInputElement>) => { void upload(event.target.files); event.target.value = ''; }} /></label>
      {busy && <progress className="mt-2 h-1 w-full accent-purple-600" aria-label="Uploading images" />}
      {error && <p role="alert" className="mt-3 text-sm font-semibold text-red-700">{error}</p>}
      <label className="relative mt-4 block"><Search className="pointer-events-none absolute start-3 top-3 h-4 w-4 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search filename" className="h-11 w-full rounded-xl border border-slate-200 ps-9" /></label>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">{picked.map((item) => <button key={item.id} type="button" onClick={() => toggle(item.id)} className={`overflow-hidden rounded-xl border p-2 text-start ${selected.includes(item.id) ? 'border-purple-600 ring-2 ring-purple-200' : 'border-slate-200'}`}><div className="relative aspect-square">{urls[item.id] && <ManagedImage src={urls[item.id]} alt={item.alt_text || item.original_filename} fill className="object-contain" />}</div><span className="block truncate text-xs font-bold">{item.original_filename}</span></button>)}</div>
      <footer className="mt-5 flex justify-end gap-2"><button type="button" onClick={() => setOpen(false)}>Cancel</button><button type="button" disabled={!ready || !selected.length || (!onRemoteSelect && !onRemoteSelectMany)} onClick={confirm} className="rounded-lg bg-orange-500 px-4 py-2 text-sm font-bold text-white disabled:opacity-40">Confirm selection</button></footer>
    </section></div>}
  </>;
}
