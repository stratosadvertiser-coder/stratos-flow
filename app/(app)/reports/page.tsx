import { prisma } from '@/lib/db';
import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/card';
import { requireAdmin } from '@/lib/auth-helpers';

export const dynamic = 'force-dynamic';

async function loadReports() {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const weekAgo = new Date(); weekAgo.setDate(weekAgo.getDate() - 7);

  const [totals, createdToday, createdWeek, closedWeek, tickets, workflows, staff] = await Promise.all([
    prisma.ticket.count(),
    prisma.ticket.count({ where: { createdAt: { gte: today } } }),
    prisma.ticket.count({ where: { createdAt: { gte: weekAgo } } }),
    prisma.ticket.count({ where: { closedAt: { gte: weekAgo } } }),
    prisma.ticket.findMany({
      select: {
        priority: true,
        createdAt: true,
        closedAt: true,
        workflowId: true,
        assigneeId: true,
        currentStatus: { select: { category: true } },
        workflow: { select: { name: true } },
        assignee: { select: { name: true } }
      }
    }),
    prisma.workflow.findMany({ select: { id: true, name: true } }),
    prisma.staffMember.findMany({ where: { isActive: true }, select: { id: true, name: true } })
  ]);

  // Avg resolution time
  const closed = tickets.filter(t => t.closedAt);
  const avgResolutionHrs = closed.length
    ? Math.round(
        closed.reduce((sum, t) => sum + ((new Date(t.closedAt!).getTime() - new Date(t.createdAt).getTime()) / 36e5), 0)
        / closed.length
      )
    : 0;

  const openCount = tickets.filter(t =>
    t.currentStatus.category === 'open' || t.currentStatus.category === 'in_progress'
  ).length;
  const closedCount = tickets.filter(t =>
    t.currentStatus.category === 'closed' || t.currentStatus.category === 'resolved'
  ).length;

  const byWorkflow: Record<string, number> = {};
  for (const t of tickets) byWorkflow[t.workflow.name] = (byWorkflow[t.workflow.name] ?? 0) + 1;

  const byAssignee: Record<string, number> = {};
  for (const t of tickets) {
    const k = t.assignee?.name ?? 'Unassigned';
    byAssignee[k] = (byAssignee[k] ?? 0) + 1;
  }

  const byPriority: Record<string, number> = {};
  for (const t of tickets) byPriority[t.priority] = (byPriority[t.priority] ?? 0) + 1;

  return {
    totals, createdToday, createdWeek, closedWeek, openCount, closedCount,
    avgResolutionHrs, byWorkflow, byAssignee, byPriority
  };
}

function Bar({ label, value, max }: { label: string; value: number; max: number }) {
  const pct = max > 0 ? (value / max) * 100 : 0;
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="text-slate-700">{label}</span>
        <span className="text-slate-500 font-medium">{value}</span>
      </div>
      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
        <div className="h-full bg-brand-500 rounded-full" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export default async function ReportsPage() {
  await requireAdmin();
  const r = await loadReports();

  const kpis = [
    { label: 'Tickets created today',       value: r.createdToday },
    { label: 'Tickets created this week',   value: r.createdWeek },
    { label: 'Tickets closed this week',    value: r.closedWeek },
    { label: 'Open + in progress',          value: r.openCount },
    { label: 'Resolved + closed',           value: r.closedCount },
    { label: 'Avg resolution (hours)',      value: r.avgResolutionHrs }
  ];

  const maxWorkflow = Math.max(1, ...Object.values(r.byWorkflow));
  const maxAssignee = Math.max(1, ...Object.values(r.byAssignee));
  const maxPriority = Math.max(1, ...Object.values(r.byPriority));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Reports</h1>
        <p className="text-sm text-slate-500 mt-1">Simple MVP analytics — enough to spot trends at a glance.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {kpis.map(k => (
          <div key={k.label} className="rounded-xl border bg-white card-shadow px-4 py-3">
            <div className="text-[11px] uppercase tracking-wide text-slate-500">{k.label}</div>
            <div className="text-2xl font-semibold mt-1">{k.value}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card>
          <CardHeader><CardTitle>Tickets by workflow</CardTitle></CardHeader>
          <CardBody className="space-y-3">
            {Object.entries(r.byWorkflow).map(([name, v]) => <Bar key={name} label={name} value={v} max={maxWorkflow} />)}
            {Object.keys(r.byWorkflow).length === 0 && <div className="text-sm text-slate-400">No data.</div>}
          </CardBody>
        </Card>

        <Card>
          <CardHeader><CardTitle>Tickets by assignee</CardTitle></CardHeader>
          <CardBody className="space-y-3">
            {Object.entries(r.byAssignee).map(([name, v]) => <Bar key={name} label={name} value={v} max={maxAssignee} />)}
          </CardBody>
        </Card>

        <Card>
          <CardHeader><CardTitle>Tickets by priority</CardTitle></CardHeader>
          <CardBody className="space-y-3">
            {['urgent', 'high', 'normal', 'low'].map(p => (
              <Bar key={p} label={p[0].toUpperCase() + p.slice(1)} value={r.byPriority[p] ?? 0} max={maxPriority} />
            ))}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
