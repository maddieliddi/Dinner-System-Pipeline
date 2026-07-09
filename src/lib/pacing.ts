import type { CurvePoint, EventType, FullEvent, PacingInfo, Settings, Zone } from './types';

export const EVENT_TYPE_CONFIG: Record<EventType, { label: string; color: string; defaultTarget: number }> = {
  learn_go:   { label: 'Learn & Go',          color: '#5B8AA6', defaultTarget: 15 },
  dinner:     { label: 'Dinner',              color: '#2F5D8A', defaultTarget: 20 },
  elevated:   { label: 'Elevated Experience', color: '#7A5DA6', defaultTarget: 20 },
  activation: { label: 'Activation',          color: '#B5750E', defaultTarget: 45 },
  forum:      { label: 'Forum',               color: '#2E7D4F', defaultTarget: 65 },
};

// Independent 6-week audience-acquisition checkpoint schedule. Separate from
// DEFAULT_CURVE below (which drives the existing Pacing panel/zones) so this
// doesn't change any existing pacing behavior.
export interface AcquisitionCheckpoint { week: number; daysBefore: number; pct: number }
export const ACQUISITION_SCHEDULE: AcquisitionCheckpoint[] = [
  { week: 6, daysBefore: 42, pct: 10 },
  { week: 5, daysBefore: 35, pct: 25 },
  { week: 4, daysBefore: 28, pct: 40 },
  { week: 3, daysBefore: 21, pct: 60 },
  { week: 2, daysBefore: 14, pct: 80 },
  { week: 1, daysBefore: 7,  pct: 95 },
  { week: 0, daysBefore: 0,  pct: 100 },
];

export const DEFAULT_CURVE: CurvePoint[] = [
  { daysBefore: 21, pct: 10 },
  { daysBefore: 14, pct: 35 },
  { daysBefore: 10, pct: 55 },
  { daysBefore: 7,  pct: 75 },
  { daysBefore: 5,  pct: 90 },
  { daysBefore: 3,  pct: 100 },
  { daysBefore: 0,  pct: 100 },
];

export function daysUntilDate(dateStr: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const d = new Date(dateStr + 'T00:00:00');
  return Math.round((d.getTime() - today.getTime()) / 86400000);
}

export function interpolateCurve(curve: CurvePoint[], daysBefore: number): number {
  const sorted = [...curve].sort((a, b) => b.daysBefore - a.daysBefore);
  if (sorted.length === 0) return 0;
  if (daysBefore >= sorted[0].daysBefore) return sorted[0].pct;
  if (daysBefore <= sorted[sorted.length - 1].daysBefore) return sorted[sorted.length - 1].pct;
  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (daysBefore <= a.daysBefore && daysBefore >= b.daysBefore) {
      const span = a.daysBefore - b.daysBefore;
      if (span === 0) return b.pct;
      const t = (daysBefore - b.daysBefore) / span;
      return b.pct + t * (a.pct - b.pct);
    }
  }
  return sorted[sorted.length - 1].pct;
}

export function getEffectiveTarget(ev: FullEvent, settings: Settings): number {
  return ev.target_override ?? settings.targets[ev.type] ?? EVENT_TYPE_CONFIG[ev.type].defaultTarget;
}

export function getConfirmedCount(ev: FullEvent): number {
  if (ev.confirmed_override != null) return ev.confirmed_override;
  return ev.attendees.filter(a => a.status === 'confirmed').length;
}

export function computePacing(ev: FullEvent, settings: Settings): PacingInfo {
  const curve = settings.curve.length > 0 ? settings.curve : DEFAULT_CURVE;
  const target = getEffectiveTarget(ev, settings);
  const days = daysUntilDate(ev.date);
  const confirmed = getConfirmedCount(ev);
  const actualPct = target > 0 ? (confirmed / target) * 100 : 0;
  const expPct = interpolateCurve(curve, Math.max(days, 0));
  const diff = actualPct - expPct;

  let zone: Zone = 'safe';
  if (days < 0) zone = 'past';
  else if (diff < -20) zone = 'critical';
  else if (diff < -5) zone = 'watch';

  return { target, daysLeft: days, confirmed, actualPct, expectedPct: expPct, diff, zone };
}

export function zoneColor(zone: Zone): string {
  switch (zone) {
    case 'safe':     return 'var(--tw-colors-safe, #16A34A)';
    case 'watch':    return 'var(--tw-colors-watch, #D97706)';
    case 'critical': return 'var(--tw-colors-critical, #DC2626)';
    default:         return '#9AA0A6';
  }
}

export function zoneBg(zone: Zone): string {
  switch (zone) {
    case 'safe':     return '#16A34A';
    case 'watch':    return '#D97706';
    case 'critical': return '#DC2626';
    default:         return '#9AA0A6';
  }
}

export function zoneLabel(zone: Zone): string {
  switch (zone) {
    case 'safe':     return 'Safe zone';
    case 'watch':    return 'Push zone';
    case 'critical': return 'Critical';
    default:         return 'Past';
  }
}

export function zoneBadgeClass(zone: Zone): string {
  switch (zone) {
    case 'safe':     return 'bg-safe text-white';
    case 'watch':    return 'bg-watch text-white';
    case 'critical': return 'bg-critical text-white';
    default:         return 'bg-[#9AA0A6] text-white';
  }
}

export function pressureNote(info: PacingInfo): { cls: string; text: string } | null {
  if (info.zone === 'past') return null;
  if (info.zone === 'safe') return {
    cls: 'bg-safe-tint text-safe-text',
    text: `On pace. ${info.confirmed}/${info.target} confirmed at T-${info.daysLeft} — ahead of or within range of the ${Math.round(info.expectedPct)}% benchmark. Keep monitoring at the next checkpoint.`,
  };
  if (info.zone === 'watch') return {
    cls: 'bg-watch-tint text-watch-text',
    text: `Behind pace. ${info.confirmed}/${info.target} confirmed (${Math.round(info.actualPct)}%) vs. an expected ${Math.round(info.expectedPct)}% at T-${info.daysLeft}. Start active outreach now — assign more leads or widen the invite list before this slips into critical.`,
  };
  return {
    cls: 'bg-critical-tint text-critical-text',
    text: `Critical gap. ${info.confirmed}/${info.target} confirmed (${Math.round(info.actualPct)}%) vs. an expected ${Math.round(info.expectedPct)}% at T-${info.daysLeft}. Escalate: pull in additional owners, expand the lead pool, or flag to your manager that the date or target may need to adjust.`,
  };
}
