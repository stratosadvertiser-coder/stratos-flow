'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card } from '@/components/ui/card';
import { Select } from '@/components/ui/input';
import { cn, relativeTime } from '@/lib/utils';
import { ROLE_LABEL } from '@/lib/auth-helpers';

type User = {
  id: string;
  name: string | null;
  email: string;
  role: 'user' | 'admin' | 'super_admin';
  isActive: boolean;
  createdAt: string | Date;
  _count: { createdTickets: number };
};

type SortKey = 'name' | 'email' | 'role' | 'active' | 'tickets' | 'created';

export function UsersManager({ users, currentUserId, canManage }: { users: User[]; currentUserId: string; canManage: boolean }) {
  const router = useRouter();
  const [sortKey, setSortKey] = useState<SortKey>('created');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  async function updateUser(id: string, patch: any) {
    const res = await fetch(`/api/users/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch)
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      alert(data.error ?? 'Update failed.');
      return;
    }
    router.refresh();
  }

  function toggleSort(k: SortKey) {
    if (k === sortKey) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(k); setSortDir('asc'); }
  }

  const sorted = useMemo(() => {
    const arr = [...users];
    arr.sort((a, b) => {
      let cmp = 0;
      switch (sortKey) {
        case 'name':    cmp = (a.name ?? '').localeCompare(b.name ?? ''); break;
        case 'email':   cmp = a.email.localeCompare(b.email); break;
        case 'role':    cmp = a.role.localeCompare(b.role); break;
        case 'active':  cmp = Number(b.isActive) - Number(a.isActive); break;
        case 'tickets': cmp = a._count.createdTickets - b._count.createdTickets; break;
        case 'created': cmp = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(); break;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return arr;
  }, [users, sortKey, sortDir]);

  const cols: { key: SortKey; label: string }[] = [
    { key: 'name',    label: 'Name' },
    { key: 'email',   label: 'Email' },
    { key: 'role',    label: 'Role' },
    { key: 'active',  label: 'Status' },
    { key: 'tickets', label: 'Tickets' },
    { key: 'created', label: 'Joined' }
  ];

  return (
    <Card>
      <div className="overflow-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-500 text-xs">
            <tr>
              {cols.map(c => {
                const active = c.key === sortKey;
                return (
                  <th key={c.key} className="text-left font-medium px-4 py-2.5 select-none">
                    <button
                      type="button"
                      onClick={() => toggleSort(c.key)}
                      className={cn('inline-flex items-center gap-1 hover:text-slate-800', active && 'text-slate-800')}
                    >
                      {c.label}
                      <span className={cn('text-[10px]', active ? 'opacity-100' : 'opacity-30')}>
                        {active ? (sortDir === 'asc' ? '▲' : '▼') : '▲▼'}
                      </span>
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {sorted.map(u => {
              const isSelf = u.id === currentUserId;
              return (
                <tr key={u.id} className="border-t hover:bg-slate-50/60">
                  <td className="px-4 py-2.5">
                    <div className="font-medium text-slate-800">{u.name ?? '—'}</div>
                    {isSelf && <div className="text-[10px] text-brand-600 font-medium">YOU</div>}
                  </td>
                  <td className="px-4 py-2.5 text-slate-600">{u.email}</td>
                  <td className="px-4 py-2.5">
                    {canManage ? (
                      <Select
                        className="h-8 w-40"
                        value={u.role}
                        onChange={e => updateUser(u.id, { role: e.target.value })}
                      >
                        <option value="user">User</option>
                        <option value="admin">Admin</option>
                        <option value="super_admin">Super Admin</option>
                      </Select>
                    ) : (
                      <span className="text-slate-700">{ROLE_LABEL[u.role] ?? u.role}</span>
                    )}
                  </td>
                  <td className="px-4 py-2.5">
                    {canManage ? (
                      <label className="flex items-center gap-1.5 text-xs">
                        <input
                          type="checkbox"
                          checked={u.isActive}
                          disabled={isSelf}
                          onChange={e => updateUser(u.id, { isActive: e.target.checked })}
                        />
                        {u.isActive ? 'Active' : 'Disabled'}
                      </label>
                    ) : (
                      <span className={cn('text-xs', u.isActive ? 'text-emerald-700' : 'text-slate-400')}>
                        {u.isActive ? 'Active' : 'Disabled'}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-slate-700">{u._count.createdTickets}</td>
                  <td className="px-4 py-2.5 text-xs text-slate-500">{relativeTime(u.createdAt)}</td>
                </tr>
              );
            })}
            {sorted.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-10 text-center text-slate-400 text-sm">No users.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
