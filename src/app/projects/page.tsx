import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { FloatingQuickContact } from '@/components/FloatingQuickContact';
import { ProjectsBrowser } from '@/components/ProjectsBrowser';
import { buildFlagshipCadPlots, SEED_PROJECTS } from '@/data/cad-layout';
import type { ProjectWithStats } from '@/types/domain';

function buildStaticProjects(): ProjectWithStats[] {
  const plots = buildFlagshipCadPlots();
  return SEED_PROJECTS.filter((p) => p.status === 'published').map((proj) => {
    const pPlots = plots.filter((pl) => pl.project_id === proj.id);
    return {
      ...proj,
      total_plots: pPlots.length,
      available_plots: pPlots.filter((p) => p.status === 'available').length,
      sold_plots: pPlots.filter((p) => p.status === 'sold').length,
      reserved_plots: pPlots.filter((p) => p.status === 'reserved').length,
      blocked_plots: pPlots.filter((p) => p.status === 'blocked').length,
    };
  });
}

export default function ProjectsPage() {
  const projects = buildStaticProjects();

  return (
    <div className="flex min-h-screen flex-col bg-white text-zinc-950">
      <Navbar />

      <section className="border-b border-zinc-200 bg-zinc-50 py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-3">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-500">
            Land Developments // Kharagpur
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl text-zinc-950">
            Residential Plot Projects
          </h1>
          <p className="max-w-2xl text-sm text-zinc-600">
            Browse active land developments, compare total plot inventory and availability, and
            open any project&apos;s interactive CAD layout to select plots visually.
          </p>
        </div>
      </section>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <ProjectsBrowser projects={projects} />
      </main>

      <Footer />
      <FloatingQuickContact />
    </div>
  );
}
