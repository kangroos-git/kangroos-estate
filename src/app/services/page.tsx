import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { FloatingQuickContact } from '@/components/FloatingQuickContact';
import { EnquiryForm } from '@/components/EnquiryForm';
import { withBasePath } from '@/lib/utils';

const SERVICES = [
  {
    code: '01',
    title: 'Plots Buying & Selling',
    summary:
      'Support for residential plot buying and selling across Changuail, Digra, and Kharagpur.',
    points: [
      'Visual plot-by-plot inspection on the 1:1200 layout & site visits',
      'Clear area reference in decimals and sq.ft',
      'Direct coordination with Kangroos Estate Pvt Ltd',
    ],
  },
  {
    code: '02',
    title: 'House Construction Support',
    summary:
      'Guidance covering residential planning, estimation, design coordination, execution, and finishing.',
    points: [
      'Preliminary budget and material estimation',
      'Construction coordination for residential plot buyers',
      'Execution and finishing oversight',
    ],
  },
  {
    code: '03',
    title: 'MKDA Documentation & Conversion',
    summary:
      'Process guidance and paperwork coordination for land documentation and conversion steps.',
    points: [
      'Document checklist review and readiness',
      'Application coordination and status follow-up',
      'Disclaimer: Kangroos Estate does not claim government authority status and does not guarantee approval or conversion.',
    ],
  },
  {
    code: '04',
    title: 'Underground Drainage & Electric Lines',
    summary:
      'Civil and utility infrastructure planned alongside 30-ft and 20-ft concrete internal road corridors.',
    points: [
      '3-ft and 2-ft drain lines along concrete carriageways',
      'Underground electric distribution corridors',
      'Clean streetscape layout without overhead poles',
    ],
  },
  {
    code: '05',
    title: 'Elevations, Estimates & Design',
    summary:
      'Architectural planning, home elevations, and cost estimates aligned to your plot dimensions.',
    points: [
      'Floor planning matched to 4–6.2 Decimal residential parcels',
      'Architectural facade elevation studies',
      'Structured cost and timeline estimates',
    ],
  },
];

export default function ServicesPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-zinc-950">
      <Navbar />

      <section className="border-b border-zinc-200 bg-zinc-50 py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid gap-8 lg:grid-cols-12 items-center">
          <div className="lg:col-span-7 space-y-3">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-500">
              Kharagpur Property Services
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl text-zinc-950">
              From plot acquisition to documentation and house design.
            </h1>
            <p className="max-w-2xl text-sm text-zinc-600 leading-relaxed">
              Kangroos Estate Pvt Ltd supports property owners at every stage — selecting a plot,
              preparing MKDA documentation, planning underground utilities, and designing or
              building a home.
            </p>
          </div>
          <div className="lg:col-span-5">
            <img
              src={withBasePath('/images/elevation-study.svg')}
              alt="Architectural Elevation Study"
              className="w-full h-auto border border-zinc-950 bg-white"
            />
          </div>
        </div>
      </section>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-14 sm:px-6 lg:px-8 space-y-16">
        <div className="divide-y divide-zinc-200 border-t border-b border-zinc-200">
          {SERVICES.map((srv) => (
            <div
              key={srv.code}
              className="py-8 grid gap-6 lg:grid-cols-12 lg:items-start"
            >
              <div className="lg:col-span-1 font-mono text-xs text-zinc-400 pt-1">
                {srv.code}
              </div>
              <div className="lg:col-span-4 space-y-2">
                <h2 className="font-serif text-3xl text-zinc-950">{srv.title}</h2>
                <p className="text-xs leading-relaxed text-zinc-600">{srv.summary}</p>
              </div>
              <ul className="lg:col-span-5 space-y-1.5 text-xs text-zinc-700">
                {srv.points.map((pt) => (
                  <li key={pt}>• {pt}</li>
                ))}
              </ul>
              <div className="lg:col-span-2 lg:text-right">
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-1 font-mono text-xs uppercase tracking-wider text-zinc-950 underline underline-offset-4"
                >
                  Enquire
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>

        <section className="border border-zinc-950 bg-zinc-50 p-4 sm:p-10 grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-3">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-500">
              Service Enquiry
            </p>
            <h2 className="font-serif text-3xl text-zinc-950">
              Tell us what you need for your plot or home.
            </h2>
            <p className="text-sm text-zinc-600">
              Every service enquiry is stored directly in our CRM so our engineering and
              documentation desk can follow up with clear next steps.
            </p>
          </div>
          <div className="lg:col-span-7 bg-white border border-zinc-200 p-4 sm:p-6">
            <EnquiryForm defaultSubject="MKDA Documentation & Conversion" />
          </div>
        </section>
      </main>

      <Footer />
      <FloatingQuickContact />
    </div>
  );
}
