'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { Input, Label } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

const ERROR_LABEL: Record<string, string> = {
  CredentialsSignin: 'Invalid email or password.',
  OAuthAccountNotLinked: 'That email is already registered with a different method.'
};

export function LoginForm({ callbackUrl, error, showGoogle }: { callbackUrl: string; error?: string; showGoogle: boolean }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState<string | null>(error ? (ERROR_LABEL[error] ?? 'Sign in failed.') : null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setSubmitting(true);
    const res = await signIn('credentials', { email, password, redirect: false });
    setSubmitting(false);
    if (!res?.ok) {
      setErr(ERROR_LABEL[res?.error ?? ''] ?? 'Invalid email or password.');
      return;
    }
    window.location.href = callbackUrl || '/';
  }

  return (
    <div className="space-y-4">
      {showGoogle && (
        <>
          <button
            type="button"
            onClick={() => signIn('google', { callbackUrl })}
            className="w-full h-10 rounded-md border bg-white hover:bg-slate-50 text-sm font-medium text-slate-800 flex items-center justify-center gap-2"
          >
            <svg width="16" height="16" viewBox="0 0 48 48" aria-hidden="true">
              <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3c-1.6 4.6-6 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 8 3l5.7-5.7C33.5 6.1 29 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.3-.4-3.5z"/>
              <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 16 19 13 24 13c3 0 5.8 1.1 8 3l5.7-5.7C33.5 6.1 29 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
              <path fill="#4CAF50" d="M24 44c5 0 9.4-1.9 12.8-5l-5.9-5c-2 1.5-4.5 2.4-7 2.4-5.2 0-9.6-3.3-11.2-8L6 32.3C9.3 39.5 16.1 44 24 44z"/>
              <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.1 4-3.9 5.3l5.9 5c-.4.4 6.7-4.9 6.7-14.3 0-1.3-.1-2.3-.4-3.5z"/>
            </svg>
            Continue with Google
          </button>
          <div className="flex items-center gap-3 text-[11px] text-slate-400">
            <span className="h-px bg-slate-200 flex-1" /> OR <span className="h-px bg-slate-200 flex-1" />
          </div>
        </>
      )}
      <form onSubmit={submit} className="space-y-3">
        <div>
          <Label>Email</Label>
          <Input type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} />
        </div>
        <div>
          <Label>Password</Label>
          <Input type="password" required autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} />
        </div>
        {err && <div className="text-xs text-red-600">{err}</div>}
        <Button type="submit" disabled={submitting} className="w-full">
          {submitting ? 'Signing in...' : 'Sign in'}
        </Button>
      </form>
    </div>
  );
}
