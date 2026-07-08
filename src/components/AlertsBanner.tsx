import { AlertCircle, AlertTriangle, CheckCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { computePacing, daysUntilDate } from '../lib/pacing';
import { taskDueDate, todayStr } from '../lib/utils';
import type { AlertItem, FullEvent } from '../lib/types';

function computeAlerts(ev: FullEvent, settings: ReturnType<typeof useApp>['settings']): AlertItem[] {
  const alerts: AlertItem[] = [];
  const dLeft = daysUntilDate(ev.date);

  // Cancellations
  ev.attendees.forEach(a => {
    if (a.status === 'cancelled' && !a.alert_acknowledged) {
      alerts.push({ id: `cancel-${a.id}`, severity: 'critical', text: `${a.name} cancelled — seat now open.`, kind: 'cancellation', attendeeId: a.id });
    }
    if (a.late_note && a.status !== 'removed') {
      alerts.push({ id: `note-${a.id}`, severity: 'watch', text: `${a.name}: "${a.late_note}"` });
    }
  });

  // Overdue / blocked tasks
  const today = todayStr();
  ev.tasks.forEach(t => {
    if (t.status === 'done') return;
    const dueDate = taskDueDate(ev.date, t.offset_days);
    if (dueDate < today) {
      alerts.push({ id: `task-${t.id}`, severity: dLeft <= 3 ? 'critical' : 'watch', text: `Overdue: "${t.name}" (owner: ${t.owner})` });
    } else if (t.status === 'blocked') {
      alerts.push({ id: `blocked-${t.id}`, severity: 'watch', text: `Blocked: "${t.name}" (owner: ${t.owner})` });
    }
  });

  // Pending approvals near the date
  ev.approvals.forEach(a => {
    if (a.status === 'pending' && dLeft <= 5 && dLeft >= 0) {
      alerts.push({ id: `appr-${a.id}`, severity: dLeft <= 2 ? 'critical' : 'watch', text: `Approval still pending: "${a.stage}" (${a.approver})` });
    }
    if (a.status === 'rejected') {
      alerts.push({ id: `rejected-${a.id}`, severity: 'critical', text: `Approval rejected: "${a.stage}" — needs resolution.` });
    }
  });

  // Unbooked venue near date
  const venueStatus = ev.venue?.status;
  if ((!venueStatus || venueStatus === 'not_booked') && dLeft <= 14 && dLeft >= 0) {
    alerts.push({ id: 'venue', severity: dLeft <= 7 ? 'critical' : 'watch', text: `Venue not yet booked — ${dLeft} day${dLeft === 1 ? '' : 's'} out.` });
  }

  // Critical pacing
  const p = computePacing(ev, settings);
  if (p.zone === 'critical') {
    alerts.push({ id: 'pacing', severity: 'critical', text: `Attendance is critically behind pace — ${p.confirmed}/${p.target} confirmed at T-${p.daysLeft}.` });
  }

  return alerts;
}

interface Props { ev: FullEvent }

export default function AlertsBanner({ ev }: Props) {
  const { settings, updateAttendee } = useApp();
  const alerts = computeAlerts(ev, settings);

  if (alerts.length === 0) {
    return (
      <div className="flex items-center gap-2.5 px-4 py-3 bg-safe-tint text-safe-text rounded-lg mb-5 text-[12.5px] font-medium">
        <CheckCircle size={15} />
        No open alerts — nothing urgent needs attention right now.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2 mb-5">
      {alerts.map(a => (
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
    </div>
  );
}
