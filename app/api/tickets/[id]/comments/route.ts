import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSessionUser, isAdmin } from '@/lib/auth-helpers';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const { id } = await params;
  const body = await req.json();
  const { comment, isInternal } = body ?? {};
  if (!comment?.trim()) return NextResponse.json({ error: 'comment required' }, { status: 400 });

  const ticket = await prisma.ticket.findUnique({ where: { id } });
  if (!ticket) return NextResponse.json({ error: 'not found' }, { status: 404 });

  const admin = isAdmin(user);
  if (!admin && ticket.creatorUserId !== user.id) {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  }

  // Only admins can post internal notes.
  const asInternal = !!isInternal && admin;
  const author = user.name ?? user.email ?? 'Unknown';

  const created = await prisma.ticketComment.create({
    data: { ticketId: id, authorName: author, body: comment.trim(), isInternal: asInternal }
  });
  await prisma.ticketActivity.create({
    data: {
      ticketId: id,
      actionType: 'comment_added',
      actionLabel: `${asInternal ? 'Internal note' : 'Comment'} by ${author}`,
      actorName: author
    }
  });
  return NextResponse.json({ comment: created }, { status: 201 });
}
