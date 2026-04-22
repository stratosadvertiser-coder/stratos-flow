import { NextRequest, NextResponse } from 'next/server';
import { applyTransition, getAvailableTransitions } from '@/lib/transitions';
import { getSessionUser, isAdmin } from '@/lib/auth-helpers';
import { prisma } from '@/lib/db';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const { id } = await params;

  // Only admins can see workflow transition buttons.
  if (!isAdmin(user)) return NextResponse.json({ transitions: [] });

  const transitions = await getAvailableTransitions(id);
  return NextResponse.json({ transitions });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  if (!isAdmin(user)) return NextResponse.json({ error: 'forbidden' }, { status: 403 });

  const { id } = await params;
  const body = await req.json();
  const { transitionId, comment, assigneeId } = body ?? {};
  if (!transitionId) return NextResponse.json({ error: 'transitionId required' }, { status: 400 });

  // Verify ticket exists (applyTransition also checks, but clearer error surface here).
  const ticket = await prisma.ticket.findUnique({ where: { id }, select: { id: true } });
  if (!ticket) return NextResponse.json({ error: 'not found' }, { status: 404 });

  const result = await applyTransition({
    ticketId: id,
    transitionId,
    actorName: user.name ?? user.email ?? 'Unknown',
    comment,
    assigneeId
  });

  if (!result.ok) return NextResponse.json({ error: result.error.code }, { status: 400 });
  return NextResponse.json({ ok: true });
}
