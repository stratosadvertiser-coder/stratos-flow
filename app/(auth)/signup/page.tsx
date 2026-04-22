import Link from 'next/link';
import { SignupForm } from '@/components/auth/signup-form';

export default async function SignupPage({
  searchParams
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const sp = await searchParams;
  const hasGoogle = !!(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET);
  return (
    <div className="rounded-xl bg-white border card-shadow p-6">
      <h1 className="text-xl font-semibold">Create your account</h1>
      <p className="text-sm text-slate-500 mt-1">The first user created becomes Super Admin automatically.</p>
      <div className="mt-5">
        <SignupForm callbackUrl={sp.callbackUrl ?? '/'} showGoogle={hasGoogle} />
      </div>
      <div className="mt-5 text-xs text-center text-slate-500">
        Already have an account? <Link href="/login" className="text-brand-600 hover:underline">Sign in</Link>
      </div>
    </div>
  );
}
