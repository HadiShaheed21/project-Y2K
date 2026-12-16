'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { getRemoteMediaPreview, listRemoteMedia } from '@/app/admin/cms-actions';
import { ManagedImage } from '@/ui/media/ManagedImage';

type Media = { id: string; original_filename: string; alt_text: string };

export default function MediaLibraryPage() {
  const [items, setItems] = useState<Media[]>([]);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const rows = await listRemoteMedia('image') as Media[];
        const previews = Object.fromEntries(await Promise.all(rows.map(async (row) => [row.id, await getRemoteMediaPreview(row.id)] as const)));
        if (active) { setItems(rows); setUrls(previews); }
      } catch (reason) { if (active) setError(reason instanceof Error ? reason.message : 'Media library unavailable.'); }
    })();
    return () => { active = false; };
  }, []);
  const filtered = items.filter((item) => item.original_filename.toLowerCase().includes(query.toLowerCase()));
  return <main className="min-h-screen bg-slate-50 p-4 text-slate-900 sm:p-6"><div className="mx-auto max-w-6xl"><Link href="/admin" className="text-sm font-bold text-purple-700">← Admin dashboard</Link><h1 className="mt-5 text-3xl font-extrabold">Media library</h1><p className="mt-2 text-sm text-slate-600">Images stored in the configured Supabase project. Upload images from a product, category or banner editor.</p>{error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}<input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search filename" className="mt-5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm" /><div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{filtered.map((item) => <article key={item.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-3"><div className="relative aspect-square bg-slate-100">{urls[item.id] && <ManagedImage src={urls[item.id]} alt={item.alt_text || item.original_filename} fill className="object-contain" />}</div><p className="mt-2 truncate text-sm font-bold">{item.original_filename}</p></article>)}</div>{!error && filtered.length === 0 && <p className="mt-8 text-sm text-slate-500">No images to display.</p>}</div></main>;
}
