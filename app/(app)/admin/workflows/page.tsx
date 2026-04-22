import Link from 'next/link';
import { prisma } from '@/lib/db';
import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/card';
import { NewWorkflowForm } from '@/components/admin/new-workflow-form';

export const dynamic = 'force-dynamic';

export default async function WorkflowsAdmin() {
  const workflows = await prisma.workflow.findMany({
    include: {
      _count: { select: { tickets: true, statuses: true, transitions: true } }
    },
    orderBy: { createdAt: 'asc' }
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <Link href="/admin" className="text-xs text-slate-500 hover:text-brand-600">← Admin</Link>
          <h1 className="text-2xl font-semibold tracking-tight mt-1">Workflows</h1>
          <p className="text-sm text-slate-500 mt-1">Each workflow defines its own statuses and action buttons.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-3">
          {workflows.map(w => (
            <Card key={w.id}>
              <CardBody className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-semibold">{w.name}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{w.description || 'No description'}</div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    {w._count.statuses} statuses · {w._count.transitions} transitions · {w._count.tickets} tickets
                  </div>
                </div>
                <Link href={`/admin/workflows/${w.id}`} className="inline-flex h-8 items-center rounded-md bg-slate-900 text-white px-3 text-xs font-medium hover:bg-slate-800">
                  Edit
                </Link>
              </CardBody>
            </Card>
          ))}
          {workflows.length === 0 && (
            <Card><CardBody><div className="text-slate-400 text-sm">No workflows yet. Create one →</div></CardBody></Card>
          )}
        </div>

        <Card>
          <CardHeader><CardTitle>New workflow</CardTitle></CardHeader>
          <CardBody><NewWorkflowForm /></CardBody>
        </Card>
      </div>
    </div>
  );
}
