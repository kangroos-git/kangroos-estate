import React, { Suspense } from 'react';
import { ProjectDetailClient } from '@/components/ProjectDetailClient';

export default function ProjectDynamicViewPage() {
  return (
    <Suspense fallback={<div className="p-10 font-mono text-xs">Loading project...</div>}>
      <ProjectDetailClient />
    </Suspense>
  );
}
