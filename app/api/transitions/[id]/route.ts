import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { guardAdmin } from '@/lib/api-guards';

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await guardAdmin();
  if (guard instanceof NextResponse) return guard;
  const { id } = await params;
  const body = await req.json();
  const data: any = {};
  for (const k of ['buttonLabel', 'buttonColor', 'requiresComment', 'requiresConfirmation', 'requiresAssignee', 'setsPriority', 'toStatusId', 'fromStatusId']) {
    if (k in body) data[k] = body[k];
  }
  const t = await prisma.workflowTransition.update({ where: { id }, data });
  return NextResponse.json({ transition: t });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await guardAdmin();
  if (guard instanceof NextResponse) return guard;
  const { id } = await params;
  await prisma.workflowTransition.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
