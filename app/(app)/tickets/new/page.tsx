import { prisma } from '@/lib/db';
import { NewTicketForm } from '@/components/ticket/new-ticket-form';
import { requireUser } from '@/lib/auth-helpers';

export const dynamic = 'force-dynamic';

export default async function NewTicketPage() {
  await requireUser();
  const workflows = await prisma.workflow.findMany({
    where: { isActive: true },
    include: { statuses: { orderBy: { orderIndex: 'asc' } } },
    orderBy: { name: 'asc' }
  });

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">New Ticket</h1>
        <p className="text-sm text-slate-500 mt-1">Tell us what's going on and we'll get back to you.</p>
      </div>
      <NewTicketForm workflows={workflows} />
    </div>
  );
}
