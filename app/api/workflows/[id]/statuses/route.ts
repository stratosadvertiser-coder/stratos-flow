import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { guardAdmin } from '@/lib/api-guards';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await guardAdmin();
  if (guard instanceof NextResponse) return guard;
  const { id } = await params;
  const body = await req.json();
  const { name, category = 'open', color = '#64748b', isDefault = false } = body ?? {};
  if (!name?.trim()) return NextResponse.json({ error: 'name required' }, { status: 400 });

  const count = await prisma.workflowStatus.count({ where: { workflowId: id } });
  if (isDefault) {
    await prisma.workflowStatus.updateMany({
      where: { workflowId: id },
      data: { isDefault: false }
    });
  }
  const status = await prisma.workflowStatus.create({
    data: {
      workflowId: id,
      name: name.trim(),
      category,
      color,
      isDefault,
      orderIndex: count
    }
  });
  return NextResponse.json({ status }, { status: 201 });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await guardAdmin();
  if (guard instanceof NextResponse) return guard;
  const { id } = await params;
  const body = await req.json();
  if (!Array.isArray(body.order)) return NextResponse.json({ error: 'order required' }, { status: 400 });
  await prisma.$transaction(
    body.order.map((statusId: string, idx: number) =>
      prisma.workflowStatus.update({
        where: { id: statusId },
        data: { orderIndex: idx }
      })
    )
  );
  return NextResponse.json({ ok: true, workflowId: id });
}
