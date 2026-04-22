import { notFound } from 'next/navigation';
import { prisma } from '@/lib/db';
import { TicketDetailClient } from '@/components/ticket/ticket-detail-client';

export const dynamic = 'force-dynamic';

export default async function TicketDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const [ticket, staff] = await Promise.all([
    prisma.ticket.findUnique({
      where: { id },
      include: {
        workflow: { include: { statuses: { orderBy: { orderIndex: 'asc' } } } },
        currentStatus: true,
        assignee: true,
        comments: { orderBy: { createdAt: 'asc' } },
        activities: { orderBy: { createdAt: 'desc' } },
        attachments: true
      }
    }),
    prisma.staffMember.findMany({ where: { isActive: true }, orderBy: { name: 'asc' } })
  ]);
  if (!ticket) notFound();

  const transitions = await prisma.workflowTransition.findMany({
    where: { workflowId: ticket.workflowId, fromStatusId: ticket.currentStatusId },
    include: { toStatus: true },
    orderBy: { sortOrder: 'asc' }
  });

  return <TicketDetailClient ticket={ticket as any} staff={staff} transitions={transitions as any} />;
}
