import Link from 'next/link';
import { prisma } from '@/lib/db';
import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/card';
import { relativeTime } from '@/lib/utils';
import { requireUser, isAdmin } from '@/lib/auth-helpers';
import { SortableTicketTable, type TicketRow } from '@/components/ticket/sortable-table';

export const dynamic = 'force-dynamic';

export default async function Dashboard() {
  const user = await requireUser();
  return isAdmin(user)
    ? <AdminDashboard />
    : <UserDashboard userId={user.id} userName={user.name ?? user.email ?? 'you'} />;
}

async function UserDashboard({ userId, userName }: { userId: string; userName: string }) {
  const [myTickets, recentActivity] = await Promise.all([
    prisma.ticket.findMany({
      where: { creatorUserId: userId },
      orderBy: { createdAt: 'desc' },
      include: { workflow: true, currentStatus: true, assignee: true }
    }),
    prisma.ticketActivity.findMany({
      where: { ticket: { creatorUserId: userId } },
      take: 10,
      orderBy: { createdAt: 'desc' },
      include: { ticket: { select: { id: true, ticketNumber: true } } }
    })
  ]);

  const byCat = { open: 0, in_progress: 0, resolved: 0, closed: 0 } as Record<string, number>;
  for (const t of myTickets) byCat[t.currentStatus.category] = (byCat[t.currentStatus.category] ?? 0) + 1;

  const cards = [
    { label: 'My tickets',   value: myTickets.length },
    { label: 'Open',         value: byCat.open ?? 0 },
    { label: 'In progress',  value: byCat.in_progress ?? 0 },
    { label: 'Resolved',     value: byCat.resolved ?? 0 },
    { label: 'Closed',       value: byCat.closed ?? 0 }
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Hi, {userName.split(' ')[0]}</h1>
          <p className="text-sm text-slate-500 mt-1">Track the support tickets you've submitted.</p>
        </div>
        <Link href="/tickets/new" className="inline-flex h-9 items-center rounded-md bg-brand-600 px-4 text-sm font-medium text-white hover:bg-brand-700">
          + New Ticket
        </Link>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {cards.map(c => (
          <div key={c.label} className="rounded-xl border bg-white card-shadow px-4 py-3">
            <div className="text-[11px] uppercase tracking-wide text-slate-500">{c.label}</div>
            <div className="text-2xl font-semibold mt-1">{c.value}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>My tickets</CardTitle></CardHeader>
          <SortableTicketTable
            tickets={myTickets as unknown as TicketRow[]}
            columns={[
              { key: 'ticketNumber', label: 'Ticket' },
              { key: 'subject',      label: 'Subject' },
              { key: 'workflow',     label: 'Type' },
              { key: 'status',       label: 'Status' },
              { key: 'priority',     label: 'Priority' },
              { key: 'createdAt',    label: 'Created' }
            ]}
            emptyText="You haven't filed any tickets yet."
          />
        </Card>

        <Card>
          <CardHeader><CardTitle>Recent updates</CardTitle></CardHeader>
          <CardBody className="space-y-3 max-h-[420px] overflow-auto scroll-thin">
            {recentActivity.length === 0 && <div className="text-sm text-slate-400">No activity yet.</div>}
            {recentActivity.map(a => (
              <div key={a.id} className="flex gap-3 text-sm">
                <div className="h-2 w-2 mt-2 rounded-full bg-brand-500 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-slate-800 truncate">{a.actionLabel}</div>
                  <div className="text-[11px] text-slate-500">
                    <Link href={`/tickets/${a.ticket.id}`} className="hover:text-brand-600 font-mono">{a.ticket.ticketNumber}</Link>
                    <span className="mx-1">·</span>
                    {relativeTime(a.createdAt)}
                  </div>
                </div>
              </div>
            ))}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}

async function AdminDashboard() {
  const allTickets = await prisma.ticket.findMany({
    orderBy: { createdAt: 'desc' },
    include: { workflow: true, currentStatus: true, assignee: true, creator: true }
  });

  const today = new Date(); today.setHours(0, 0, 0, 0);
  const createdToday = allTickets.filter(t => new Date(t.createdAt) >= today).length;

  const todo       = allTickets.filter(t => t.currentStatus.category === 'open');
  const inProgress = allTickets.filter(t => t.currentStatus.category === 'in_progress');
  const done       = allTickets.filter(t => t.currentStatus.category === 'resolved' || t.currentStatus.category === 'closed');

  const adminCols = [
    { key: 'ticketNumber' as const, label: 'Ticket' },
    { key: 'subject'      as const, label: 'Subject' },
    { key: 'workflow'     as const, label: 'Workflow' },
    { key: 'status'       as const, label: 'Status' },
    { key: 'priority'     as const, label: 'Priority' },
    { key: 'assignee'     as const, label: 'Assignee' },
    { key: 'creator'      as const, label: 'Filed by' },
    { key: 'createdAt'    as const, label: 'Created' }
  ];

  const kpis = [
    { label: 'Total tickets', value: allTickets.length },
    { label: 'Created today', value: createdToday },
    { label: 'To do',         value: todo.length },
    { label: 'In progress',   value: inProgress.length },
    { label: 'Done',          value: done.length }
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Admin Dashboard</h1>
          <p className="text-sm text-slate-500 mt-1">Every ticket across the company, grouped by workflow stage. Click any column header to sort.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/tickets/new" className="inline-flex h-9 items-center rounded-md bg-brand-600 px-4 text-sm font-medium text-white hover:bg-brand-700">+ New Ticket</Link>
          <Link href="/tickets/board" className="inline-flex h-9 items-center rounded-md bg-white border px-4 text-sm font-medium text-slate-800 hover:bg-slate-50">Open Board</Link>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {kpis.map(c => (
          <div key={c.label} className="rounded-xl border bg-white card-shadow px-4 py-3">
            <div className="text-[11px] uppercase tracking-wide text-slate-500">{c.label}</div>
            <div className="text-2xl font-semibold mt-1">{c.value}</div>
          </div>
        ))}
      </div>

      <AdminSection title="To Do"       accent="#3b82f6" tickets={todo as unknown as TicketRow[]}       cols={adminCols} emptyText="Nothing waiting in the queue." />
      <AdminSection title="In Progress" accent="#f59e0b" tickets={inProgress as unknown as TicketRow[]} cols={adminCols} emptyText="Nothing currently being worked on." />
      <AdminSection title="Done"        accent="#10b981" tickets={done as unknown as TicketRow[]}       cols={adminCols} emptyText="No completed tickets yet." />
    </div>
  );
}

function AdminSection({
  title, accent, tickets, cols, emptyText
}: {
  title: string;
  accent: string;
  tickets: TicketRow[];
  cols: { key: any; label: string }[];
  emptyText: string;
}) {
  return (
    <Card>
      <CardHeader className="flex items-center gap-2">
        <span className="h-2.5 w-2.5 rounded-full" style={{ background: accent }} />
        <CardTitle>{title}</CardTitle>
        <span className="ml-auto text-[11px] text-slate-500 bg-slate-100 rounded px-1.5 py-0.5">{tickets.length}</span>
      </CardHeader>
      <SortableTicketTable tickets={tickets} columns={cols as any} emptyText={emptyText} />
    </Card>
  );
}
