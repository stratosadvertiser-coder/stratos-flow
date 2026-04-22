import Link from 'next/link';
import { prisma } from '@/lib/db';
import { requireAdmin } from '@/lib/auth-helpers';
import { UsersManager } from '@/components/admin/users-manager';

export const dynamic = 'force-dynamic';

export default async function UsersAdmin() {
  const me = await requireAdmin();
  const users = await prisma.user.findMany({
    select: {
      id: true, name: true, email: true, role: true, isActive: true, image: true, createdAt: true,
      _count: { select: { createdTickets: true } }
    },
    orderBy: { createdAt: 'asc' }
  });

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin" className="text-xs text-slate-500 hover:text-brand-600">← Admin</Link>
        <h1 className="text-2xl font-semibold tracking-tight mt-1">Users</h1>
        <p className="text-sm text-slate-500 mt-1">
          Manage accounts and roles.{' '}
          {me.role === 'super_admin'
            ? <>You can change roles and deactivate accounts.</>
            : <>Only Super Admins can promote or demote users.</>}
        </p>
      </div>
      <UsersManager users={users as any} currentUserId={me.id} canManage={me.role === 'super_admin'} />
    </div>
  );
}
