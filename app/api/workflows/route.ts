import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSessionUser } from '@/lib/auth-helpers';
import { guardAdmin } from '@/lib/api-guards';

export async function GET() {
  // All authenticated users need this for the ticket create form.
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const workflows = await prisma.workflow.findMany({
    include: {
      statuses: { orderBy: { orderIndex: 'asc' } },
      transitions: true,
      _count: { select: { tickets: true } }
    },
    orderBy: { createdAt: 'asc' }
  });
  return NextResponse.json({ workflows });
}

export async function POST(req: NextRequest) {
  const guard = await guardAdmin();
  if (guard instanceof NextResponse) return guard;

  const body = await req.json();
  const { name, description } = body ?? {};
  if (!name?.trim()) return NextResponse.json({ error: 'name required' }, { status: 400 });

  const wf = await prisma.workflow.create({
    data: {
      name: name.trim(),
      description: description ?? null,
      statuses: {
        create: [
          { name: 'New',      orderIndex: 0, category: 'open',      color: '#3b82f6', isDefault: true },
          { name: 'Resolved', orderIndex: 1, category: 'resolved',  color: '#10b981' },
          { name: 'Closed',   orderIndex: 2, category: 'closed',    color: '#64748b' }
        ]
      }
    },
    include: { statuses: true }
  });
  return NextResponse.json({ workflow: wf }, { status: 201 });
}
