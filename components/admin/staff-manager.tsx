'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

type Staff = { id: string; name: string; role: string | null; team: string | null; isActive: boolean };

export function StaffManager({ staff }: { staff: Staff[] }) {
  const router = useRouter();
  const [form, setForm] = useState({ name: '', role: '', team: '' });

  async function addStaff() {
    if (!form.name.trim()) return;
    await fetch('/api/staff', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form)
    });
    setForm({ name: '', role: '', team: '' });
    router.refresh();
  }

  async function patch(id: string, data: any) {
    await fetch(`/api/staff/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    router.refresh();
  }

  async function remove(id: string) {
    if (!confirm('Delete this staff member?')) return;
    const res = await fetch(`/api/staff/${id}`, { method: 'DELETE' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return alert(data.error ?? 'Failed');
    router.refresh();
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <div className="lg:col-span-2 space-y-2">
        {staff.map(s => (
          <Card key={s.id}>
            <CardBody className="grid grid-cols-1 md:grid-cols-[1fr_1fr_1fr_auto_auto] gap-2 items-center">
              <Input defaultValue={s.name} onBlur={e => e.target.value !== s.name && patch(s.id, { name: e.target.value })} />
              <Input defaultValue={s.role ?? ''} placeholder="Role" onBlur={e => e.target.value !== (s.role ?? '') && patch(s.id, { role: e.target.value })} />
              <Input defaultValue={s.team ?? ''} placeholder="Team" onBlur={e => e.target.value !== (s.team ?? '') && patch(s.id, { team: e.target.value })} />
              <label className="flex items-center gap-1.5 text-xs text-slate-600 whitespace-nowrap">
                <input type="checkbox" checked={s.isActive} onChange={e => patch(s.id, { isActive: e.target.checked })} />
                Active
              </label>
              <button onClick={() => remove(s.id)} className="text-xs text-red-600 hover:underline">Delete</button>
            </CardBody>
          </Card>
        ))}
        {staff.length === 0 && <Card><CardBody className="text-sm text-slate-400">No staff yet.</CardBody></Card>}
      </div>

      <Card>
        <CardHeader><CardTitle>Add staff</CardTitle></CardHeader>
        <CardBody className="space-y-2">
          <div>
            <Label>Name</Label>
            <Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Full name" />
          </div>
          <div>
            <Label>Role</Label>
            <Input value={form.role} onChange={e => setForm({ ...form, role: e.target.value })} placeholder="e.g., Support Agent" />
          </div>
          <div>
            <Label>Team</Label>
            <Input value={form.team} onChange={e => setForm({ ...form, team: e.target.value })} placeholder="e.g., Customer Care" />
          </div>
          <Button size="sm" className="w-full" onClick={addStaff} disabled={!form.name.trim()}>Add</Button>
        </CardBody>
      </Card>
    </div>
  );
}
