import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { guardAdmin } from '@/lib/api-guards';

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await guardAdmin();
  if (guard instanceof NextResponse) return guard;
  const { id } = await params;
  const body = await req.json();
  const data: any = {};
  if ('name' in body)     data.name = body.name;
  if ('category' in body) data.category = body.category;
  if ('color' in body)    data.color = body.color;

  if ('isDefault' in body && body.isDefault) {
    const current = await prisma.workflowStatus.findUnique({ where: { id } });
    if (current) {
      await prisma.workflowStatus.updateMany({
        where: { workflowId: current.workflowId },
        data: { isDefault: false }
      });
    }
    data.isDefault = true;
  } else if ('isDefault' in body) {
    data.isDefault = false;
  }

  const s = await prisma.workflowStatus.update({ where: { id }, data });
  return NextResponse.json({ status: s });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await guardAdmin();
  if (guard instanceof NextResponse) return guard;
  const { id } = await params;
  const used = await prisma.ticket.count({ where: { currentStatusId: id } });
  if (used > 0) {
    return NextResponse.json(
      { error: `Cannot delete — ${used} ticket(s) currently in this status.` },
      { status: 400 }
    );
  }
  await prisma.workflowStatus.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
