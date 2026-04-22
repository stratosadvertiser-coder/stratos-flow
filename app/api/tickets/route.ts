import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { nextTicketNumber } from '@/lib/ticket-number';
import { getSessionUser, isAdmin } from '@/lib/auth-helpers';

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const url = new URL(req.url);
  const q          = url.searchParams.get('q')?.trim();
  const statusId   = url.searchParams.get('statusId');
  const workflowId = url.searchParams.get('workflowId');
  const priority   = url.searchParams.get('priority');
  const assigneeId = url.searchParams.get('assigneeId');
  const from       = url.searchParams.get('from');
  const to         = url.searchParams.get('to');

  const where: any = {};
  if (statusId)   where.currentStatusId = statusId;
  if (workflowId) where.workflowId = workflowId;
  if (priority)   where.priority = priority;
  if (assigneeId) where.assigneeId = assigneeId;
  if (from || to) {
    where.createdAt = {};
    if (from) where.createdAt.gte = new Date(from);
    if (to)   where.createdAt.lte = new Date(to);
  }
  if (q) {
    where.OR = [
      { ticketNumber: { contains: q } },
      { subject:      { contains: q } },
      { customerName: { contains: q } },
      { description:  { contains: q } },
      { orderId:      { contains: q } }
    ];
  }

  // Non-admins only see their own tickets.
  if (!isAdmin(user)) {
    where.creatorUserId = user.id;
  }

  const tickets = await prisma.ticket.findMany({
    where,
    include: {
      workflow: true,
      currentStatus: true,
      assignee: true,
      creator: { select: { id: true, name: true, email: true } }
    },
    orderBy: { createdAt: 'desc' },
    take: 500
  });

  return NextResponse.json({ tickets });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const body = await req.json();
  const {
    subject,
    description,
    workflowId,
    priority = 'normal',
    orderId,
    productName,
    // Admin-only overrides (ignored for regular users):
    assigneeId,
    sourceChannel,
    company,
    internalNotes,
    customerName,
    customerContact
  } = body ?? {};

  if (!subject || !workflowId) {
    return NextResponse.json({ error: 'subject and workflowId are required' }, { status: 400 });
  }

  const wf = await prisma.workflow.findUnique({
    where: { id: workflowId },
    include: { statuses: { orderBy: { orderIndex: 'asc' } } }
  });
  if (!wf) return NextResponse.json({ error: 'workflow not found' }, { status: 404 });

  const start = wf.statuses.find(s => s.isDefault) ?? wf.statuses[0];
  if (!start) return NextResponse.json({ error: 'workflow has no statuses' }, { status: 400 });

  const admin = isAdmin(user);
  const number = await nextTicketNumber();

  // Auto-populate from session. Admin can optionally override these fields.
  const effectiveCustomerName = (admin && customerName?.trim()) ? customerName.trim() : (user.name ?? user.email ?? 'Unknown');
  const effectiveContact      = (admin && customerContact?.trim()) ? customerContact.trim() : (user.email ?? null);

  const ticket = await prisma.ticket.create({
    data: {
      ticketNumber: number,
      subject,
      description,
      creatorUserId: user.id,
      customerName: effectiveCustomerName,
      customerContact: effectiveContact,
      workflowId,
      currentStatusId: start.id,
      priority,
      assigneeId: admin ? (assigneeId || null) : null,
      sourceChannel: sourceChannel ?? 'website',
      orderId: orderId || null,
      productName: productName || null,
      company: admin ? (company || null) : null,
      internalNotes: admin ? (internalNotes || null) : null
    }
  });

  await prisma.ticketActivity.create({
    data: {
      ticketId: ticket.id,
      actionType: 'created',
      actionLabel: 'Ticket created',
      actorName: user.name ?? user.email ?? 'Unknown'
    }
  });
  if (admin && assigneeId) {
    await prisma.ticketActivity.create({
      data: {
        ticketId: ticket.id,
        actionType: 'assigned',
        actionLabel: 'Assignee set',
        actorName: user.name ?? user.email ?? 'Unknown',
        newValue: assigneeId
      }
    });
  }

  return NextResponse.json({ ticket }, { status: 201 });
}
