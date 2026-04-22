import Link from 'next/link';
import { prisma } from '@/lib/db';
import { StaffManager } from '@/components/admin/staff-manager';

export const dynamic = 'force-dynamic';

export default async function StaffAdmin() {
  const staff = await prisma.staffMember.findMany({ orderBy: { name: 'asc' } });
  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin" className="text-xs text-slate-500 hover:text-brand-600">← Admin</Link>
        <h1 className="text-2xl font-semibold tracking-tight mt-1">Staff directory</h1>
        <p className="text-sm text-slate-500 mt-1">Internal team members available for ticket assignment.</p>
      </div>
      <StaffManager staff={staff} />
    </div>
  );
}
