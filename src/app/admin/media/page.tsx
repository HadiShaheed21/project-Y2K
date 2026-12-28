'use client';
/* eslint-disable react-hooks/exhaustive-deps */

import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getRemoteMediaPreviews, listRemoteMedia } from '@/app/admin/cms-actions';
import { ManagedImage } from '@/ui/media/ManagedImage';

type Media = { id: string; original_filename: string; alt_text: string };
const PAGE_SIZE = 20;

export default function MediaLibraryPage() {
  const [items, setItems] = useState<Media[]>([]);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [query, setQuery] = useState('');
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');

  const load = async (reset = false, search = query) => {
    if (reset) setLoading(true); else setLoadingMore(true);
    setError('');
    try {
      const offset = reset ? 0 : items.length;
      const rows = await listRemoteMedia('image', PAGE_SIZE, offset, search) as Media[];
      setItems((current) => reset ? rows : [...current, ...rows.filter((row) => !current.some((existing) => existing.id === row.id))]);
      setHasMore(rows.length === PAGE_SIZE);
      const previews = await getRemoteMediaPreviews(rows.map((row) => row.id));
      setUrls((current) => ({ ...current, ...previews }));
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Media library unavailable.'); }
    finally { setLoading(false); setLoadingMore(false); }
  };

  // Defer the initial fetch so the page shell paints before network work starts.
  useEffect(() => { const timer = window.setTimeout(() => void load(true, ''), 0); return () => window.clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (!query && items.length === 0) return;
    const timer = window.setTimeout(() => void load(true, query), 250);
    return () => window.clearTimeout(timer);
  }, [query, items.length]);

  return <main className="min-h-screen bg-slate-50 p-4 text-slate-900 sm:p-6"><div className="mx-auto max-w-6xl"><Link href="/admin" className="text-sm font-bold text-purple-700">← Admin dashboard</Link><h1 className="mt-5 text-3xl font-extrabold">Media library</h1><p className="mt-2 text-sm text-slate-600">Images stored in the configured Supabase project. Upload images from a product, category or banner editor.</p>{error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}<input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search filename" className="mt-5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm" /><div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{loading ? Array.from({ length: 8 }, (_, index) => <div key={index} className="animate-pulse rounded-2xl border border-slate-200 bg-white p-3"><div className="aspect-square rounded-xl bg-slate-100" /></div>) : items.map((item) => <article key={item.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-3"><div className="relative aspect-square bg-slate-100">{urls[item.id] ? <ManagedImage src={urls[item.id]} alt={item.alt_text || item.original_filename} fill sizes="(max-width: 640px) 45vw, 220px" className="object-contain" /> : <Loader2 className="absolute inset-0 m-auto h-5 w-5 animate-spin text-slate-300" />}</div><p className="mt-2 truncate text-sm font-bold">{item.original_filename}</p></article>)}</div>{!loading && !items.length && !error && <p className="mt-8 text-sm text-slate-500">No images to display.</p>}{hasMore && !loading && <button type="button" onClick={() => void load(false)} disabled={loadingMore} className="mx-auto mt-6 flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-bold disabled:opacity-50">{loadingMore && <Loader2 className="h-4 w-4 animate-spin" />}Load 20 more</button>}</div></main>;
}
