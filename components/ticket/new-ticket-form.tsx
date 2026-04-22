'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Textarea, Select, Label } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

type Workflow = { id: string; name: string; statuses: { id: string; name: string; isDefault: boolean; orderIndex: number }[] };

export function NewTicketForm({ workflows }: { workflows: Workflow[] }) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    subject: '',
    description: '',
    workflowId: workflows[0]?.id ?? '',
    priority: 'normal',
    orderId: '',
    productName: ''
  });

  const startingStatus = workflows.find(w => w.id === form.workflowId)?.statuses.find(s => s.isDefault)
    ?? workflows.find(w => w.id === form.workflowId)?.statuses[0];

  function set<K extends keyof typeof form>(k: K, v: (typeof form)[K]) {
    setForm(prev => ({ ...prev, [k]: v }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Failed to create ticket.');
        setSubmitting(false);
        return;
      }
      router.push(`/tickets/${data.ticket.id}`);
    } catch (err: any) {
      setError(err?.message ?? 'Network error.');
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <div className="lg:col-span-2 space-y-4">
        <Card>
          <CardHeader><CardTitle>What's the issue?</CardTitle></CardHeader>
          <CardBody className="space-y-3">
            <div>
              <Label>Subject *</Label>
              <Input required value={form.subject} onChange={e => set('subject', e.target.value)} placeholder="Short summary of the issue" autoFocus />
            </div>
            <div>
              <Label>Description</Label>
              <Textarea rows={6} value={form.description} onChange={e => set('description', e.target.value)} placeholder="What happened? What did you expect? Any steps to reproduce?" />
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader><CardTitle>Optional context</CardTitle></CardHeader>
          <CardBody className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <Label>Order ID</Label>
              <Input value={form.orderId} onChange={e => set('orderId', e.target.value)} placeholder="ORD-12345 (if applicable)" />
            </div>
            <div>
              <Label>Product</Label>
              <Input value={form.productName} onChange={e => set('productName', e.target.value)} placeholder="Product name (if applicable)" />
            </div>
          </CardBody>
        </Card>
      </div>

      <div className="space-y-4">
        <Card>
          <CardHeader><CardTitle>Routing</CardTitle></CardHeader>
          <CardBody className="space-y-3">
            <div>
              <Label>Type of request *</Label>
              <Select value={form.workflowId} onChange={e => set('workflowId', e.target.value)}>
                {workflows.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
              </Select>
              {startingStatus && (
                <div className="text-[11px] text-slate-500 mt-1.5">
                  Starts at: <span className="font-medium text-slate-700">{startingStatus.name}</span>
                </div>
              )}
            </div>
            <div>
              <Label>Priority</Label>
              <Select value={form.priority} onChange={e => set('priority', e.target.value)}>
                <option value="low">Low</option>
                <option value="normal">Normal</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </Select>
            </div>
            <div className="text-[11px] text-slate-500 bg-slate-50 rounded-md border px-2.5 py-2">
              Your name and contact info are filled in automatically from your account. An admin will pick up and route this ticket.
            </div>
          </CardBody>
        </Card>

        {error && (
          <div className="rounded-md border border-red-200 bg-red-50 text-red-700 text-sm px-3 py-2">{error}</div>
        )}

        <Button type="submit" disabled={submitting} className="w-full">
          {submitting ? 'Creating...' : 'Submit Ticket'}
        </Button>
      </div>
    </form>
  );
}
