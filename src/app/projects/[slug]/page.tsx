import React, { Suspense } from 'react';
import { ProjectDetailClient } from '@/components/ProjectDetailClient';
import { SEED_PROJECTS } from '@/data/cad-layout';

export const dynamicParams = false;

export function generateStaticParams() {
  return SEED_PROJECTS.map((p) => ({ slug: p.slug }));
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return (
    <Suspense fallback={<div className="p-10 font-mono text-xs">Loading layout...</div>}>
      <ProjectDetailClient slug={slug} />
    </Suspense>
  );
}
