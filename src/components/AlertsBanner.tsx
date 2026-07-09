import { useState } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle, ChevronDown } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { computePacing, daysUntilDate } from '../lib/pacing';
import { taskDueDate, todayStr } from '../lib/utils';
import type { AlertItem, FullEvent, MilestoneKey } from '../lib/types';

const MILESTONE_LABELS: Record<MilestoneKey, string> = {
  date_secured:   'Date secured',
  page_created:   'Page created',
  venue_secured:  'Venue secured',
  page_approved:  'Page approved',
};

const MAX_VISIBLE = 3;

function computeAlerts(ev: FullEvent, settings: ReturnType<typeof useApp>['settings']): AlertItem[] {
  const alerts: AlertItem[] = [];
  const dLeft = daysUntilDate(ev.date);

  // Cancellations — kept individual since each needs its own acknowledge action.
  ev.attendees.forEach(a => {
    if (a.status === 'cancelled' && !a.alert_acknowledged) {
      alerts.push({ id: `cancel-${a.id}`, severity: 'critical', text: `${a.name} cancelled — seat now open.`, kind: 'cancellation', attendeeId: a.id });
    }
    if (a.late_note && a.status !== 'removed') {
      alerts.push({ id: `note-${a.id}`, severity: 'watch', text: `${a.name}: "${a.late_note}"` });
    }
  });

  // Overdue / blocked tasks — grouped into one line each instead of one row per task.
  const today = todayStr();
  const overdueTasks = ev.tasks.filter(t => t.status !== 'done' && taskDueDate(ev.date, t.offset_days) < today);
  if (overdueTasks.length > 0) {
    alerts.push({
      id: 'tasks-overdue',
      severity: dLeft <= 3 ? 'critical' : 'watch',
      text: `${overdueTasks.length} task${overdueTasks.length === 1 ? '' : 's'} overdue: ${overdueTasks.slice(0, 3).map(t => `"${t.name}"`).join(', ')}${overdueTasks.length > 3 ? `, +${overdueTasks.length - 3} more` : ''}`,
    });
  }
  const blockedTasks = ev.tasks.filter(t => t.status === 'blocked');
  if (blockedTasks.length > 0) {
    alerts.push({ id: 'tasks-blocked', severity: 'watch', text: `${blockedTasks.length} task${blockedTasks.length === 1 ? '' : 's'} blocked.` });
  }

  // Pending / rejected approvals — grouped.
  const pendingApprovals = ev.approvals.filter(a => a.status === 'pending' && dLeft <= 5 && dLeft >= 0);
  if (pendingApprovals.length > 0) {
    alerts.push({
      id: 'approvals-pending',
      severity: dLeft <= 2 ? 'critical' : 'watch',
      text: `${pendingApprovals.length} approval${pendingApprovals.length === 1 ? '' : 's'} still pending: ${pendingApprovals.map(a => a.stage).join(', ')}`,
    });
  }
  const rejectedApprovals = ev.approvals.filter(a => a.status === 'rejected');
  if (rejectedApprovals.length > 0) {
    alerts.push({
      id: 'approvals-rejected',
      severity: 'critical',
      text: `${rejectedApprovals.length} approval${rejectedApprovals.length === 1 ? '' : 's'} rejected — needs resolution: ${rejectedApprovals.map(a => a.stage).join(', ')}`,
    });
  }

  // Unbooked venue near date
  const venueStatus = ev.venue?.status;
  if ((!venueStatus || venueStatus === 'not_booked') && dLeft <= 14 && dLeft >= 0) {
    alerts.push({ id: 'venue', severity: dLeft <= 7 ? 'critical' : 'watch', text: `Venue not yet booked — ${dLeft} day${dLeft === 1 ? '' : 's'} out.` });
  }

  // Open milestones — one consolidated line instead of one per milestone.
  const milestones = ev.milestones ?? {};
  const openMilestones = (Object.keys(MILESTONE_LABELS) as MilestoneKey[]).filter(k => !milestones[k]?.done);
  if (openMilestones.length > 0 && dLeft <= 14 && dLeft >= 0) {
    alerts.push({
      id: 'milestones-open',
      severity: dLeft <= 5 ? 'critical' : 'watch',
      text: `${openMilestones.length} of 4 milestones still open: ${openMilestones.map(k => MILESTONE_LABELS[k]).join(', ')}`,
    });
  }

  // Critical pacing
  const p = computePacing(ev, settings);
  if (p.zone === 'critical') {
    alerts.push({ id: 'pacing', severity: 'critical', text: `Attendance is critically behind pace — ${p.confirmed}/${p.target} confirmed at T-${p.daysLeft}.` });
  }

  return alerts.sort((a, b) => (a.severity === b.severity ? 0 : a.severity === 'critical' ? -1 : 1));
}

interface Props { ev: FullEvent }

export default function AlertsBanner({ ev }: Props) {
  const { settings, updateAttendee } = useApp();
  const alerts = computeAlerts(ev, settings);
  const [expanded, setExpanded] = useState(false);

  if (alerts.length === 0) {
    return (
      <div className="flex items-center gap-2.5 px-4 py-3 bg-safe-tint text-safe-text rounded-lg mb-5 text-[12.5px] font-medium">
        <CheckCircle size={15} />
        No open alerts — nothing urgent needs attention right now.
      </div>
    );
  }

  const visible = expanded ? alerts : alerts.slice(0, MAX_VISIBLE);
  const hiddenCount = alerts.length - visible.length;

  return (
    <div className="flex flex-col gap-2 mb-5">
      {visible.map(a => (
        <div
          key={a.id}
          className={`flex items-start justify-between gap-3 px-4 py-3 rounded-lg border bg-white shadow-card ${
            a.severity === 'critical'
              ? 'border-l-4 border-critical/20 border-l-critical'
              : 'border-l-4 border-watch/20 border-l-watch'
          }`}
        >
          <div className="flex items-start gap-2.5">
            {a.severity === 'critical' ? (
              <AlertCircle size={15} className="text-critical shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle size={15} className="text-watch shrink-0 mt-0.5" />
            )}
            <span className="text-[12.5px] text-ink leading-snug">{a.text}</span>
          </div>
          {a.kind === 'cancellation' && a.attendeeId && (
            <button
              onClick={() => updateAttendee(ev.id, a.attendeeId!, { alert_acknowledged: true })}
              className="shrink-0 text-[12px] font-medium px-3 py-1 rounded-md border border-[#E5E7EB] hover:bg-[#F5F6F4] transition-colors"
            >
              Acknowledge
            </button>
          )}
        </div>
      ))}
      {hiddenCount > 0 && (
        <button
          onClick={() => setExpanded(true)}
          className="flex items-center justify-center gap-1.5 text-[12px] font-medium text-muted hover:text-ink px-3 py-2 rounded-lg border border-dashed border-[#D1D5DB] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <ChevronDown size={13} />
          +{hiddenCount} more alert{hiddenCount === 1 ? '' : 's'}
        </button>
      )}
    </div>
  );
}
