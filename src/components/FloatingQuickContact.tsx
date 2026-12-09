'use client';

import Link from 'next/link';
import { Phone, MessageCircle, CalendarCheck } from 'lucide-react';
import { buildWhatsAppUrl } from '@/lib/utils';

export function FloatingQuickContact() {
  return (
    <div className="fixed bottom-3 inset-x-3 sm:inset-x-auto sm:bottom-4 sm:right-4 z-40 grid grid-cols-3 sm:flex items-center border border-zinc-950 bg-white shadow-[0_8px_30px_rgba(0,0,0,0.16)]">
      <a
        href="tel:+918670290777"
        className="flex items-center justify-center gap-1.5 border-r border-zinc-200 px-2.5 sm:px-3.5 py-2.5 text-[11px] sm:text-xs font-medium uppercase tracking-wider text-zinc-950 hover:bg-zinc-100 transition-colors"
      >
        <Phone className="h-3.5 w-3.5 shrink-0" />
        <span>Call</span>
      </a>
      <a
        href={buildWhatsAppUrl({ projectName: 'Kangroos Estate Flagship' })}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-center gap-1.5 border-r border-zinc-200 px-2.5 sm:px-3.5 py-2.5 text-[11px] sm:text-xs font-medium uppercase tracking-wider text-zinc-950 hover:bg-zinc-100 transition-colors"
      >
        <MessageCircle className="h-3.5 w-3.5 shrink-0" />
        <span>WhatsApp</span>
      </a>
      <Link
        href="/contact#callback"
        className="flex items-center justify-center gap-1.5 bg-zinc-950 px-2.5 sm:px-3.5 py-2.5 text-[11px] sm:text-xs font-medium uppercase tracking-wider text-white hover:bg-zinc-800 transition-colors"
      >
        <CalendarCheck className="h-3.5 w-3.5 shrink-0" />
        <span>Callback</span>
      </Link>
    </div>
  );
}
