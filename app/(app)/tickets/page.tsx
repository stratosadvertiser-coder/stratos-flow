import { prisma } from '@/lib/db';
import { TicketListClient } from '@/components/ticket/ticket-list-client';
import { requireUser, isAdmin } from '@/lib/auth-helpers';

export const dynamic = 'force-dynamic';

export default async function TicketsPage() {
  const user = await requireUser();
  const admin = isAdmin(user);

  const [workflows, staff, statuses] = await Promise.all([
    prisma.workflow.findMany({ orderBy: { name: 'asc' } }),
    prisma.staffMember.findMany({ where: { isActive: true }, orderBy: { name: 'asc' } }),
    prisma.workflowStatus.findMany({ orderBy: [{ workflowId: 'asc' }, { orderIndex: 'asc' }] })
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{admin ? 'All Tickets' : 'My Tickets'}</h1>
        <p className="text-sm text-slate-500 mt-1">
          {admin
            ? 'Search, filter, and sort every ticket in the system.'
            : 'Your submitted tickets. Click a column to sort.'}
        </p>
      </div>
      <TicketListClient workflows={workflows} staff={staff} statuses={statuses} isAdmin={admin} />
    </div>
  );
}
