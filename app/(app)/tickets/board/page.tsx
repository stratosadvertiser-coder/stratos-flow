import { prisma } from '@/lib/db';
import { BoardClient } from '@/components/ticket/board-client';
import { requireAdmin } from '@/lib/auth-helpers';

export const dynamic = 'force-dynamic';

export default async function BoardPage({
  searchParams
}: {
  searchParams: Promise<{ workflowId?: string }>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const workflows = await prisma.workflow.findMany({ orderBy: { name: 'asc' } });
  const selectedWorkflowId = sp.workflowId || workflows[0]?.id;

  if (!selectedWorkflowId) {
    return <div className="p-8 text-slate-500">No workflows yet. Create one in Admin.</div>;
  }

  const [workflow, staff] = await Promise.all([
    prisma.workflow.findUnique({
      where: { id: selectedWorkflowId },
      include: {
        statuses: { orderBy: { orderIndex: 'asc' } },
        transitions: {
          include: { toStatus: true },
          orderBy: { sortOrder: 'asc' }
        },
        tickets: {
          orderBy: { createdAt: 'desc' },
          include: { currentStatus: true, assignee: true }
        }
      }
    }),
    prisma.staffMember.findMany({ where: { isActive: true }, orderBy: { name: 'asc' } })
  ]);

  if (!workflow) return <div className="p-8 text-slate-500">Workflow not found.</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Board</h1>
          <p className="text-sm text-slate-500 mt-1">
            Kanban view for <span className="font-medium text-slate-700">{workflow.name}</span>. Drag a card to move it — the matching workflow transition is applied automatically.
          </p>
        </div>
      </div>
      <BoardClient workflows={workflows} workflow={workflow as any} staff={staff} />
    </div>
  );
}
