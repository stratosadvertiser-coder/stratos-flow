import { NextResponse } from 'next/server';
import { getSessionUser, isAdmin } from './auth-helpers';

export async function guardAdmin(): Promise<{ user: Awaited<ReturnType<typeof getSessionUser>> } | NextResponse> {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  if (!isAdmin(user)) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  return { user };
}

export async function guardSuperAdmin(): Promise<{ user: Awaited<ReturnType<typeof getSessionUser>> } | NextResponse> {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  if (user.role !== 'super_admin') return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  return { user };
}
