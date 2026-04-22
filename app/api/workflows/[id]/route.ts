import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { guardAdmin } from '@/lib/api-guards';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await guardAdmin();
  if (guard instanceof NextResponse) return guard;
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
  if (!wf) return NextResponse.json({ error: 'not found' }, { status: 404 });
  return NextResponse.json({ workflow: wf });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await guardAdmin();
  if (guard instanceof NextResponse) return guard;
  const { id } = await params;
  const body = await req.json();
  const data: any = {};
  if ('name' in body)        data.name = body.name;
  if ('description' in body) data.description = body.description;
  if ('isActive' in body)    data.isActive = !!body.isActive;
  const wf = await prisma.workflow.update({ where: { id }, data });
  return NextResponse.json({ workflow: wf });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await guardAdmin();
  if (guard instanceof NextResponse) return guard;
  const { id } = await params;
  const inUse = await prisma.ticket.count({ where: { workflowId: id } });
  if (inUse > 0) {
    return NextResponse.json(
      { error: `Cannot delete — ${inUse} ticket(s) still use this workflow.` },
      { status: 400 }
    );
  }
  await prisma.workflow.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
