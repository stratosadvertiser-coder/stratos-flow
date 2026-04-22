import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { guardAdmin } from '@/lib/api-guards';

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await guardAdmin();
  if (guard instanceof NextResponse) return guard;
  const { id } = await params;
  const body = await req.json();
  const data: any = {};
  for (const k of ['name', 'role', 'team', 'isActive']) if (k in body) data[k] = body[k];
  const s = await prisma.staffMember.update({ where: { id }, data });
  return NextResponse.json({ staff: s });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await guardAdmin();
  if (guard instanceof NextResponse) return guard;
  const { id } = await params;
  const assigned = await prisma.ticket.count({ where: { assigneeId: id } });
  if (assigned > 0) {
    return NextResponse.json(
      { error: `Cannot delete — assigned to ${assigned} ticket(s). Deactivate instead.` },
      { status: 400 }
    );
  }
  await prisma.staffMember.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
