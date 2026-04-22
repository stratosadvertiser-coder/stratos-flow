'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Select, Label } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { STATUS_CATEGORIES } from '@/lib/utils';

type Status = {
  id: string; name: string; orderIndex: number; category: string; color: string; isDefault: boolean;
};
type Transition = {
  id: string; fromStatusId: string; toStatusId: string;
  buttonLabel: string; buttonColor: string;
  requiresComment: boolean; requiresConfirmation: boolean; requiresAssignee: boolean;
  sortOrder: number;
  fromStatus: Status; toStatus: Status;
};
type Workflow = { id: string; name: string; description?: string | null; isActive: boolean; statuses: Status[]; transitions: Transition[] };

const COLOR_PRESETS = ['#3b82f6', '#345bff', '#a855f7', '#f59e0b', '#10b981', '#22c55e', '#ef4444', '#64748b'];

export function WorkflowEditor({ workflow }: { workflow: Workflow }) {
  const router = useRouter();

  const [wfName, setWfName] = useState(workflow.name);
  const [wfDesc, setWfDesc] = useState(workflow.description ?? '');

  const [newStatus, setNewStatus] = useState({ name: '', category: 'open', color: '#3b82f6' });

  const [newTransition, setNewTransition] = useState({
    fromStatusId: workflow.statuses[0]?.id ?? '',
    toStatusId: workflow.statuses[1]?.id ?? workflow.statuses[0]?.id ?? '',
    buttonLabel: '',
    buttonColor: '#345bff',
    requiresComment: false,
    requiresConfirmation: false,
    requiresAssignee: false
  });

  async function saveWorkflow() {
    await fetch(`/api/workflows/${workflow.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: wfName, description: wfDesc })
    });
    router.refresh();
  }

  async function deleteWorkflow() {
    if (!confirm('Delete this entire workflow? This cannot be undone.')) return;
    const res = await fetch(`/api/workflows/${workflow.id}`, { method: 'DELETE' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return alert(data.error ?? 'Failed');
    router.push('/admin/workflows');
  }

  async function addStatus() {
    if (!newStatus.name.trim()) return;
    await fetch(`/api/workflows/${workflow.id}/statuses`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newStatus)
    });
    setNewStatus({ name: '', category: 'open', color: '#3b82f6' });
    router.refresh();
  }

  async function patchStatus(id: string, data: any) {
    await fetch(`/api/statuses/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    router.refresh();
  }

  async function deleteStatus(id: string) {
    if (!confirm('Delete this status?')) return;
    const res = await fetch(`/api/statuses/${id}`, { method: 'DELETE' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return alert(data.error ?? 'Failed');
    router.refresh();
  }

  async function reorderStatus(id: string, direction: -1 | 1) {
    const current = [...workflow.statuses].sort((a, b) => a.orderIndex - b.orderIndex);
    const idx = current.findIndex(s => s.id === id);
    const swapIdx = idx + direction;
    if (swapIdx < 0 || swapIdx >= current.length) return;
    [current[idx], current[swapIdx]] = [current[swapIdx], current[idx]];
    await fetch(`/api/workflows/${workflow.id}/statuses`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ order: current.map(s => s.id) })
    });
    router.refresh();
  }

  async function addTransition() {
    if (!newTransition.buttonLabel.trim()) return;
    if (newTransition.fromStatusId === newTransition.toStatusId) {
      alert('From and To must differ.');
      return;
    }
    await fetch(`/api/workflows/${workflow.id}/transitions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newTransition)
    });
    setNewTransition({ ...newTransition, buttonLabel: '' });
    router.refresh();
  }

  async function patchTransition(id: string, data: any) {
    await fetch(`/api/transitions/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    router.refresh();
  }

  async function deleteTransition(id: string) {
    if (!confirm('Delete this button?')) return;
    await fetch(`/api/transitions/${id}`, { method: 'DELETE' });
    router.refresh();
  }

  const statusesByFrom = new Map<string, Transition[]>();
  for (const t of workflow.transitions) {
    if (!statusesByFrom.has(t.fromStatusId)) statusesByFrom.set(t.fromStatusId, []);
    statusesByFrom.get(t.fromStatusId)!.push(t);
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader><CardTitle>Workflow info</CardTitle></CardHeader>
        <CardBody className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <Label>Name</Label>
            <Input value={wfName} onChange={e => setWfName(e.target.value)} />
          </div>
          <div>
            <Label>Description</Label>
            <Input value={wfDesc} onChange={e => setWfDesc(e.target.value)} />
          </div>
          <div className="md:col-span-2 flex gap-2">
            <Button size="sm" onClick={saveWorkflow}>Save info</Button>
            <Button size="sm" variant="danger" onClick={deleteWorkflow}>Delete workflow</Button>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader><CardTitle>Statuses</CardTitle></CardHeader>
        <CardBody>
          <div className="space-y-2">
            {workflow.statuses.map(s => (
              <div key={s.id} className="flex items-center gap-2 rounded-md border bg-white px-3 py-2">
                <div className="flex items-center gap-1">
                  <button className="text-slate-400 hover:text-slate-700" onClick={() => reorderStatus(s.id, -1)} title="Move up">▲</button>
                  <button className="text-slate-400 hover:text-slate-700" onClick={() => reorderStatus(s.id, 1)} title="Move down">▼</button>
                </div>
                <input
                  className="h-6 w-6 rounded border cursor-pointer"
                  type="color"
                  value={s.color}
                  onChange={e => patchStatus(s.id, { color: e.target.value })}
                />
                <Input
                  className="h-8 flex-1"
                  defaultValue={s.name}
                  onBlur={e => e.target.value !== s.name && patchStatus(s.id, { name: e.target.value })}
                />
                <Select
                  className="h-8 w-36"
                  defaultValue={s.category}
                  onChange={e => patchStatus(s.id, { category: e.target.value })}
                >
                  {STATUS_CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                </Select>
                <label className="flex items-center gap-1.5 text-xs text-slate-600 whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={s.isDefault}
                    onChange={e => patchStatus(s.id, { isDefault: e.target.checked })}
                  />
                  Start
                </label>
                <button onClick={() => deleteStatus(s.id)} className="text-xs text-red-600 hover:underline">Delete</button>
              </div>
            ))}
          </div>

          <div className="mt-4 pt-4 border-t grid grid-cols-1 md:grid-cols-[1fr_160px_80px_auto] gap-2 items-end">
            <div>
              <Label>New status</Label>
              <Input value={newStatus.name} onChange={e => setNewStatus({ ...newStatus, name: e.target.value })} placeholder="e.g., Escalated" />
            </div>
            <div>
              <Label>Category</Label>
              <Select value={newStatus.category} onChange={e => setNewStatus({ ...newStatus, category: e.target.value })}>
                {STATUS_CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
              </Select>
            </div>
            <div>
              <Label>Color</Label>
              <input type="color" value={newStatus.color} onChange={e => setNewStatus({ ...newStatus, color: e.target.value })} className="h-9 w-full rounded border" />
            </div>
            <Button size="sm" onClick={addStatus} disabled={!newStatus.name.trim()}>Add status</Button>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader><CardTitle>Transition buttons</CardTitle></CardHeader>
        <CardBody className="space-y-4">
          {workflow.statuses.map(from => {
            const list = statusesByFrom.get(from.id) ?? [];
            return (
              <div key={from.id} className="rounded-lg border overflow-hidden">
                <div className="px-3 py-2 bg-slate-50 border-b flex items-center gap-2">
                  <span className="status-dot" style={{ background: from.color }} />
                  <span className="text-sm font-medium">From: {from.name}</span>
                  <span className="text-[11px] text-slate-500 ml-auto">{list.length} button(s)</span>
                </div>
                <div className="p-3 space-y-2">
                  {list.length === 0 && <div className="text-xs text-slate-400">No buttons defined. Tickets in this status are a dead end.</div>}
                  {list.map(tr => (
                    <div key={tr.id} className="flex items-center gap-2 rounded-md border bg-white px-2 py-2 flex-wrap">
                      <Input
                        className="h-8 flex-1 min-w-[140px]"
                        defaultValue={tr.buttonLabel}
                        onBlur={e => e.target.value !== tr.buttonLabel && patchTransition(tr.id, { buttonLabel: e.target.value })}
                      />
                      <span className="text-xs text-slate-500">→</span>
                      <Select
                        className="h-8 w-40"
                        defaultValue={tr.toStatusId}
                        onChange={e => patchTransition(tr.id, { toStatusId: e.target.value })}
                      >
                        {workflow.statuses.filter(s => s.id !== from.id).map(s => (
                          <option key={s.id} value={s.id}>{s.name}</option>
                        ))}
                      </Select>
                      <input
                        type="color"
                        value={tr.buttonColor}
                        onChange={e => patchTransition(tr.id, { buttonColor: e.target.value })}
                        className="h-8 w-8 rounded border cursor-pointer"
                      />
                      <label className="flex items-center gap-1 text-[11px] text-slate-600">
                        <input type="checkbox" defaultChecked={tr.requiresComment}
                          onChange={e => patchTransition(tr.id, { requiresComment: e.target.checked })} />
                        Comment
                      </label>
                      <label className="flex items-center gap-1 text-[11px] text-slate-600">
                        <input type="checkbox" defaultChecked={tr.requiresConfirmation}
                          onChange={e => patchTransition(tr.id, { requiresConfirmation: e.target.checked })} />
                        Confirm
                      </label>
                      <label className="flex items-center gap-1 text-[11px] text-slate-600">
                        <input type="checkbox" defaultChecked={tr.requiresAssignee}
                          onChange={e => patchTransition(tr.id, { requiresAssignee: e.target.checked })} />
                        Assignee
                      </label>
                      <button onClick={() => deleteTransition(tr.id)} className="text-xs text-red-600 hover:underline ml-auto">Delete</button>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}

          <div className="pt-4 border-t">
            <div className="text-sm font-medium mb-2">Add transition button</div>
            <div className="grid grid-cols-1 md:grid-cols-[1fr_160px_160px_auto_auto] gap-2 items-end">
              <div>
                <Label>Button label</Label>
                <Input
                  value={newTransition.buttonLabel}
                  onChange={e => setNewTransition({ ...newTransition, buttonLabel: e.target.value })}
                  placeholder="e.g., Approve Refund"
                />
              </div>
              <div>
                <Label>From status</Label>
                <Select value={newTransition.fromStatusId} onChange={e => setNewTransition({ ...newTransition, fromStatusId: e.target.value })}>
                  {workflow.statuses.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </Select>
              </div>
              <div>
                <Label>To status</Label>
                <Select value={newTransition.toStatusId} onChange={e => setNewTransition({ ...newTransition, toStatusId: e.target.value })}>
                  {workflow.statuses.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </Select>
              </div>
              <div>
                <Label>Color</Label>
                <div className="flex items-center gap-1">
                  {COLOR_PRESETS.map(c => (
                    <button
                      key={c}
                      type="button"
                      className={`h-7 w-7 rounded border ${newTransition.buttonColor === c ? 'ring-2 ring-offset-1 ring-slate-400' : ''}`}
                      style={{ background: c }}
                      onClick={() => setNewTransition({ ...newTransition, buttonColor: c })}
                    />
                  ))}
                </div>
              </div>
              <Button size="sm" onClick={addTransition} disabled={!newTransition.buttonLabel.trim()}>Add button</Button>
            </div>
            <div className="flex gap-3 mt-2">
              <label className="flex items-center gap-1.5 text-xs text-slate-600">
                <input type="checkbox" checked={newTransition.requiresComment} onChange={e => setNewTransition({ ...newTransition, requiresComment: e.target.checked })} />
                Require comment
              </label>
              <label className="flex items-center gap-1.5 text-xs text-slate-600">
                <input type="checkbox" checked={newTransition.requiresConfirmation} onChange={e => setNewTransition({ ...newTransition, requiresConfirmation: e.target.checked })} />
                Require confirmation
              </label>
              <label className="flex items-center gap-1.5 text-xs text-slate-600">
                <input type="checkbox" checked={newTransition.requiresAssignee} onChange={e => setNewTransition({ ...newTransition, requiresAssignee: e.target.checked })} />
                Require assignee
              </label>
            </div>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
