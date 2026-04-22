import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSessionUser } from '@/lib/auth-helpers';

const VALID_ROLES = ['user', 'admin', 'super_admin'];

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const me = await getSessionUser();
  if (!me) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  if (me.role !== 'super_admin') return NextResponse.json({ error: 'forbidden' }, { status: 403 });

  const { id } = await params;
  const body = await req.json();
  const data: any = {};

  if ('role' in body) {
    if (!VALID_ROLES.includes(body.role)) return NextResponse.json({ error: 'invalid role' }, { status: 400 });
    // Prevent super_admin from demoting themselves into a lockout.
    if (id === me.id && body.role !== 'super_admin') {
      const superCount = await prisma.user.count({ where: { role: 'super_admin' } });
      if (superCount <= 1) {
        return NextResponse.json({ error: 'You are the only Super Admin. Promote another user first.' }, { status: 400 });
      }
    }
    data.role = body.role;
  }
  if ('isActive' in body) {
    if (id === me.id && body.isActive === false) {
      return NextResponse.json({ error: 'You cannot deactivate yourself.' }, { status: 400 });
    }
    data.isActive = !!body.isActive;
  }
  if ('name' in body) data.name = body.name;

  const user = await prisma.user.update({
    where: { id },
    data,
    select: { id: true, name: true, email: true, role: true, isActive: true }
  });
  return NextResponse.json({ user });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const me = await getSessionUser();
  if (!me) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  if (me.role !== 'super_admin') return NextResponse.json({ error: 'forbidden' }, { status: 403 });

  const { id } = await params;
  if (id === me.id) return NextResponse.json({ error: 'You cannot delete yourself.' }, { status: 400 });

  const ticketCount = await prisma.ticket.count({ where: { creatorUserId: id } });
  if (ticketCount > 0) {
    return NextResponse.json(
      { error: `Cannot delete — user has filed ${ticketCount} ticket(s). Deactivate instead.` },
      { status: 400 }
    );
  }
  await prisma.user.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
