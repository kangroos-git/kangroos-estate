'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, MapPin, Search, Layers } from 'lucide-react';
import { browserRepo } from '@/lib/db/browser-repo';
import { getProjectHref, withBasePath } from '@/lib/utils';
import type { ProjectWithStats } from '@/types/domain';

export function ProjectsBrowser({ projects: initialProjects }: { projects: ProjectWithStats[] }) {
  const [projects, setProjects] = useState<ProjectWithStats[]>(initialProjects);
  const [query, setQuery] = useState('');
  const [locationFilter, setLocationFilter] = useState('ALL');
  const [availabilityOnly, setAvailabilityOnly] = useState(false);

  useEffect(() => {
    let active = true;
    browserRepo
      .listProjects(false)
      .then((live) => {
        if (active && live.length > 0) setProjects(live);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const locations = useMemo(() => {
    const locs = Array.from(
      new Set(projects.map((p) => p.location.split(',')[0].trim()))
    );
    return locs;
  }, [projects]);

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    return projects.filter((p) => {
      if (availabilityOnly && p.available_plots <= 0) return false;
      if (
        locationFilter !== 'ALL' &&
        !p.location.toLowerCase().includes(locationFilter.toLowerCase())
      ) {
        return false;
      }
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.location.toLowerCase().includes(q) &&
        !p.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [projects, query, locationFilter, availabilityOnly]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 border border-zinc-200 bg-zinc-50 p-3 sm:p-4">
        <div className="relative w-full sm:flex-1 sm:min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search projects by name or Kharagpur corridor..."
            className="w-full border border-zinc-300 bg-white py-2 pl-9 pr-3 text-sm text-zinc-950 focus:border-zinc-950 focus:outline-none"
          />
        </div>
        <select
          value={locationFilter}
          onChange={(e) => setLocationFilter(e.target.value)}
          aria-label="Filter by location"
          className="w-full sm:w-auto border border-zinc-300 bg-white px-3 py-2.5 sm:py-2 text-sm sm:text-xs font-mono uppercase text-zinc-900 focus:border-zinc-950 focus:outline-none"
        >
          <option value="ALL">All Locations</option>
          {locations.map((loc) => (
            <option key={loc} value={loc}>
              {loc}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => setAvailabilityOnly((v) => !v)}
          className={`w-full sm:w-auto border px-4 py-2.5 sm:py-2 text-xs font-mono uppercase tracking-wider transition-colors ${
            availabilityOnly
              ? 'border-zinc-950 bg-zinc-950 text-white'
              : 'border-zinc-300 bg-white text-zinc-700 hover:border-zinc-950'
          }`}
        >
          Available Plots Only
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="border border-zinc-200 p-12 text-center">
          <p className="font-serif text-2xl text-zinc-900">No matching projects found.</p>
          <p className="mt-2 text-sm text-zinc-500">
            Adjust your search or clear location filters to inspect all developments.
          </p>
        </div>
      ) : (
        <div className="grid gap-8 lg:grid-cols-2">
          {filtered.map((project) => (
            <article
              key={project.id}
              className="group flex flex-col border border-zinc-950 bg-white transition-shadow hover:shadow-[8px_8px_0_0_#09090b]"
            >
              <div className="relative h-52 sm:h-64 overflow-hidden border-b border-zinc-950 bg-zinc-950">
                <img
                  src={withBasePath(project.cover_image_url || '/images/cad-blueprint-hero.svg')}
                  alt={project.name}
                  className="h-full w-full object-cover opacity-90 transition-transform duration-500 group-hover:scale-[1.02]"
                />
                <div className="absolute left-3 top-3 sm:left-4 sm:top-4 flex items-center gap-2">
                  <span className="bg-white px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-zinc-950">
                    {project.is_demo ? 'DEMO PHASE' : 'FLAGSHIP MASTER PLAN'}
                  </span>
                </div>
                <div className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 bg-zinc-950/90 border border-white/20 px-2.5 sm:px-3 py-1 sm:py-1.5 font-mono text-[11px] sm:text-xs text-white">
                  {project.available_plots} / {project.total_plots} Plots Available
                </div>
              </div>

              <div className="flex flex-1 flex-col p-4 sm:p-6 space-y-5">
                <div>
                  <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                    <MapPin className="h-3.5 w-3.5 text-zinc-950" />
                    {project.location}
                  </div>
                  <h2 className="mt-2 font-serif text-3xl text-zinc-950">{project.name}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                    {project.description}
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 border-y border-zinc-200 py-4 text-xs">
                  <div>
                    <span className="block font-mono text-[10px] uppercase text-zinc-400">
                      Total Plots
                    </span>
                    <span className="font-mono text-base font-semibold text-zinc-950">
                      {project.total_plots}
                    </span>
                  </div>
                  <div>
                    <span className="block font-mono text-[10px] uppercase text-zinc-400">
                      Available
                    </span>
                    <span className="font-mono text-base font-semibold text-emerald-700">
                      {project.available_plots}
                    </span>
                  </div>
                  <div>
                    <span className="block font-mono text-[10px] uppercase text-zinc-400">
                      Sold
                    </span>
                    <span className="font-mono text-base font-semibold text-zinc-700">
                      {project.sold_plots}
                    </span>
                  </div>
                  <div>
                    <span className="block font-mono text-[10px] uppercase text-zinc-400">
                      Indicative Range
                    </span>
                    <span className="font-mono text-xs font-semibold text-zinc-950">
                      {project.price_range_label}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {project.amenities.slice(0, 4).map((am) => (
                    <span
                      key={am}
                      className="border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-[11px] text-zinc-700"
                    >
                      {am}
                    </span>
                  ))}
                </div>

                <div className="mt-auto pt-2 flex flex-col sm:flex-row gap-3">
                  <Link
                    href={getProjectHref(project.slug, 'layout')}
                    className="inline-flex flex-1 items-center justify-center gap-2 bg-zinc-950 px-5 py-3 text-xs font-medium uppercase tracking-wider text-white hover:bg-zinc-800 transition-colors"
                  >
                    <Layers className="h-3.5 w-3.5" />
                    View Plot Layout
                  </Link>
                  <Link
                    href={getProjectHref(project.slug)}
                    className="inline-flex items-center justify-center gap-1.5 border border-zinc-950 px-4 py-3 text-xs font-medium uppercase tracking-wider text-zinc-950 hover:bg-zinc-100 transition-colors"
                  >
                    Details
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
