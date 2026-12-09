'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { browserRepo } from '@/lib/db/browser-repo';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<{ msg: string; devUrl?: string } | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setStatus(null);
    try {
      const data = await browserRepo.sendPasswordReset(email);
      setStatus({ msg: data.message });
    } catch (err) {
      setStatus({
        msg: err instanceof Error ? err.message : 'Unable to send reset link.',
      });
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
              Account Recovery
            </p>
            <h1 className="mt-1 font-serif text-3xl text-zinc-950">Reset Password</h1>
          </div>

          {status && (
            <div className="border border-zinc-950 bg-zinc-50 p-3.5 text-xs space-y-2">
              <p>{status.msg}</p>
              {status.devUrl && (
                <Link
                  href={status.devUrl}
                  className="inline-block font-mono underline text-zinc-950"
                >
                  Open Password Reset Link (Dev Mode) →
                </Link>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                Registered Email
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
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-zinc-950 py-3 text-xs font-medium uppercase tracking-wider text-white hover:bg-zinc-800"
            >
              {loading ? 'Processing...' : 'Send Reset Link'}
            </button>
          </form>

          <Link href="/login" className="block text-xs text-zinc-600 underline">
            Back to Sign In
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
