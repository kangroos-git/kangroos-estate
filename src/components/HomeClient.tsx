'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, MapPin, Layers } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { FloatingQuickContact } from '@/components/FloatingQuickContact';
import { EnquiryForm } from '@/components/EnquiryForm';
import {
  browserRepo,
  getSeedFallbackPlots,
  getSeedFallbackProjects,
} from '@/lib/db/browser-repo';
import { formatINR, getProjectHref, withBasePath } from '@/lib/utils';
import type { Plot, ProjectWithStats } from '@/types/domain';

export function HomeClient() {
  const [projects, setProjects] = useState<ProjectWithStats[]>(() => getSeedFallbackProjects());
  const [flagshipPlots, setFlagshipPlots] = useState<Plot[]>(() => getSeedFallbackPlots());

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const liveProjects = await browserRepo.listProjects(false);
        if (!active || liveProjects.length === 0) return;
        setProjects(liveProjects);
        const liveFlagship = liveProjects[0];
        if (liveFlagship) {
          const livePlots = await browserRepo.listPlots(liveFlagship.id);
          if (active && livePlots.length > 0) {
            setFlagshipPlots(livePlots);
          }
        }
      } catch {
        // retain seed fallback if Supabase is unreachable
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const flagship = projects[0];
  const seenBlocks = new Set<string>();
  const sampleSchedule = flagshipPlots
    .filter((p) => {
      if (p.status !== 'available' || seenBlocks.has(p.block_name)) return false;
      seenBlocks.add(p.block_name);
      return true;
    })
    .slice(0, 8);

  return (
    <div className="flex min-h-screen flex-col bg-white text-zinc-950">
      <Navbar />

      {/* HERO: Asymmetric editorial composition */}
      <section className="border-b border-zinc-950 bg-zinc-950 text-white cad-grid-dark">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7 space-y-6">
              <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-zinc-400">
                Near Changuail, Digra · Kharagpur 721301 · Master Plan 1:1200
              </p>

              <h1 className="font-serif text-3xl sm:text-5xl lg:text-[3.4rem] leading-[1.05] tracking-tight">
                Own more than a plot.{' '}
                <span className="italic text-zinc-300">
                  Select your exact parcel directly from the Kharagpur layout.
                </span>
              </h1>

              <p className="max-w-xl text-[15px] leading-relaxed text-zinc-400">
                Kangroos Estate Pvt Ltd pairs plotted residential development with architectural
                transparency. Inspect individual blocks from A to Q, check exact dimensions in
                decimals and sq.ft, and send a booking request or callback for the plots you want.
              </p>

              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  href="/projects/kangroos-estate-flagship#layout"
                  className="inline-flex items-center gap-2 bg-white px-6 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-950 hover:bg-zinc-200 transition-colors"
                >
                  <Layers className="h-4 w-4" />
                  Open Plot Selector
                </Link>
                <Link
                  href="/projects"
                  className="inline-flex items-center gap-2 border border-zinc-600 px-5 py-3 text-xs font-medium uppercase tracking-wider text-white hover:border-white transition-colors"
                >
                  View Projects
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex items-center px-4 py-3 text-xs font-medium uppercase tracking-wider text-zinc-300 hover:text-white underline underline-offset-4"
                >
                  Book a Site Visit
                </Link>
              </div>

              {flagship && (
                <dl className="grid grid-cols-3 gap-3 sm:gap-6 border-t border-zinc-800 pt-6 max-w-lg">
                  <div>
                    <dt className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                      Master Plan Plots
                    </dt>
                    <dd className="mt-1 font-mono text-xl sm:text-2xl font-medium text-white">
                      {flagship.total_plots}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                      Available Now
                    </dt>
                    <dd className="mt-1 font-mono text-xl sm:text-2xl font-medium text-emerald-400">
                      {flagship.available_plots}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                      Internal Roads
                    </dt>
                    <dd className="mt-1 font-mono text-xl sm:text-2xl font-medium text-white">
                      30&apos; &amp; 20&apos;
                    </dd>
                  </div>
                </dl>
              )}
            </div>

            <div className="lg:col-span-5">
              <figure className="border border-zinc-800 bg-zinc-900 p-3">
                <img
                  src={withBasePath('/images/cad-blueprint-hero.svg')}
                  alt="Kangroos Estate 1:1200 CAD Master Plan"
                  className="w-full h-auto border border-zinc-800"
                />
                <figcaption className="mt-2.5 flex flex-wrap items-center justify-between gap-2 px-1 font-mono text-[11px] text-zinc-400">
                  <span>Scale 1:1200 · Blocks A–Q</span>
                  <Link
                    href="/projects/kangroos-estate-flagship#layout"
                    className="text-white underline underline-offset-4 hover:text-zinc-300"
                  >
                    Inspect Live Map →
                  </Link>
                </figcaption>
              </figure>
            </div>
          </div>
        </div>
      </section>

      {/* EDITORIAL COMPANY OVERVIEW */}
      <section className="border-b border-zinc-200 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5 space-y-4">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-500">
                Kangroos Estate Pvt Ltd
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl leading-[1.08]">
                Property decisions deserve more clarity —{' '}
                <span className="italic">not more noise.</span>
              </h2>
              <p className="text-sm leading-relaxed text-zinc-600">
                Based in Kharagpur, West Bengal, Kangroos Estate Pvt Ltd assists buyers,
                families, and homeowners across residential plot transactions, house
                construction planning, MKDA documentation guidance, and site utility work.
              </p>
            </div>

            <div className="lg:col-span-7 divide-y divide-zinc-200 border-t border-b border-zinc-200">
              {[
                {
                  num: '01',
                  title: 'Plot-by-Plot CAD Visibility',
                  body: 'Inspect exact plot boundaries, dimensions in feet and millimetres, area in decimals, and road frontage before visiting the site.',
                },
                {
                  num: '02',
                  title: 'Planned Gated Infrastructure',
                  body: '30-ft central concrete spine road with 3-ft drain lines, 20-ft internal roads, twin 5\'×5\' security check posts, and underground electric and drainage lines.',
                },
                {
                  num: '03',
                  title: 'MKDA Documentation & Conversion Support',
                  body: 'Guided paperwork readiness and coordination for property conversion and documentation steps (Kangroos Estate does not claim government authority status).',
                },
                {
                  num: '04',
                  title: 'House Construction & Architectural Design',
                  body: 'From initial plot reservation through structural estimates, front elevations, and execution support.',
                },
              ].map((row) => (
                <div
                  key={row.num}
                  className="py-5 grid gap-2 sm:grid-cols-12 sm:items-baseline"
                >
                  <span className="font-mono text-xs text-zinc-400 sm:col-span-1">
                    {row.num}
                  </span>
                  <h3 className="text-sm font-semibold text-zinc-950 sm:col-span-4">
                    {row.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-zinc-600 sm:col-span-7">
                    {row.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* FLAGSHIP PROJECT DOSSIER */}
      {flagship && (
        <section className="border-b border-zinc-200 bg-zinc-50 py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-10 lg:grid-cols-12 items-start">
              <div className="lg:col-span-7 space-y-6">
                <div className="space-y-2">
                  <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-500">
                    Flagship Development
                  </p>
                  <h2 className="font-serif text-3xl sm:text-4xl text-zinc-950">{flagship.name}</h2>
                  <p className="flex items-center gap-1.5 font-mono text-xs text-zinc-600">
                    <MapPin className="h-3.5 w-3.5 text-zinc-950" />
                    {flagship.location}
                  </p>
                </div>

                <p className="text-sm leading-relaxed text-zinc-700">
                  {flagship.description}
                </p>

                <div className="border-t border-b border-zinc-300 py-5 grid grid-cols-2 sm:grid-cols-3 gap-y-4 gap-x-6 text-xs">
                  <div>
                    <span className="block font-mono text-[10px] uppercase text-zinc-400">
                      Layout Scale
                    </span>
                    <span className="font-mono font-medium text-zinc-950">1:1200 CAD</span>
                  </div>
                  <div>
                    <span className="block font-mono text-[10px] uppercase text-zinc-400">
                      Residential Blocks
                    </span>
                    <span className="font-mono font-medium text-zinc-950">Blocks A – Q</span>
                  </div>
                  <div>
                    <span className="block font-mono text-[10px] uppercase text-zinc-400">
                      Commercial Zone
                    </span>
                    <span className="font-mono font-medium text-zinc-950">
                      Kangaroo Market 1 &amp; 2
                    </span>
                  </div>
                  <div>
                    <span className="block font-mono text-[10px] uppercase text-zinc-400">
                      Spine Road
                    </span>
                    <span className="font-mono font-medium text-zinc-950">
                      30&apos; Concrete + 3&apos; Drain
                    </span>
                  </div>
                  <div>
                    <span className="block font-mono text-[10px] uppercase text-zinc-400">
                      Plot Pricing
                    </span>
                    <span className="font-mono font-medium text-zinc-950">
                      {flagship.price_range_label}
                    </span>
                  </div>
                  <div>
                    <span className="block font-mono text-[10px] uppercase text-zinc-400">
                      Current Status
                    </span>
                    <span className="font-mono font-medium text-emerald-700">
                      {flagship.available_plots} / {flagship.total_plots} Available
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  <Link
                    href={getProjectHref(flagship.slug, 'layout')}
                    className="inline-flex items-center gap-2 bg-zinc-950 px-5 py-3 text-xs font-medium uppercase tracking-wider text-white hover:bg-zinc-800 transition-colors"
                  >
                    Open Interactive Plot Map
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                  <Link
                    href="/services"
                    className="inline-flex items-center gap-2 border border-zinc-950 bg-white px-5 py-3 text-xs font-medium uppercase tracking-wider text-zinc-950 hover:bg-zinc-100 transition-colors"
                  >
                    Explore Services
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-5 space-y-4">
                <figure className="border border-zinc-950 bg-white">
                  <img
                    src={withBasePath('/images/infrastructure-study.svg')}
                    alt="30-ft concrete road and underground utility cross-section"
                    className="w-full h-auto border-b border-zinc-200"
                  />
                  <figcaption className="p-3 font-mono text-[11px] text-zinc-600">
                    Section Profile: 30&apos; Concrete Carriageway, 3&apos; Drain Line &amp; Underground Electric Corridor
                  </figcaption>
                </figure>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* PLOT SCHEDULE LEDGER */}
      <section className="border-b border-zinc-200 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-500">
                Plot Inventory Schedule
              </p>
              <h2 className="mt-1 font-serif text-3xl sm:text-4xl text-zinc-950">
                Sample Dimensions Across Blocks A–Q
              </h2>
            </div>
            <Link
              href="/projects/kangroos-estate-flagship#layout"
              className="inline-flex items-center gap-1.5 border border-zinc-950 px-4 py-2 text-xs font-mono uppercase tracking-wider text-zinc-950 hover:bg-zinc-950 hover:text-white transition-colors"
            >
              Inspect All {flagship?.total_plots || 0} Plots
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="sm:hidden border border-zinc-950 bg-white divide-y divide-zinc-200">
            {sampleSchedule.map((plot) => (
              <div key={plot.id} className="p-4 space-y-2 font-mono text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-zinc-950">
                    {plot.display_code} · Block {plot.block_name}
                  </span>
                  <Link
                    href="/projects/kangroos-estate-flagship#layout"
                    className="text-zinc-950 underline underline-offset-4"
                  >
                    Select →
                  </Link>
                </div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] text-zinc-600">
                  <span>Dim: {plot.dimensions_ft}</span>
                  <span>Area: {plot.area_decimal} Dec</span>
                  <span>{plot.road_width_ft}&apos; Road · {plot.facing}</span>
                  <span>{formatINR(plot.price_inr)}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden sm:block border border-zinc-950 bg-white overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead className="border-b border-zinc-950 bg-zinc-50 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                <tr>
                  <th className="px-4 py-3">Plot Code</th>
                  <th className="px-4 py-3">Block</th>
                  <th className="px-4 py-3">Dimensions (CAD)</th>
                  <th className="px-4 py-3">Area</th>
                  <th className="px-4 py-3">Road &amp; Facing</th>
                  <th className="px-4 py-3">Pricing</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 font-mono">
                {sampleSchedule.map((plot) => (
                  <tr key={plot.id} className="hover:bg-zinc-50 transition-colors">
                    <td className="px-4 py-3 font-semibold text-zinc-950">
                      {plot.display_code}
                    </td>
                    <td className="px-4 py-3 text-zinc-600">Block {plot.block_name}</td>
                    <td className="px-4 py-3 text-zinc-700">{plot.dimensions_ft}</td>
                    <td className="px-4 py-3 text-zinc-700">
                      {plot.area_decimal} Dec ({Math.round(plot.area_sqft)} sq.ft)
                    </td>
                    <td className="px-4 py-3 text-zinc-600">
                      {plot.road_width_ft}&apos; Road · {plot.facing}
                    </td>
                    <td className="px-4 py-3 text-zinc-700">{formatINR(plot.price_inr)}</td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href="/projects/kangroos-estate-flagship#layout"
                        className="text-zinc-950 underline underline-offset-4 hover:text-zinc-600"
                      >
                        Select →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* HOW BOOKING WORKS + INFRASTRUCTURE LIST */}
      <section className="border-b border-zinc-950 bg-zinc-950 text-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-400">
              Society Facilities &amp; Process
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl">
              From visual selection to on-site verification.
            </h2>
            <ul className="space-y-2.5 border-t border-zinc-800 pt-5 text-xs text-zinc-300">
              <li>• Gated society with twin 5&apos;×5&apos; entrance check posts</li>
              <li>• 30-ft &amp; 20-ft concrete internal roads with drain lines</li>
              <li>• Underground drainage &amp; electric lines</li>
              <li>• Kangaroo Market commercial blocks &amp; future expansion zones</li>
              <li>• Clubhouse, landscape front axis &amp; society temple area</li>
              <li>• 24×7 CCTV security &amp; 24×7 pharmacy availability</li>
            </ul>
          </div>

          <div className="lg:col-span-7 divide-y divide-zinc-800 border-t border-b border-zinc-800">
            {[
              {
                step: '01',
                title: 'Inspect the 1:1200 Master Layout',
                desc: 'Zoom and pan across Blocks A–Q, filter by block or corner parcel, and review dimensions.',
              },
              {
                step: '02',
                title: 'Select Eligible Plots',
                desc: 'Click one or more green Available plots to calculate combined decimal and sq.ft area.',
              },
              {
                step: '03',
                title: 'Submit Request, Callback or WhatsApp',
                desc: 'Send your selected plot numbers directly to our Kharagpur desk for current pricing and availability confirmation.',
              },
              {
                step: '04',
                title: 'Site Visit & Formal Allotment',
                desc: 'Track request updates in your customer account through site visit, documentation review, and final confirmation.',
              },
            ].map((s) => (
              <div key={s.step} className="py-5 grid gap-2 sm:grid-cols-12 sm:items-baseline">
                <span className="font-mono text-xs text-zinc-500 sm:col-span-2">
                  STEP {s.step}
                </span>
                <h3 className="text-sm font-semibold text-white sm:col-span-4">{s.title}</h3>
                <p className="text-xs leading-relaxed text-zinc-400 sm:col-span-6">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* GOOGLE MAPS LOCATION */}
      <section className="border-b border-zinc-200 bg-zinc-50 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-500">
                Site Location &amp; Approximate Proximity
              </p>
              <h2 className="mt-1 font-serif text-3xl sm:text-4xl text-zinc-950">
                Near Changuail, Digra, Kharagpur – 721301
              </h2>
            </div>
            <a
              href="https://maps.google.com/maps?q=22.3203091%2C87.369895&z=17&hl=en"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 border border-zinc-950 bg-white px-4 py-2 text-xs font-mono uppercase tracking-wider text-zinc-950 hover:bg-zinc-950 hover:text-white transition-colors"
            >
              Open in Google Maps
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className="grid gap-8 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-7 border border-zinc-950 bg-white min-h-[260px] sm:min-h-[340px] overflow-hidden">
              <iframe
                title="Kangroos Estate Kharagpur Location Map"
                src="https://maps.google.com/maps?q=22.3203091,87.369895&z=15&output=embed"
                className="h-[280px] sm:h-full sm:min-h-[340px] w-full grayscale contrast-125"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>

            <div className="lg:col-span-5 border border-zinc-950 bg-white p-4 sm:p-6 flex flex-col justify-between space-y-5">
              <div className="space-y-4">
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-400">
                  Approximate Distances from Site
                </p>
                <div className="divide-y divide-zinc-200">
                  {[
                    {
                      place: 'Schools (KV / St Agnes / Sacred Heart / Griffins)',
                      dist: '~5 km',
                      time: 'Approx. 10 mins',
                    },
                    {
                      place: 'Kharagpur Railway Station',
                      dist: '~6 km',
                      time: 'Approx. 15 mins',
                    },
                    {
                      place: 'Railway Main Hospital / Chandmari Hospital',
                      dist: '~6 km',
                      time: 'Approx. 15 mins',
                    },
                    {
                      place: 'IIT Kharagpur / Hijli Station',
                      dist: '~8 km',
                      time: 'Approx. 20 mins',
                    },
                  ].map((stop) => (
                    <div key={stop.place} className="py-3 flex items-start justify-between gap-4">
                      <span className="text-sm font-medium text-zinc-900">{stop.place}</span>
                      <span className="font-mono text-xs text-zinc-600 shrink-0 text-right">
                        <strong className="text-zinc-950 block">{stop.dist}</strong>
                        {stop.time}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <p className="border-t border-zinc-200 pt-3 text-[11px] text-zinc-500">
                Coordinates: 22.3203091, 87.369895 · Approximate road distances based on
                project documentation.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* DIRECT ENQUIRY */}
      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5 space-y-4">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-500">
                Enquiry Desk
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl text-zinc-950">
                Speak with our Kharagpur property team.
              </h2>
              <p className="text-sm text-zinc-600 leading-relaxed">
                Ask about a specific block, schedule an escorted visit to Changuail, Digra, or
                enquire about house construction and MKDA paperwork.
              </p>
              <dl className="border-t border-zinc-200 pt-4 font-mono text-xs space-y-2 text-zinc-700">
                <div>
                  <dt className="inline text-zinc-400">Phone / WhatsApp: </dt>
                  <dd className="inline">+91 86702 90777</dd>
                </div>
                <div>
                  <dt className="inline text-zinc-400">Email: </dt>
                  <dd className="inline">enquiry@kangroosestate.com</dd>
                </div>
                <div>
                  <dt className="inline text-zinc-400">Site: </dt>
                  <dd className="inline">Near Changuail, Digra, Kharagpur 721301</dd>
                </div>
              </dl>
            </div>
            <div className="lg:col-span-7 border border-zinc-950 bg-white p-4 sm:p-8">
              <EnquiryForm defaultSubject="Book a Site Visit" />
            </div>
          </div>
        </div>
      </section>

      <Footer />
      <FloatingQuickContact />
    </div>
  );
}
