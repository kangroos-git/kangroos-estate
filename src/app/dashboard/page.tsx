'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { CustomerDashboardClient } from '@/components/CustomerDashboardClient';
import { browserRepo } from '@/lib/db/browser-repo';
import type {
  AppNotification,
  BookingRequest,
  CallbackRequest,
  Enquiry,
  Profile,
} from '@/types/domain';

export default function DashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<Profile | null>(null);
  const [bookings, setBookings] = useState<BookingRequest[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [callbacks, setCallbacks] = useState<CallbackRequest[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const current = await browserRepo.getCurrentUser();
        if (!active) return;
        if (!current) {
          router.replace('/login');
          return;
        }
        if (current.role === 'admin' || current.role === 'staff') {
          router.replace('/admin');
          return;
        }

        const [b, e, c, n] = await Promise.all([
          browserRepo.listBookings({ customer_id: current.id }),
          browserRepo.listEnquiries(current.id),
          browserRepo.listCallbacks(current.id),
          browserRepo.listNotifications('customer', current.id),
        ]);
        if (!active) return;
        setUser(current);
        setBookings(b);
        setEnquiries(e);
        setCallbacks(c);
        setNotifications(n);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [router]);

  return (
    <div className="flex min-h-screen flex-col bg-zinc-50 text-zinc-950">
      <Navbar />
      <main className="flex-1">
        {loading || !user ? (
          <div className="mx-auto max-w-7xl px-4 py-20 text-center font-mono text-xs uppercase tracking-widest text-zinc-500">
            Loading Customer Portal...
          </div>
        ) : (
          <CustomerDashboardClient
            initialUser={user}
            bookings={bookings}
            enquiries={enquiries}
            callbacks={callbacks}
            initialNotifications={notifications}
          />
        )}
      </main>
      <Footer />
    </div>
  );
}
