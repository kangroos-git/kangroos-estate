'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Shield, AlertCircle } from 'lucide-react';
import { BrandMark } from '@/components/Navbar';
import { browserRepo } from '@/lib/db/browser-repo';

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await browserRepo.loginUser(email, password, 'admin');
      router.push('/admin');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-950 px-4 py-12 text-white cad-grid-dark">
      <div className="w-full max-w-md border border-zinc-700 bg-zinc-900 p-5 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-5">
          <BrandMark inverted />
          <span className="inline-flex items-center gap-1 border border-zinc-700 px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest text-zinc-300">
            <Shield className="h-3 w-3" />
            Admin Only
          </span>
        </div>

        <div>
          <h1 className="font-serif text-3xl text-white">Administrative Console</h1>
          <p className="mt-1 text-xs text-zinc-400">
            Separate secure access for Kangroos Estate project, plot, and CRM operations.
          </p>
        </div>

        {error && (
          <div className="flex items-start gap-2 border border-red-500 bg-red-950/60 p-3 text-xs text-red-200">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-zinc-400">
              Admin Email
            </label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@kangroosestate.com"
              className="mt-1.5 w-full border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-white focus:outline-none"
            />
          </div>
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-zinc-400">
              Password
            </label>
            <input
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1.5 w-full border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-white focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-white py-3 text-xs font-semibold uppercase tracking-wider text-zinc-950 hover:bg-zinc-200 disabled:bg-zinc-600"
          >
            {loading ? 'Verifying Credentials...' : 'Enter Admin Control Panel'}
          </button>
        </form>

        <div className="border-t border-zinc-800 pt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-[11px] text-zinc-400">
          <Link href="/" className="hover:text-white underline">
            ← Public Website
          </Link>
          <span className="font-mono text-[10px] text-zinc-500">
            Authorized personnel only
          </span>
        </div>
      </div>
    </div>
  );
}
