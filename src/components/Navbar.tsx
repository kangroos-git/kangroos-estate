'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Menu, X, ArrowUpRight, User, Shield, LogOut } from 'lucide-react';
import { browserRepo } from '@/lib/db/browser-repo';
import { withBasePath } from '@/lib/utils';
import type { Profile } from '@/types/domain';

export function BrandMark({ inverted = false }: { inverted?: boolean }) {
  return (
    <span className="inline-flex items-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={withBasePath(inverted ? '/images/logo/logo-dark.svg' : '/images/logo/logo.svg')}
        alt="Kangroos Estate"
        width={180}
        height={45}
        className="h-8 sm:h-10 w-auto grayscale contrast-125"
      />
    </span>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<Profile | null>(null);

  useEffect(() => {
    let active = true;
    browserRepo
      .getCurrentUser()
      .then((u) => {
        if (active) setUser(u);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [pathname]);

  async function handleLogout() {
    await browserRepo.logoutUser();
    setUser(null);
    router.push('/');
    router.refresh();
  }

  const navLinks = [
    { href: '/', label: 'Home' },
    { href: '/projects', label: 'Projects' },
    { href: '/projects/kangroos-estate-flagship', label: 'Plot Map' },
    { href: '/services', label: 'Services' },
    { href: '/contact', label: 'Contact' },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link href="/" aria-label="Kangroos Estate Home" className="shrink-0">
          <BrandMark />
        </Link>

        <nav className="hidden items-center gap-6 xl:gap-7 lg:flex">
          {navLinks.map((item) => {
            const active =
              item.href === '/'
                ? pathname === '/'
                : pathname === item.href ||
                  (item.href === '/projects' && pathname.startsWith('/projects') && !pathname.includes('flagship'));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`text-xs font-medium tracking-[0.12em] uppercase transition-colors whitespace-nowrap ${
                  active ? 'text-zinc-950 underline underline-offset-8' : 'text-zinc-500 hover:text-zinc-950'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-3 lg:flex shrink-0">
          {user ? (
            <>
              {user.role === 'admin' || user.role === 'staff' ? (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1.5 border border-zinc-950 px-3 py-1.5 text-xs font-medium uppercase tracking-wider text-zinc-950 hover:bg-zinc-950 hover:text-white transition-colors"
                >
                  <Shield className="h-3.5 w-3.5" />
                  Admin Panel
                </Link>
              ) : (
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-1.5 border border-zinc-300 px-3 py-1.5 text-xs font-medium uppercase tracking-wider text-zinc-950 hover:border-zinc-950 transition-colors"
                >
                  <User className="h-3.5 w-3.5" />
                  My Account
                </Link>
              )}
              <button
                type="button"
                onClick={handleLogout}
                title="Sign out"
                className="inline-flex items-center justify-center border border-zinc-200 p-1.5 text-zinc-500 hover:border-zinc-950 hover:text-zinc-950 transition-colors"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="text-xs font-medium uppercase tracking-wider text-zinc-600 hover:text-zinc-950 px-2 py-1.5"
              >
                Sign In
              </Link>
            </>
          )}
          <Link
            href="/projects/kangroos-estate-flagship#layout"
            className="inline-flex items-center gap-1.5 bg-zinc-950 px-4 py-2 text-xs font-medium uppercase tracking-wider text-white hover:bg-zinc-800 transition-colors"
          >
            Select Plot
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <Link
            href="/projects/kangroos-estate-flagship#layout"
            className="hidden sm:inline-flex items-center gap-1 bg-zinc-950 px-3 py-2 text-[11px] font-medium uppercase tracking-wider text-white"
          >
            Plot Map
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="inline-flex items-center justify-center border border-zinc-200 p-2 text-zinc-950"
            aria-label="Toggle Menu"
            aria-expanded={open}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-zinc-200 bg-white px-4 py-5 lg:hidden">
          <div className="flex flex-col gap-3">
            {navLinks.map((item) => {
              const active =
                item.href === '/'
                  ? pathname === '/'
                  : pathname === item.href ||
                    (item.href === '/projects' &&
                      pathname.startsWith('/projects') &&
                      !pathname.includes('flagship'));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={`border-b border-zinc-100 pb-2.5 text-sm font-medium uppercase tracking-wider ${
                    active ? 'text-zinc-950 font-semibold' : 'text-zinc-700'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/projects/kangroos-estate-flagship#layout"
              onClick={() => setOpen(false)}
              className="mt-1 inline-flex items-center justify-center gap-1.5 bg-zinc-950 px-4 py-3 text-xs font-medium uppercase tracking-wider text-white"
            >
              Select Plot Visually
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
            <div className="mt-1 flex flex-wrap gap-2">
              {user ? (
                <>
                  <Link
                    href={user.role === 'admin' || user.role === 'staff' ? '/admin' : '/dashboard'}
                    onClick={() => setOpen(false)}
                    className="flex-1 bg-zinc-950 px-4 py-2.5 text-center text-xs font-medium uppercase tracking-wider text-white"
                  >
                    {user.role === 'admin' || user.role === 'staff' ? 'Admin Panel' : 'My Dashboard'}
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      handleLogout();
                    }}
                    className="border border-zinc-300 px-4 py-2.5 text-xs font-medium uppercase tracking-wider text-zinc-700"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    onClick={() => setOpen(false)}
                    className="flex-1 border border-zinc-950 px-4 py-2.5 text-center text-xs font-medium uppercase tracking-wider text-zinc-950"
                  >
                    Customer Login
                  </Link>
                  <Link
                    href="/admin/login"
                    onClick={() => setOpen(false)}
                    className="border border-zinc-300 px-4 py-2.5 text-center text-xs font-medium uppercase tracking-wider text-zinc-600"
                  >
                    Admin
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
