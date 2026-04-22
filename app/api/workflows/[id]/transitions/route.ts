import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { guardAdmin } from '@/lib/api-guards';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await guardAdmin();
  if (guard instanceof NextResponse) return guard;
  const { id } = await params;
  const body = await req.json();
  const {
    fromStatusId,
    toStatusId,
    buttonLabel,
    buttonColor = '#345bff',
    requiresComment = false,
    requiresConfirmation = false,
    requiresAssignee = false,
    setsPriority
  } = body ?? {};

  if (!fromStatusId || !toStatusId || !buttonLabel?.trim()) {
    return NextResponse.json({ error: 'fromStatusId, toStatusId, buttonLabel required' }, { status: 400 });
  }

  const count = await prisma.workflowTransition.count({
    where: { workflowId: id, fromStatusId }
  });

  const transition = await prisma.workflowTransition.create({
    data: {
      workflowId: id,
      fromStatusId,
      toStatusId,
      buttonLabel: buttonLabel.trim(),
      buttonColor,
      requiresComment,
      requiresConfirmation,
      requiresAssignee,
      setsPriority,
      sortOrder: count
    }
  });
  return NextResponse.json({ transition }, { status: 201 });
}
