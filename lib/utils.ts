import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const PRIORITIES = ['low', 'normal', 'high', 'urgent'] as const;
export type Priority = (typeof PRIORITIES)[number];

export const PRIORITY_META: Record<Priority, { label: string; color: string; ring: string }> = {
  low:    { label: 'Low',    color: 'bg-slate-100 text-slate-700',  ring: 'ring-slate-200' },
  normal: { label: 'Normal', color: 'bg-blue-50 text-blue-700',     ring: 'ring-blue-100' },
  high:   { label: 'High',   color: 'bg-amber-50 text-amber-700',   ring: 'ring-amber-100' },
  urgent: { label: 'Urgent', color: 'bg-red-50 text-red-700',       ring: 'ring-red-100' }
};

export const SOURCE_CHANNELS = [
  { value: 'facebook', label: 'Facebook' },
  { value: 'email',    label: 'Email' },
  { value: 'call',     label: 'Call' },
  { value: 'website',  label: 'Website' },
  { value: 'walk_in',  label: 'Walk-in' },
  { value: 'other',    label: 'Other' }
] as const;

export const STATUS_CATEGORIES = [
  { value: 'open',         label: 'Open',         color: '#3b82f6' },
  { value: 'in_progress',  label: 'In Progress',  color: '#f59e0b' },
  { value: 'resolved',     label: 'Resolved',     color: '#10b981' },
  { value: 'closed',       label: 'Closed',       color: '#64748b' }
] as const;

export function formatDate(d: Date | string | null | undefined) {
  if (!d) return '—';
  const date = typeof d === 'string' ? new Date(d) : d;
  return date.toLocaleString('en-US', {
    year: 'numeric', month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit'
  });
}

export function relativeTime(d: Date | string | null | undefined) {
  if (!d) return '';
  const date = typeof d === 'string' ? new Date(d) : d;
  const diff = Date.now() - date.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString();
}
