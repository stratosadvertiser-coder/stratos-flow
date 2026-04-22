import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSessionUser, isAdmin } from '@/lib/auth-helpers';

async function loadAccessible(id: string, user: { id: string; role: string }) {
  const ticket = await prisma.ticket.findUnique({ where: { id } });
  if (!ticket) return null;
  if (!isAdmin(user) && ticket.creatorUserId !== user.id) return 'forbidden' as const;
  return ticket;
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const { id } = await params;

  const ticket = await prisma.ticket.findUnique({
    where: { id },
    include: {
      workflow: { include: { statuses: { orderBy: { orderIndex: 'asc' } } } },
      currentStatus: true,
      assignee: true,
      creator: { select: { id: true, name: true, email: true } },
      comments: { orderBy: { createdAt: 'asc' } },
      activities: { orderBy: { createdAt: 'desc' } },
      attachments: true
    }
  });
  if (!ticket) return NextResponse.json({ error: 'not found' }, { status: 404 });
  if (!isAdmin(user) && ticket.creatorUserId !== user.id) {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  }
  return NextResponse.json({ ticket });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const { id } = await params;

  const access = await loadAccessible(id, user);
  if (!access) return NextResponse.json({ error: 'not found' }, { status: 404 });
  if (access === 'forbidden') return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  const ticket = access;

  const body = await req.json();
  const actor = user.name ?? user.email ?? 'Unknown';
  const admin = isAdmin(user);

  const data: any = {};
  const activities: { type: string; label: string; oldValue?: string | null; newValue?: string | null }[] = [];

  // Fields the creator OR admin can edit
  if ('description' in body) data.description = body.description;
  if ('subject' in body && body.subject !== ticket.subject) data.subject = body.subject;
  if ('orderId' in body) data.orderId = body.orderId;
  if ('productName' in body) data.productName = body.productName;

  // Admin-only fields
  if (admin) {
    if (body.priority && body.priority !== ticket.priority) {
      data.priority = body.priority;
      activities.push({ type: 'priority_changed', label: `Priority: ${ticket.priority} → ${body.priority}`, oldValue: ticket.priority, newValue: body.priority });
    }
    if ('assigneeId' in body && body.assigneeId !== ticket.assigneeId) {
      data.assigneeId = body.assigneeId || null;
      activities.push({ type: 'assigned', label: 'Assignee updated', oldValue: ticket.assigneeId, newValue: body.assigneeId || null });
    }
    if ('customerName' in body)    data.customerName = body.customerName;
    if ('customerContact' in body) data.customerContact = body.customerContact;
    if ('sourceChannel' in body)   data.sourceChannel = body.sourceChannel;
    if ('company' in body)         data.company = body.company;
    if ('internalNotes' in body)   data.internalNotes = body.internalNotes;
  }

  const updated = await prisma.ticket.update({ where: { id }, data });
  for (const a of activities) {
    await prisma.ticketActivity.create({
      data: {
        ticketId: id,
        actionType: a.type,
        actionLabel: a.label,
        actorName: actor,
        oldValue: a.oldValue ?? null,
        newValue: a.newValue ?? null
      }
    });
  }
  return NextResponse.json({ ticket: updated });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user || !isAdmin(user)) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  const { id } = await params;
  await prisma.ticket.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
