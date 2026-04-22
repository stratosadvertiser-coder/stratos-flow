import { requireUser } from '@/lib/auth-helpers';
import { SideNav } from '@/components/nav/side-nav';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <div className="flex min-h-screen">
      <SideNav user={user} />
      <main className="flex-1 min-w-0">
        <div className="mx-auto max-w-[1400px] px-6 py-6">{children}</div>
      </main>
    </div>
  );
}
