'use client';

import { useEffect, useMemo, useState } from 'react';
import { Card, CardBody } from '@/components/ui/card';
import { Input, Select } from '@/components/ui/input';
import { SortableTicketTable, type TicketRow, type ColKey } from './sortable-table';

type Workflow = { id: string; name: string };
type Status = { id: string; name: string; workflowId: string; color: string };
type Staff = { id: string; name: string };

type Props = {
  workflows: Workflow[];
  staff: Staff[];
  statuses: Status[];
  isAdmin: boolean;
};

export function TicketListClient({ workflows, staff, statuses, isAdmin }: Props) {
  const [q, setQ] = useState('');
  const [workflowId, setWorkflowId] = useState('');
  const [statusId, setStatusId] = useState('');
  const [priority, setPriority] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const [tickets, setTickets] = useState<TicketRow[]>([]);
  const [loading, setLoading] = useState(false);

  const filteredStatuses = useMemo(
    () => (workflowId ? statuses.filter(s => s.workflowId === workflowId) : statuses),
    [workflowId, statuses]
  );

  async function load() {
    setLoading(true);
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (workflowId) params.set('workflowId', workflowId);
    if (statusId)   params.set('statusId', statusId);
    if (priority)   params.set('priority', priority);
    if (assigneeId) params.set('assigneeId', assigneeId);
    const res = await fetch('/api/tickets?' + params.toString());
    const data = await res.json();
    setTickets(data.tickets ?? []);
    setLoading(false);
  }

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  const columns: { key: ColKey; label: string }[] = isAdmin ? [
    { key: 'ticketNumber', label: 'Ticket' },
    { key: 'subject',      label: 'Subject' },
    { key: 'creator',      label: 'Filed by' },
    { key: 'workflow',     label: 'Workflow' },
    { key: 'status',       label: 'Status' },
    { key: 'priority',     label: 'Priority' },
    { key: 'assignee',     label: 'Assignee' },
    { key: 'createdAt',    label: 'Created' }
  ] : [
    { key: 'ticketNumber', label: 'Ticket' },
    { key: 'subject',      label: 'Subject' },
    { key: 'workflow',     label: 'Type' },
    { key: 'status',       label: 'Status' },
    { key: 'priority',     label: 'Priority' },
    { key: 'createdAt',    label: 'Created' }
  ];

  return (
    <div className="space-y-4">
      <Card>
        <CardBody>
          <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
            <div className="col-span-2 md:col-span-2">
              <Input
                placeholder="Search ticket, subject, order..."
                value={q}
                onChange={e => setQ(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && load()}
              />
            </div>
            <Select value={workflowId} onChange={e => { setWorkflowId(e.target.value); setStatusId(''); }}>
              <option value="">All workflows</option>
              {workflows.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
            </Select>
            <Select value={statusId} onChange={e => setStatusId(e.target.value)}>
              <option value="">All statuses</option>
              {filteredStatuses.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
            <Select value={priority} onChange={e => setPriority(e.target.value)}>
              <option value="">Any priority</option>
              <option value="urgent">Urgent</option>
              <option value="high">High</option>
              <option value="normal">Normal</option>
              <option value="low">Low</option>
            </Select>
            {isAdmin ? (
              <Select value={assigneeId} onChange={e => setAssigneeId(e.target.value)}>
                <option value="">Any assignee</option>
                {staff.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </Select>
            ) : <div />}
          </div>
          <div className="flex items-center gap-2 mt-3">
            <button onClick={load} className="inline-flex h-8 items-center rounded-md bg-brand-600 px-3 text-xs font-medium text-white hover:bg-brand-700">Apply filters</button>
            <button
              onClick={() => { setQ(''); setWorkflowId(''); setStatusId(''); setPriority(''); setAssigneeId(''); setTimeout(load, 0); }}
              className="inline-flex h-8 items-center rounded-md border bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >Reset</button>
            <span className="ml-auto text-xs text-slate-500">Click any column header to sort.</span>
          </div>
        </CardBody>
      </Card>

      <Card>
        {loading
          ? <div className="px-4 py-10 text-center text-slate-400 text-sm">Loading...</div>
          : <SortableTicketTable tickets={tickets} columns={columns} emptyText="No tickets match these filters." />
        }
      </Card>
    </div>
  );
}
