export function StatusChip({ name, color }: { name: string; color: string }) {
  return (
    <span className="status-chip">
      <span className="status-dot" style={{ background: color }} />
      {name}
    </span>
  );
}

export function PriorityChip({ priority }: { priority: string }) {
  const map: Record<string, string> = {
    low:    'bg-slate-100 text-slate-700',
    normal: 'bg-blue-50 text-blue-700',
    high:   'bg-amber-50 text-amber-700',
    urgent: 'bg-red-50 text-red-700'
  };
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium capitalize ${map[priority] ?? map.normal}`}>
      {priority}
    </span>
  );
}
