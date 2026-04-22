'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea, Select, Label } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { StatusChip, PriorityChip } from '@/components/ui/status-chip';
import { formatDate, relativeTime, SOURCE_CHANNELS } from '@/lib/utils';

type Status = { id: string; name: string; color: string; category: string };
type Transition = {
  id: string;
  buttonLabel: string;
  buttonColor: string;
  requiresComment: boolean;
  requiresConfirmation: boolean;
  requiresAssignee: boolean;
  toStatus: Status;
};

type Ticket = {
  id: string; ticketNumber: string; subject: string; description?: string | null;
  customerName: string; customerContact?: string | null; priority: string;
  createdAt: string; updatedAt: string; closedAt?: string | null;
  orderId?: string | null; productName?: string | null; company?: string | null;
  sourceChannel?: string | null; internalNotes?: string | null;
  workflow: { id: string; name: string; statuses: Status[] };
  currentStatus: Status;
  assignee?: { id: string; name: string } | null;
  creator?: { id: string; name: string | null; email: string | null } | null;
  comments: { id: string; authorName: string; body: string; isInternal: boolean; createdAt: string }[];
  activities: { id: string; actionType: string; actionLabel: string; actorName?: string | null; createdAt: string }[];
};

export function TicketDetailClient({
  ticket,
  staff,
  transitions,
  isAdmin,
  currentUserName
}: {
  ticket: Ticket;
  staff: { id: string; name: string }[];
  transitions: Transition[];
  isAdmin: boolean;
  currentUserName: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState<string | null>(null);
  const [actionModal, setActionModal] = useState<{
    transition: Transition;
    comment: string;
    assigneeId: string;
  } | null>(null);

  const [commentDraft, setCommentDraft] = useState('');
  const [commentInternal, setCommentInternal] = useState(false);

  function openAction(tr: Transition) {
    if (tr.requiresComment || tr.requiresConfirmation || tr.requiresAssignee) {
      setActionModal({ transition: tr, comment: '', assigneeId: ticket.assignee?.id ?? '' });
      return;
    }
    submitAction(tr, { comment: '', assigneeId: ticket.assignee?.id ?? '' });
  }

  async function submitAction(tr: Transition, extras: { comment: string; assigneeId: string }) {
    setPending(tr.id);
    const res = await fetch(`/api/tickets/${ticket.id}/transitions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        transitionId: tr.id,
        comment: extras.comment,
        assigneeId: extras.assigneeId || null
      })
    });
    setPending(null);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      alert(`Action failed: ${data.error ?? res.statusText}`);
      return;
    }
    setActionModal(null);
    router.refresh();
  }

  async function postComment() {
    if (!commentDraft.trim()) return;
    const res = await fetch(`/api/tickets/${ticket.id}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ comment: commentDraft, isInternal: isAdmin && commentInternal })
    });
    if (res.ok) {
      setCommentDraft('');
      setCommentInternal(false);
      router.refresh();
    }
  }

  async function patchTicket(data: Record<string, any>) {
    const res = await fetch(`/api/tickets/${ticket.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (res.ok) router.refresh();
  }

  const channelLabel = SOURCE_CHANNELS.find(s => s.value === ticket.sourceChannel)?.label ?? ticket.sourceChannel ?? '—';
  const backHref = '/tickets';

  // Non-admins only see public comments.
  const visibleComments = isAdmin ? ticket.comments : ticket.comments.filter(c => !c.isInternal);

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 font-mono">
            <Link href={backHref} className="hover:text-brand-600">← {isAdmin ? 'All Tickets' : 'My Tickets'}</Link>
            <span>·</span>
            <span>{ticket.ticketNumber}</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight mt-1">{ticket.subject}</h1>
          <div className="flex items-center flex-wrap gap-2 mt-2">
            <StatusChip name={ticket.currentStatus.name} color={ticket.currentStatus.color} />
            <PriorityChip priority={ticket.priority} />
            <span className="text-[11px] text-slate-500">Workflow: <span className="font-medium text-slate-700">{ticket.workflow.name}</span></span>
            <span className="text-[11px] text-slate-500">Created {relativeTime(ticket.createdAt)}</span>
          </div>
        </div>
      </div>

      {/* DYNAMIC TRANSITION BUTTONS — admin only */}
      {isAdmin && transitions.length > 0 && (
        <Card>
          <CardBody className="flex flex-wrap gap-2">
            {transitions.map(tr => (
              <button
                key={tr.id}
                disabled={pending === tr.id}
                onClick={() => openAction(tr)}
                className="inline-flex h-9 items-center rounded-md px-4 text-sm font-medium text-white shadow-sm transition hover:opacity-90 disabled:opacity-50"
                style={{ background: tr.buttonColor }}
                title={`→ ${tr.toStatus.name}`}
              >
                {tr.buttonLabel}
                <span className="ml-2 text-[11px] opacity-80">→ {tr.toStatus.name}</span>
              </button>
            ))}
          </CardBody>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardHeader><CardTitle>Description</CardTitle></CardHeader>
            <CardBody>
              <p className="text-sm text-slate-700 whitespace-pre-wrap">
                {ticket.description || <span className="text-slate-400">No description.</span>}
              </p>
            </CardBody>
          </Card>

          <Card>
            <CardHeader><CardTitle>Comments</CardTitle></CardHeader>
            <CardBody className="space-y-4">
              {visibleComments.length === 0 && <div className="text-sm text-slate-400">No comments yet.</div>}
              {visibleComments.map(c => (
                <div key={c.id} className={`rounded-lg px-3 py-2 border ${c.isInternal ? 'bg-amber-50 border-amber-100' : 'bg-slate-50 border-slate-100'}`}>
                  <div className="flex items-center gap-2 text-xs text-slate-600 mb-1">
                    <span className="font-medium text-slate-800">{c.authorName}</span>
                    {c.isInternal && <span className="text-[10px] uppercase tracking-wide bg-amber-200 text-amber-900 rounded px-1.5 py-0.5">Internal</span>}
                    <span>·</span>
                    <span>{formatDate(c.createdAt)}</span>
                  </div>
                  <div className="text-sm text-slate-800 whitespace-pre-wrap">{c.body}</div>
                </div>
              ))}

              <div className="pt-2 border-t space-y-2">
                <div className="text-[11px] text-slate-500">Posting as <span className="font-medium text-slate-700">{currentUserName}</span></div>
                <Textarea rows={3} placeholder="Add a comment..." value={commentDraft} onChange={e => setCommentDraft(e.target.value)} />
                <div className="flex items-center justify-between">
                  {isAdmin ? (
                    <label className="flex items-center gap-2 text-xs text-slate-600">
                      <input type="checkbox" checked={commentInternal} onChange={e => setCommentInternal(e.target.checked)} />
                      Internal note (team only)
                    </label>
                  ) : <span />}
                  <Button size="sm" onClick={postComment} disabled={!commentDraft.trim()}>Post comment</Button>
                </div>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader><CardTitle>Activity timeline</CardTitle></CardHeader>
            <CardBody className="space-y-2">
              {ticket.activities.length === 0 && <div className="text-sm text-slate-400">No activity yet.</div>}
              {ticket.activities.map(a => (
                <div key={a.id} className="flex gap-3 text-sm">
                  <div className="mt-1.5 h-2 w-2 rounded-full bg-brand-500 shrink-0" />
                  <div className="flex-1">
                    <div className="text-slate-800">{a.actionLabel}</div>
                    <div className="text-[11px] text-slate-500">
                      {a.actorName ? <>by <span className="font-medium text-slate-700">{a.actorName}</span> · </> : null}
                      {formatDate(a.createdAt)}
                    </div>
                  </div>
                </div>
              ))}
            </CardBody>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader><CardTitle>Details</CardTitle></CardHeader>
            <CardBody className="space-y-3 text-sm">
              <Field label="Filed by" value={ticket.creator?.name ?? ticket.creator?.email ?? ticket.customerName} />
              {isAdmin && <Field label="Contact" value={ticket.customerContact ?? '—'} />}
              {isAdmin && <Field label="Source" value={channelLabel} />}
              <Field label="Order" value={ticket.orderId ?? '—'} />
              <Field label="Product" value={ticket.productName ?? '—'} />
              <Field label="Created" value={formatDate(ticket.createdAt)} />
              <Field label="Updated" value={formatDate(ticket.updatedAt)} />
              {ticket.closedAt && <Field label="Closed" value={formatDate(ticket.closedAt)} />}
            </CardBody>
          </Card>

          {isAdmin && (
            <Card>
              <CardHeader><CardTitle>Assignment</CardTitle></CardHeader>
              <CardBody className="space-y-3">
                <div>
                  <Label>Assignee</Label>
                  <Select
                    value={ticket.assignee?.id ?? ''}
                    onChange={e => patchTicket({ assigneeId: e.target.value || null })}
                  >
                    <option value="">Unassigned</option>
                    {staff.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </Select>
                </div>
                <div>
                  <Label>Priority</Label>
                  <Select value={ticket.priority} onChange={e => patchTicket({ priority: e.target.value })}>
                    <option value="low">Low</option>
                    <option value="normal">Normal</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </Select>
                </div>
              </CardBody>
            </Card>
          )}

          {isAdmin && ticket.internalNotes && (
            <Card>
              <CardHeader><CardTitle>Internal notes</CardTitle></CardHeader>
              <CardBody>
                <p className="text-sm text-slate-700 whitespace-pre-wrap">{ticket.internalNotes}</p>
              </CardBody>
            </Card>
          )}
        </div>
      </div>

      {/* Action modal for transitions with required inputs/confirmation */}
      {actionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white shadow-xl">
            <div className="px-5 py-4 border-b">
              <div className="text-sm text-slate-500">Confirm action</div>
              <div className="text-lg font-semibold mt-0.5">{actionModal.transition.buttonLabel}</div>
              <div className="text-xs text-slate-500 mt-1">
                {ticket.currentStatus.name} → <span className="font-medium text-slate-800">{actionModal.transition.toStatus.name}</span>
              </div>
            </div>
            <div className="px-5 py-4 space-y-3">
              {actionModal.transition.requiresAssignee && (
                <div>
                  <Label>Assignee (required)</Label>
                  <Select value={actionModal.assigneeId} onChange={e => setActionModal({ ...actionModal, assigneeId: e.target.value })}>
                    <option value="">Select a teammate</option>
                    {staff.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </Select>
                </div>
              )}
              {actionModal.transition.requiresComment && (
                <div>
                  <Label>Comment (required)</Label>
                  <Textarea rows={3} value={actionModal.comment} onChange={e => setActionModal({ ...actionModal, comment: e.target.value })} placeholder="Explain the reason..." />
                </div>
              )}
              {!actionModal.transition.requiresComment && (
                <div>
                  <Label>Comment (optional)</Label>
                  <Textarea rows={3} value={actionModal.comment} onChange={e => setActionModal({ ...actionModal, comment: e.target.value })} placeholder="Leave a note..." />
                </div>
              )}
              {actionModal.transition.requiresConfirmation && !actionModal.transition.requiresComment && (
                <p className="text-xs text-slate-500">Are you sure you want to perform this action?</p>
              )}
            </div>
            <div className="px-5 py-3 border-t flex justify-end gap-2 bg-slate-50 rounded-b-xl">
              <Button variant="outline" size="sm" onClick={() => setActionModal(null)}>Cancel</Button>
              <Button
                size="sm"
                disabled={
                  (actionModal.transition.requiresComment && !actionModal.comment.trim()) ||
                  (actionModal.transition.requiresAssignee && !actionModal.assigneeId)
                }
                onClick={() => submitAction(actionModal.transition, { comment: actionModal.comment, assigneeId: actionModal.assigneeId })}
              >
                Confirm
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="text-[11px] uppercase tracking-wide text-slate-500 w-20 shrink-0 mt-0.5">{label}</div>
      <div className="text-sm text-slate-800 text-right min-w-0">{value}</div>
    </div>
  );
}
