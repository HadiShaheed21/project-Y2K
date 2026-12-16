import Link from 'next/link';
import { AdminLoginForm } from '@/ui/admin/AdminLoginForm';

export default function AdminLoginPage() {
  return <main className="flex min-h-screen items-center justify-center bg-slate-50 p-5"><section className="w-full max-w-md border border-slate-200 bg-white p-8"><Link href="/" className="text-xs font-bold tracking-[.2em]">PROJECT Y2K</Link><h1 className="mt-6 text-2xl font-bold">Administrator sign in</h1><p className="mt-2 text-sm text-slate-600">Sign in with an authorized administrator account.</p><AdminLoginForm /></section></main>;
}
