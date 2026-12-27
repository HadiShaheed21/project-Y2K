'use client';
import { useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { getSupabasePublicConfig } from '@/lib/supabase/config';

function safeReturnPath() {
  const value = new URLSearchParams(window.location.search).get('next');
  return value === '/en/checkout' || value === '/ar/checkout' ? value : '/en/account';
}
export default function CustomerLogin() {
  const lock = useRef(false);
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const configured = !!getSupabasePublicConfig();
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!configured || lock.current) return;
    if (mode === 'register' && name.trim().length < 2) { setMessage('Enter your full name.'); return; }
    if (mode === 'register' && password.length < 8) { setMessage('Use at least 8 characters for your password.'); return; }
    lock.current = true; setBusy(true); setMessage('');
    try {
      const client = createClient();
      const normalizedEmail = email.trim().toLowerCase();
      if (mode === 'forgot') {
        const { error } = await client.auth.resetPasswordForEmail(normalizedEmail, { redirectTo: `${window.location.origin}/auth/customer-callback?next=/en/account/reset-password` });
        if (error) throw error;
        setMessage('If an account exists, a recovery link is on its way.');
      } else if (mode === 'register') {
        const { data, error } = await client.auth.signUp({ email: normalizedEmail, password, options: { data: { display_name: name.trim() }, emailRedirectTo: `${window.location.origin}/auth/customer-callback?next=${encodeURIComponent(safeReturnPath())}` } });
        if (error) throw error;
        if (data.session) { window.location.replace(safeReturnPath()); return; }
        setMessage('Check your email for a confirmation link before signing in. If you already have an account, sign in instead.');
      } else {
        const { error } = await client.auth.signInWithPassword({ email: normalizedEmail, password });
        if (error) throw error;
        window.location.replace(safeReturnPath());
      }
    } catch (error) {
      const detail = error instanceof Error ? error.message : '';
      setMessage(/invalid login credentials/i.test(detail) ? 'Email or password is incorrect.' : /email not confirmed/i.test(detail) ? 'Confirm your email using the link we sent, then sign in.' : detail || 'Something went wrong. Please try again.');
    } finally { lock.current = false; setBusy(false); }
  }
  return <main className="account-shell"><p className="account-kicker">PROJECT Y2K / ACCOUNT</p><h1>{mode === 'register' ? 'Create account' : mode === 'forgot' ? 'Reset password' : 'Welcome back'}</h1><p>{mode === 'forgot' ? 'Enter your email for a recovery link.' : 'Your collection starts here.'}</p>{!configured && <p role="alert">Customer accounts are temporarily unavailable.</p>}
    <form onSubmit={submit}>{mode === 'register' && <label>Full name<input required autoComplete="name" minLength={2} value={name} onChange={event => setName(event.target.value)} /></label>}<label>Email<input required type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} /></label>{mode !== 'forgot' && <label>Password<div className="account-password"><input required minLength={mode === 'register' ? 8 : 1} type={show ? 'text' : 'password'} autoComplete={mode === 'register' ? 'new-password' : 'current-password'} value={password} onChange={event => setPassword(event.target.value)} /><button type="button" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button></div></label>}<button className="account-button" disabled={!configured || busy}>{busy ? 'Please wait…' : mode === 'forgot' ? 'Send recovery link' : mode === 'register' ? 'Create account' : 'Sign in'}</button></form>
    {message && <p role="status" aria-live="polite">{message}</p>}<div className="account-links"><button type="button" onClick={() => { setMode(mode === 'register' ? 'login' : 'register'); setMessage(''); }}>{mode === 'register' ? 'Already have an account? Sign in' : 'Create account'}</button><button type="button" onClick={() => { setMode(mode === 'forgot' ? 'login' : 'forgot'); setMessage(''); }}>{mode === 'forgot' ? 'Back to sign in' : 'Forgot password?'}</button></div><Link href="/en">← Back to store</Link>
  </main>;
}
