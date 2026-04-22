'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { cn, relativeTime } from '@/lib/utils';
import { StatusChip, PriorityChip } from '@/components/ui/status-chip';

export type TicketRow = {
  id: string;
  ticketNumber: string;
  subject: string;
  priority: string;          // low | normal | high | urgent
  createdAt: string | Date;
  updatedAt: string | Date;
  workflow: { name: string };
  currentStatus: { name: string; color: string; category: string };
  assignee?: { name: string } | null;
  creator?: { name?: string | null; email?: string | null } | null;
};

export type ColKey = 'ticketNumber' | 'subject' | 'workflow' | 'status' | 'priority' | 'assignee' | 'creator' | 'createdAt';

type SortDir = 'asc' | 'desc';
type ColumnDef = { key: ColKey; label: string; show?: boolean };

const PRIORITY_RANK: Record<string, number> = { urgent: 3, high: 2, normal: 1, low: 0 };

function compareByKey(a: TicketRow, b: TicketRow, key: ColKey): number {
  switch (key) {
    case 'ticketNumber': return a.ticketNumber.localeCompare(b.ticketNumber);
    case 'subject':      return a.subject.localeCompare(b.subject);
    case 'workflow':     return a.workflow.name.localeCompare(b.workflow.name);
    case 'status':       return a.currentStatus.name.localeCompare(b.currentStatus.name);
    case 'priority':     return (PRIORITY_RANK[a.priority] ?? 0) - (PRIORITY_RANK[b.priority] ?? 0);
    case 'assignee':     return (a.assignee?.name ?? '').localeCompare(b.assignee?.name ?? '');
    case 'creator':      return (a.creator?.name ?? a.creator?.email ?? '').localeCompare(b.creator?.name ?? b.creator?.email ?? '');
    case 'createdAt':    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
  }
}

export function SortableTicketTable({
  tickets,
  columns,
  emptyText = 'No tickets here.',
  defaultSort = 'createdAt',
  defaultDir = 'desc'
}: {
  tickets: TicketRow[];
  columns?: ColumnDef[];
  emptyText?: string;
  defaultSort?: ColKey;
  defaultDir?: SortDir;
}) {
  const cols: ColumnDef[] = columns ?? [
    { key: 'ticketNumber', label: 'Ticket' },
    { key: 'subject',      label: 'Subject' },
    { key: 'workflow',     label: 'Workflow' },
    { key: 'status',       label: 'Status' },
    { key: 'priority',     label: 'Priority' },
    { key: 'assignee',     label: 'Assignee' },
    { key: 'createdAt',    label: 'Created' }
  ];

  const [sortKey, setSortKey] = useState<ColKey>(defaultSort);
  const [sortDir, setSortDir] = useState<SortDir>(defaultDir);

  function toggleSort(k: ColKey) {
    if (k === sortKey) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(k); setSortDir('asc'); }
  }

  const sorted = useMemo(() => {
    const arr = [...tickets];
    arr.sort((a, b) => {
      const cmp = compareByKey(a, b, sortKey);
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return arr;
  }, [tickets, sortKey, sortDir]);

  return (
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
                    <span className={cn('text-[10px] transition-opacity', active ? 'opacity-100' : 'opacity-30')}>
                      {active ? (sortDir === 'asc' ? '▲' : '▼') : '▲▼'}
                    </span>
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {sorted.length === 0 && (
            <tr><td colSpan={cols.length} className="px-4 py-10 text-center text-slate-400 text-sm">{emptyText}</td></tr>
          )}
          {sorted.map(t => (
            <tr key={t.id} className="border-t hover:bg-slate-50/60">
              {cols.map(c => (
                <td key={c.key} className="px-4 py-2.5 align-top">
                  {renderCell(t, c.key)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function renderCell(t: TicketRow, key: ColKey) {
  switch (key) {
    case 'ticketNumber':
      return <Link href={`/tickets/${t.id}`} className="font-mono text-[11px] text-slate-500 hover:text-brand-600">{t.ticketNumber}</Link>;
    case 'subject':
      return <Link href={`/tickets/${t.id}`} className="font-medium hover:text-brand-600">{t.subject}</Link>;
    case 'workflow':
      return <span className="text-slate-600">{t.workflow.name}</span>;
    case 'status':
      return <StatusChip name={t.currentStatus.name} color={t.currentStatus.color} />;
    case 'priority':
      return <PriorityChip priority={t.priority} />;
    case 'assignee':
      return t.assignee?.name ?? <span className="text-slate-400">—</span>;
    case 'creator':
      return t.creator?.name ?? t.creator?.email ?? <span className="text-slate-400">—</span>;
    case 'createdAt':
      return <span className="text-xs text-slate-500">{relativeTime(t.createdAt)}</span>;
  }
}
