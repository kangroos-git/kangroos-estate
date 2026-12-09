'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, AlertCircle } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { browserRepo } from '@/lib/db/browser-repo';

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    setNotice('');

    try {
      const { needsEmailConfirmation } = await browserRepo.registerCustomer({
        full_name: fullName,
        email,
        phone,
        address,
        password,
      });
      if (needsEmailConfirmation) {
        setNotice(
          'Account created! Please check your email inbox to confirm your address before signing in.'
        );
        return;
      }
      router.push('/dashboard');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create account.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-zinc-50 text-zinc-950">
      <Navbar />
      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:py-14">
        <div className="w-full max-w-lg border border-zinc-950 bg-white p-5 sm:p-8 space-y-6">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-400">
              Customer Registration
            </p>
            <h1 className="mt-1 font-serif text-4xl text-zinc-950">Create Your Account</h1>
            <p className="mt-2 text-xs text-zinc-600">
              Register to save plot selections, submit booking requests, and track updates.
            </p>
          </div>

          {error && (
            <div className="flex items-start gap-2 border border-red-700 bg-red-50 p-3 text-xs text-red-900">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {notice && (
            <div className="border border-zinc-950 bg-zinc-50 p-3 text-xs text-zinc-900">
              {notice}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                Full Name *
              </label>
              <input
                required
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your full name"
                className="mt-1 w-full border border-zinc-300 px-3.5 py-2.5 text-sm focus:border-zinc-950 focus:outline-none"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                  Email Address *
                </label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1 w-full border border-zinc-300 px-3.5 py-2.5 text-sm focus:border-zinc-950 focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                  Mobile Number *
                </label>
                <input
                  required
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="10-digit mobile"
                  className="mt-1 w-full border border-zinc-300 px-3.5 py-2.5 text-sm focus:border-zinc-950 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                Residential Address
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="City, locality, PIN code"
                className="mt-1 w-full border border-zinc-300 px-3.5 py-2.5 text-sm focus:border-zinc-950 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                Password * (min 6 characters)
              </label>
              <input
                required
                minLength={6}
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a strong password"
                className="mt-1 w-full border border-zinc-300 px-3.5 py-2.5 text-sm focus:border-zinc-950 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 bg-zinc-950 py-3 text-xs font-medium uppercase tracking-wider text-white hover:bg-zinc-800 disabled:bg-zinc-400"
            >
              {loading ? 'Creating Account...' : 'Create Customer Account'}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </form>

          <p className="border-t border-zinc-200 pt-4 text-xs text-zinc-600">
            Already registered?{' '}
            <Link href="/login" className="font-medium text-zinc-950 underline">
              Sign in here
            </Link>
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
