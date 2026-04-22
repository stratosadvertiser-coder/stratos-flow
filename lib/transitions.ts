/**
 * Transition engine — reads admin-configured transitions and applies them.
 * Dynamic: the buttons shown on a ticket are computed from WorkflowTransition
 * rows whose fromStatusId matches the ticket's current status.
 */
import { prisma } from './db';

export type TransitionError =
  | { code: 'not_found' }
  | { code: 'invalid_transition' }
  | { code: 'comment_required' }
  | { code: 'assignee_required' };

export async function getAvailableTransitions(ticketId: string) {
  const ticket = await prisma.ticket.findUnique({
    where: { id: ticketId },
    select: { workflowId: true, currentStatusId: true }
  });
  if (!ticket) return [];
  return prisma.workflowTransition.findMany({
    where: {
      workflowId: ticket.workflowId,
      fromStatusId: ticket.currentStatusId
    },
    include: { toStatus: true },
    orderBy: { sortOrder: 'asc' }
  });
}

export async function applyTransition(params: {
  ticketId: string;
  transitionId: string;
  actorName: string;
  comment?: string;
  assigneeId?: string | null;
}): Promise<{ ok: true } | { ok: false; error: TransitionError }> {
  const { ticketId, transitionId, actorName, comment, assigneeId } = params;

  const ticket = await prisma.ticket.findUnique({
    where: { id: ticketId },
    include: { currentStatus: true }
  });
  if (!ticket) return { ok: false, error: { code: 'not_found' } };

  const transition = await prisma.workflowTransition.findUnique({
    where: { id: transitionId },
    include: { fromStatus: true, toStatus: true }
  });
  if (!transition) return { ok: false, error: { code: 'not_found' } };

  // Validate transition applies
  if (transition.workflowId !== ticket.workflowId) {
    return { ok: false, error: { code: 'invalid_transition' } };
  }
  if (transition.fromStatusId !== ticket.currentStatusId) {
    return { ok: false, error: { code: 'invalid_transition' } };
  }

  if (transition.requiresComment && !comment?.trim()) {
    return { ok: false, error: { code: 'comment_required' } };
  }
  if (transition.requiresAssignee && !assigneeId && !ticket.assigneeId) {
    return { ok: false, error: { code: 'assignee_required' } };
  }

  const isClosingCategory = transition.toStatus.category === 'closed';

  await prisma.$transaction(async (tx) => {
    // Update ticket
    await tx.ticket.update({
      where: { id: ticket.id },
      data: {
        currentStatusId: transition.toStatusId,
        priority: transition.setsPriority ?? ticket.priority,
        assigneeId: assigneeId ?? ticket.assigneeId,
        closedAt: isClosingCategory ? new Date() : ticket.closedAt
      }
    });

    // Log status change
    await tx.ticketActivity.create({
      data: {
        ticketId: ticket.id,
        actionType: 'status_changed',
        actionLabel: `${transition.fromStatus.name} → ${transition.toStatus.name} (${transition.buttonLabel})`,
        actorName,
        oldValue: transition.fromStatusId,
        newValue: transition.toStatusId,
        metadata: JSON.stringify({ transitionId: transition.id, buttonLabel: transition.buttonLabel })
      }
    });

    // Comment (if provided)
    if (comment?.trim()) {
      await tx.ticketComment.create({
        data: {
          ticketId: ticket.id,
          authorName: actorName || 'Unknown',
          body: comment.trim()
        }
      });
      await tx.ticketActivity.create({
        data: {
          ticketId: ticket.id,
          actionType: 'comment_added',
          actionLabel: `Comment by ${actorName || 'Unknown'}`,
          actorName
        }
      });
    }

    // Assignee change (if provided and different)
    if (assigneeId && assigneeId !== ticket.assigneeId) {
      await tx.ticketActivity.create({
        data: {
          ticketId: ticket.id,
          actionType: 'assigned',
          actionLabel: 'Assignee updated',
          actorName,
          oldValue: ticket.assigneeId,
          newValue: assigneeId
        }
      });
    }
  });

  return { ok: true };
}
