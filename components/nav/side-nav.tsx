'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut } from 'next-auth/react';
import { cn } from '@/lib/utils';
import { ROLE_LABEL } from '@/lib/auth-helpers';

type User = { id: string; name?: string | null; email?: string | null; role: string };

const USER_LINKS = [
  { href: '/',               label: 'Dashboard',  icon: '◎' },
  { href: '/tickets',        label: 'My Tickets', icon: '☰' },
  { href: '/tickets/new',    label: 'New Ticket', icon: '✎' }
];

const ADMIN_LINKS = [
  { href: '/',               label: 'Dashboard',  icon: '◎' },
  { href: '/tickets',        label: 'All Tickets', icon: '☰' },
  { href: '/tickets/board',  label: 'Board',      icon: '▦' },
  { href: '/tickets/new',    label: 'New Ticket', icon: '✎' },
  { href: '/reports',        label: 'Reports',    icon: '◐' },
  { href: '/admin',          label: 'Admin',      icon: '⚙' }
];

export function SideNav({ user }: { user: User }) {
  const pathname = usePathname();
  const isAdmin = user.role === 'admin' || user.role === 'super_admin';
  const links = isAdmin ? ADMIN_LINKS : USER_LINKS;

  return (
    <aside className="w-64 shrink-0 border-r bg-white flex flex-col">
      <div className="px-5 pt-6 pb-4 border-b">
        <div className="flex items-center gap-2">
          <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-brand-500 to-brand-700 text-white flex items-center justify-center font-bold">S</div>
          <div>
            <div className="text-sm font-semibold leading-none">StratosFlow</div>
            <div className="text-[11px] text-slate-500 mt-1">Internal Ticketing</div>
          </div>
        </div>
      </div>
      <nav className="p-3 flex-1">
        {links.map(l => {
          const active = l.href === '/'
            ? pathname === '/'
            : pathname === l.href || pathname.startsWith(l.href + '/');
          return (
            <Link
              key={l.href}
              href={l.href}
              className={cn(
                'flex items-center gap-3 rounded-md px-3 py-2 text-sm',
                active ? 'bg-brand-50 text-brand-700 font-medium' : 'text-slate-700 hover:bg-slate-100'
              )}
            >
              <span className="w-5 text-center text-slate-400">{l.icon}</span>
              {l.label}
            </Link>
          );
        })}
      </nav>
      <div className="p-3 border-t">
        <div className="flex items-center gap-2 px-2 py-2 rounded-md bg-slate-50">
          <div className="h-8 w-8 rounded-full bg-brand-600 text-white flex items-center justify-center text-xs font-semibold shrink-0">
            {(user.name ?? user.email ?? '?').slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-medium truncate">{user.name ?? user.email}</div>
            <div className="text-[10px] text-slate-500">{ROLE_LABEL[user.role] ?? user.role}</div>
          </div>
          <button
            onClick={() => signOut({ callbackUrl: '/login' })}
            className="text-[11px] text-slate-500 hover:text-red-600"
            title="Sign out"
          >
            ⎋
          </button>
        </div>
      </div>
    </aside>
  );
}
