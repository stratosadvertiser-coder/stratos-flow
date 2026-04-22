import Link from 'next/link';
import { LoginForm } from '@/components/auth/login-form';

export default async function LoginPage({
  searchParams
}: {
  searchParams: Promise<{ callbackUrl?: string; error?: string }>;
}) {
  const sp = await searchParams;
  const hasGoogle = !!(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET);

  return (
    <div className="rounded-xl bg-white border card-shadow p-6">
      <h1 className="text-xl font-semibold">Welcome back</h1>
      <p className="text-sm text-slate-500 mt-1">Sign in to continue to StratosFlow.</p>
      <div className="mt-5">
        <LoginForm callbackUrl={sp.callbackUrl ?? '/'} error={sp.error} showGoogle={hasGoogle} />
      </div>
      <div className="mt-5 text-xs text-center text-slate-500">
        New here? <Link href="/signup" className="text-brand-600 hover:underline">Create an account</Link>
      </div>
    </div>
  );
}
