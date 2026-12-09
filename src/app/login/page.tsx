'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, AlertCircle } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { browserRepo } from '@/lib/db/browser-repo';

export default function LoginPage() {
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
      const user = await browserRepo.loginUser(email, password, 'customer');
      if (user.role === 'admin' || user.role === 'staff') {
        router.push('/admin');
      } else {
        router.push('/dashboard');
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-zinc-50 text-zinc-950">
      <Navbar />
      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:py-16">
        <div className="w-full max-w-md border border-zinc-950 bg-white p-5 sm:p-8 space-y-6">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-400">
              Customer Portal
            </p>
            <h1 className="mt-1 font-serif text-4xl text-zinc-950">Sign In</h1>
            <p className="mt-2 text-xs text-zinc-600">
              Track your selected plots, booking requests, callbacks, and documentation updates.
            </p>
          </div>

          {error && (
            <div className="flex items-start gap-2 border border-red-700 bg-red-50 p-3 text-xs text-red-900">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                Email Address
              </label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1.5 w-full border border-zinc-300 px-3.5 py-2.5 text-sm focus:border-zinc-950 focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                  Password
                </label>
                <Link
                  href="/forgot-password"
                  className="font-mono text-[10px] uppercase text-zinc-500 hover:text-zinc-950 underline"
                >
                  Forgot Password?
                </Link>
              </div>
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1.5 w-full border border-zinc-300 px-3.5 py-2.5 text-sm focus:border-zinc-950 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 bg-zinc-950 py-3 text-xs font-medium uppercase tracking-wider text-white hover:bg-zinc-800 disabled:bg-zinc-400"
            >
              {loading ? 'Signing In...' : 'Sign In to Dashboard'}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </form>

          <div className="border-t border-zinc-200 pt-4 text-xs text-zinc-600">
            <p>
              New to Kangroos Estate?{' '}
              <Link href="/register" className="font-medium text-zinc-950 underline">
                Create Customer Account
              </Link>
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
