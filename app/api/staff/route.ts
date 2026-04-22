import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSessionUser } from '@/lib/auth-helpers';
import { guardAdmin } from '@/lib/api-guards';

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const staff = await prisma.staffMember.findMany({ orderBy: { name: 'asc' } });
  return NextResponse.json({ staff });
}

export async function POST(req: NextRequest) {
  const guard = await guardAdmin();
  if (guard instanceof NextResponse) return guard;
  const body = await req.json();
  const { name, role, team, isActive = true } = body ?? {};
  if (!name?.trim()) return NextResponse.json({ error: 'name required' }, { status: 400 });
  const s = await prisma.staffMember.create({
    data: { name: name.trim(), role: role ?? null, team: team ?? null, isActive }
  });
  return NextResponse.json({ staff: s }, { status: 201 });
}
