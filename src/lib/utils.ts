import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getBasePath(): string {
  const raw = process.env.NEXT_PUBLIC_BASE_PATH || '';
  if (!raw) return '';
  return raw.startsWith('/') ? raw.replace(/\/+$/, '') : `/${raw.replace(/\/+$/, '')}`;
}

export function withBasePath(path: string): string {
  if (!path) return path;
  if (/^(https?:)?\/\//i.test(path) || path.startsWith('data:')) return path;
  const base = getBasePath();
  const normalized = path.startsWith('/') ? path : `/${path}`;
  if (!base || normalized.startsWith(`${base}/`) || normalized === base) {
    return normalized;
  }
  return `${base}${normalized}`;
}

export const STATIC_PROJECT_SLUGS = new Set(['kangroos-estate-flagship']);

export function getProjectHref(slug: string, hash = ''): string {
  const suffix = hash ? (hash.startsWith('#') ? hash : `#${hash}`) : '';
  if (STATIC_PROJECT_SLUGS.has(slug)) {
    return `/projects/${slug}${suffix}`;
  }
  return `/projects/view?slug=${encodeURIComponent(slug)}${suffix}`;
}

export function formatINR(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return 'Price on Request';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatArea(sqft: number, decimal: number): string {
  return `${decimal.toFixed(2)} Dec (${Math.round(sqft).toLocaleString('en-IN')} sq.ft)`;
}

export function buildWhatsAppUrl(params: {
  phone?: string;
  customerName?: string;
  customerPhone?: string;
  projectName?: string;
  plotCodes?: string[];
  message?: string;
}): string {
  const targetPhone = (params.phone || process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '918670290777').replace(/[^0-9]/g, '');
  const lines = [
    'Hello Kangroos Estate Team,',
    params.projectName ? `Project: ${params.projectName}` : null,
    params.plotCodes && params.plotCodes.length > 0
      ? `Selected Plots: ${params.plotCodes.join(', ')}`
      : null,
    params.customerName ? `Name: ${params.customerName}` : null,
    params.customerPhone ? `Contact: ${params.customerPhone}` : null,
    params.message ? `Note: ${params.message}` : 'I would like to know more about availability, pricing, and a site visit.',
  ].filter(Boolean);

  return `https://wa.me/${targetPhone}?text=${encodeURIComponent(lines.join('\n'))}`;
}
