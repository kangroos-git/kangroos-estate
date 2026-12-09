'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, MapPin, CheckCircle2, Navigation } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { FloatingQuickContact } from '@/components/FloatingQuickContact';
import { InteractivePlotMap } from '@/components/InteractivePlotMap';
import {
  browserRepo,
  getSeedFallbackLayout,
  getSeedFallbackPlots,
  getSeedFallbackProjects,
} from '@/lib/db/browser-repo';
import { withBasePath } from '@/lib/utils';
import type { Plot, PlotLayout, Profile, ProjectWithStats } from '@/types/domain';

interface Props {
  slug?: string;
}

export function ProjectDetailClient({ slug: propSlug }: Props) {
  const searchParams = useSearchParams();
  const slug = propSlug || searchParams.get('slug') || 'kangroos-estate-flagship';

  const seedMatch = getSeedFallbackProjects().find((p) => p.slug === slug || p.id === slug) || null;
  const [project, setProject] = useState<ProjectWithStats | null>(seedMatch);
  const [plots, setPlots] = useState<Plot[]>(() =>
    seedMatch ? getSeedFallbackPlots().filter((pl) => pl.project_id === seedMatch.id) : []
  );
  const [layout, setLayout] = useState<PlotLayout | null>(() =>
    seedMatch ? getSeedFallbackLayout(seedMatch.id) : null
  );
  const [currentUser, setCurrentUser] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(!seedMatch);
  const [notFoundState, setNotFoundState] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const user = await browserRepo.getCurrentUser();
        if (!active) return;
        setCurrentUser(user);
        const isAdmin = Boolean(user && (user.role === 'admin' || user.role === 'staff'));

        const liveProject = await browserRepo.getProjectBySlugOrId(slug, isAdmin);
        if (!active) return;
        if (!liveProject) {
          setNotFoundState(true);
          setProject(null);
          return;
        }

        const [livePlots, liveLayout] = await Promise.all([
          browserRepo.listPlots(liveProject.id),
          browserRepo.getProjectLayout(liveProject.id),
        ]);
        if (!active) return;
        setProject(liveProject);
        setPlots(livePlots);
        setLayout(liveLayout);
        setNotFoundState(false);
      } catch {
        if (!seedMatch && active) {
          setNotFoundState(true);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [slug, seedMatch]);

  if (loading && !project) {
    return (
      <div className="flex min-h-screen flex-col bg-white text-zinc-950">
        <Navbar />
        <main className="mx-auto flex w-full max-w-7xl flex-1 items-center justify-center px-4 py-20">
          <p className="font-mono text-xs uppercase tracking-widest text-zinc-500">
            Loading CAD Master Plan &amp; Plot Inventory...
          </p>
        </main>
        <Footer />
      </div>
    );
  }

  if (notFoundState || !project) {
    return (
      <div className="flex min-h-screen flex-col bg-white text-zinc-950">
        <Navbar />
        <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col items-center justify-center gap-4 px-4 py-20 text-center">
          <p className="font-mono text-xs uppercase tracking-widest text-zinc-400">404</p>
          <h1 className="font-serif text-4xl text-zinc-950">Project Not Found</h1>
          <p className="text-sm text-zinc-600">
            The requested project could not be located or has not been published yet.
          </p>
          <Link
            href="/projects"
            className="border border-zinc-950 bg-zinc-950 px-5 py-2.5 text-xs font-medium uppercase tracking-wider text-white hover:bg-zinc-800"
          >
            Browse All Projects
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-white text-zinc-950">
      <Navbar />

      <section className="border-b border-zinc-200 bg-zinc-50 py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
          <Link
            href="/projects"
            className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-zinc-500 hover:text-zinc-950"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All Projects
          </Link>

          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-2 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="border border-zinc-950 bg-zinc-950 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-white">
                  {project.is_demo ? 'DEMO PHASE' : 'LIVE MASTER PLAN'}
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-xs text-zinc-600">
                  <MapPin className="h-3.5 w-3.5 text-zinc-950" />
                  {project.location}
                </span>
              </div>
              <h1 className="font-serif text-3xl sm:text-5xl text-zinc-950">
                {project.name}
              </h1>
              <p className="text-sm leading-relaxed text-zinc-600">{project.description}</p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 border border-zinc-300 bg-white p-4 shrink-0">
              <div>
                <span className="block font-mono text-[10px] uppercase text-zinc-400">
                  Total Plots
                </span>
                <span className="font-mono text-xl font-semibold">{project.total_plots}</span>
              </div>
              <div>
                <span className="block font-mono text-[10px] uppercase text-zinc-400">
                  Available
                </span>
                <span className="font-mono text-xl font-semibold text-emerald-700">
                  {project.available_plots}
                </span>
              </div>
              <div>
                <span className="block font-mono text-[10px] uppercase text-zinc-400">
                  Reserved
                </span>
                <span className="font-mono text-xl font-semibold text-amber-700">
                  {project.reserved_plots}
                </span>
              </div>
              <div>
                <span className="block font-mono text-[10px] uppercase text-zinc-400">
                  Sold
                </span>
                <span className="font-mono text-xl font-semibold text-red-700">
                  {project.sold_plots}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8 space-y-14">
        <InteractivePlotMap
          key={`${project.id}-${plots.length}`}
          project={project}
          initialPlots={plots}
          layout={layout}
          currentUser={currentUser}
        />

        <section className="grid gap-6 sm:gap-8 lg:grid-cols-12 pt-4">
          <div className="lg:col-span-6 border border-zinc-200 p-4 sm:p-6 space-y-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-400">
              Amenities &amp; Infrastructure
            </p>
            <h2 className="font-serif text-3xl text-zinc-950">Development Highlights</h2>
            <ul className="space-y-2.5 text-sm text-zinc-700">
              {project.amenities.map((a) => (
                <li key={a} className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-zinc-950" />
                  <span>{a}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-6 border border-zinc-200 p-4 sm:p-6 space-y-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-400">
              Proximity &amp; Transit
            </p>
            <h2 className="font-serif text-3xl text-zinc-950">Nearby Landmarks</h2>
            {project.landmarks.length > 0 ? (
              <div className="divide-y divide-zinc-200">
                {project.landmarks.map((lm) => (
                  <div
                    key={lm.name}
                    className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 py-3 text-sm"
                  >
                    <span className="text-zinc-800">{lm.name}</span>
                    <span className="font-mono text-xs text-zinc-500">
                      {lm.distance} • {lm.drive_time}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-zinc-500">
                Located in Kharagpur growth corridor with direct road access.
              </p>
            )}

            {project.latitude && project.longitude && (
              <div className="pt-3 space-y-3">
                <div className="border border-zinc-950 overflow-hidden h-56">
                  <iframe
                    title={`${project.name} Location Map`}
                    src={`https://maps.google.com/maps?q=${project.latitude},${project.longitude}&z=15&output=embed`}
                    className="h-full w-full grayscale contrast-125"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
                <a
                  href={`https://maps.google.com/maps?q=${project.latitude}%2C${project.longitude}&z=17&hl=en`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full sm:w-auto items-center justify-center gap-2 border border-zinc-950 px-3 sm:px-4 py-2 text-[11px] sm:text-xs font-mono uppercase tracking-wider text-zinc-950 hover:bg-zinc-950 hover:text-white transition-colors text-center"
                >
                  <Navigation className="h-3.5 w-3.5" />
                  Open Pin ({project.latitude}, {project.longitude}) in Google Maps
                </a>
              </div>
            )}
          </div>
        </section>

        {project.images && project.images.length > 0 && (
          <section className="space-y-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-400">
              Architectural Studies &amp; Visuals
            </p>
            <div className="grid gap-6 md:grid-cols-3">
              {project.images.map((img) => (
                <figure key={img.id} className="border border-zinc-200 bg-white">
                  <img
                    src={withBasePath(img.image_url)}
                    alt={img.caption}
                    className="h-48 w-full object-cover border-b border-zinc-200"
                  />
                  <figcaption className="p-3 font-mono text-[11px] text-zinc-600">
                    {img.caption}
                  </figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}
      </main>

      <Footer />
      <FloatingQuickContact />
    </div>
  );
}
