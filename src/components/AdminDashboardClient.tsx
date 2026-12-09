'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Activity,
  Bell,
  Building2,
  CheckCircle2,
  Database,
  ExternalLink,
  Inbox,
  KeyRound,
  LayoutGrid,
  LogOut,
  Map as MapIcon,
  Plus,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import { BrandMark } from '@/components/Navbar';
import { AdminCharts } from '@/components/AdminCharts';
import { browserRepo } from '@/lib/db/browser-repo';
import { formatINR, getProjectHref } from '@/lib/utils';
import type {
  ActivityLog,
  AppNotification,
  BookingRequest,
  BookingStatus,
  CallbackRequest,
  CallbackStatus,
  Enquiry,
  Plot,
  PlotLayout,
  PlotStatus,
  Profile,
  ProjectStatus,
  ProjectWithStats,
} from '@/types/domain';

interface AdminDashboardProps {
  adminUser: Profile;
  dbMode: 'supabase' | 'demo';
  initialProjects: ProjectWithStats[];
  initialPlots: Plot[];
  initialLayouts: PlotLayout[];
  initialBookings: BookingRequest[];
  initialEnquiries: Enquiry[];
  initialCallbacks: CallbackRequest[];
  initialCustomers: Profile[];
  initialNotifications: AppNotification[];
  initialLogs: ActivityLog[];
}

type AdminTab =
  | 'overview'
  | 'crm'
  | 'plots'
  | 'projects'
  | 'layout'
  | 'customers'
  | 'logs'
  | 'security';

const BOOKING_STATUSES: BookingStatus[] = [
  'pending',
  'under_review',
  'contacted',
  'negotiation',
  'approved',
  'confirmed',
  'rejected',
  'cancelled',
];

export function AdminDashboardClient({
  adminUser,
  dbMode,
  initialProjects,
  initialPlots,
  initialLayouts,
  initialBookings,
  initialEnquiries,
  initialCallbacks,
  initialCustomers,
  initialNotifications,
  initialLogs,
}: AdminDashboardProps) {
  const router = useRouter();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [projects, setProjects] = useState(initialProjects);
  const [plots, setPlots] = useState(initialPlots);
  const [layouts, setLayouts] = useState(initialLayouts);
  const [bookings, setBookings] = useState(initialBookings);
  const [enquiries, setEnquiries] = useState(initialEnquiries);
  const [callbacks, setCallbacks] = useState(initialCallbacks);
  const [customers, setCustomers] = useState(initialCustomers);
  const [notifications, setNotifications] = useState(initialNotifications);
  const [logs, setLogs] = useState(initialLogs);
  const [toast, setToast] = useState<string | null>(null);

  // CRM sub-tab
  const [crmView, setCrmView] = useState<'bookings' | 'enquiries' | 'callbacks'>('bookings');

  // Plots filter
  const [plotProjectFilter, setPlotProjectFilter] = useState(
    initialProjects[0]?.id || 'ALL'
  );
  const [plotBlockFilter, setPlotBlockFilter] = useState('ALL');
  const [plotStatusFilter, setPlotStatusFilter] = useState('ALL');
  const [plotSearch, setPlotSearch] = useState('');

  // Add Plot form
  const [newPlotBlock, setNewPlotBlock] = useState('A');
  const [newPlotNum, setNewPlotNum] = useState('');
  const [newPlotDec, setNewPlotDec] = useState('5.0');
  const [newPlotPrice, setNewPlotPrice] = useState('1325000');
  const [newPlotFacing, setNewPlotFacing] = useState('East');

  // Create Project form
  const [projName, setProjName] = useState('');
  const [projLocation, setProjLocation] = useState('Near Changuail, Digra, Kharagpur');
  const [projArea, setProjArea] = useState('');
  const [projPriceRange, setProjPriceRange] = useState('₹11L – ₹18L');
  const [projDesc, setProjDesc] = useState('');
  const [projAmenities, setProjAmenities] = useState(
    '20-ft Concrete Road, Underground Electric Line, Gated Entry'
  );
  const [projPlotCount, setProjPlotCount] = useState('50');
  const [projStatus, setProjStatus] = useState<ProjectStatus>('published');

  // Layout Editor state
  const [layoutProjectId, setLayoutProjectId] = useState(initialProjects[0]?.id || '');
  const [editingPlotId, setEditingPlotId] = useState<string | null>(null);
  const [bgImageInput, setBgImageInput] = useState('');
  const [geojsonImport, setGeojsonImport] = useState('');

  // Customer Search
  const [customerSearch, setCustomerSearch] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  async function refreshAll() {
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
    setProjects(proj);
    setPlots(pl);
    setBookings(bk);
    setEnquiries(enq);
    setCallbacks(cb);
    setCustomers(cust);
    setNotifications(notif);
    setLogs(act);
  }

  async function handleLogout() {
    await browserRepo.logoutUser();
    router.push('/admin/login');
  }

  // ---- Stats ----
  const stats = useMemo(
    () => ({
      totalProjects: projects.length,
      totalPlots: plots.length,
      available: plots.filter((p) => p.status === 'available').length,
      sold: plots.filter((p) => p.status === 'sold').length,
      reserved: plots.filter((p) => p.status === 'reserved').length,
      blocked: plots.filter((p) => p.status === 'blocked').length,
      totalEnquiries: enquiries.length,
      pendingBookings: bookings.filter(
        (b) => b.status === 'pending' || b.status === 'under_review'
      ).length,
      pendingCallbacks: callbacks.filter((c) => c.status === 'pending').length,
      totalCustomers: customers.length,
      unreadNotifs: notifications.filter((n) => !n.is_read).length,
    }),
    [projects, plots, enquiries, bookings, callbacks, customers, notifications]
  );

  // ---- Plot Handlers ----
  async function updatePlot(plotId: string, patch: Partial<Plot>) {
    try {
      await browserRepo.updatePlot(plotId, patch, {
        id: adminUser.id,
        name: adminUser.full_name,
      });
      showToast('Plot updated — customer layout synced.');
      await refreshAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update plot');
    }
  }

  async function handleAddPlot(e: React.FormEvent) {
    e.preventDefault();
    const targetProj =
      plotProjectFilter === 'ALL' ? projects[0]?.id : plotProjectFilter;
    if (!targetProj || !newPlotNum) return;

    const dec = Number(newPlotDec) || 5.0;
    try {
      const plot = await browserRepo.createPlot(
        {
          project_id: targetProj,
          block_name: newPlotBlock.toUpperCase(),
          plot_number: newPlotNum,
          display_code: `${newPlotBlock.toUpperCase()}-${newPlotNum}`,
          dimensions_ft: `40' × 54'`,
          dimensions_mm: '12190 × 16460',
          area_decimal: dec,
          area_sqft: Number((dec * 435.6).toFixed(2)),
          plot_type: 'Residential',
          facing: newPlotFacing,
          road_width_ft: 20,
          price_inr: Number(newPlotPrice) || 1250000,
          is_demo_price: true,
          status: 'available',
          notes: '',
          geometry: {
            type: 'rect',
            x: 110,
            y: 110,
            width: 48,
            height: 58,
            labelX: 134,
            labelY: 139,
          },
        },
        { id: adminUser.id, name: adminUser.full_name }
      );
      setNewPlotNum('');
      showToast(`Plot ${plot.display_code} added.`);
      await refreshAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to add plot');
    }
  }

  async function handleDeletePlot(plotId: string, code: string) {
    try {
      const ok = await browserRepo.deletePlot(plotId, {
        id: adminUser.id,
        name: adminUser.full_name,
      });
      if (ok) {
        showToast(`Deleted plot ${code}.`);
        await refreshAll();
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete plot');
    }
  }

  // ---- Project Handlers ----
  async function handleCreateProject(e: React.FormEvent) {
    e.preventDefault();
    try {
      const proj = await browserRepo.createProject(
        {
          name: projName,
          tagline: `${projName} — Residential Plot Development`,
          location: projLocation,
          total_area_label: projArea || `${projPlotCount} Residential Plots`,
          price_range_label: projPriceRange,
          description: projDesc,
          amenities: projAmenities
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          status: projStatus,
          initial_plot_count: Number(projPlotCount) || 0,
        },
        { id: adminUser.id, name: adminUser.full_name }
      );
      setProjName('');
      setProjDesc('');
      showToast(`Project "${proj.name}" created with ${projPlotCount} plots.`);
      await refreshAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to create project');
    }
  }

  async function toggleProjectStatus(proj: ProjectWithStats, status: ProjectStatus) {
    try {
      await browserRepo.updateProject(
        proj.id,
        { status },
        { id: adminUser.id, name: adminUser.full_name }
      );
      showToast(`Project status updated to ${status}.`);
      await refreshAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update project');
    }
  }

  // ---- CRM Handlers ----
  async function updateBooking(
    id: string,
    patch: {
      status?: BookingStatus;
      assigned_to?: string;
      follow_up_date?: string;
      internal_notes?: string;
    }
  ) {
    try {
      await browserRepo.updateBookingRequest(id, patch, {
        id: adminUser.id,
        name: adminUser.full_name,
      });
      showToast('Booking updated & customer notified.');
      await refreshAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update booking');
    }
  }

  async function updateEnquiry(
    id: string,
    patch: {
      status?: BookingStatus;
      assigned_to?: string;
      follow_up_date?: string;
      internal_notes?: string;
    }
  ) {
    try {
      await browserRepo.updateEnquiry(id, patch, {
        id: adminUser.id,
        name: adminUser.full_name,
      });
      showToast('Enquiry updated.');
      await refreshAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update enquiry');
    }
  }

  async function updateCallback(
    id: string,
    patch: { status?: CallbackStatus; notes?: string; assigned_to?: string }
  ) {
    try {
      await browserRepo.updateCallback(id, patch, {
        id: adminUser.id,
        name: adminUser.full_name,
      });
      showToast('Callback request updated.');
      await refreshAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update callback');
    }
  }

  // ---- Layout Editor Handlers ----
  const activeLayout = useMemo(
    () => layouts.find((l) => l.project_id === layoutProjectId) || null,
    [layouts, layoutProjectId]
  );
  const layoutPlots = useMemo(
    () => plots.filter((p) => p.project_id === layoutProjectId),
    [plots, layoutProjectId]
  );
  const editingPlot = useMemo(
    () => layoutPlots.find((p) => p.id === editingPlotId) || null,
    [layoutPlots, editingPlotId]
  );

  async function saveLayoutBackground(e: React.FormEvent) {
    e.preventDefault();
    if (!layoutProjectId) return;
    try {
      const updated = await browserRepo.updateProjectLayout(
        layoutProjectId,
        { background_image_url: bgImageInput || null },
        { id: adminUser.id, name: adminUser.full_name }
      );
      if (updated) {
        setLayouts((prev) =>
          prev.map((l) => (l.project_id === layoutProjectId ? updated : l))
        );
        showToast('Layout reference image updated.');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update layout.');
    }
  }

  async function importGeoJsonPlots(e: React.FormEvent) {
    e.preventDefault();
    if (!layoutProjectId || !geojsonImport.trim()) return;
    try {
      const parsed = JSON.parse(geojsonImport);
      const features = Array.isArray(parsed.features) ? parsed.features : [];
      if (features.length === 0) {
        showToast('GeoJSON must contain a non-empty features array.');
        return;
      }
      let created = 0;
      for (const feat of features) {
        const props = feat.properties || {};
        const coords = feat.geometry?.coordinates?.[0];
        if (!Array.isArray(coords) || coords.length < 3) continue;
        const pts = coords.map((pt: number[]) => `${pt[0]},${pt[1]}`).join(' ');
        const avgX = coords.reduce((a: number, pt: number[]) => a + pt[0], 0) / coords.length;
        const avgY = coords.reduce((a: number, pt: number[]) => a + pt[1], 0) / coords.length;
        const block = String(props.block || 'G');
        const plotNum = String(props.plot_number || created + 1);
        const dec = Number(props.area_decimal || 5.0);
        try {
          await browserRepo.createPlot(
            {
              project_id: layoutProjectId,
              block_name: block,
              plot_number: plotNum,
              display_code: String(props.display_code || `${block}-${plotNum}`),
              dimensions_ft: '',
              dimensions_mm: '',
              area_decimal: dec,
              area_sqft: Number((dec * 435.6).toFixed(2)),
              plot_type: 'Residential',
              facing: 'East',
              road_width_ft: 20,
              price_inr: Number(props.price_inr || 1300000),
              is_demo_price: true,
              status: 'available',
              notes: '',
              geometry: {
                type: 'polygon',
                points: pts,
                labelX: Math.round(avgX),
                labelY: Math.round(avgY),
              },
            },
            { id: adminUser.id, name: adminUser.full_name }
          );
          created += 1;
        } catch {
          // skip conflicting duplicate codes
        }
      }
      showToast(`Imported ${created} GeoJSON plot polygon(s).`);
      setGeojsonImport('');
      await refreshAll();
    } catch {
      showToast('Invalid JSON format.');
    }
  }

  const filteredPlots = useMemo(() => {
    const q = plotSearch.toLowerCase().trim();
    return plots.filter((p) => {
      if (plotProjectFilter !== 'ALL' && p.project_id !== plotProjectFilter) return false;
      if (plotBlockFilter !== 'ALL' && p.block_name !== plotBlockFilter) return false;
      if (plotStatusFilter !== 'ALL' && p.status !== plotStatusFilter) return false;
      if (q && !p.display_code.toLowerCase().includes(q) && !p.block_name.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [plots, plotProjectFilter, plotBlockFilter, plotStatusFilter, plotSearch]);

  const filteredCustomers = useMemo(() => {
    const q = customerSearch.toLowerCase().trim();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.full_name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q)
    );
  }, [customers, customerSearch]);

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === selectedCustomerId) || null,
    [customers, selectedCustomerId]
  );

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-950 flex flex-col">
      {/* Top Admin Header */}
      <header className="sticky top-0 z-40 border-b border-zinc-950 bg-zinc-950 text-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <Link href="/">
              <BrandMark inverted />
            </Link>
            <span className="hidden md:inline-flex items-center gap-1.5 border border-zinc-700 bg-zinc-900 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-zinc-300">
              <Database className="h-3 w-3" />
              {dbMode === 'supabase'
                ? 'Supabase Postgres Connected'
                : 'Browser Preview Mode (Add Supabase Keys)'}
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <span className="hidden lg:inline font-mono text-xs text-zinc-400">
              {adminUser.email}
            </span>
            <Link
              href="/projects/kangroos-estate-flagship#layout"
              target="_blank"
              className="inline-flex items-center gap-1 border border-zinc-700 px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-mono uppercase hover:border-white"
            >
              Live Map
              <ExternalLink className="h-3 w-3" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 border border-zinc-700 px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-mono uppercase hover:bg-white hover:text-zinc-950 transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
              Exit
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="border-t border-zinc-800 bg-zinc-900">
          <div className="mx-auto flex max-w-7xl overflow-x-auto px-4 sm:px-6 lg:px-8">
            {(
              [
                { id: 'overview', label: 'Overview', icon: LayoutGrid },
                {
                  id: 'crm',
                  label: `CRM & Bookings (${stats.pendingBookings + stats.pendingCallbacks})`,
                  icon: Inbox,
                },
                { id: 'plots', label: `Plots (${stats.totalPlots})`, icon: MapIcon },
                { id: 'projects', label: `Projects (${stats.totalProjects})`, icon: Building2 },
                { id: 'layout', label: 'Visual Layout Editor', icon: MapIcon },
                { id: 'customers', label: `Customers (${stats.totalCustomers})`, icon: Users },
                {
                  id: 'logs',
                  label: `Notifications & Logs (${stats.unreadNotifs})`,
                  icon: Activity,
                },
                { id: 'security', label: 'Account & Security', icon: KeyRound },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 text-xs font-mono uppercase tracking-wider transition-colors ${
                  tab === item.id
                    ? 'border-white text-white bg-zinc-950'
                    : 'border-transparent text-zinc-400 hover:text-white'
                }`}
              >
                <item.icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 border border-zinc-950 bg-zinc-950 px-4 py-3 text-xs font-mono text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8 space-y-8">
        {/* ---------------- TAB 1: OVERVIEW ---------------- */}
        {tab === 'overview' && (
          <div className="space-y-8">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {[
                { label: 'Total Projects', value: stats.totalProjects },
                { label: 'Total Plots', value: stats.totalPlots },
                { label: 'Available Plots', value: stats.available, accent: 'text-emerald-700' },
                { label: 'Sold Plots', value: stats.sold, accent: 'text-red-700' },
                { label: 'Reserved Plots', value: stats.reserved, accent: 'text-amber-700' },
                { label: 'Blocked Plots', value: stats.blocked, accent: 'text-zinc-500' },
                { label: 'Pending Bookings', value: stats.pendingBookings },
                { label: 'Pending Callbacks', value: stats.pendingCallbacks },
                { label: 'Total Enquiries', value: stats.totalEnquiries },
                { label: 'Customers', value: stats.totalCustomers },
              ].map((kpi) => (
                <div key={kpi.label} className="border border-zinc-200 bg-white p-4">
                  <span className="block font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                    {kpi.label}
                  </span>
                  <span
                    className={`mt-1.5 block font-mono text-2xl font-semibold ${
                      kpi.accent || 'text-zinc-950'
                    }`}
                  >
                    {kpi.value}
                  </span>
                </div>
              ))}
            </div>

            <AdminCharts plots={plots} bookings={bookings} />

            <div className="grid gap-6 lg:grid-cols-2">
              <div className="border border-zinc-200 bg-white p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
                  <h3 className="font-mono text-xs font-semibold uppercase tracking-wider">
                    Recent Notifications
                  </h3>
                  <button
                    type="button"
                    onClick={async () => {
                      await browserRepo.markNotificationsRead('admin');
                      await refreshAll();
                    }}
                    className="font-mono text-[10px] uppercase underline text-zinc-500 hover:text-zinc-950"
                  >
                    Mark all read
                  </button>
                </div>
                <div className="divide-y divide-zinc-100 max-h-64 overflow-y-auto">
                  {notifications.slice(0, 8).map((n) => (
                    <div key={n.id} className="py-2.5 text-xs">
                      <p className="font-semibold text-zinc-950">{n.title}</p>
                      <p className="text-zinc-600">{n.body}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border border-zinc-200 bg-white p-5 space-y-4">
                <h3 className="font-mono text-xs font-semibold uppercase tracking-wider border-b border-zinc-200 pb-3">
                  Recently Registered Customers
                </h3>
                <div className="divide-y divide-zinc-100">
                  {customers.slice(0, 6).map((c) => (
                    <div
                      key={c.id}
                      className="py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-zinc-950">{c.full_name}</p>
                        <p className="font-mono text-[11px] text-zinc-500 break-all">
                          {c.email} • {c.phone}
                        </p>
                      </div>
                      <span className="font-mono text-[10px] text-zinc-400 shrink-0">
                        {new Date(c.created_at).toLocaleDateString('en-IN')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ---------------- TAB 2: CRM (BOOKINGS, ENQUIRIES, CALLBACKS) ---------------- */}
        {tab === 'crm' && (
          <div className="space-y-6">
            <div className="flex flex-wrap gap-2 border-b border-zinc-200 pb-4">
              {[
                { id: 'bookings', label: `Plot Booking Requests (${bookings.length})` },
                { id: 'enquiries', label: `General Enquiries (${enquiries.length})` },
                { id: 'callbacks', label: `Callback Requests (${callbacks.length})` },
              ].map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setCrmView(sub.id as 'bookings' | 'enquiries' | 'callbacks')}
                  className={`border px-4 py-2 text-xs font-mono uppercase tracking-wider ${
                    crmView === sub.id
                      ? 'border-zinc-950 bg-zinc-950 text-white'
                      : 'border-zinc-300 bg-white text-zinc-700'
                  }`}
                >
                  {sub.label}
                </button>
              ))}
            </div>

            {crmView === 'bookings' && (
              <div className="space-y-4">
                {bookings.map((b) => (
                  <BookingCrmCard key={b.id} booking={b} onUpdate={updateBooking} />
                ))}
              </div>
            )}

            {crmView === 'enquiries' && (
              <div className="space-y-4">
                {enquiries.map((e) => (
                  <EnquiryCrmCard key={e.id} enquiry={e} onUpdate={updateEnquiry} />
                ))}
              </div>
            )}

            {crmView === 'callbacks' && (
              <div className="space-y-4">
                {callbacks.map((c) => (
                  <div
                    key={c.id}
                    className="border border-zinc-200 bg-white p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold">{c.reference_code}</span>
                        <span className="text-sm font-semibold">{c.name}</span>
                        <span className="font-mono text-xs text-zinc-500">({c.phone})</span>
                      </div>
                      <p className="font-mono text-xs text-zinc-600">
                        Preferred: {c.preferred_time}
                        {c.plot_codes.length > 0 ? ` • Plots: ${c.plot_codes.join(', ')}` : ''}
                      </p>
                      {c.notes && <p className="text-xs text-zinc-500">{c.notes}</p>}
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        value={c.status}
                        onChange={(ev) =>
                          updateCallback(c.id, { status: ev.target.value as CallbackStatus })
                        }
                        className="border border-zinc-300 bg-white px-3 py-1.5 text-xs font-mono uppercase"
                      >
                        <option value="pending">Pending</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ---------------- TAB 3: PLOTS INVENTORY ---------------- */}
        {tab === 'plots' && (
          <div className="space-y-6">
            {/* Add Plot Bar */}
            <form
              onSubmit={handleAddPlot}
              className="border border-zinc-950 bg-white p-4 sm:p-5 grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 items-end"
            >
              <div>
                <label className="block font-mono text-[10px] uppercase text-zinc-400">
                  Block
                </label>
                <input
                  required
                  value={newPlotBlock}
                  onChange={(e) => setNewPlotBlock(e.target.value)}
                  className="mt-1 w-full border border-zinc-300 px-3 py-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase text-zinc-400">
                  Plot No. *
                </label>
                <input
                  required
                  value={newPlotNum}
                  onChange={(e) => setNewPlotNum(e.target.value)}
                  placeholder="e.g. 19"
                  className="mt-1 w-full border border-zinc-300 px-3 py-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase text-zinc-400">
                  Area (Decimal)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={newPlotDec}
                  onChange={(e) => setNewPlotDec(e.target.value)}
                  className="mt-1 w-full border border-zinc-300 px-3 py-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase text-zinc-400">
                  Price (INR)
                </label>
                <input
                  type="number"
                  value={newPlotPrice}
                  onChange={(e) => setNewPlotPrice(e.target.value)}
                  className="mt-1 w-full border border-zinc-300 px-3 py-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase text-zinc-400">
                  Facing
                </label>
                <select
                  value={newPlotFacing}
                  onChange={(e) => setNewPlotFacing(e.target.value)}
                  className="mt-1 w-full border border-zinc-300 bg-white px-3 py-2 text-xs font-mono"
                >
                  <option>East</option>
                  <option>West</option>
                  <option>North</option>
                  <option>South</option>
                </select>
              </div>
              <button
                type="submit"
                className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 bg-zinc-950 py-2.5 text-xs font-mono uppercase text-white hover:bg-zinc-800"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Plot
              </button>
            </form>

            {/* Filter Row */}
            <div className="flex flex-wrap gap-3 border border-zinc-200 bg-white p-4">
              <div className="relative flex-1 min-w-[180px]">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  value={plotSearch}
                  onChange={(e) => setPlotSearch(e.target.value)}
                  placeholder="Search plot code (e.g. A-4)..."
                  className="w-full border border-zinc-300 py-1.5 pl-8 pr-3 text-xs font-mono"
                />
              </div>
              <select
                value={plotProjectFilter}
                onChange={(e) => setPlotProjectFilter(e.target.value)}
                className="border border-zinc-300 bg-white px-3 py-1.5 text-xs font-mono"
              >
                <option value="ALL">All Projects</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <select
                value={plotBlockFilter}
                onChange={(e) => setPlotBlockFilter(e.target.value)}
                className="border border-zinc-300 bg-white px-3 py-1.5 text-xs font-mono"
              >
                <option value="ALL">All Blocks</option>
                {Array.from(new Set(plots.map((p) => p.block_name)))
                  .sort()
                  .map((b) => (
                    <option key={b} value={b}>
                      Block {b}
                    </option>
                  ))}
              </select>
              <select
                value={plotStatusFilter}
                onChange={(e) => setPlotStatusFilter(e.target.value)}
                className="border border-zinc-300 bg-white px-3 py-1.5 text-xs font-mono"
              >
                <option value="ALL">All Statuses</option>
                <option value="available">Available</option>
                <option value="reserved">Reserved</option>
                <option value="sold">Sold</option>
                <option value="blocked">Blocked</option>
              </select>
            </div>

            {/* Mobile Plot Inventory Cards */}
            <div className="md:hidden space-y-3">
              {filteredPlots.slice(0, 120).map((plot) => (
                <div key={plot.id} className="border border-zinc-200 bg-white p-4 space-y-3 font-mono text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="font-bold text-sm text-zinc-950">{plot.display_code}</span>
                      <span className="ml-2 text-[10px] text-zinc-400">{plot.plot_type}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeletePlot(plot.id, plot.display_code)}
                      className="text-zinc-400 hover:text-red-700 p-1"
                      title="Delete plot"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="text-[11px] text-zinc-600 flex flex-wrap gap-x-3 gap-y-1">
                    <span>{plot.dimensions_ft}</span>
                    <span>{plot.area_decimal} Dec ({Math.round(plot.area_sqft)} sq.ft)</span>
                    <span>{plot.facing} • {plot.road_width_ft}&apos;</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="block">
                      <span className="block text-[10px] text-zinc-400 uppercase mb-1">Price (INR)</span>
                      <input
                        type="number"
                        defaultValue={plot.price_inr}
                        onBlur={(e) => {
                          const val = Number(e.target.value);
                          if (val > 0 && val !== plot.price_inr) {
                            updatePlot(plot.id, { price_inr: val, is_demo_price: false });
                          }
                        }}
                        className="w-full border border-zinc-300 px-2.5 py-1.5 text-sm"
                      />
                    </label>
                    <label className="block">
                      <span className="block text-[10px] text-zinc-400 uppercase mb-1">Status</span>
                      <select
                        value={plot.status}
                        onChange={(e) =>
                          updatePlot(plot.id, { status: e.target.value as PlotStatus })
                        }
                        className={`w-full border px-2 py-1.5 text-sm uppercase ${
                          plot.status === 'available'
                            ? 'border-emerald-700 bg-emerald-50 text-emerald-900'
                            : plot.status === 'sold'
                            ? 'border-red-700 bg-red-50 text-red-900'
                            : plot.status === 'reserved'
                            ? 'border-amber-600 bg-amber-50 text-amber-900'
                            : 'border-zinc-500 bg-zinc-100 text-zinc-700'
                        }`}
                      >
                        <option value="available">Available</option>
                        <option value="reserved">Reserved</option>
                        <option value="sold">Sold</option>
                        <option value="blocked">Blocked</option>
                      </select>
                    </label>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop & Tablet Plots Table */}
            <div className="hidden md:block border border-zinc-200 bg-white overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-xs">
                <thead className="border-b border-zinc-200 bg-zinc-50 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                  <tr>
                    <th className="px-4 py-3">Plot Code</th>
                    <th className="px-4 py-3">Dimensions</th>
                    <th className="px-4 py-3">Area</th>
                    <th className="px-4 py-3">Facing / Road</th>
                    <th className="px-4 py-3">Price (INR)</th>
                    <th className="px-4 py-3">Availability Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 font-mono">
                  {filteredPlots.slice(0, 120).map((plot) => (
                    <tr key={plot.id} className="hover:bg-zinc-50">
                      <td className="px-4 py-2.5 font-bold text-zinc-950">
                        {plot.display_code}
                        <span className="ml-2 text-[10px] font-normal text-zinc-400">
                          {plot.plot_type}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-zinc-600">{plot.dimensions_ft}</td>
                      <td className="px-4 py-2.5 text-zinc-700">
                        {plot.area_decimal} Dec ({Math.round(plot.area_sqft)} sq.ft)
                      </td>
                      <td className="px-4 py-2.5 text-zinc-600">
                        {plot.facing} • {plot.road_width_ft}&apos;
                      </td>
                      <td className="px-4 py-2.5">
                        <input
                          type="number"
                          defaultValue={plot.price_inr}
                          onBlur={(e) => {
                            const val = Number(e.target.value);
                            if (val > 0 && val !== plot.price_inr) {
                              updatePlot(plot.id, { price_inr: val, is_demo_price: false });
                            }
                          }}
                          className="w-28 border border-zinc-200 px-2 py-1 text-xs"
                        />
                      </td>
                      <td className="px-4 py-2.5">
                        <select
                          value={plot.status}
                          onChange={(e) =>
                            updatePlot(plot.id, { status: e.target.value as PlotStatus })
                          }
                          className={`border px-2 py-1 text-xs uppercase ${
                            plot.status === 'available'
                              ? 'border-emerald-700 bg-emerald-50 text-emerald-900'
                              : plot.status === 'sold'
                              ? 'border-red-700 bg-red-50 text-red-900'
                              : plot.status === 'reserved'
                              ? 'border-amber-600 bg-amber-50 text-amber-900'
                              : 'border-zinc-500 bg-zinc-100 text-zinc-700'
                          }`}
                        >
                          <option value="available">Available</option>
                          <option value="reserved">Reserved</option>
                          <option value="sold">Sold</option>
                          <option value="blocked">Blocked</option>
                        </select>
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeletePlot(plot.id, plot.display_code)}
                          className="text-zinc-400 hover:text-red-700 p-1"
                          title="Delete plot"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ---------------- TAB 4: PROJECTS ---------------- */}
        {tab === 'projects' && (
          <div className="grid gap-8 lg:grid-cols-12">
            <form
              onSubmit={handleCreateProject}
              className="lg:col-span-5 border border-zinc-950 bg-white p-6 space-y-4 h-fit"
            >
              <h2 className="font-serif text-2xl text-zinc-950">Add New Land Project</h2>
              <div>
                <label className="block font-mono text-[10px] uppercase text-zinc-400">
                  Project Name *
                </label>
                <input
                  required
                  value={projName}
                  onChange={(e) => setProjName(e.target.value)}
                  placeholder="e.g. Kangroos Estate Phase III"
                  className="mt-1 w-full border border-zinc-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase text-zinc-400">
                  Location *
                </label>
                <input
                  required
                  value={projLocation}
                  onChange={(e) => setProjLocation(e.target.value)}
                  className="mt-1 w-full border border-zinc-300 px-3 py-2 text-xs"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-mono text-[10px] uppercase text-zinc-400">
                    Initial Plots Count
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={200}
                    value={projPlotCount}
                    onChange={(e) => setProjPlotCount(e.target.value)}
                    className="mt-1 w-full border border-zinc-300 px-3 py-2 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase text-zinc-400">
                    Status
                  </label>
                  <select
                    value={projStatus}
                    onChange={(e) => setProjStatus(e.target.value as ProjectStatus)}
                    className="mt-1 w-full border border-zinc-300 bg-white px-3 py-2 text-xs font-mono"
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-mono text-[10px] uppercase text-zinc-400">
                    Total Area Label
                  </label>
                  <input
                    value={projArea}
                    onChange={(e) => setProjArea(e.target.value)}
                    placeholder="e.g. 5 Acres • 50 Plots"
                    className="mt-1 w-full border border-zinc-300 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase text-zinc-400">
                    Price Range
                  </label>
                  <input
                    value={projPriceRange}
                    onChange={(e) => setProjPriceRange(e.target.value)}
                    className="mt-1 w-full border border-zinc-300 px-3 py-2 text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase text-zinc-400">
                  Amenities (comma-separated)
                </label>
                <input
                  value={projAmenities}
                  onChange={(e) => setProjAmenities(e.target.value)}
                  className="mt-1 w-full border border-zinc-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase text-zinc-400">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={projDesc}
                  onChange={(e) => setProjDesc(e.target.value)}
                  className="mt-1 w-full border border-zinc-300 px-3 py-2 text-xs"
                />
              </div>
              <button
                type="submit"
                className="w-full bg-zinc-950 py-2.5 text-xs font-mono uppercase text-white hover:bg-zinc-800"
              >
                Create Project &amp; Generate Plots
              </button>
            </form>

            <div className="lg:col-span-7 space-y-4">
              {projects.map((p) => (
                <div
                  key={p.id}
                  className="border border-zinc-200 bg-white p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-serif text-2xl text-zinc-950">{p.name}</h3>
                      <span className="border border-zinc-300 px-2 py-0.5 font-mono text-[10px] uppercase">
                        {p.status}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-500">{p.location}</p>
                    <p className="font-mono text-xs text-zinc-700">
                      {p.total_plots} plots ({p.available_plots} available, {p.sold_plots} sold)
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={p.status}
                      onChange={(e) =>
                        toggleProjectStatus(p, e.target.value as ProjectStatus)
                      }
                      className="border border-zinc-300 bg-white px-2.5 py-1.5 text-xs font-mono uppercase"
                    >
                      <option value="published">Published</option>
                      <option value="draft">Draft</option>
                      <option value="archived">Archived</option>
                    </select>
                    <Link
                      href={getProjectHref(p.slug)}
                      target="_blank"
                      className="border border-zinc-950 px-3 py-1.5 text-xs font-mono uppercase hover:bg-zinc-950 hover:text-white"
                    >
                      Preview
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ---------------- TAB 5: VISUAL LAYOUT EDITOR ---------------- */}
        {tab === 'layout' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border border-zinc-200 bg-white p-4">
              <div>
                <h2 className="font-serif text-2xl text-zinc-950">
                  Visual Layout &amp; Coordinate Mapper
                </h2>
                <p className="text-xs text-zinc-500">
                  Click any plot on the preview canvas to adjust its SVG bounds, status, or import
                  GeoJSON polygons.
                </p>
              </div>
              <select
                value={layoutProjectId}
                onChange={(e) => {
                  setLayoutProjectId(e.target.value);
                  setEditingPlotId(null);
                }}
                className="border border-zinc-950 bg-white px-3 py-2 text-xs font-mono"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-6 lg:grid-cols-12">
              <div className="lg:col-span-7 border border-zinc-950 bg-zinc-50 p-3 sm:p-4">
                <svg
                  viewBox={activeLayout?.viewbox || '45 185 745 845'}
                  className="w-full h-[360px] sm:h-[540px] bg-white border border-zinc-200"
                >
                  {activeLayout?.background_image_url && (
                    <image
                      href={activeLayout.background_image_url}
                      x="0"
                      y="0"
                      width="842"
                      height="1191"
                      opacity="0.3"
                    />
                  )}
                  {(activeLayout?.static_layers || []).map((layer) =>
                    layer.shape === 'rect' ? (
                      <rect
                        key={layer.id}
                        x={layer.x}
                        y={layer.y}
                        width={layer.width}
                        height={layer.height}
                        fill={layer.kind === 'road' ? '#18181B' : '#E4E4E7'}
                      />
                    ) : layer.shape === 'polygon' && layer.points && layer.kind !== 'boundary' ? (
                      <polygon
                        key={layer.id}
                        points={layer.points}
                        fill={layer.kind === 'road' ? '#18181B' : '#E4E4E7'}
                      />
                    ) : null
                  )}
                  {layoutPlots.map((pl) => {
                    const isEd = pl.id === editingPlotId;
                    const g = pl.geometry;
                    return (
                      <g
                        key={pl.id}
                        onClick={() => setEditingPlotId(pl.id)}
                        className="cursor-pointer"
                      >
                        {g.type === 'polygon' && g.points ? (
                          <polygon
                            points={g.points}
                            fill={isEd ? '#2563EB' : pl.status === 'available' ? '#DCFCE7' : '#FEE2E2'}
                            stroke="#09090B"
                            strokeWidth={isEd ? 1.6 : 0.6}
                          />
                        ) : (
                          <rect
                            x={g.x}
                            y={g.y}
                            width={g.width}
                            height={g.height}
                            fill={isEd ? '#2563EB' : pl.status === 'available' ? '#DCFCE7' : '#FEE2E2'}
                            stroke="#09090B"
                            strokeWidth={isEd ? 1.6 : 0.6}
                          />
                        )}
                        <text
                          x={g.labelX}
                          y={g.labelY + 1.5}
                          textAnchor="middle"
                          fontSize="4.5"
                          fontFamily="monospace"
                          fill={isEd ? '#FFFFFF' : '#09090B'}
                        >
                          {pl.plot_number}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              <div className="lg:col-span-5 space-y-5">
                {editingPlot ? (
                  <div className="border border-zinc-950 bg-white p-5 space-y-3">
                    <h3 className="font-serif text-2xl">
                      Edit Plot {editingPlot.display_code}
                    </h3>
                    <div className="grid grid-cols-2 gap-3 text-xs font-mono">
                      <label className="block">
                        <span className="text-[10px] text-zinc-400">Status</span>
                        <select
                          value={editingPlot.status}
                          onChange={(e) =>
                            updatePlot(editingPlot.id, {
                              status: e.target.value as PlotStatus,
                            })
                          }
                          className="mt-1 w-full border border-zinc-300 bg-white px-2 py-1.5"
                        >
                          <option value="available">Available</option>
                          <option value="reserved">Reserved</option>
                          <option value="sold">Sold</option>
                          <option value="blocked">Blocked</option>
                        </select>
                      </label>
                      <label className="block">
                        <span className="text-[10px] text-zinc-400">Price (INR)</span>
                        <input
                          type="number"
                          defaultValue={editingPlot.price_inr}
                          onBlur={(e) =>
                            updatePlot(editingPlot.id, {
                              price_inr: Number(e.target.value),
                            })
                          }
                          className="mt-1 w-full border border-zinc-300 px-2 py-1.5"
                        />
                      </label>
                      {editingPlot.geometry.type === 'rect' && (
                        <>
                          <label className="block">
                            <span className="text-[10px] text-zinc-400">SVG X</span>
                            <input
                              type="number"
                              defaultValue={editingPlot.geometry.x}
                              onBlur={(e) =>
                                updatePlot(editingPlot.id, {
                                  geometry: {
                                    ...editingPlot.geometry,
                                    x: Number(e.target.value),
                                    labelX:
                                      Number(e.target.value) +
                                      (editingPlot.geometry.width || 40) / 2,
                                  },
                                })
                              }
                              className="mt-1 w-full border border-zinc-300 px-2 py-1.5"
                            />
                          </label>
                          <label className="block">
                            <span className="text-[10px] text-zinc-400">SVG Y</span>
                            <input
                              type="number"
                              defaultValue={editingPlot.geometry.y}
                              onBlur={(e) =>
                                updatePlot(editingPlot.id, {
                                  geometry: {
                                    ...editingPlot.geometry,
                                    y: Number(e.target.value),
                                    labelY:
                                      Number(e.target.value) +
                                      (editingPlot.geometry.height || 40) / 2,
                                  },
                                })
                              }
                              className="mt-1 w-full border border-zinc-300 px-2 py-1.5"
                            />
                          </label>
                        </>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="border border-zinc-200 bg-white p-5 text-xs text-zinc-500">
                    Click any plot rectangle on the left canvas to inspect or reposition it.
                  </div>
                )}

                <form
                  onSubmit={saveLayoutBackground}
                  className="border border-zinc-200 bg-white p-5 space-y-3"
                >
                  <h4 className="font-mono text-xs font-semibold uppercase">
                    Layout Overlay Image URL
                  </h4>
                  <input
                    type="text"
                    value={bgImageInput}
                    onChange={(e) => setBgImageInput(e.target.value)}
                    placeholder="/images/cad-blueprint-hero.svg or https://..."
                    className="w-full border border-zinc-300 px-3 py-2 text-xs font-mono"
                  />
                  <button
                    type="submit"
                    className="bg-zinc-950 px-4 py-2 text-xs font-mono uppercase text-white"
                  >
                    Save Overlay Image
                  </button>
                </form>

                <form
                  onSubmit={importGeoJsonPlots}
                  className="border border-zinc-200 bg-white p-5 space-y-3"
                >
                  <h4 className="font-mono text-xs font-semibold uppercase">
                    Import GeoJSON FeatureCollection
                  </h4>
                  <textarea
                    rows={4}
                    value={geojsonImport}
                    onChange={(e) => setGeojsonImport(e.target.value)}
                    placeholder='{"type":"FeatureCollection","features":[{"type":"Feature","properties":{"block":"R","plot_number":"1","display_code":"R-1"},"geometry":{"type":"Polygon","coordinates":[[[80,80],[140,80],[140,140],[80,140]]]}}]}'
                    className="w-full border border-zinc-300 p-2 text-[11px] font-mono"
                  />
                  <button
                    type="submit"
                    className="border border-zinc-950 px-4 py-2 text-xs font-mono uppercase hover:bg-zinc-950 hover:text-white"
                  >
                    Import GeoJSON Polygons
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* ---------------- TAB 6: CUSTOMERS ---------------- */}
        {tab === 'customers' && (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-5 space-y-4">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                  placeholder="Search customers by name, phone, or email..."
                  className="w-full border border-zinc-300 bg-white py-2.5 pl-9 pr-3 text-xs"
                />
              </div>

              <div className="border border-zinc-200 bg-white divide-y divide-zinc-100">
                {filteredCustomers.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedCustomerId(c.id)}
                    className={`w-full text-left p-4 hover:bg-zinc-50 transition-colors ${
                      selectedCustomerId === c.id ? 'bg-zinc-950 text-white hover:bg-zinc-950' : ''
                    }`}
                  >
                    <p className="text-sm font-semibold">{c.full_name}</p>
                    <p
                      className={`font-mono text-xs ${
                        selectedCustomerId === c.id ? 'text-zinc-300' : 'text-zinc-500'
                      }`}
                    >
                      {c.phone} • {c.email}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7 border border-zinc-200 bg-white p-6">
              {selectedCustomer ? (
                <div className="space-y-6">
                  <div className="border-b border-zinc-200 pb-4">
                    <h3 className="font-serif text-3xl">{selectedCustomer.full_name}</h3>
                    <p className="font-mono text-xs text-zinc-500 mt-1">
                      {selectedCustomer.email} • {selectedCustomer.phone}
                    </p>
                    <p className="text-xs text-zinc-600 mt-1">
                      Address: {selectedCustomer.address || 'Not provided'}
                    </p>
                  </div>

                  <div>
                    <h4 className="font-mono text-xs uppercase text-zinc-400 mb-2">
                      Booking Requests
                    </h4>
                    <div className="space-y-2">
                      {bookings
                        .filter((b) => b.customer_id === selectedCustomer.id)
                        .map((b) => (
                          <div
                            key={b.id}
                            className="border border-zinc-200 p-3 text-xs flex justify-between"
                          >
                            <span>
                              <strong>{b.reference_code}</strong> —{' '}
                              {b.plots.map((p) => p.display_code).join(', ')}
                            </span>
                            <span className="font-mono uppercase">{b.status}</span>
                          </div>
                        ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="font-mono text-xs uppercase text-zinc-400 mb-2">
                      Enquiries &amp; Callbacks
                    </h4>
                    <div className="space-y-2">
                      {enquiries
                        .filter((e) => e.customer_id === selectedCustomer.id)
                        .map((e) => (
                          <div key={e.id} className="border border-zinc-200 p-3 text-xs">
                            <p className="font-semibold">
                              {e.reference_code} — {e.subject} ({e.status})
                            </p>
                            <p className="text-zinc-600 mt-1">{e.message}</p>
                          </div>
                        ))}
                      {callbacks
                        .filter((c) => c.customer_id === selectedCustomer.id)
                        .map((c) => (
                          <div key={c.id} className="border border-zinc-200 p-3 text-xs">
                            Callback {c.reference_code} • {c.preferred_time} ({c.status})
                          </div>
                        ))}
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-zinc-500">
                  Select a customer from the list to inspect their complete profile, plots, and
                  enquiry history.
                </p>
              )}
            </div>
          </div>
        )}

        {/* ---------------- TAB 7: LOGS & NOTIFICATIONS ---------------- */}
        {tab === 'logs' && (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="border border-zinc-200 bg-white p-5 space-y-4">
              <div className="flex items-center gap-2 border-b border-zinc-200 pb-3">
                <Bell className="h-4 w-4" />
                <h3 className="font-mono text-xs font-semibold uppercase">Admin Notifications</h3>
              </div>
              <div className="divide-y divide-zinc-100 max-h-[520px] overflow-y-auto">
                {notifications.map((n) => (
                  <div key={n.id} className="py-3 text-xs">
                    <p className="font-semibold text-zinc-950">{n.title}</p>
                    <p className="text-zinc-600">{n.body}</p>
                    <p className="font-mono text-[10px] text-zinc-400 mt-1">
                      {new Date(n.created_at).toLocaleString('en-IN')}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="border border-zinc-200 bg-white p-5 space-y-4">
              <div className="flex items-center gap-2 border-b border-zinc-200 pb-3">
                <Activity className="h-4 w-4" />
                <h3 className="font-mono text-xs font-semibold uppercase">
                  Immutable Audit Log
                </h3>
              </div>
              <div className="divide-y divide-zinc-100 max-h-[520px] overflow-y-auto font-mono text-xs">
                {logs.map((l) => (
                  <div key={l.id} className="py-2.5">
                    <p className="text-zinc-950">
                      <strong>{l.actor_name}</strong> {l.action} {l.entity_type}
                    </p>
                    <p className="text-[11px] text-zinc-500">
                      {l.old_value ? `${l.old_value} → ` : ''}
                      {l.new_value || ''}
                    </p>
                    <p className="text-[10px] text-zinc-400">
                      {new Date(l.created_at).toLocaleString('en-IN')}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ---------------- TAB 8: ACCOUNT & SECURITY ---------------- */}
        {tab === 'security' && (
          <AdminSecurityPanel adminUser={adminUser} onSuccess={showToast} />
        )}
      </main>
    </div>
  );
}

function BookingCrmCard({
  booking,
  onUpdate,
}: {
  booking: BookingRequest;
  onUpdate: (
    id: string,
    patch: {
      status?: BookingStatus;
      assigned_to?: string;
      follow_up_date?: string;
      internal_notes?: string;
    }
  ) => Promise<void>;
}) {
  const [staff, setStaff] = useState(booking.assigned_to || '');
  const [followUp, setFollowUp] = useState(booking.follow_up_date || '');
  const [notes, setNotes] = useState(booking.internal_notes || '');

  return (
    <div className="border border-zinc-950 bg-white p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-200 pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-bold bg-zinc-950 text-white px-2 py-0.5">
              {booking.reference_code}
            </span>
            <h3 className="text-base font-semibold text-zinc-950">
              {booking.customer_name}
            </h3>
            <span className="font-mono text-xs text-zinc-500">
              {booking.phone} • {booking.email}
            </span>
          </div>
          <p className="text-xs text-zinc-600">
            Project: <strong>{booking.project_name}</strong> • Preferred:{' '}
            {booking.preferred_contact_method}
          </p>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {booking.plots.map((p) => (
              <span
                key={p.plot_id}
                className="border border-zinc-300 bg-zinc-50 px-2 py-0.5 font-mono text-xs"
              >
                Plot {p.display_code} ({p.area_decimal} Dec • {formatINR(p.snapshot_price)})
              </span>
            ))}
          </div>
          {booking.message && (
            <p className="text-xs text-zinc-600 pt-1 italic">&ldquo;{booking.message}&rdquo;</p>
          )}
        </div>

        <div className="flex flex-col items-start sm:items-end gap-2">
          <select
            value={booking.status}
            onChange={(e) =>
              onUpdate(booking.id, { status: e.target.value as BookingStatus })
            }
            className="border border-zinc-950 bg-white px-3 py-1.5 text-xs font-mono uppercase"
          >
            {BOOKING_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st.replace('_', ' ')}
              </option>
            ))}
          </select>
          <span className="font-mono text-xs font-semibold">
            Est: {formatINR(booking.total_estimated_amount)}
          </span>
        </div>
      </div>

      <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 items-end text-xs">
        <div>
          <label className="block font-mono text-[10px] uppercase text-zinc-400">
            Assigned Staff
          </label>
          <input
            value={staff}
            onChange={(e) => setStaff(e.target.value)}
            placeholder="Staff name"
            className="mt-1 w-full border border-zinc-300 px-2.5 py-1.5"
          />
        </div>
        <div>
          <label className="block font-mono text-[10px] uppercase text-zinc-400">
            Follow-up Date
          </label>
          <input
            type="date"
            value={followUp}
            onChange={(e) => setFollowUp(e.target.value)}
            className="mt-1 w-full border border-zinc-300 px-2.5 py-1.5 font-mono"
          />
        </div>
        <div>
          <label className="block font-mono text-[10px] uppercase text-zinc-400">
            Internal Notes
          </label>
          <input
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Call notes / negotiation details"
            className="mt-1 w-full border border-zinc-300 px-2.5 py-1.5"
          />
        </div>
        <div className="flex flex-col sm:flex-row gap-2 sm:col-span-2 lg:col-span-1">
          <button
            type="button"
            onClick={() =>
              onUpdate(booking.id, {
                assigned_to: staff,
                follow_up_date: followUp || undefined,
                internal_notes: notes,
              })
            }
            className="flex-1 border border-zinc-950 py-1.5 font-mono uppercase hover:bg-zinc-100"
          >
            Save CRM
          </button>
          <button
            type="button"
            onClick={() => onUpdate(booking.id, { status: 'confirmed' })}
            className="flex-1 bg-zinc-950 py-1.5 font-mono uppercase text-white hover:bg-zinc-800"
          >
            Confirm &amp; Mark Sold
          </button>
        </div>
      </div>
    </div>
  );
}

function EnquiryCrmCard({
  enquiry,
  onUpdate,
}: {
  enquiry: Enquiry;
  onUpdate: (
    id: string,
    patch: {
      status?: BookingStatus;
      assigned_to?: string;
      follow_up_date?: string;
      internal_notes?: string;
    }
  ) => Promise<void>;
}) {
  const [notes, setNotes] = useState(enquiry.internal_notes || '');
  const [staff, setStaff] = useState(enquiry.assigned_to || '');

  return (
    <div className="border border-zinc-200 bg-white p-5 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-bold">{enquiry.reference_code}</span>
            <span className="text-sm font-semibold">{enquiry.name}</span>
            <span className="font-mono text-xs text-zinc-500 break-all">
              {enquiry.phone} • {enquiry.email}
            </span>
          </div>
          <p className="text-xs font-medium text-zinc-700 mt-1">
            Subject: {enquiry.subject}
          </p>
          <p className="text-xs text-zinc-600 mt-1">{enquiry.message}</p>
        </div>

        <select
          value={enquiry.status}
          onChange={(e) =>
            onUpdate(enquiry.id, { status: e.target.value as BookingStatus })
          }
          className="border border-zinc-300 bg-white px-2.5 py-1.5 text-xs font-mono uppercase"
        >
          {BOOKING_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st.replace('_', ' ')}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-2 text-xs pt-2 border-t border-zinc-100">
        <input
          value={staff}
          onChange={(e) => setStaff(e.target.value)}
          placeholder="Assign staff"
          className="border border-zinc-300 px-2.5 py-1.5 sm:flex-1 sm:min-w-[140px]"
        />
        <input
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Internal follow-up notes"
          className="border border-zinc-300 px-2.5 py-1.5 sm:flex-[2] sm:min-w-[200px]"
        />
        <button
          type="button"
          onClick={() => onUpdate(enquiry.id, { assigned_to: staff, internal_notes: notes })}
          className="border border-zinc-950 px-4 py-1.5 font-mono uppercase hover:bg-zinc-950 hover:text-white"
        >
          Save Notes
        </button>
      </div>
    </div>
  );
}

function AdminSecurityPanel({
  adminUser,
  onSuccess,
}: {
  adminUser: Profile;
  onSuccess: (msg: string) => void;
}) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }

    setSaving(true);
    try {
      await browserRepo.changeAdminPassword(
        adminUser.email,
        currentPassword,
        newPassword
      );

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccessMsg('Admin password updated successfully.');
      onSuccess('Admin password updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update password.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="border border-zinc-200 bg-white p-6 space-y-4">
        <div className="flex items-center gap-2 border-b border-zinc-200 pb-3">
          <KeyRound className="h-4 w-4" />
          <h3 className="font-mono text-xs font-semibold uppercase tracking-wider">
            Change Admin Password
          </h3>
        </div>
        <p className="text-xs text-zinc-600">
          Update the login password for your administrator account. Use at least 8 characters
          with a mix of letters, numbers, and symbols.
        </p>

        {error && (
          <div className="border border-red-700 bg-red-50 p-3 text-xs text-red-900">
            {error}
          </div>
        )}
        {successMsg && (
          <div className="border border-emerald-700 bg-emerald-50 p-3 text-xs text-emerald-900">
            {successMsg}
          </div>
        )}

        <form onSubmit={handleChangePassword} className="space-y-4">
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500">
              Current Password
            </label>
            <input
              required
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="mt-1.5 w-full border border-zinc-300 px-3.5 py-2.5 text-sm focus:border-zinc-950 focus:outline-none"
            />
          </div>
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500">
              New Password (min 8 chars)
            </label>
            <input
              required
              minLength={8}
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="mt-1.5 w-full border border-zinc-300 px-3.5 py-2.5 text-sm focus:border-zinc-950 focus:outline-none"
            />
          </div>
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500">
              Confirm New Password
            </label>
            <input
              required
              minLength={8}
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="mt-1.5 w-full border border-zinc-300 px-3.5 py-2.5 text-sm focus:border-zinc-950 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full bg-zinc-950 py-3 text-xs font-medium uppercase tracking-wider text-white hover:bg-zinc-800 disabled:bg-zinc-400"
          >
            {saving ? 'Updating Password...' : 'Update Password'}
          </button>
        </form>
      </div>

      <div className="border border-zinc-200 bg-white p-6 space-y-4 h-fit">
        <h3 className="font-mono text-xs font-semibold uppercase tracking-wider border-b border-zinc-200 pb-3">
          Signed-In Administrator
        </h3>
        <dl className="space-y-3 text-xs">
          <div>
            <dt className="font-mono text-[10px] uppercase text-zinc-400">Name</dt>
            <dd className="mt-0.5 font-medium text-zinc-950">{adminUser.full_name}</dd>
          </div>
          <div>
            <dt className="font-mono text-[10px] uppercase text-zinc-400">Admin Email</dt>
            <dd className="mt-0.5 font-mono text-zinc-950">{adminUser.email}</dd>
          </div>
          <div>
            <dt className="font-mono text-[10px] uppercase text-zinc-400">Role</dt>
            <dd className="mt-0.5 font-mono uppercase text-zinc-950">{adminUser.role}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
