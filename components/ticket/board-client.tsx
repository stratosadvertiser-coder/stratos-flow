'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  useDraggable,
  useDroppable,
  closestCenter,
  type DragStartEvent,
  type DragEndEvent
} from '@dnd-kit/core';
import { PriorityChip } from '@/components/ui/status-chip';
import { Input, Select, Textarea, Label } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { relativeTime, cn } from '@/lib/utils';

type Status = { id: string; name: string; color: string; orderIndex: number; category: string };

type Transition = {
  id: string;
  fromStatusId: string;
  toStatusId: string;
  buttonLabel: string;
  buttonColor: string;
  requiresComment: boolean;
  requiresConfirmation: boolean;
  requiresAssignee: boolean;
  toStatus: Status;
};

type Ticket = {
  id: string;
  ticketNumber: string;
  subject: string;
  priority: string;
  createdAt: string;
  currentStatusId: string;
  customerName: string;
  assignee?: { id?: string; name: string } | null;
};

type Workflow = {
  id: string;
  name: string;
  statuses: Status[];
  transitions: Transition[];
  tickets: Ticket[];
};

type Staff = { id: string; name: string };

export function BoardClient({
  workflows,
  workflow,
  staff
}: {
  workflows: { id: string; name: string }[];
  workflow: Workflow;
  staff: Staff[];
}) {
  const router = useRouter();
  const sp = useSearchParams();

  // Local optimistic copy of tickets so the card moves instantly, rolls back on error.
  const [tickets, setTickets] = useState<Ticket[]>(workflow.tickets);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ kind: 'error' | 'info'; text: string } | null>(null);

  // Modal state for when a drop needs a chooser / comment / assignee
  const [modal, setModal] = useState<null | {
    ticket: Ticket;
    fromStatusId: string;
    toStatusId: string;
    candidates: Transition[];
    selectedId: string;
    comment: string;
    assigneeId: string;
  }>(null);

  // Index transitions by "from→to" for O(1) lookup
  const transitionsByEdge = useMemo(() => {
    const map = new Map<string, Transition[]>();
    for (const t of workflow.transitions) {
      const k = `${t.fromStatusId}->${t.toStatusId}`;
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(t);
    }
    return map;
  }, [workflow.transitions]);

  const statusById = useMemo(
    () => new Map(workflow.statuses.map(s => [s.id, s])),
    [workflow.statuses]
  );

  const ticketsByStatus = useMemo(() => {
    const m = new Map<string, Ticket[]>();
    for (const s of workflow.statuses) m.set(s.id, []);
    for (const t of tickets) m.get(t.currentStatusId)?.push(t);
    return m;
  }, [tickets, workflow.statuses]);

  const activeTicket = activeId ? tickets.find(t => t.id === activeId) ?? null : null;

  // 6px activation distance prevents accidental drags on click (so Link-like clicks still navigate).
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor)
  );

  function switchWorkflow(id: string) {
    const next = new URLSearchParams(sp?.toString());
    next.set('workflowId', id);
    router.push('/tickets/board?' + next.toString());
  }

  async function runTransition(params: {
    ticketId: string;
    transitionId: string;
    fromStatusId: string;
    toStatusId: string;
    comment?: string;
    assigneeId?: string | null;
  }) {
    // Optimistic: update the card immediately.
    setTickets(prev => prev.map(t => t.id === params.ticketId ? { ...t, currentStatusId: params.toStatusId } : t));

    const res = await fetch(`/api/tickets/${params.ticketId}/transitions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        transitionId: params.transitionId,
        comment: params.comment,
        assigneeId: params.assigneeId ?? null
      })
    });

    if (!res.ok) {
      // Roll back
      setTickets(prev => prev.map(t => t.id === params.ticketId ? { ...t, currentStatusId: params.fromStatusId } : t));
      const data = await res.json().catch(() => ({}));
      setBanner({ kind: 'error', text: `Move failed: ${data.error ?? res.statusText}` });
      return false;
    }
    router.refresh();
    return true;
  }

  function handleDragStart(e: DragStartEvent) {
    setActiveId(String(e.active.id));
    setBanner(null);
  }

  function handleDragOver(e: { over: { id: string | number } | null }) {
    setOverId(e.over?.id ? String(e.over.id) : null);
  }

  async function handleDragEnd(e: DragEndEvent) {
    const ticketId = String(e.active.id);
    const overStatusId = e.over?.id ? String(e.over.id) : null;
    setActiveId(null);
    setOverId(null);
    if (!overStatusId) return;

    const ticket = tickets.find(t => t.id === ticketId);
    if (!ticket) return;

    const fromStatusId = ticket.currentStatusId;
    if (fromStatusId === overStatusId) return; // dropped in same column

    const candidates = transitionsByEdge.get(`${fromStatusId}->${overStatusId}`) ?? [];
    const fromName = statusById.get(fromStatusId)?.name ?? 'status';
    const toName   = statusById.get(overStatusId)?.name ?? 'status';

    if (candidates.length === 0) {
      setBanner({
        kind: 'error',
        text: `No transition is defined from "${fromName}" to "${toName}". Add one in Admin → Workflows.`
      });
      return;
    }

    // If exactly one candidate with no friction, commit directly.
    const onlyOne = candidates.length === 1 ? candidates[0] : null;
    if (
      onlyOne &&
      !onlyOne.requiresComment &&
      !onlyOne.requiresConfirmation &&
      !onlyOne.requiresAssignee
    ) {
      await runTransition({
        ticketId,
        transitionId: onlyOne.id,
        fromStatusId,
        toStatusId: overStatusId
      });
      return;
    }

    // Otherwise open the modal: chooser + required inputs.
    setModal({
      ticket,
      fromStatusId,
      toStatusId: overStatusId,
      candidates,
      selectedId: (onlyOne ?? candidates[0]).id,
      comment: '',
      assigneeId: ticket.assignee && 'id' in ticket.assignee && ticket.assignee.id
        ? ticket.assignee.id
        : ''
    });
  }

  async function confirmModal() {
    if (!modal) return;
    const chosen = modal.candidates.find(c => c.id === modal.selectedId);
    if (!chosen) return;

    if (chosen.requiresComment && !modal.comment.trim()) {
      setBanner({ kind: 'error', text: 'A comment is required for this transition.' });
      return;
    }
    if (chosen.requiresAssignee && !modal.assigneeId && !(modal.ticket.assignee && 'id' in modal.ticket.assignee && modal.ticket.assignee.id)) {
      setBanner({ kind: 'error', text: 'An assignee is required for this transition.' });
      return;
    }

    const ok = await runTransition({
      ticketId: modal.ticket.id,
      transitionId: chosen.id,
      fromStatusId: modal.fromStatusId,
      toStatusId: modal.toStatusId,
      comment: modal.comment,
      assigneeId: modal.assigneeId || null
    });
    if (ok) setModal(null);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <span className="text-xs text-slate-500">Workflow:</span>
        <Select value={workflow.id} onChange={e => switchWorkflow(e.target.value)} className="w-64">
          {workflows.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
        </Select>
        <Link href="/tickets/new" className="ml-auto inline-flex h-8 items-center rounded-md bg-brand-600 px-3 text-xs font-medium text-white hover:bg-brand-700">+ New Ticket</Link>
      </div>

      {banner && (
        <div className={cn(
          'rounded-md border px-3 py-2 text-sm flex items-center justify-between',
          banner.kind === 'error' ? 'border-red-200 bg-red-50 text-red-700' : 'border-blue-200 bg-blue-50 text-blue-700'
        )}>
          <span>{banner.text}</span>
          <button onClick={() => setBanner(null)} className="text-xs opacity-70 hover:opacity-100">Dismiss</button>
        </div>
      )}

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
        onDragCancel={() => { setActiveId(null); setOverId(null); }}
      >
        <div className="flex gap-4 overflow-x-auto scroll-thin pb-4">
          {workflow.statuses.map(s => {
            const list = ticketsByStatus.get(s.id) ?? [];
            // Highlight: green if this column accepts the active ticket, red if it doesn't.
            let dropHint: 'valid' | 'invalid' | null = null;
            if (activeId && activeTicket && activeTicket.currentStatusId !== s.id) {
              const edgeKey = `${activeTicket.currentStatusId}->${s.id}`;
              dropHint = (transitionsByEdge.get(edgeKey)?.length ?? 0) > 0 ? 'valid' : 'invalid';
            }
            return (
              <Column
                key={s.id}
                status={s}
                tickets={list}
                isOver={overId === s.id}
                dropHint={dropHint}
              />
            );
          })}
        </div>

        <DragOverlay>
          {activeTicket ? <TicketCard ticket={activeTicket} dragging /> : null}
        </DragOverlay>
      </DndContext>

      {modal && (
        <TransitionModal
          modal={modal}
          statusById={statusById}
          staff={staff}
          onChange={setModal}
          onConfirm={confirmModal}
          onCancel={() => setModal(null)}
        />
      )}
    </div>
  );
}

function Column({
  status,
  tickets,
  isOver,
  dropHint
}: {
  status: Status;
  tickets: Ticket[];
  isOver: boolean;
  dropHint: 'valid' | 'invalid' | null;
}) {
  const { setNodeRef } = useDroppable({ id: status.id });

  const ringClass =
    isOver && dropHint === 'valid'   ? 'ring-2 ring-emerald-400 bg-emerald-50/30' :
    isOver && dropHint === 'invalid' ? 'ring-2 ring-red-300 bg-red-50/30' :
    dropHint === 'valid'             ? 'ring-1 ring-emerald-200' :
    dropHint === 'invalid'           ? 'ring-1 ring-red-200 opacity-60' :
    '';

  return (
    <div
      ref={setNodeRef}
      className={cn(
        'w-72 shrink-0 rounded-xl border bg-white card-shadow flex flex-col max-h-[calc(100vh-220px)] transition',
        ringClass
      )}
    >
      <div className="px-3 py-2.5 border-b flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="status-dot" style={{ background: status.color }} />
          <span className="text-sm font-medium">{status.name}</span>
        </div>
        <span className="text-[11px] text-slate-500 bg-slate-100 rounded px-1.5 py-0.5">{tickets.length}</span>
      </div>
      <div className="p-2 space-y-2 overflow-y-auto scroll-thin flex-1">
        {tickets.length === 0 && (
          <div className="text-xs text-slate-400 px-2 py-6 text-center">
            {dropHint === 'valid' ? 'Drop here' : 'No tickets here.'}
          </div>
        )}
        {tickets.map(t => <DraggableCard key={t.id} ticket={t} />)}
      </div>
    </div>
  );
}

function DraggableCard({ ticket }: { ticket: Ticket }) {
  const { setNodeRef, listeners, attributes, isDragging } = useDraggable({ id: ticket.id });
  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      className={cn(isDragging && 'opacity-30')}
    >
      <TicketCard ticket={ticket} />
    </div>
  );
}

function TicketCard({ ticket, dragging }: { ticket: Ticket; dragging?: boolean }) {
  return (
    <div className={cn(
      'rounded-lg border bg-white hover:border-brand-400 hover:shadow-sm transition cursor-grab active:cursor-grabbing',
      dragging && 'shadow-lg ring-2 ring-brand-300 rotate-1'
    )}>
      <div className="px-3 py-2">
        <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono">
          <span>{ticket.ticketNumber}</span>
          <PriorityChip priority={ticket.priority} />
        </div>
        {/* We use a regular anchor here rather than Link to avoid conflicting with drag gestures. Click still works below the 6px activation distance. */}
        <a
          href={`/tickets/${ticket.id}`}
          onClick={e => { if (dragging) e.preventDefault(); }}
          className="block text-sm font-medium text-slate-800 mt-1 line-clamp-2 hover:text-brand-600"
        >
          {ticket.subject}
        </a>
        <div className="text-[11px] text-slate-500 mt-1">{ticket.customerName}</div>
        <div className="text-[10px] text-slate-400 mt-2 flex items-center justify-between">
          <span>{ticket.assignee?.name ?? 'Unassigned'}</span>
          <span>{relativeTime(ticket.createdAt)}</span>
        </div>
      </div>
    </div>
  );
}

function TransitionModal({
  modal,
  statusById,
  staff,
  onChange,
  onConfirm,
  onCancel
}: {
  modal: NonNullable<Parameters<typeof Object>[0]> & any; // type-narrow below via chosen
  statusById: Map<string, Status>;
  staff: Staff[];
  onChange: (v: any) => void;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const chosen: Transition | undefined = modal.candidates.find((c: Transition) => c.id === modal.selectedId);
  const fromName = statusById.get(modal.fromStatusId)?.name ?? '—';
  const toName   = statusById.get(modal.toStatusId)?.name   ?? '—';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <div className="w-full max-w-md rounded-xl bg-white shadow-xl">
        <div className="px-5 py-4 border-b">
          <div className="text-sm text-slate-500">Confirm move</div>
          <div className="text-lg font-semibold mt-0.5">
            {fromName} <span className="text-slate-400">→</span> <span className="text-slate-800">{toName}</span>
          </div>
          <div className="text-xs text-slate-500 mt-1 font-mono">{modal.ticket.ticketNumber} · {modal.ticket.subject}</div>
        </div>
        <div className="px-5 py-4 space-y-3">
          {modal.candidates.length > 1 && (
            <div>
              <Label>Choose transition</Label>
              <Select
                value={modal.selectedId}
                onChange={e => onChange({ ...modal, selectedId: e.target.value })}
              >
                {modal.candidates.map((c: Transition) => (
                  <option key={c.id} value={c.id}>{c.buttonLabel}</option>
                ))}
              </Select>
            </div>
          )}

          {chosen?.requiresAssignee && (
            <div>
              <Label>Assignee (required)</Label>
              <Select
                value={modal.assigneeId}
                onChange={e => onChange({ ...modal, assigneeId: e.target.value })}
              >
                <option value="">Select a teammate</option>
                {staff.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </Select>
            </div>
          )}

          {chosen?.requiresComment ? (
            <div>
              <Label>Comment (required)</Label>
              <Textarea
                rows={3}
                value={modal.comment}
                onChange={e => onChange({ ...modal, comment: e.target.value })}
                placeholder="Explain the reason..."
              />
            </div>
          ) : (
            <div>
              <Label>Comment (optional)</Label>
              <Textarea
                rows={3}
                value={modal.comment}
                onChange={e => onChange({ ...modal, comment: e.target.value })}
                placeholder="Leave a note..."
              />
            </div>
          )}

          {chosen?.requiresConfirmation && !chosen.requiresComment && !chosen.requiresAssignee && (
            <p className="text-xs text-slate-500">Are you sure you want to perform this action?</p>
          )}
        </div>
        <div className="px-5 py-3 border-t flex justify-end gap-2 bg-slate-50 rounded-b-xl">
          <Button variant="outline" size="sm" onClick={onCancel}>Cancel</Button>
          <Button
            size="sm"
            disabled={
              (chosen?.requiresComment && !modal.comment.trim()) ||
              (chosen?.requiresAssignee && !modal.assigneeId)
            }
            onClick={onConfirm}
            style={chosen ? { background: chosen.buttonColor } : undefined}
            className="text-white"
          >
            {chosen?.buttonLabel ?? 'Confirm'}
          </Button>
        </div>
      </div>
    </div>
  );
}
