import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { guardAdmin } from '@/lib/api-guards';

export async function GET() {
  const guard = await guardAdmin();
  if (guard instanceof NextResponse) return guard;

  const users = await prisma.user.findMany({
    select: {
      id: true, name: true, email: true, role: true, isActive: true, image: true, createdAt: true,
      _count: { select: { createdTickets: true } }
    },
    orderBy: { createdAt: 'asc' }
  });
  return NextResponse.json({ users });
}
