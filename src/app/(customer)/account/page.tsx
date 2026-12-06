'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getSupabasePublicConfig } from '@/lib/supabase/config';
import { createClient } from '@/lib/supabase/client';

export default function AccountPage() {
  const [email, setEmail] = useState<string | null>(null); const [loading, setLoading] = useState(() => !!getSupabasePublicConfig());
  useEffect(() => { if (!getSupabasePublicConfig()) return; const client = createClient(); void client.auth.getUser().then(({data}) => { setEmail(data.user?.email ?? null); setLoading(false); }); }, []);
  return <main className="account-shell"><p className="account-kicker">PROJECT Y2K / ACCOUNT</p><h1>Your account</h1>{loading ? <p>Loading…</p> : !getSupabasePublicConfig() ? <p>Customer accounts are unavailable until the store is configured.</p> : email ? <><p>Signed in as {email}</p><p><Link href="/en/wishlist">View wishlist →</Link></p><button className="account-button" onClick={async()=>{await createClient().auth.signOut(); setEmail(null);}}>Sign out</button></> : <><p>Sign in to your account.</p><Link className="account-button" href="/en/account/login">Sign in</Link></>}</main>;
}
