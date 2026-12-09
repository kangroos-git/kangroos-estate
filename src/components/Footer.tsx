import Link from 'next/link';
import { BrandMark } from '@/components/Navbar';
import { Phone, Mail, MapPin, ArrowUpRight } from 'lucide-react';
import { buildWhatsAppUrl } from '@/lib/utils';

export function Footer() {
  return (
    <footer className="mt-auto border-t border-zinc-900 bg-zinc-950 text-white">
      <div className="mx-auto max-w-7xl px-4 pt-12 pb-20 sm:px-6 sm:py-14 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5 space-y-4">
            <BrandMark inverted />
            <p className="max-w-md text-sm leading-relaxed text-zinc-400">
              Property, planning, and place-making support for people looking to buy, sell,
              build, or shape their next address in Kharagpur.
            </p>
            <div className="space-y-2 pt-2 text-xs text-zinc-400 font-mono">
              <div className="flex items-start gap-2">
                <MapPin className="h-4 w-4 shrink-0 text-white mt-0.5" />
                <span>Near Changuail, Digra, Kharagpur, West Bengal 721301, India</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 shrink-0 text-white" />
                <a href="tel:+918670290777" className="hover:text-white transition-colors">
                  +91 86702 90777
                </a>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 shrink-0 text-white" />
                <a
                  href="mailto:enquiry@kangroosestate.com"
                  className="hover:text-white transition-colors"
                >
                  enquiry@kangroosestate.com
                </a>
              </div>
            </div>
          </div>

          <div className="md:col-span-4 space-y-3">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-500">
              Explore &amp; Services
            </p>
            <ul className="space-y-2 text-sm text-zinc-300">
              <li>
                <Link href="/projects/kangroos-estate-flagship" className="hover:text-white">
                  Interactive Plot Map (1:1200)
                </Link>
              </li>
              <li>
                <Link href="/projects" className="hover:text-white">
                  Projects Directory
                </Link>
              </li>
              <li>
                <Link href="/services" className="hover:text-white">
                  Plots, Construction &amp; MKDA Support
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-white">
                  Contact &amp; Site Visit
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-500">
              Account &amp; Desk
            </p>
            <ul className="space-y-2 text-sm text-zinc-300">
              <li>
                <Link href="/dashboard" className="hover:text-white">
                  Customer Dashboard
                </Link>
              </li>
              <li>
                <Link href="/register" className="hover:text-white">
                  Register Account
                </Link>
              </li>
              <li>
                <Link href="/admin/login" className="hover:text-white">
                  Admin Login
                </Link>
              </li>
              <li>
                <a
                  href={buildWhatsAppUrl({})}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:text-white"
                >
                  WhatsApp Desk
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 border-t border-zinc-800 pt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between text-xs text-zinc-500">
          <p>© 2026 Kangroos Estate Pvt Ltd. All rights reserved.</p>
          <p className="max-w-xl">
            Disclaimer: Indicative plot pricing, demonstration phases, and distances are subject to
            on-site verification and formal documentation. Submitting an online plot selection
            request does not constitute legal allotment until confirmed by Kangroos Estate Pvt Ltd.
          </p>
        </div>
      </div>
    </footer>
  );
}
