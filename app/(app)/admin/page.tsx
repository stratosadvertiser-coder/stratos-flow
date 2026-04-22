import Link from 'next/link';
import { prisma } from '@/lib/db';
import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/card';
import { requireAdmin } from '@/lib/auth-helpers';

export const dynamic = 'force-dynamic';

export default async function AdminIndex() {
  await requireAdmin();
  const [workflows, staff, users] = await Promise.all([
    prisma.workflow.findMany({
      include: {
        _count: { select: { tickets: true, statuses: true, transitions: true } }
      },
      orderBy: { name: 'asc' }
    }),
    prisma.staffMember.count(),
    prisma.user.count()
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Admin Settings</h1>
        <p className="text-sm text-slate-500 mt-1">Customize workflows, statuses, action buttons, staff, and users — no code needed.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="md:col-span-2">
          <CardHeader className="flex items-center justify-between">
            <CardTitle>Workflows</CardTitle>
            <Link href="/admin/workflows" className="text-xs text-brand-600 hover:underline">Manage →</Link>
          </CardHeader>
          <CardBody className="space-y-2">
            {workflows.map(w => (
              <Link key={w.id} href={`/admin/workflows/${w.id}`} className="flex items-center justify-between rounded-md border px-3 py-2 hover:bg-slate-50">
                <div>
                  <div className="text-sm font-medium">{w.name}</div>
                  <div className="text-[11px] text-slate-500">
                    {w._count.statuses} statuses · {w._count.transitions} transitions · {w._count.tickets} tickets
                  </div>
                </div>
                <span className="text-slate-400">→</span>
              </Link>
            ))}
            {workflows.length === 0 && <div className="text-sm text-slate-400">No workflows yet.</div>}
          </CardBody>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader className="flex items-center justify-between">
              <CardTitle>Users</CardTitle>
              <Link href="/admin/users" className="text-xs text-brand-600 hover:underline">Manage →</Link>
            </CardHeader>
            <CardBody>
              <div className="text-3xl font-semibold">{users}</div>
              <div className="text-xs text-slate-500 mt-1">total accounts</div>
            </CardBody>
          </Card>
          <Card>
            <CardHeader className="flex items-center justify-between">
              <CardTitle>Staff directory</CardTitle>
              <Link href="/admin/staff" className="text-xs text-brand-600 hover:underline">Manage →</Link>
            </CardHeader>
            <CardBody>
              <div className="text-3xl font-semibold">{staff}</div>
              <div className="text-xs text-slate-500 mt-1">total staff members</div>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
