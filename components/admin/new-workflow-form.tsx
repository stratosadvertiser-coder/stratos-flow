'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Input, Textarea, Label } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

export function NewWorkflowForm() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setSubmitting(true);
    const res = await fetch('/api/workflows', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, description })
    });
    const data = await res.json();
    setSubmitting(false);
    if (!res.ok) { setErr(data.error ?? 'Error'); return; }
    router.push(`/admin/workflows/${data.workflow.id}`);
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div>
        <Label>Name</Label>
        <Input required value={name} onChange={e => setName(e.target.value)} placeholder="e.g., VIP Escalation" />
      </div>
      <div>
        <Label>Description</Label>
        <Textarea rows={2} value={description} onChange={e => setDescription(e.target.value)} />
      </div>
      {err && <div className="text-xs text-red-600">{err}</div>}
      <Button type="submit" disabled={submitting || !name.trim()} size="sm" className="w-full">
        {submitting ? 'Creating...' : 'Create workflow'}
      </Button>
      <p className="text-[11px] text-slate-500">Starts with a default New → Resolved → Closed flow you can edit.</p>
    </form>
  );
}
