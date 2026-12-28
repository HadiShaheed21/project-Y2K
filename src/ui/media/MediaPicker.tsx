'use client';
/* eslint-disable react-hooks/exhaustive-deps */

import { ImagePlus, Loader2, RefreshCw, Search, Upload, X } from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { getRemoteMediaPreview, getRemoteMediaPreviews, listRemoteMedia, uploadRemoteMedia } from '@/app/admin/cms-actions';
import type { MediaRecord } from '@/lib/media-repository';
import { ManagedImage } from '@/ui/media/ManagedImage';

type RemoteMedia = { id: string; original_filename: string; alt_text: string };
type CachedPreview = { url: string; expiresAt: number };
const previewCache = new Map<string, CachedPreview>();
const PAGE_SIZE = 20;
const CACHE_TTL = 100_000;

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
  const [items, setItems] = useState<RemoteMedia[]>([]);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [previewErrors, setPreviewErrors] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState<string[]>([]);
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState(0);
  const requestRef = useRef(0);

  const loadPage = async (reset = false, search = query) => {
    const requestId = ++requestRef.current;
    const offset = reset ? 0 : items.length;
    if (reset) setLoading(true); else setLoadingMore(true);
    setError('');
    try {
      const rows = await listRemoteMedia('image', PAGE_SIZE, offset, search) as RemoteMedia[];
      if (requestId !== requestRef.current) return;
      setItems((current) => reset ? rows : [...current, ...rows.filter((row) => !current.some((existing) => existing.id === row.id))]);
      setHasMore(rows.length === PAGE_SIZE);
      const cached: Record<string, string> = {};
      const missing: string[] = [];
      for (const row of rows) {
        const hit = previewCache.get(row.id);
        if (hit && hit.expiresAt > Date.now()) cached[row.id] = hit.url;
        else missing.push(row.id);
      }
      if (Object.keys(cached).length) setUrls((current) => ({ ...current, ...cached }));
      if (missing.length) {
        try {
          const previews = await getRemoteMediaPreviews(missing);
          for (const [id, url] of Object.entries(previews)) previewCache.set(id, { url, expiresAt: Date.now() + CACHE_TTL });
          if (requestId === requestRef.current) {
            setUrls((current) => ({ ...current, ...previews }));
            const failed = missing.filter((id) => !previews[id]);
            if (failed.length) setPreviewErrors((current) => ({ ...current, ...Object.fromEntries(failed.map((id) => [id, 'Preview unavailable.'])) }));
          }
        } catch { /* one preview failure must not block the library */ }
      }
    } catch (reason) {
      if (requestId === requestRef.current) setError(reason instanceof Error ? reason.message : 'Media library unavailable.');
    } finally {
      if (requestId === requestRef.current) { setLoading(false); setLoadingMore(false); }
    }
  };

  useEffect(() => {
    if (!open) return;
    void loadPage(true, '');
  }, [open]);

  useEffect(() => {
    if (!open) return;
    if (!query && items.length === 0) return;
    const timer = window.setTimeout(() => void loadPage(true, query), 250);
    return () => window.clearTimeout(timer);
  }, [query]);

  const retryPreview = async (assetId: string) => {
    setPreviewErrors((current) => { const next = { ...current }; delete next[assetId]; return next; });
    try {
      const url = await getRemoteMediaPreview(assetId);
      previewCache.set(assetId, { url, expiresAt: Date.now() + CACHE_TTL });
      setUrls((current) => ({ ...current, [assetId]: url }));
    } catch (reason) {
      setPreviewErrors((current) => ({ ...current, [assetId]: reason instanceof Error ? reason.message : 'Preview unavailable.' }));
    }
  };

  const upload = async (files: FileList | File[] | null) => {
    if (!files?.length || busy) return;
    setBusy(true); setProgress(0); setError('');
    try {
      const selectedFiles = Array.from(files);
      for (const [index, file] of selectedFiles.entries()) {
        const form = new FormData();
        form.set('file', file); form.set('purpose', purpose); form.set('alt', alt);
        const assetId = (await uploadRemoteMedia(form)).assetId;
        setSelected((current) => [...new Set([...current, assetId])]);
        setProgress(Math.round(((index + 1) / selectedFiles.length) * 100));
      }
      await loadPage(true, query);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Upload failed. Refresh before retrying.');
    } finally { setBusy(false); }
  };

  const onDrop = (event: DragEvent<HTMLLabelElement>) => { event.preventDefault(); void upload(event.dataTransfer.files); };
  const toggle = (assetId: string) => setSelected((current) => current.includes(assetId) ? current.filter((id) => id !== assetId) : [...current, assetId]);
  const confirm = () => { if (!selected.length) return; if (onRemoteSelectMany) void onRemoteSelectMany(selected); else onRemoteSelect?.(selected[0]); setOpen(false); };
  const skeletons = loading ? Array.from({ length: 6 }, (_, index) => <div key={`skeleton-${index}`} className="animate-pulse rounded-xl bg-slate-100 p-2"><div className="aspect-square rounded-lg bg-slate-200" /><div className="mt-2 h-3 rounded bg-slate-200" /></div>) : null;

  return <>
    <button type="button" onClick={() => { setSelected([]); setOpen(true); }} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-purple-200 bg-purple-50 px-3 text-sm font-bold text-purple-700"><ImagePlus className="h-4 w-4" />{label}</button>
    {open && <div role="dialog" aria-modal="true" aria-label="Media library" className="fixed inset-0 z-[100] flex items-end bg-slate-950/45 p-3 sm:items-center sm:justify-center"><section className="max-h-[90vh] w-full max-w-3xl overflow-auto rounded-2xl bg-white p-4 shadow-2xl">
      <header className="flex items-center justify-between"><div><h2 className="text-lg font-extrabold">Media library</h2><p className="text-xs text-slate-500">Private Supabase media · newest first</p></div><button type="button" onClick={() => setOpen(false)} aria-label="Close"><X /></button></header>
      <label onDragOver={(event) => event.preventDefault()} onDrop={onDrop} className="mt-4 block cursor-pointer rounded-xl border-2 border-dashed border-purple-200 p-4 text-center"><Upload className="mx-auto h-5 w-5" /><span className="mt-2 block text-sm font-bold">{busy ? `Uploading ${progress}%` : 'Drop images here or choose JPG, PNG, or WebP'}</span><input type="file" multiple accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={busy} onChange={(event: ChangeEvent<HTMLInputElement>) => { void upload(event.target.files); event.target.value = ''; }} /></label>
      {busy && <progress className="mt-2 h-1 w-full accent-purple-600" value={progress} max="100" aria-label="Uploading images" />}
      {error && <p role="alert" className="mt-3 text-sm font-semibold text-red-700">{error}</p>}
      <label className="relative mt-4 block"><Search className="pointer-events-none absolute start-3 top-3 h-4 w-4 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search filename" className="h-11 w-full rounded-xl border border-slate-200 ps-9" /></label>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">{skeletons}{!loading && items.map((item) => <button key={item.id} type="button" onClick={() => toggle(item.id)} className={`overflow-hidden rounded-xl border p-2 text-start ${selected.includes(item.id) ? 'border-purple-600 ring-2 ring-purple-200' : 'border-slate-200'}`}><div className="relative aspect-square bg-slate-50">{urls[item.id] ? <ManagedImage src={urls[item.id]} alt={item.alt_text || item.original_filename} fill sizes="(max-width: 640px) 45vw, 200px" className="object-contain" /> : previewErrors[item.id] ? <span className="flex h-full flex-col items-center justify-center gap-2 p-2 text-center text-[11px] text-slate-500"><span>Preview unavailable</span><span role="button" tabIndex={0} onClick={(event) => { event.stopPropagation(); void retryPreview(item.id); }} className="inline-flex items-center gap-1 font-bold text-purple-700"><RefreshCw className="h-3 w-3" />Retry</span></span> : <Loader2 className="absolute inset-0 m-auto h-5 w-5 animate-spin text-slate-300" />}</div><span className="block truncate text-xs font-bold">{item.original_filename}</span></button>)}</div>
      {!loading && !items.length && <p className="mt-8 text-center text-sm text-slate-500">No images to display.</p>}
      {hasMore && !loading && <button type="button" onClick={() => void loadPage(false)} disabled={loadingMore} className="mx-auto mt-4 flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-bold disabled:opacity-50">{loadingMore && <Loader2 className="h-4 w-4 animate-spin" />}Load 20 more</button>}
      <footer className="mt-5 flex justify-end gap-2"><button type="button" onClick={() => setOpen(false)}>Cancel</button><button type="button" disabled={!selected.length || (!onRemoteSelect && !onRemoteSelectMany)} onClick={confirm} className="rounded-lg bg-orange-500 px-4 py-2 text-sm font-bold text-white disabled:opacity-40">Confirm selection</button></footer>
    </section></div>}
  </>;
}
