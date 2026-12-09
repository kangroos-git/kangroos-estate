'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Bell,
  CheckCircle2,
  FileText,
  Layers,
  PhoneCall,
  User,
  ArrowUpRight,
} from 'lucide-react';
import { browserRepo } from '@/lib/db/browser-repo';
import { formatArea, formatINR } from '@/lib/utils';
import type {
  AppNotification,
  BookingRequest,
  CallbackRequest,
  Enquiry,
  Profile,
} from '@/types/domain';

interface Props {
  initialUser: Profile;
  bookings: BookingRequest[];
  enquiries: Enquiry[];
  callbacks: CallbackRequest[];
  initialNotifications: AppNotification[];
}

function statusBadgeClass(status: string) {
  switch (status) {
    case 'confirmed':
    case 'approved':
    case 'completed':
      return 'border-emerald-700 bg-emerald-50 text-emerald-800';
    case 'rejected':
    case 'cancelled':
      return 'border-red-700 bg-red-50 text-red-800';
    case 'contacted':
    case 'negotiation':
    case 'under_review':
      return 'border-zinc-950 bg-zinc-950 text-white';
    default:
      return 'border-amber-600 bg-amber-50 text-amber-800';
  }
}

export function CustomerDashboardClient({
  initialUser,
  bookings,
  enquiries,
  callbacks,
  initialNotifications,
}: Props) {
  const [user, setUser] = useState(initialUser);
  const [fullName, setFullName] = useState(initialUser.full_name);
  const [phone, setPhone] = useState(initialUser.phone);
  const [address, setAddress] = useState(initialUser.address);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState('');
  const [notifications, setNotifications] = useState(initialNotifications);

  const requestedPlots = bookings.flatMap((b) =>
    b.plots.map((pl) => ({ ...pl, status: b.status, ref: b.reference_code }))
  );
  const unreadCount = notifications.filter((n) => !n.is_read).length;

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaveMsg('');
    try {
      const updated = await browserRepo.updateProfile(user.id, {
        full_name: fullName,
        phone,
        address,
      });
      setUser(updated);
      setSaveMsg('Profile saved.');
    } catch (err) {
      setSaveMsg(err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setSaving(false);
    }
  }

  async function markAllRead() {
    await browserRepo.markNotificationsRead('customer', user.id);
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-10">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-zinc-200 pb-6">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-400">
            Customer Dashboard // Kangroos Estate
          </p>
          <h1 className="mt-1 font-serif text-3xl sm:text-4xl text-zinc-950 break-words">
            Welcome, {user.full_name}
          </h1>
          <p className="mt-1 font-mono text-xs text-zinc-500 break-all">
            Member since {new Date(user.created_at).toLocaleDateString('en-IN')} • {user.email}
          </p>
        </div>
        <Link
          href="/projects/kangroos-estate-flagship#layout"
          className="inline-flex w-full sm:w-auto items-center justify-center gap-2 bg-zinc-950 px-5 py-3 text-xs font-medium uppercase tracking-wider text-white hover:bg-zinc-800"
        >
          <Layers className="h-4 w-4" />
          Browse Interactive Plot Map
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Booking Requests', value: bookings.length },
          { label: 'Requested Plots', value: requestedPlots.length },
          { label: 'General Enquiries', value: enquiries.length },
          { label: 'Callback Requests', value: callbacks.length },
        ].map((kpi) => (
          <div key={kpi.label} className="border border-zinc-950 bg-white p-4 sm:p-5">
            <span className="block font-mono text-[10px] uppercase tracking-wider text-zinc-400">
              {kpi.label}
            </span>
            <span className="mt-2 block font-mono text-3xl font-semibold text-zinc-950">
              {kpi.value}
            </span>
          </div>
        ))}
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left 8 cols: Bookings, Plots, Enquiries, Callbacks */}
        <div className="lg:col-span-8 space-y-8">
          {/* Booking Requests */}
          <section className="border border-zinc-950 bg-white">
            <div className="border-b border-zinc-200 px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-zinc-950" />
                <h2 className="font-mono text-xs font-semibold uppercase tracking-wider">
                  Plot Booking Requests
                </h2>
              </div>
              <span className="font-mono text-xs text-zinc-400">{bookings.length} total</span>
            </div>
            {bookings.length === 0 ? (
              <div className="p-8 text-center text-sm text-zinc-500">
                No plot booking requests yet. Select plots on our master plan to start.
              </div>
            ) : (
              <div className="divide-y divide-zinc-200">
                {bookings.map((b) => (
                  <div key={b.id} className="p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-mono text-xs font-bold text-zinc-950">
                          {b.reference_code}
                        </span>
                        <span className="mx-2 text-zinc-300">|</span>
                        <span className="text-sm font-medium text-zinc-900">
                          {b.project_name}
                        </span>
                      </div>
                      <span
                        className={`border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider ${statusBadgeClass(
                          b.status
                        )}`}
                      >
                        {b.status.replace('_', ' ')}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {b.plots.map((p) => (
                        <span
                          key={p.plot_id}
                          className="border border-zinc-300 bg-zinc-50 px-2 py-0.5 font-mono text-xs text-zinc-800"
                        >
                          Plot {p.display_code} ({p.area_decimal} Dec)
                        </span>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500 font-mono">
                      <span>
                        Total Area: {formatArea(b.total_area_sqft, b.total_area_decimal)}
                      </span>
                      <span>Estimate: {formatINR(b.total_estimated_amount)}</span>
                    </div>

                    {b.follow_up_date && (
                      <p className="text-xs text-zinc-600 font-mono">
                        Scheduled Follow-up: {b.follow_up_date}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Enquiries */}
          <section className="border border-zinc-200 bg-white">
            <div className="border-b border-zinc-200 px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-zinc-950" />
                <h2 className="font-mono text-xs font-semibold uppercase tracking-wider">
                  Enquiry History
                </h2>
              </div>
              <span className="font-mono text-xs text-zinc-400">{enquiries.length}</span>
            </div>
            {enquiries.length === 0 ? (
              <p className="p-6 text-xs text-zinc-500">No general enquiries logged yet.</p>
            ) : (
              <div className="divide-y divide-zinc-200">
                {enquiries.map((e) => (
                  <div key={e.id} className="p-4 sm:p-5 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-zinc-950">
                        {e.reference_code} — {e.subject}
                      </span>
                      <span
                        className={`border px-2 py-0.5 font-mono text-[10px] uppercase ${statusBadgeClass(
                          e.status
                        )}`}
                      >
                        {e.status.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-600">{e.message}</p>
                    <p className="font-mono text-[10px] text-zinc-400">
                      Submitted {new Date(e.created_at).toLocaleString('en-IN')}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Callbacks */}
          <section className="border border-zinc-200 bg-white">
            <div className="border-b border-zinc-200 px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <PhoneCall className="h-4 w-4 text-zinc-950" />
                <h2 className="font-mono text-xs font-semibold uppercase tracking-wider">
                  Callback Requests
                </h2>
              </div>
              <span className="font-mono text-xs text-zinc-400">{callbacks.length}</span>
            </div>
            {callbacks.length === 0 ? (
              <p className="p-6 text-xs text-zinc-500">No callback requests logged yet.</p>
            ) : (
              <div className="divide-y divide-zinc-200">
                {callbacks.map((c) => (
                  <div key={c.id} className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                    <div>
                      <p className="font-mono text-xs font-semibold text-zinc-950">
                        {c.reference_code} • {c.preferred_time}
                      </p>
                      <p className="text-xs text-zinc-500">
                        Phone: {c.phone}
                        {c.plot_codes.length > 0 ? ` • Plots: ${c.plot_codes.join(', ')}` : ''}
                      </p>
                    </div>
                    <span
                      className={`self-start sm:self-auto border px-2 py-0.5 font-mono text-[10px] uppercase ${statusBadgeClass(
                        c.status
                      )}`}
                    >
                      {c.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right 4 cols: Notifications + Profile */}
        <div className="lg:col-span-4 space-y-6">
          <section className="border border-zinc-950 bg-white">
            <div className="border-b border-zinc-200 px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-zinc-950" />
                <h2 className="font-mono text-xs font-semibold uppercase tracking-wider">
                  Notifications ({unreadCount})
                </h2>
              </div>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="font-mono text-[10px] uppercase underline text-zinc-600 hover:text-zinc-950"
                >
                  Mark read
                </button>
              )}
            </div>
            <div className="divide-y divide-zinc-100 max-h-72 overflow-y-auto">
              {notifications.length === 0 ? (
                <p className="p-5 text-xs text-zinc-500">No notifications yet.</p>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`p-4 text-xs ${n.is_read ? 'bg-white' : 'bg-zinc-50'}`}
                  >
                    <p className="font-semibold text-zinc-950">{n.title}</p>
                    <p className="mt-1 text-zinc-600">{n.body}</p>
                    <p className="mt-1 font-mono text-[10px] text-zinc-400">
                      {new Date(n.created_at).toLocaleString('en-IN')}
                    </p>
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="border border-zinc-200 bg-white p-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-zinc-200 pb-3">
              <User className="h-4 w-4 text-zinc-950" />
              <h2 className="font-mono text-xs font-semibold uppercase tracking-wider">
                Profile Details
              </h2>
            </div>

            {saveMsg && (
              <div className="flex items-center gap-1.5 border border-zinc-950 bg-zinc-50 p-2.5 text-xs">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>{saveMsg}</span>
              </div>
            )}

            <form onSubmit={handleSaveProfile} className="space-y-3">
              <div>
                <label className="block font-mono text-[10px] uppercase text-zinc-400">
                  Full Name
                </label>
                <input
                  required
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-1 w-full border border-zinc-300 px-3 py-2 text-xs focus:border-zinc-950 focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase text-zinc-400">
                  Mobile Number
                </label>
                <input
                  required
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="mt-1 w-full border border-zinc-300 px-3 py-2 text-xs focus:border-zinc-950 focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase text-zinc-400">
                  Address
                </label>
                <textarea
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="mt-1 w-full border border-zinc-300 px-3 py-2 text-xs focus:border-zinc-950 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="w-full bg-zinc-950 py-2.5 text-xs font-medium uppercase tracking-wider text-white hover:bg-zinc-800"
              >
                {saving ? 'Saving...' : 'Update Profile'}
              </button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
