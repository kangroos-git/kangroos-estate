'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AdminDashboardClient } from '@/components/AdminDashboardClient';
import { browserRepo, getClientDbMode } from '@/lib/db/browser-repo';
import type {
  ActivityLog,
  AppNotification,
  BookingRequest,
  CallbackRequest,
  Enquiry,
  Plot,
  PlotLayout,
  Profile,
  ProjectWithStats,
} from '@/types/domain';

export default function AdminPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [adminUser, setAdminUser] = useState<Profile | null>(null);
  const [projects, setProjects] = useState<ProjectWithStats[]>([]);
  const [plots, setPlots] = useState<Plot[]>([]);
  const [layouts, setLayouts] = useState<PlotLayout[]>([]);
  const [bookings, setBookings] = useState<BookingRequest[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [callbacks, setCallbacks] = useState<CallbackRequest[]>([]);
  const [customers, setCustomers] = useState<Profile[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const current = await browserRepo.getCurrentUser();
        if (!active) return;
        if (!current || (current.role !== 'admin' && current.role !== 'staff')) {
          router.replace('/admin/login');
          return;
        }

        const [proj, pl, bk, enq, cb, cust, notif, act] = await Promise.all([
          browserRepo.listProjects(true),
          browserRepo.listPlots(),
          browserRepo.listBookings(),
          browserRepo.listEnquiries(),
          browserRepo.listCallbacks(),
          browserRepo.listCustomers(),
          browserRepo.listNotifications('admin'),
          browserRepo.listActivityLogs(60),
        ]);
        const lay = (
          await Promise.all(proj.map((p) => browserRepo.getProjectLayout(p.id)))
        ).filter((l): l is PlotLayout => Boolean(l));

        if (!active) return;
        setAdminUser(current);
        setProjects(proj);
        setPlots(pl);
        setLayouts(lay);
        setBookings(bk);
        setEnquiries(enq);
        setCallbacks(cb);
        setCustomers(cust);
        setNotifications(notif);
        setLogs(act);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [router]);

  if (loading || !adminUser) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-white">
        <p className="font-mono text-xs uppercase tracking-widest text-zinc-400">
          Verifying Admin Session &amp; Loading Console...
        </p>
      </div>
    );
  }

  return (
    <AdminDashboardClient
      adminUser={adminUser}
      dbMode={getClientDbMode()}
      initialProjects={projects}
      initialPlots={plots}
      initialLayouts={layouts}
      initialBookings={bookings}
      initialEnquiries={enquiries}
      initialCallbacks={callbacks}
      initialCustomers={customers}
      initialNotifications={notifications}
      initialLogs={logs}
    />
  );
}
