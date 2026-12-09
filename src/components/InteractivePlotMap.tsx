'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Search,
  Layers,
  CheckCircle2,
  X,
  PhoneCall,
  MessageCircle,
  Send,
  AlertCircle,
  Compass,
  Info,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import {
  createSupabaseBrowserClient,
  isSupabasePublicConfigured,
} from '@/lib/supabase/client';
import { buildWhatsAppUrl, formatArea, formatINR } from '@/lib/utils';
import type {
  Plot,
  PlotLayout,
  PlotStatus,
  Profile,
  ProjectWithStats,
  StaticLayoutLayer,
} from '@/types/domain';

interface InteractivePlotMapProps {
  project: ProjectWithStats;
  initialPlots: Plot[];
  layout: PlotLayout | null;
  currentUser: Profile | null;
}

const STATUS_META: Record<
  PlotStatus | 'selected',
  { label: string; dot: string; fill: string; stroke: string; text: string }
> = {
  available: {
    label: 'Available',
    dot: 'bg-emerald-600',
    fill: '#DCFCE7',
    stroke: '#15803D',
    text: '#14532D',
  },
  sold: {
    label: 'Sold',
    dot: 'bg-red-600',
    fill: '#FEE2E2',
    stroke: '#B91C1C',
    text: '#7F1D1D',
  },
  reserved: {
    label: 'Temporarily Reserved',
    dot: 'bg-amber-500',
    fill: '#FEF3C7',
    stroke: '#B45309',
    text: '#78350F',
  },
  selected: {
    label: 'Selected by You',
    dot: 'bg-blue-600',
    fill: '#DBEAFE',
    stroke: '#1D4ED8',
    text: '#1E3A8A',
  },
  blocked: {
    label: 'Blocked / Unavailable',
    dot: 'bg-zinc-500',
    fill: '#E4E4E7',
    stroke: '#52525B',
    text: '#3F3F46',
  },
};

export function InteractivePlotMap({
  project,
  initialPlots,
  layout,
  currentUser,
}: InteractivePlotMapProps) {
  const [plots, setPlots] = useState<Plot[]>(initialPlots);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [inspectedPlotId, setInspectedPlotId] = useState<string | null>(
    initialPlots.find((p) => p.status === 'available')?.id || initialPlots[0]?.id || null
  );
  const [hoveredPlot, setHoveredPlot] = useState<Plot | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [blockFilter, setBlockFilter] = useState<string>('ALL');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'Corner' | '5plus'>('ALL');
  const [showCadOverlay, setShowCadOverlay] = useState(true);

  // Viewport Zoom & Pan (single atomic state for exact cursor-centered zoom)
  const [view, setView] = useState({ zoom: 1, pan: { x: 0, y: 0 } });
  const zoom = view.zoom;
  const pan = view.pan;
  const [wheelZoomEnabled, setWheelZoomEnabled] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(
    null
  );
  const pinchRef = useRef<{ dist: number; midX: number; midY: number } | null>(null);
  const didMoveRef = useRef(false);
  const mapInteractive = isFullscreen || wheelZoomEnabled || zoom > 1.02;

  const zoomAtPoint = useCallback(
    (factorOrDelta: number, clientX?: number, clientY?: number, mode: 'multiply' | 'add' = 'multiply') => {
      setView((prev) => {
        const nextZoom =
          mode === 'multiply'
            ? Math.min(5.5, Math.max(0.65, Number((prev.zoom * factorOrDelta).toFixed(3))))
            : Math.min(5.5, Math.max(0.65, Number((prev.zoom + factorOrDelta).toFixed(3))));
        if (nextZoom === prev.zoom) return prev;

        const el = viewportRef.current;
        if (!el || clientX === undefined || clientY === undefined) {
          const ratio = nextZoom / prev.zoom;
          return {
            zoom: nextZoom,
            pan: {
              x: prev.pan.x * ratio,
              y: prev.pan.y * ratio,
            },
          };
        }

        const rect = el.getBoundingClientRect();
        const mx = clientX - (rect.left + rect.width / 2);
        const my = clientY - (rect.top + rect.height / 2);
        const ratio = nextZoom / prev.zoom;

        return {
          zoom: nextZoom,
          pan: {
            x: mx - (mx - prev.pan.x) * ratio,
            y: my - (my - prev.pan.y) * ratio,
          },
        };
      });
    },
    []
  );

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const allowWheelZoom = isFullscreen || wheelZoomEnabled;
    if (!allowWheelZoom) return;

    function onWheel(e: WheelEvent) {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.15 : 0.87;
      zoomAtPoint(factor, e.clientX, e.clientY, 'multiply');
    }

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', onWheel);
    };
  }, [isFullscreen, wheelZoomEnabled, zoomAtPoint]);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    function getTouchMetrics(t1: Touch, t2: Touch) {
      const dx = t2.clientX - t1.clientX;
      const dy = t2.clientY - t1.clientY;
      return {
        dist: Math.hypot(dx, dy),
        midX: (t1.clientX + t2.clientX) / 2,
        midY: (t1.clientY + t2.clientY) / 2,
      };
    }

    function onTouchStart(e: TouchEvent) {
      if (e.touches.length === 2) {
        e.preventDefault();
        pinchRef.current = getTouchMetrics(e.touches[0], e.touches[1]);
        dragStartRef.current = null;
        setIsDragging(false);
      }
    }

    function onTouchMove(e: TouchEvent) {
      if (e.touches.length !== 2) return;
      e.preventDefault();
      const m = getTouchMetrics(e.touches[0], e.touches[1]);
      if (!pinchRef.current) {
        pinchRef.current = m;
        return;
      }
      const factor = m.dist / Math.max(1, pinchRef.current.dist);
      const panDx = m.midX - pinchRef.current.midX;
      const panDy = m.midY - pinchRef.current.midY;
      pinchRef.current = m;
      didMoveRef.current = true;

      setView((prev) => {
        const nextZoom = Math.min(5.5, Math.max(0.65, Number((prev.zoom * factor).toFixed(3))));
        const ratio = nextZoom / prev.zoom;
        const rect = el!.getBoundingClientRect();
        const mx = m.midX - (rect.left + rect.width / 2);
        const my = m.midY - (rect.top + rect.height / 2);
        return {
          zoom: nextZoom,
          pan: {
            x: mx - (mx - prev.pan.x) * ratio + panDx,
            y: my - (my - prev.pan.y) * ratio + panDy,
          },
        };
      });
    }

    function onTouchEnd(e: TouchEvent) {
      if (e.touches.length < 2) {
        pinchRef.current = null;
        setTimeout(() => {
          didMoveRef.current = false;
        }, 40);
      }
    }

    el.addEventListener('touchstart', onTouchStart, { passive: false });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd);
    el.addEventListener('touchcancel', onTouchEnd);
    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', onTouchEnd);
    };
  }, []);

  useEffect(() => {
    if (!isFullscreen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setIsFullscreen(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullscreen]);

  // Action Panel Mode
  const [activeAction, setActiveAction] = useState<'booking' | 'callback'>('booking');
  const [customerName, setCustomerName] = useState(currentUser?.full_name || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [contactMethod, setContactMethod] = useState<
    'Phone Call' | 'WhatsApp' | 'Email' | 'Site Visit'
  >('Phone Call');
  const [message, setMessage] = useState('');
  const [preferredTime, setPreferredTime] = useState('Morning (10:00 AM – 1:00 PM)');

  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    title: string;
    detail?: string;
    refCode?: string;
  } | null>(null);

  // Live plot refresh
  const refreshPlots = useCallback(async () => {
    try {
      const { browserRepo } = await import('@/lib/db/browser-repo');
      const freshPlots = await browserRepo.listPlots(project.id);
      if (freshPlots.length > 0) {
        setPlots(freshPlots);
        setSelectedIds((prev) =>
          prev.filter((id) => {
            const p = freshPlots.find((item) => item.id === id);
            return p && p.status === 'available';
          })
        );
      }
    } catch {
      // ignore transient poll error
    }
  }, [project.id]);

  useEffect(() => {
    const interval = setInterval(refreshPlots, 6000);
    let channel: ReturnType<NonNullable<ReturnType<typeof createSupabaseBrowserClient>>['channel']> | null =
      null;
    const sb = isSupabasePublicConfigured() ? createSupabaseBrowserClient() : null;
    if (sb) {
      channel = sb
        .channel(`plots-${project.id}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'plots',
            filter: `project_id=eq.${project.id}`,
          },
          () => {
            refreshPlots();
          }
        )
        .subscribe();
    }
    return () => {
      clearInterval(interval);
      if (sb && channel) sb.removeChannel(channel);
    };
  }, [project.id, refreshPlots]);

  const blocks = useMemo(() => {
    const set = Array.from(new Set(plots.map((p) => p.block_name)));
    return set.sort((a, b) => a.localeCompare(b));
  }, [plots]);

  const counts = useMemo(
    () => ({
      total: plots.length,
      available: plots.filter((p) => p.status === 'available').length,
      sold: plots.filter((p) => p.status === 'sold').length,
      reserved: plots.filter((p) => p.status === 'reserved').length,
      blocked: plots.filter((p) => p.status === 'blocked').length,
    }),
    [plots]
  );

  const matchingPlotIds = useMemo(() => {
    const term = searchQuery.trim().toLowerCase();
    return new Set(
      plots
        .filter((p) => {
          if (blockFilter !== 'ALL' && p.block_name !== blockFilter) return false;
          if (onlyAvailable && p.status !== 'available') return false;
          if (typeFilter === 'Corner' && p.plot_type !== 'Corner') return false;
          if (typeFilter === '5plus' && p.area_decimal < 5) return false;
          if (
            term &&
            !p.display_code.toLowerCase().includes(term) &&
            !p.plot_number.toLowerCase().includes(term) &&
            !p.block_name.toLowerCase().includes(term)
          ) {
            return false;
          }
          return true;
        })
        .map((p) => p.id)
    );
  }, [plots, blockFilter, onlyAvailable, typeFilter, searchQuery]);

  const selectedPlots = useMemo(
    () => plots.filter((p) => selectedIds.includes(p.id)),
    [plots, selectedIds]
  );

  const inspectedPlot = useMemo(
    () => plots.find((p) => p.id === inspectedPlotId) || null,
    [plots, inspectedPlotId]
  );

  const totals = useMemo(() => {
    const sqft = selectedPlots.reduce((acc, p) => acc + Number(p.area_sqft), 0);
    const decimal = selectedPlots.reduce((acc, p) => acc + Number(p.area_decimal), 0);
    const amount = selectedPlots.reduce((acc, p) => acc + Number(p.price_inr), 0);
    return { sqft, decimal, amount };
  }, [selectedPlots]);

  function handlePlotClick(plot: Plot) {
    if (didMoveRef.current) return;
    setInspectedPlotId(plot.id);
    if (plot.status !== 'available') {
      return;
    }
    setSelectedIds((prev) =>
      prev.includes(plot.id) ? prev.filter((id) => id !== plot.id) : [...prev, plot.id]
    );
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (pinchRef.current) return;
    if (e.pointerType === 'touch' && !mapInteractive) {
      return;
    }
    setIsDragging(true);
    didMoveRef.current = false;
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
    };
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!isDragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      didMoveRef.current = true;
    }
    setView((prev) => ({
      ...prev,
      pan: {
        x: dragStartRef.current!.panX + dx,
        y: dragStartRef.current!.panY + dy,
      },
    }));
  }

  function handlePointerUp() {
    setIsDragging(false);
    dragStartRef.current = null;
    setTimeout(() => {
      didMoveRef.current = false;
    }, 30);
  }

  function handleDoubleClick(e: React.MouseEvent<HTMLDivElement>) {
    e.preventDefault();
    if (e.shiftKey) {
      zoomAtPoint(0.65, e.clientX, e.clientY, 'multiply');
    } else {
      zoomAtPoint(1.65, e.clientX, e.clientY, 'multiply');
    }
  }

  function jumpToBlock(block: string) {
    setBlockFilter(block);
    if (block === 'ALL') {
      setView({ zoom: 1, pan: { x: 0, y: 0 } });
      return;
    }
    const first = plots.find((p) => p.block_name === block);
    if (first) {
      setInspectedPlotId(first.id);
    }
  }

  async function handleSubmitBooking(e: React.FormEvent) {
    e.preventDefault();
    if (selectedIds.length === 0) {
      setFeedback({
        type: 'error',
        title: 'No plots selected',
        detail: 'Click any green Available plot on the CAD layout first.',
      });
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      const { browserRepo } = await import('@/lib/db/browser-repo');
      const result = await browserRepo.submitBookingRequest({
        project_id: project.id,
        customer_id: currentUser?.id || null,
        customer_name: customerName,
        phone,
        email,
        preferred_contact_method: contactMethod,
        message,
        plot_ids: selectedIds,
      });

      setFeedback({
        type: 'success',
        title: 'Booking Request Received',
        refCode: result.reference_code,
        detail: `Plots ${selectedPlots.map((p) => p.display_code).join(', ')} submitted for review. Final allotment follows company verification.`,
      });
      setSelectedIds([]);
      setMessage('');
      await refreshPlots();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to submit booking request.';
      setFeedback({
        type: 'error',
        title: msg.toLowerCase().includes('available')
          ? 'Plot Availability Conflict'
          : 'Request Failed',
        detail: msg,
      });
      await refreshPlots();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmitCallback(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const { browserRepo } = await import('@/lib/db/browser-repo');
      const result = await browserRepo.createCallback({
        customer_id: currentUser?.id || null,
        project_id: project.id,
        plot_ids: selectedIds,
        plot_codes: selectedPlots.map((p) => p.display_code),
        name: customerName || 'Site Visitor',
        phone,
        preferred_time: preferredTime,
        notes: message,
      });
      setFeedback({
        type: 'success',
        title: 'Callback Scheduled',
        refCode: result.reference_code,
        detail: `Our Kharagpur advisory desk will call ${phone} during ${preferredTime}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        title: 'Callback Request Failed',
        detail: err instanceof Error ? err.message : 'Please check your phone number.',
      });
    } finally {
      setSubmitting(false);
    }
  }

  const viewBox = layout?.viewbox || '45 185 745 845';

  function renderStaticLayer(layer: StaticLayoutLayer) {
    if (layer.kind === 'boundary') {
      return (
        <polygon
          key={layer.id}
          points={layer.points}
          fill="none"
          stroke="#71717A"
          strokeWidth={0.9}
          strokeDasharray="3.5 2.5"
        />
      );
    }
    if (layer.kind === 'road') {
      return (
        <g key={layer.id}>
          {layer.shape === 'polygon' && layer.points ? (
            <polygon
              points={layer.points}
              fill="#18181B"
              stroke="#09090B"
              strokeWidth={0.4}
            />
          ) : (
            <rect
              x={layer.x}
              y={layer.y}
              width={layer.width}
              height={layer.height}
              fill="#18181B"
              stroke="#09090B"
              strokeWidth={0.4}
            />
          )}
          {showCadOverlay && layer.id === 'road-19' && (
            <text
              x={(layer.x || 0) + (layer.width || 32) / 2 + 1.5}
              y={(layer.y || 0) + (layer.height || 118) / 2}
              textAnchor="middle"
              fill="#E4E4E7"
              fontSize="3.4"
              fontFamily="monospace"
              letterSpacing="0.5"
              transform={`rotate(-90 ${(layer.x || 0) + (layer.width || 32) / 2 + 1.5} ${(layer.y || 0) + (layer.height || 118) / 2})`}
            >
              30&apos; ROAD + 3&apos; DRAIN
            </text>
          )}
          {showCadOverlay && layer.id === 'road-14' && (
            <text
              x={(layer.x || 0) + (layer.width || 21.6) / 2 + 1.5}
              y={(layer.y || 0) + (layer.height || 168) / 2}
              textAnchor="middle"
              fill="#E4E4E7"
              fontSize="3.6"
              fontFamily="monospace"
              letterSpacing="0.7"
              transform={`rotate(-90 ${(layer.x || 0) + (layer.width || 21.6) / 2 + 1.5} ${(layer.y || 0) + (layer.height || 168) / 2})`}
            >
              30&apos; CONCRETE ROAD + 3&apos; DRAIN
            </text>
          )}
          {showCadOverlay && layer.id === 'road-02' && (
            <text
              x={(layer.x || 0) + (layer.width || 391) / 2}
              y={(layer.y || 0) + (layer.height || 14) / 2 + 1.5}
              textAnchor="middle"
              fill="#D4D4D8"
              fontSize="3.5"
              fontFamily="monospace"
              letterSpacing="0.8"
            >
              20&apos; WIDE CONCRETE ROAD WITH 2&apos; DRAIN LINE
            </text>
          )}
          {showCadOverlay && layer.id === 'road-15' && (
            <text
              x={(layer.x || 0) + (layer.width || 408) / 2 + 40}
              y={(layer.y || 0) + (layer.height || 14) / 2 + 1.5}
              textAnchor="middle"
              fill="#D4D4D8"
              fontSize="3.5"
              fontFamily="monospace"
              letterSpacing="0.8"
            >
              20&apos; WIDE CONCRETE ROAD WITH 2&apos; DRAIN LINE
            </text>
          )}
        </g>
      );
    }
    if (
      layer.kind === 'expansion' ||
      layer.kind === 'market' ||
      layer.kind === 'gate' ||
      layer.kind === 'green'
    ) {
      const fill =
        layer.kind === 'expansion'
          ? '#F4F4F5'
          : layer.kind === 'market'
          ? '#E4E4E7'
          : layer.kind === 'green'
          ? '#FAFAFA'
          : '#09090B';
      const stroke = layer.kind === 'gate' ? '#09090B' : '#52525B';
      const cx =
        layer.shape === 'rect'
          ? (layer.x || 0) + (layer.width || 0) / 2
          : layer.id === 'commercial-expansion-1'
          ? 348
          : 424;
      const cy =
        layer.shape === 'rect'
          ? (layer.y || 0) + (layer.height || 0) / 2
          : layer.id === 'commercial-expansion-1'
          ? 405
          : 405;
      return (
        <g key={layer.id}>
          {layer.shape === 'polygon' ? (
            <polygon
              points={layer.points}
              fill={fill}
              stroke={stroke}
              strokeWidth={0.8}
              strokeDasharray={layer.kind === 'expansion' ? '2.5 2' : undefined}
            />
          ) : (
            <rect
              x={layer.x}
              y={layer.y}
              width={layer.width}
              height={layer.height}
              fill={fill}
              stroke={stroke}
              strokeWidth={0.6}
            />
          )}
          {showCadOverlay && layer.label && layer.kind !== 'gate' && (
            <text
              x={cx}
              y={cy}
              textAnchor="middle"
              fill="#27272A"
              fontSize={layer.kind === 'expansion' ? '3.4' : '3.0'}
              fontFamily="monospace"
              fontWeight="600"
              transform={
                layer.id === 'commercial-expansion-1' ? `rotate(-90 ${cx} ${cy})` : undefined
              }
            >
              {layer.id === 'commercial-expansion-1'
                ? 'FUTURE COMMERCIAL EXPANSION - 1'
                : layer.id === 'commercial-expansion-2'
                ? 'FUTURE COMMERCIAL EXPANSION - 2'
                : layer.label.slice(0, 26)}
            </text>
          )}
          {showCadOverlay && layer.sublabel && (
            <text
              x={cx}
              y={cy + 6.5}
              textAnchor="middle"
              fill="#71717A"
              fontSize="2.8"
              fontFamily="monospace"
            >
              6147.99 sq.m • Mouza 398
            </text>
          )}
        </g>
      );
    }
    if (layer.kind === 'landmark') {
      if (layer.shape === 'circle') {
        return (
          <g key={layer.id}>
            <circle
              cx={layer.cx}
              cy={layer.cy}
              r={layer.r}
              fill="#FFFFFF"
              stroke="#09090B"
              strokeWidth={0.9}
            />
            <circle cx={layer.cx} cy={layer.cy} r={3.5} fill="#09090B" />
            {showCadOverlay && (
              <text
                x={layer.cx}
                y={(layer.cy || 0) - 11}
                textAnchor="middle"
                fill="#09090B"
                fontSize="3.2"
                fontFamily="monospace"
                fontWeight="700"
              >
                KANGAROO SCULPTURE
              </text>
            )}
          </g>
        );
      }
      if (layer.shape === 'rect') {
        return (
          <g key={layer.id}>
            <rect
              x={layer.x}
              y={layer.y}
              width={layer.width}
              height={layer.height}
              fill="#FFFFFF"
              stroke="#09090B"
              strokeWidth={0.8}
            />
            {showCadOverlay && (
              <text
                x={(layer.x || 0) + (layer.width || 0) / 2}
                y={(layer.y || 0) + (layer.height || 0) / 2 + 1}
                textAnchor="middle"
                fill="#09090B"
                fontSize="2.8"
                fontFamily="monospace"
                fontWeight="700"
              >
                TOWER
              </text>
            )}
          </g>
        );
      }
    }
    if (layer.kind === 'label') {
      return null;
    }
    return null;
  }

  return (
    <div id="layout" className="border border-zinc-950 bg-white">
      {/* Top Status & Filter Toolbar */}
      <div className="border-b border-zinc-200 bg-zinc-50 px-3 py-4 sm:px-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-block h-2 w-2 bg-zinc-950" />
              <span className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.2em] text-zinc-500">
                Interactive Master Plan // Scale {layout?.scale_label || '1:1200'}
              </span>
            </div>
            <h2 className="mt-1 font-serif text-2xl sm:text-3xl text-zinc-950">
              Select Your Plot Visually
            </h2>
          </div>

          {/* Required 5-Color Semantic Legend */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-[11px] sm:text-xs font-medium">
            {(['available', 'sold', 'reserved', 'selected', 'blocked'] as const).map((key) => (
              <div
                key={key}
                className="flex items-center gap-1.5 border border-zinc-200 bg-white px-2 sm:px-2.5 py-1"
              >
                <span className={`h-2.5 w-2.5 rounded-xs ${STATUS_META[key].dot}`} />
                <span className="text-zinc-800">{STATUS_META[key].label}</span>
                {key !== 'selected' && (
                  <span className="font-mono text-[10px] sm:text-[11px] text-zinc-400">
                    ({counts[key]})
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Search & Filter Row */}
        <div className="mt-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-2.5 pt-3 border-t border-zinc-200">
          <div className="relative col-span-2 sm:min-w-[200px] sm:flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search plot (e.g. A-4, K-12, F-3)..."
              className="w-full min-h-[38px] border border-zinc-300 bg-white py-1.5 pl-8 pr-3 text-sm sm:text-xs font-mono text-zinc-950 placeholder:text-zinc-400 focus:border-zinc-950 focus:outline-none"
            />
          </div>

          <select
            value={blockFilter}
            onChange={(e) => jumpToBlock(e.target.value)}
            aria-label="Filter by block"
            className="min-h-[38px] border border-zinc-300 bg-white px-2.5 sm:px-3 py-1.5 text-sm sm:text-xs font-mono text-zinc-900 focus:border-zinc-950 focus:outline-none"
          >
            <option value="ALL">All Blocks ({blocks.length})</option>
            {blocks.map((b) => (
              <option key={b} value={b}>
                Block {b}
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'ALL' | 'Corner' | '5plus')}
            aria-label="Filter by plot type or area"
            className="min-h-[38px] border border-zinc-300 bg-white px-2.5 sm:px-3 py-1.5 text-sm sm:text-xs font-mono text-zinc-900 focus:border-zinc-950 focus:outline-none"
          >
            <option value="ALL">All Sizes &amp; Types</option>
            <option value="Corner">Corner Plots Only</option>
            <option value="5plus">5.0+ Decimal Plots</option>
          </select>

          <button
            type="button"
            onClick={() => setOnlyAvailable((v) => !v)}
            className={`min-h-[38px] border px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-mono uppercase tracking-wider transition-colors ${
              onlyAvailable
                ? 'border-zinc-950 bg-zinc-950 text-white'
                : 'border-zinc-300 bg-white text-zinc-700 hover:border-zinc-950'
            }`}
          >
            Available Only
          </button>

          <button
            type="button"
            onClick={() => setShowCadOverlay((v) => !v)}
            className={`min-h-[38px] inline-flex items-center justify-center gap-1.5 border px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-mono uppercase tracking-wider transition-colors ${
              showCadOverlay
                ? 'border-zinc-950 bg-white text-zinc-950'
                : 'border-zinc-300 bg-zinc-100 text-zinc-500'
            }`}
          >
            <Layers className="h-3.5 w-3.5 shrink-0" />
            CAD Labels
          </button>
        </div>

        {/* Block Quick-Jump Strip */}
        <div className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-1">
          <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-400 mr-1 shrink-0">
            Blocks:
          </span>
          <button
            type="button"
            onClick={() => jumpToBlock('ALL')}
            className={`px-2 py-0.5 text-[11px] font-mono border shrink-0 ${
              blockFilter === 'ALL'
                ? 'border-zinc-950 bg-zinc-950 text-white'
                : 'border-zinc-200 bg-white text-zinc-600 hover:border-zinc-950'
            }`}
          >
            ALL
          </button>
          {blocks.map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => jumpToBlock(b)}
              className={`px-2 py-0.5 text-[11px] font-mono border shrink-0 ${
                blockFilter === b
                  ? 'border-zinc-950 bg-zinc-950 text-white'
                  : 'border-zinc-200 bg-white text-zinc-600 hover:border-zinc-950'
              }`}
            >
              {b}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split Workspace: Left CAD Canvas + Right Inspector & Booking Rail */}
      <div className="grid lg:grid-cols-12">
        {/* CAD Viewport */}
        <div
          className={
            isFullscreen
              ? 'fixed inset-0 z-50 bg-[#FAFAFA] cad-grid-bg overflow-hidden flex flex-col'
              : 'relative lg:col-span-8 border-b lg:border-b-0 lg:border-r border-zinc-200 bg-[#FAFAFA] cad-grid-bg overflow-hidden min-h-[400px] sm:min-h-[580px] lg:min-h-[700px]'
          }
        >
          {/* Corner Zoom Controls */}
          <div className="absolute left-2.5 top-2.5 sm:left-3 sm:top-3 z-20 flex flex-col border border-zinc-950 bg-white shadow-sm">
            <button
              type="button"
              onClick={() => zoomAtPoint(1.35, undefined, undefined, 'multiply')}
              className="p-2 text-zinc-950 hover:bg-zinc-100 border-b border-zinc-200"
              title="Zoom in"
              aria-label="Zoom in"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => zoomAtPoint(0.75, undefined, undefined, 'multiply')}
              className="p-2 text-zinc-950 hover:bg-zinc-100 border-b border-zinc-200"
              title="Zoom out"
              aria-label="Zoom out"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setView({ zoom: 1, pan: { x: 0, y: 0 } })}
              className="p-2 text-zinc-950 hover:bg-zinc-100 border-b border-zinc-200"
              title="Reset view (100%)"
              aria-label="Reset zoom and pan"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            {!isFullscreen && (
              <button
                type="button"
                onClick={() => setWheelZoomEnabled((v) => !v)}
                className={`px-1.5 py-1.5 font-mono text-[9px] uppercase tracking-tighter transition-colors ${
                  wheelZoomEnabled
                    ? 'bg-zinc-950 text-white'
                    : 'bg-white text-zinc-500 hover:bg-zinc-100'
                }`}
                title="Toggle map pan and mouse-wheel zoom inside embedded layout"
              >
                {wheelZoomEnabled ? 'Pan On' : 'Zoom Lock'}
              </button>
            )}
          </div>

          {/* Top-Right Fullscreen Expand Button, Compass & Zoom Readout */}
          <div className="absolute right-2.5 top-2.5 sm:right-3 sm:top-3 z-20 flex items-center gap-1.5 sm:gap-2">
            <div className="pointer-events-none flex items-center gap-2 border border-zinc-300 bg-white/95 px-2 sm:px-2.5 py-1.5 font-mono text-[10px] text-zinc-700">
              <span className="hidden md:inline text-zinc-400">
                {isFullscreen
                  ? 'Pinch, scroll or double-click · Drag to pan · Esc to exit'
                  : 'Double-click, pinch or use +/− · Drag when zoomed'}
              </span>
              <span className="hidden md:inline text-zinc-300">|</span>
              <span className="hidden sm:inline-flex items-center gap-1">
                <Compass className="h-3.5 w-3.5 text-zinc-950" />
                NORTH ↑
              </span>
              <span className="hidden sm:inline text-zinc-300">|</span>
              <span className="font-semibold text-zinc-950">{Math.round(zoom * 100)}%</span>
            </div>

            <button
              type="button"
              onClick={() => setIsFullscreen((v) => !v)}
              className="inline-flex items-center gap-1.5 border border-zinc-950 bg-zinc-950 px-2.5 sm:px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-white hover:bg-zinc-800 transition-colors"
              title={isFullscreen ? 'Exit fullscreen map' : 'Open fullscreen map to zoom & inspect'}
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="h-3.5 w-3.5" />
                  Exit
                </>
              ) : (
                <>
                  <Maximize2 className="h-3.5 w-3.5" />
                  Expand
                </>
              )}
            </button>
          </div>

          {/* Floating Hover Info Pill */}
          {hoveredPlot && (
            <div className="pointer-events-none absolute bottom-3 left-3 z-20 max-w-[calc(100%-1.5rem)] border border-zinc-950 bg-zinc-950 px-2.5 py-1.5 sm:px-3 sm:py-2 text-white shadow-lg">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 font-mono text-[11px] sm:text-xs">
                <span className="font-bold">Plot {hoveredPlot.display_code}</span>
                <span className="text-zinc-400">•</span>
                <span>{hoveredPlot.area_decimal} Dec ({Math.round(hoveredPlot.area_sqft)} sq.ft)</span>
                <span className="text-zinc-400">•</span>
                <span>{hoveredPlot.dimensions_ft}</span>
                <span className="text-zinc-400">•</span>
                <span className="uppercase">
                  {selectedIds.includes(hoveredPlot.id)
                    ? 'Selected'
                    : STATUS_META[hoveredPlot.status].label}
                </span>
              </div>
            </div>
          )}

          {/* Drag / Pan / Pinch-Zoom / Cursor-Zoom Surface */}
          <div
            ref={viewportRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            onDoubleClick={handleDoubleClick}
            className={`${
              isFullscreen ? 'flex-1 h-full' : 'h-[400px] sm:h-[580px] lg:h-[700px]'
            } w-full ${mapInteractive ? 'touch-none' : 'touch-pan-y'} select-none flex items-center justify-center ${
              isDragging ? 'cursor-grabbing' : 'cursor-grab'
            }`}
          >
            <svg
              viewBox={viewBox}
              className="h-full w-full max-h-full max-w-full transition-transform duration-75"
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                transformOrigin: 'center center',
              }}
            >
              <defs>
                <pattern
                  id="soldHatch"
                  width="6"
                  height="6"
                  patternTransform="rotate(45 0 0)"
                  patternUnits="userSpaceOnUse"
                >
                  <line x1="0" y1="0" x2="0" y2="6" stroke="#DC2626" strokeOpacity="0.25" strokeWidth="1.5" />
                </pattern>
                <pattern
                  id="blockedHatch"
                  width="6"
                  height="6"
                  patternTransform="rotate(-45 0 0)"
                  patternUnits="userSpaceOnUse"
                >
                  <line x1="0" y1="0" x2="0" y2="6" stroke="#52525B" strokeOpacity="0.35" strokeWidth="1.5" />
                </pattern>
              </defs>

              {layout?.background_image_url && (
                <image
                  href={layout.background_image_url}
                  x="0"
                  y="0"
                  width="1200"
                  height="1580"
                  opacity="0.25"
                />
              )}

              {/* Static CAD Roads, Entrance, Market Blocks & Boundary */}
              {(layout?.static_layers || []).map(renderStaticLayer)}

              {/* Interactive Plots */}
              {plots.map((plot) => {
                const isSelected = selectedIds.includes(plot.id);
                const isInspected = inspectedPlotId === plot.id;
                const visualKey: PlotStatus | 'selected' = isSelected ? 'selected' : plot.status;
                const palette = STATUS_META[visualKey];
                const isMatch = matchingPlotIds.has(plot.id);
                const g = plot.geometry;

                return (
                  <g
                    key={plot.id}
                    data-plot-node="true"
                    onClick={() => handlePlotClick(plot)}
                    onMouseEnter={() => setHoveredPlot(plot)}
                    onMouseLeave={() => setHoveredPlot((cur) => (cur?.id === plot.id ? null : cur))}
                    className={
                      plot.status === 'available'
                        ? 'cursor-pointer'
                        : 'cursor-not-allowed'
                    }
                    opacity={isMatch ? 1 : 0.22}
                  >
                    {g.type === 'polygon' && g.points ? (
                      <polygon
                        points={g.points}
                        fill={palette.fill}
                        stroke={isInspected ? '#09090B' : palette.stroke}
                        strokeWidth={isSelected || isInspected ? 1.5 : 0.65}
                      />
                    ) : (
                      <rect
                        x={g.x}
                        y={g.y}
                        width={g.width}
                        height={g.height}
                        rx={0.8}
                        fill={palette.fill}
                        stroke={isInspected ? '#09090B' : palette.stroke}
                        strokeWidth={isSelected || isInspected ? 1.5 : 0.65}
                      />
                    )}

                    {plot.status === 'sold' && g.type === 'rect' && (
                      <rect
                        x={g.x}
                        y={g.y}
                        width={g.width}
                        height={g.height}
                        fill="url(#soldHatch)"
                        pointerEvents="none"
                      />
                    )}
                    {plot.status === 'blocked' && g.type === 'rect' && (
                      <rect
                        x={g.x}
                        y={g.y}
                        width={g.width}
                        height={g.height}
                        fill="url(#blockedHatch)"
                        pointerEvents="none"
                      />
                    )}

                    {(() => {
                      const minDim =
                        g.type === 'rect'
                          ? Math.min(g.width || 24, g.height || 24)
                          : 24;
                      const circleR = Math.min(5.8, Math.max(3.6, minDim * 0.21));
                      const numFont = Math.min(6, Math.max(4, circleR * 0.96));
                      const cyOffset = minDim < 23 ? -1.4 : -2;
                      return (
                        <>
                          <circle
                            cx={g.labelX}
                            cy={g.labelY + cyOffset}
                            r={circleR}
                            fill="#FFFFFF"
                            fillOpacity={0.82}
                            stroke={palette.stroke}
                            strokeWidth={0.45}
                            pointerEvents="none"
                          />
                          <text
                            x={g.labelX}
                            y={g.labelY + cyOffset + numFont * 0.34}
                            textAnchor="middle"
                            fill={palette.text}
                            fontSize={numFont}
                            fontFamily="monospace"
                            fontWeight="700"
                            pointerEvents="none"
                          >
                            {plot.plot_number}
                          </text>
                          <text
                            x={g.labelX}
                            y={g.labelY + cyOffset + circleR + 4.4}
                            textAnchor="middle"
                            fill={palette.text}
                            fontSize={minDim < 23 ? '2.8' : '3.3'}
                            fontFamily="monospace"
                            opacity={0.88}
                            pointerEvents="none"
                          >
                            {plot.area_decimal} DEC
                          </text>
                        </>
                      );
                    })()}
                  </g>
                );
              })}

              {/* Block Labels & North Compass Rendered On Top */}
              {(layout?.static_layers || [])
                .filter((layer) => layer.kind === 'label' && layer.label)
                .map((layer) => {
                  const isBlockTag = (layer.label || '').startsWith('BLOCK');
                  const lx = layer.x || 0;
                  const ly = layer.y || 0;
                  if (isBlockTag) {
                    return (
                      <g key={layer.id} pointerEvents="none">
                        <rect
                          x={lx - 17}
                          y={ly - 6}
                          width={34}
                          height={8.2}
                          rx={1}
                          fill="#09090B"
                          stroke="#FFFFFF"
                          strokeWidth={0.5}
                        />
                        <text
                          x={lx}
                          y={ly}
                          textAnchor="middle"
                          fill="#FFFFFF"
                          fontSize="4.5"
                          fontFamily="monospace"
                          fontWeight="700"
                          letterSpacing="0.4"
                        >
                          {layer.label}
                        </text>
                      </g>
                    );
                  }
                  if (layer.id === 'lbl-north') {
                    return (
                      <g key={layer.id} pointerEvents="none">
                        <circle
                          cx={lx}
                          cy={ly + 16}
                          r={12}
                          fill="#FFFFFF"
                          stroke="#09090B"
                          strokeWidth={0.8}
                        />
                        <path
                          d={`M${lx} ${ly + 6} L${lx + 3.5} ${ly + 18} L${lx} ${ly + 15} L${lx - 3.5} ${ly + 18} Z`}
                          fill="#09090B"
                        />
                        <text
                          x={lx}
                          y={ly}
                          textAnchor="middle"
                          fill="#09090B"
                          fontSize="6.5"
                          fontFamily="monospace"
                          fontWeight="700"
                          letterSpacing="1"
                        >
                          NORTH
                        </text>
                      </g>
                    );
                  }
                  return (
                    <text
                      key={layer.id}
                      x={lx}
                      y={ly}
                      textAnchor="middle"
                      fill="#09090B"
                      fontSize="5.5"
                      fontFamily="monospace"
                      fontWeight="700"
                      letterSpacing="0.8"
                      pointerEvents="none"
                    >
                      {layer.label}
                    </text>
                  );
                })}
            </svg>
          </div>
        </div>

        {/* Mobile Quick Status Bar below CAD viewport */}
        <div className="flex items-center justify-between gap-2 border-b border-zinc-200 bg-zinc-50 px-3 py-2.5 text-xs lg:hidden">
          <div className="min-w-0 font-mono text-[11px] text-zinc-700 truncate">
            {selectedPlots.length > 0 ? (
              <strong className="text-zinc-950">
                {selectedPlots.length} selected ({selectedPlots.map((p) => p.display_code).join(', ')})
              </strong>
            ) : inspectedPlot ? (
              <span>
                Inspecting <strong className="text-zinc-950">Plot {inspectedPlot.display_code}</strong> •{' '}
                {inspectedPlot.area_decimal} Dec
              </span>
            ) : (
              <span>Tap any green plot to select</span>
            )}
          </div>
          <a
            href="#plot-booking-panel"
            className="shrink-0 bg-zinc-950 px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-wider text-white"
          >
            {selectedPlots.length > 0 ? 'Book Now ↓' : 'Details ↓'}
          </a>
        </div>

        {/* Right Architectural Inspector & Booking Panel */}
        <div id="plot-booking-panel" className="lg:col-span-4 flex flex-col bg-white">
          {/* Active Plot Detail Card */}
          <div className="border-b border-zinc-200 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-400">
                Plot Specification
              </span>
              {inspectedPlot && (
                <span
                  className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-mono uppercase border ${
                    selectedIds.includes(inspectedPlot.id)
                      ? 'border-blue-600 bg-blue-50 text-blue-800'
                      : inspectedPlot.status === 'available'
                      ? 'border-emerald-700 bg-emerald-50 text-emerald-800'
                      : inspectedPlot.status === 'sold'
                      ? 'border-red-700 bg-red-50 text-red-800'
                      : inspectedPlot.status === 'reserved'
                      ? 'border-amber-600 bg-amber-50 text-amber-800'
                      : 'border-zinc-500 bg-zinc-100 text-zinc-700'
                  }`}
                >
                  {selectedIds.includes(inspectedPlot.id)
                    ? 'Selected'
                    : STATUS_META[inspectedPlot.status].label}
                </span>
              )}
            </div>

            {inspectedPlot ? (
              <div className="mt-3 space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-serif text-2xl sm:text-3xl text-zinc-950">
                    Plot {inspectedPlot.display_code}
                  </h3>
                  <span className="font-mono text-sm sm:text-base font-semibold text-zinc-950">
                    {formatINR(inspectedPlot.price_inr)}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 border border-zinc-200 bg-zinc-50 p-3 text-xs">
                  <div>
                    <span className="block font-mono text-[10px] text-zinc-400 uppercase">
                      Dimensions
                    </span>
                    <span className="font-mono font-medium text-zinc-900">
                      {inspectedPlot.dimensions_ft}
                    </span>
                  </div>
                  <div>
                    <span className="block font-mono text-[10px] text-zinc-400 uppercase">
                      Area
                    </span>
                    <span className="font-mono font-medium text-zinc-900">
                      {formatArea(inspectedPlot.area_sqft, inspectedPlot.area_decimal)}
                    </span>
                  </div>
                  <div>
                    <span className="block font-mono text-[10px] text-zinc-400 uppercase">
                      Facing / Road
                    </span>
                    <span className="font-mono font-medium text-zinc-900">
                      {inspectedPlot.facing} • {inspectedPlot.road_width_ft}&apos; Road
                    </span>
                  </div>
                  <div>
                    <span className="block font-mono text-[10px] text-zinc-400 uppercase">
                      Category
                    </span>
                    <span className="font-mono font-medium text-zinc-900">
                      {inspectedPlot.plot_type}
                    </span>
                  </div>
                </div>

                {inspectedPlot.price_inr > 0 ? (
                  <p className="text-[11px] text-zinc-500 flex items-center gap-1">
                    <Info className="h-3 w-3 shrink-0" />
                    Rate configured by Kangroos Estate Pvt Ltd. Final terms verified on enquiry.
                  </p>
                ) : (
                  <p className="text-[11px] text-zinc-500 flex items-center gap-1">
                    <Info className="h-3 w-3 shrink-0" />
                    Plot pricing is shared upon enquiry or site visit.
                  </p>
                )}

                {inspectedPlot.status === 'available' ? (
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedIds((prev) =>
                        prev.includes(inspectedPlot.id)
                          ? prev.filter((id) => id !== inspectedPlot.id)
                          : [...prev, inspectedPlot.id]
                      )
                    }
                    className={`w-full py-2.5 text-xs font-medium uppercase tracking-wider transition-colors ${
                      selectedIds.includes(inspectedPlot.id)
                        ? 'border border-zinc-950 bg-white text-zinc-950 hover:bg-zinc-100'
                        : 'bg-zinc-950 text-white hover:bg-zinc-800'
                    }`}
                  >
                    {selectedIds.includes(inspectedPlot.id)
                      ? `Deselect Plot ${inspectedPlot.display_code}`
                      : `Select Plot ${inspectedPlot.display_code}`}
                  </button>
                ) : (
                  <div className="border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-600">
                    Plot {inspectedPlot.display_code} is currently{' '}
                    <strong className="text-zinc-950">{inspectedPlot.status}</strong> and cannot be
                    selected.
                  </div>
                )}
              </div>
            ) : (
              <p className="mt-3 text-xs text-zinc-500">
                Click any plot on the CAD drawing to inspect dimensions, area, and status.
              </p>
            )}
          </div>

          {/* Selection Summary */}
          <div className="border-b border-zinc-200 bg-zinc-50 p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500">
                Selected Plots ({selectedPlots.length})
              </span>
              {selectedPlots.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="text-[11px] font-mono text-zinc-500 hover:text-zinc-950 underline"
                >
                  Clear all
                </button>
              )}
            </div>

            {selectedPlots.length === 0 ? (
              <p className="mt-2 text-xs text-zinc-500">
                Tap green plots on the map to add one or multiple plots to your request.
              </p>
            ) : (
              <div className="mt-3 space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {selectedPlots.map((p) => (
                    <span
                      key={p.id}
                      className="inline-flex items-center gap-1 border border-blue-700 bg-blue-50 px-2 py-1 font-mono text-xs text-blue-900"
                    >
                      {p.display_code} ({p.area_decimal} Dec)
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedIds((prev) => prev.filter((id) => id !== p.id))
                        }
                        aria-label={`Remove ${p.display_code}`}
                        className="hover:text-zinc-950"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2 border-t border-zinc-200 pt-3 text-xs">
                  <div>
                    <span className="block font-mono text-[10px] uppercase text-zinc-400">
                      Total Area
                    </span>
                    <span className="font-mono font-semibold text-zinc-950">
                      {formatArea(totals.sqft, totals.decimal)}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="block font-mono text-[10px] uppercase text-zinc-400">
                      Pricing
                    </span>
                    <span className="font-mono font-semibold text-zinc-950">
                      {totals.amount > 0 ? formatINR(totals.amount) : 'On Request'}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 3-Option Booking / Callback / WhatsApp Workflow */}
          <div className="p-4 sm:p-5 space-y-4 flex-1">
            <div className="grid grid-cols-2 border border-zinc-950 text-xs font-mono uppercase">
              <button
                type="button"
                onClick={() => setActiveAction('booking')}
                className={`py-2 text-center transition-colors ${
                  activeAction === 'booking'
                    ? 'bg-zinc-950 text-white'
                    : 'bg-white text-zinc-700 hover:bg-zinc-50'
                }`}
              >
                Request Booking
              </button>
              <button
                type="button"
                onClick={() => setActiveAction('callback')}
                className={`py-2 text-center transition-colors ${
                  activeAction === 'callback'
                    ? 'bg-zinc-950 text-white'
                    : 'bg-white text-zinc-700 hover:bg-zinc-50'
                }`}
              >
                Request Callback
              </button>
            </div>

            {feedback && (
              <div
                className={`border p-3 text-xs ${
                  feedback.type === 'success'
                    ? 'border-zinc-950 bg-zinc-50 text-zinc-900'
                    : 'border-red-700 bg-red-50 text-red-900'
                }`}
              >
                <div className="flex items-start gap-2 font-medium">
                  {feedback.type === 'success' ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-zinc-950 mt-0.5" />
                  ) : (
                    <AlertCircle className="h-4 w-4 shrink-0 text-red-700 mt-0.5" />
                  )}
                  <div>
                    <p>{feedback.title}</p>
                    {feedback.refCode && (
                      <p className="mt-1 font-mono text-[11px] font-bold">
                        Reference: {feedback.refCode}
                      </p>
                    )}
                    {feedback.detail && (
                      <p className="mt-1 text-zinc-600">{feedback.detail}</p>
                    )}
                    {feedback.type === 'success' && currentUser && (
                      <Link
                        href="/dashboard"
                        className="mt-2 inline-block font-mono text-[11px] underline text-zinc-950"
                      >
                        Track status in My Dashboard →
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeAction === 'booking' ? (
              <form onSubmit={handleSubmitBooking} className="space-y-3">
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                    Full Name *
                  </label>
                  <input
                    required
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Your full name"
                    className="mt-1 w-full border border-zinc-300 px-3 py-2 text-sm sm:text-xs text-zinc-950 focus:border-zinc-950 focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                      Phone *
                    </label>
                    <input
                      required
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="10-digit mobile"
                      className="mt-1 w-full border border-zinc-300 px-3 py-2 text-sm sm:text-xs text-zinc-950 focus:border-zinc-950 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                      Email *
                    </label>
                    <input
                      required
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="mt-1 w-full border border-zinc-300 px-3 py-2 text-sm sm:text-xs text-zinc-950 focus:border-zinc-950 focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                    Preferred Contact Method
                  </label>
                  <select
                    value={contactMethod}
                    onChange={(e) =>
                      setContactMethod(
                        e.target.value as 'Phone Call' | 'WhatsApp' | 'Email' | 'Site Visit'
                      )
                    }
                    className="mt-1 w-full border border-zinc-300 bg-white px-3 py-2 text-sm sm:text-xs text-zinc-950 focus:border-zinc-950 focus:outline-none"
                  >
                    <option value="Phone Call">Phone Call</option>
                    <option value="WhatsApp">WhatsApp</option>
                    <option value="Site Visit">Site Visit</option>
                    <option value="Email">Email</option>
                  </select>
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                    Additional Message
                  </label>
                  <textarea
                    rows={2}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Questions about site visit, MKDA conversion, or payment schedule..."
                    className="mt-1 w-full border border-zinc-300 px-3 py-2 text-sm sm:text-xs text-zinc-950 focus:border-zinc-950 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting || selectedIds.length === 0}
                  className="flex w-full items-center justify-center gap-2 bg-zinc-950 py-2.5 text-xs font-medium uppercase tracking-wider text-white hover:bg-zinc-800 disabled:bg-zinc-300 disabled:text-zinc-500 transition-colors"
                >
                  <Send className="h-3.5 w-3.5" />
                  {submitting
                    ? 'Verifying Availability...'
                    : `Submit Booking Request (${selectedIds.length})`}
                </button>
                <p className="text-[10px] leading-relaxed text-zinc-500">
                  Selecting a plot submits a reservation enquiry for company verification and does
                  not legally transfer or finalize allotment until approved by Kangroos Estate.
                </p>
              </form>
            ) : (
              <form onSubmit={handleSubmitCallback} className="space-y-3">
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                    Your Name
                  </label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Optional"
                    className="mt-1 w-full border border-zinc-300 px-3 py-2 text-sm sm:text-xs text-zinc-950 focus:border-zinc-950 focus:outline-none"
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
                    placeholder="10-digit mobile number"
                    className="mt-1 w-full border border-zinc-300 px-3 py-2 text-sm sm:text-xs text-zinc-950 focus:border-zinc-950 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                    Preferred Callback Window
                  </label>
                  <select
                    value={preferredTime}
                    onChange={(e) => setPreferredTime(e.target.value)}
                    className="mt-1 w-full border border-zinc-300 bg-white px-3 py-2 text-sm sm:text-xs text-zinc-950 focus:border-zinc-950 focus:outline-none"
                  >
                    <option>Morning (10:00 AM – 1:00 PM)</option>
                    <option>Afternoon (2:00 PM – 5:00 PM)</option>
                    <option>Evening (5:00 PM – 7:30 PM)</option>
                    <option>Immediate Callback</option>
                  </select>
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2 bg-zinc-950 py-2.5 text-xs font-medium uppercase tracking-wider text-white hover:bg-zinc-800 disabled:bg-zinc-300 transition-colors"
                >
                  <PhoneCall className="h-3.5 w-3.5" />
                  {submitting ? 'Scheduling...' : 'Request Callback'}
                </button>
              </form>
            )}

            {/* Option 3: WhatsApp Direct Prefilled Integration */}
            <a
              href={buildWhatsAppUrl({
                projectName: project.name,
                plotCodes: selectedPlots.map((p) => `${p.display_code} (${p.area_decimal} Dec)`),
                customerName,
                customerPhone: phone,
                message: message || 'Please share pricing and site visit availability.',
              })}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center gap-2 border border-zinc-950 bg-white py-2.5 text-xs font-medium uppercase tracking-wider text-zinc-950 hover:bg-zinc-100 transition-colors"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              WhatsApp Enquiry {selectedPlots.length > 0 ? `(${selectedPlots.length} Plots)` : ''}
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
