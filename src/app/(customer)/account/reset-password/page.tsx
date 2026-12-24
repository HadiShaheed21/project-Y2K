'use client';
import { useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { getSupabasePublicConfig } from '@/lib/supabase/config';

export default function ResetPassword() {
  const lock = useRef(false);
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [message, setMessage] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [updated, setUpdated] = useState(false);
  async function submit(event: FormEvent) {
    event.preventDefault(); if (lock.current) return;
    if (password !== confirmation) { setMessage('Passwords do not match.'); return; }
    lock.current = true; setBusy(true); setMessage('');
    try {
      const client = createClient();
      const { data: { user } } = await client.auth.getUser();
      if (!user) throw new Error('This recovery link has expired. Request a new one.');
      const { error } = await client.auth.updateUser({ password });
      if (error) throw error;
      setUpdated(true); setMessage('Password updated. You can now sign in.');
      await client.auth.signOut();
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Could not reset the password. Request a new recovery link.'); }
    finally { lock.current = false; setBusy(false); }
  }
  return <main className="account-shell"><p className="account-kicker">PROJECT Y2K / ACCOUNT</p><h1>Set a new password</h1>{!updated && <form onSubmit={submit}><label>New password<div className="account-password"><input type={show ? 'text' : 'password'} minLength={8} required autoComplete="new-password" value={password} onChange={event => setPassword(event.target.value)} /><button type="button" onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button></div></label><label>Confirm password<input type={show ? 'text' : 'password'} minLength={8} required autoComplete="new-password" value={confirmation} onChange={event => setConfirmation(event.target.value)} /></label><button className="account-button" disabled={!getSupabasePublicConfig() || busy}>{busy ? 'Updating…' : 'Update password'}</button></form>}<p role="status">{message}</p><Link href="/en/account/login">Return to sign in ↗</Link></main>;
}
