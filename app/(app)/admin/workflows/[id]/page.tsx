import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/db';
import { WorkflowEditor } from '@/components/admin/workflow-editor';

export const dynamic = 'force-dynamic';

export default async function WorkflowEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const wf = await prisma.workflow.findUnique({
    where: { id },
    include: {
      statuses: { orderBy: { orderIndex: 'asc' } },
      transitions: {
        include: { fromStatus: true, toStatus: true },
        orderBy: { sortOrder: 'asc' }
      }
    }
  });
  if (!wf) notFound();

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/workflows" className="text-xs text-slate-500 hover:text-brand-600">← Workflows</Link>
        <h1 className="text-2xl font-semibold tracking-tight mt-1">{wf.name}</h1>
        <p className="text-sm text-slate-500 mt-1">{wf.description || 'Configure statuses and transition buttons below.'}</p>
      </div>
      <WorkflowEditor workflow={wf as any} />
    </div>
  );
}
