export function todayStr(): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString().slice(0, 10);
}

export function formatDate(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatDateShort(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr + 'T00:00:00');
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function daysSince(dateStr: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const d = new Date(dateStr + 'T00:00:00');
  return Math.round((today.getTime() - d.getTime()) / 86400000);
}

export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6);
}

const AVATAR_COLORS = [
  '#3B5BDB', '#7C5DA6', '#0F9B8E', '#D97706',
  '#DB4C6B', '#2E7D93', '#6B7FD7', '#B5750E',
];

export function avatarInitials(name: string): string {
  const parts = (name || '').trim().split(/\s+/);
  if (!parts[0]) return '?';
  return (parts[0][0] + (parts[1] ? parts[1][0] : '')).toUpperCase();
}

export function avatarColor(name: string): string {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}

export function getDeviceId(): string {
  const key = 'sincusa_device_id';
  let id = localStorage.getItem(key);
  if (!id) {
    id = uid() + uid();
    localStorage.setItem(key, id);
  }
  return id;
}

export function mondayOf(d: Date): Date {
  const dt = new Date(d);
  const day = dt.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  dt.setDate(dt.getDate() + diff);
  dt.setHours(0, 0, 0, 0);
  return dt;
}

export function weekIndexForOffset(eventDate: string, offsetDays: number): number {
  const due = new Date(eventDate + 'T00:00:00');
  due.setDate(due.getDate() + offsetDays);
  const evDate = new Date(eventDate + 'T00:00:00');
  const mDue = mondayOf(due);
  const mEvent = mondayOf(evDate);
  return Math.round((mDue.getTime() - mEvent.getTime()) / (7 * 86400000));
}

export function weekDateRange(eventDate: string, weekIdx: number): string {
  const evDate = new Date(eventDate + 'T00:00:00');
  const mEvent = mondayOf(evDate);
  const start = new Date(mEvent);
  start.setDate(start.getDate() + weekIdx * 7);
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  const fmt = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return `${fmt(start)} – ${fmt(end)}`;
}

export function taskDueDate(eventDate: string, offsetDays: number): string {
  return addDays(eventDate, offsetDays);
}

export function clamp(val: number, min: number, max: number): number {
  return Math.min(Math.max(val, min), max);
}
