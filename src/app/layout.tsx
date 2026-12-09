import type { Metadata } from 'next';
import { withBasePath } from '@/lib/utils';
import './globals.css';

export const metadata: Metadata = {
  title: 'Kangroos Estate | Interactive Plot Booking & Land Development — Kharagpur',
  description:
    'Explore master-planned residential plots in Kharagpur. Inspect live plot availability on the 1:1200 CAD layout, compare dimensions, and request a booking or site visit with Kangroos Estate Pvt Ltd.',
  icons: {
    icon: withBasePath('/images/logo/favicon.svg'),
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-white text-zinc-950 selection:bg-zinc-950 selection:text-white">
        {children}
      </body>
    </html>
  );
}
