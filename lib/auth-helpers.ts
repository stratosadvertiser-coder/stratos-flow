import { redirect } from 'next/navigation';
import { auth } from '@/auth';

export type SessionUser = {
  id: string;
  name?: string | null;
  email?: string | null;
  image?: string | null;
  role: 'user' | 'admin' | 'super_admin';
};

export async function getSessionUser(): Promise<SessionUser | null> {
  const session = await auth();
  if (!session?.user) return null;
  const u = session.user as any;
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    image: u.image,
    role: (u.role ?? 'user') as SessionUser['role']
  };
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect('/login');
  return user;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== 'admin' && user.role !== 'super_admin') redirect('/');
  return user;
}

export async function requireSuperAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== 'super_admin') redirect('/');
  return user;
}

export function isAdmin(user: { role: string } | null | undefined) {
  return user?.role === 'admin' || user?.role === 'super_admin';
}

export const ROLE_LABEL: Record<string, string> = {
  user: 'User',
  admin: 'Admin',
  super_admin: 'Super Admin'
};
