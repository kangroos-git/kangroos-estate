'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { browserRepo } from '@/lib/db/browser-repo';

function ResetForm() {
  const [password, setPassword] = useState('');
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await browserRepo.updatePasswordFromRecovery(password);
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reset failed.');
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div className="space-y-4 text-sm">
        <p className="font-medium text-zinc-950">Your password has been updated.</p>
        <Link
          href="/login"
          className="inline-block bg-zinc-950 px-5 py-2.5 text-xs font-medium uppercase tracking-wider text-white"
        >
          Proceed to Sign In
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="border border-red-700 bg-red-50 p-3 text-xs text-red-900">
          {error}
        </div>
      )}
      <div>
        <label className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500">
          New Password (min 6 chars)
        </label>
        <input
          required
          minLength={6}
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mt-1.5 w-full border border-zinc-300 px-3.5 py-2.5 text-sm focus:border-zinc-950 focus:outline-none"
        />
      </div>
      <button
        type="submit"
        disabled={loading}
        className="w-full bg-zinc-950 py-3 text-xs font-medium uppercase tracking-wider text-white hover:bg-zinc-800 disabled:bg-zinc-500"
      >
        {loading ? 'Updating...' : 'Update Password'}
      </button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="flex min-h-screen flex-col bg-zinc-50 text-zinc-950">
      <Navbar />
      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:py-16">
        <div className="w-full max-w-md border border-zinc-950 bg-white p-5 sm:p-8 space-y-6">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-400">
              Account Recovery
            </p>
            <h1 className="mt-1 font-serif text-3xl text-zinc-950">Set New Password</h1>
          </div>
          <Suspense fallback={<p className="text-xs text-zinc-500">Loading...</p>}>
            <ResetForm />
          </Suspense>
        </div>
      </main>
      <Footer />
    </div>
  );
}
