import { UserPlus, RotateCcw, Trash2, Minus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { computePacing } from '../../lib/pacing';
import { avatarColor, avatarInitials, daysSince, todayStr } from '../../lib/utils';
import type { Attendee, AttendeeStatus, FullEvent } from '../../lib/types';

const STATUS_LABELS: Record<AttendeeStatus, string> = {
  invited:   'Awaiting response',
  tentative: 'Tentative — maybe',
  confirmed: 'Confirmed — yes',
  declined:  'Declined — no',
  cancelled: 'Cancelled (backed out)',
  removed:   'Removed',
};

function healthSignal(a: Attendee): { cls: string; label: string } {
  if (a.status === 'cancelled') return { cls: 'bg-critical', label: 'Cancelled — seat open' };
  if (a.status === 'confirmed') return { cls: 'bg-safe', label: 'Confirmed' };
  if (a.status === 'declined')  return { cls: 'bg-critical', label: 'Declined' };
  if (a.status === 'tentative') return { cls: 'bg-watch', label: 'Tentative — confirm soon' };
  if (a.status === 'invited') {
    const idle = daysSince(a.outreach_date || a.created_at.slice(0, 10));
    if (idle >= 10) return { cls: 'bg-critical', label: `Stale — ${idle}d awaiting response` };
    if (idle >= 5)  return { cls: 'bg-watch', label: `Needs follow-up — ${idle}d` };
    return { cls: 'bg-safe', label: `Awaiting response (${idle}d)` };
  }
  return { cls: 'bg-muted', label: 'Removed' };
}

interface Props { ev: FullEvent }

export default function AttendeesTab({ ev }: Props) {
  const { settings, deviceId, updateAttendee, deleteAttendee, openModal } = useApp();

  const active  = ev.attendees.filter(a => a.status !== 'removed');
  const removed = ev.attendees.filter(a => a.status === 'removed');

  const counts = {
    invited:   active.filter(a => a.status === 'invited').length,
    tentative: active.filter(a => a.status === 'tentative').length,
    confirmed: active.filter(a => a.status === 'confirmed').length,
    declined:  active.filter(a => a.status === 'declined').length,
    cancelled: active.filter(a => a.status === 'cancelled').length,
  };

  const p = computePacing(ev, settings);
  const remaining = Math.max(p.target - p.confirmed, 0);
  const actioned = active.filter(a => a.status !== 'invited').length + counts.invited;
  const convRate = actioned > 0 ? counts.confirmed / actioned : null;

  const canManage = (a: Attendee) => !a.created_by_device_id || a.created_by_device_id === deviceId;

  const handle = (id: string, field: string, value: string | boolean | null) => {
    const extra: Partial<Attendee> = {};
    if (field === 'status') {
      const prev = ev.attendees.find(a => a.id === id);
      if (value !== 'invited' && !prev?.response_date) extra.response_date = todayStr();
      if (value === 'cancelled' && prev?.status !== 'cancelled') extra.alert_acknowledged = false;
    }
    updateAttendee(ev.id, id, { [field]: value, ...extra });
  };

  const sorted = [...active].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div>
      {/* Header + add */}
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-display font-semibold text-[14px]">Attendee roster</h3>
        <button
          onClick={() => openModal({ type: 'addAttendee', eventId: ev.id })}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-ink text-white rounded-lg text-sm font-semibold hover:bg-black transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <UserPlus size={13} />
          Add attendee
        </button>
      </div>
      <p className="text-[12px] text-muted mb-4">
        Anyone can add from their network. You can only remove entries you personally added — everyone can update status, dates, and day-of notes.
      </p>

      {/* Stat row */}
      <div className="grid grid-cols-5 gap-2 mb-4">
        {[
          { n: active.length,      l: 'On the list' },
          { n: counts.invited,     l: 'Awaiting response' },
          { n: counts.tentative,   l: 'Tentative' },
          { n: counts.confirmed,   l: 'Confirmed',          color: 'text-safe' },
          { n: counts.declined + counts.cancelled, l: 'Declined / cancelled', color: 'text-critical' },
        ].map(s => (
          <div key={s.l} className="bg-white border border-border-soft rounded-lg px-3 py-2.5">
            <div className={`font-mono font-semibold text-lg ${s.color || 'text-ink'}`}>{s.n}</div>
            <div className="text-[10.5px] text-muted uppercase tracking-wide mt-0.5">{s.l}</div>
          </div>
        ))}
      </div>

      {/* "Need more" nudge */}
      {remaining > 0 && (
        <div className="bg-[#EEF4FB] border border-[#CBDCEA] rounded-lg px-4 py-2.5 text-[12.5px] text-[#1A4F7A] mb-4">
          {convRate && convRate > 0
            ? <>At a <strong>{Math.round(convRate * 100)}%</strong> confirm rate, roughly <strong className="font-mono">{Math.ceil(remaining / convRate)}</strong> more people need to be added to close the remaining <strong>{remaining}</strong> seats.</>
            : <>Need <strong>{remaining}</strong> more confirmations. Add more people to the roster as you reach out to them.</>}
        </div>
      )}

      {/* Table */}
      {active.length === 0 ? (
        <div className="border border-dashed border-[#D1D5DB] rounded-card p-10 text-center text-muted text-sm">
          No one on the roster yet — add the first person you're reaching out to.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-card border border-border-soft">
          <table className="w-full text-sm min-w-[820px]">
            <thead>
              <tr className="border-b border-border-soft bg-[#FAFAF8]">
                <th className="text-left px-3 py-2.5 text-[10.5px] uppercase tracking-wider text-muted font-semibold">Attendee</th>
                <th className="text-left px-3 py-2.5 text-[10.5px] uppercase tracking-wider text-muted font-semibold">Org</th>
                <th className="text-left px-3 py-2.5 text-[10.5px] uppercase tracking-wider text-muted font-semibold">Reached out</th>
                <th className="text-left px-3 py-2.5 text-[10.5px] uppercase tracking-wider text-muted font-semibold">Responded</th>
                <th className="text-left px-3 py-2.5 text-[10.5px] uppercase tracking-wider text-muted font-semibold">Status</th>
                <th className="text-left px-3 py-2.5 text-[10.5px] uppercase tracking-wider text-muted font-semibold">Day-of note</th>
                <th className="text-left px-3 py-2.5 text-[10.5px] uppercase tracking-wider text-muted font-semibold">Health</th>
                <th className="px-3 py-2.5 w-20" />
              </tr>
            </thead>
            <tbody>
              {sorted.map(a => {
                const h = healthSignal(a);
                const mine = canManage(a);
                return (
                  <tr key={a.id} className="border-b border-border-soft last:border-0 hover:bg-[#FAFAF8] transition-colors">
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-7 h-7 rounded-full flex items-center justify-center text-white text-[10.5px] font-bold font-display shrink-0"
                          style={{ background: avatarColor(a.name) }}
                        >
                          {avatarInitials(a.name)}
                        </span>
                        <span className="font-medium text-[13px]">{a.name}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-muted text-[12.5px]">{a.org || '—'}</td>
                    <td className="px-3 py-2.5">
                      <input
                        type="date"
                        value={a.outreach_date || ''}
                        onChange={e => handle(a.id, 'outreach_date', e.target.value || null)}
                        className="font-mono text-xs border border-[#E5E7EB] rounded px-1.5 py-1 focus:outline-none focus:border-ink w-[130px]"
                      />
                    </td>
                    <td className="px-3 py-2.5">
                      <input
                        type="date"
                        value={a.response_date || ''}
                        onChange={e => handle(a.id, 'response_date', e.target.value || null)}
                        className="font-mono text-xs border border-[#E5E7EB] rounded px-1.5 py-1 focus:outline-none focus:border-ink w-[130px]"
                      />
                    </td>
                    <td className="px-3 py-2.5">
                      <select
                        value={a.status}
                        onChange={e => handle(a.id, 'status', e.target.value)}
                        className="text-[12px] border border-[#E5E7EB] rounded px-2 py-1 focus:outline-none focus:border-ink bg-white"
                      >
                        {(Object.keys(STATUS_LABELS) as AttendeeStatus[])
                          .filter(s => s !== 'removed')
                          .map(s => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)
                        }
                      </select>
                    </td>
                    <td className="px-3 py-2.5">
                      <input
                        type="text"
                        value={a.late_note || ''}
                        onChange={e => handle(a.id, 'late_note', e.target.value)}
                        placeholder="e.g. running 15 min late"
                        className="text-xs border border-[#E5E7EB] rounded px-2 py-1 focus:outline-none focus:border-ink w-[160px]"
                      />
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-1.5 text-[12px] text-muted whitespace-nowrap">
                        <span className={`w-2 h-2 rounded-full shrink-0 ${h.cls}`} />
                        {h.label}
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      {mine && (
                        <div className="flex gap-1">
                          <button
                            onClick={() => handle(a.id, 'status', 'removed')}
                            title="Take off the list"
                            className="p-1.5 rounded text-muted hover:text-watch hover:bg-watch-tint transition-colors focus:outline-none"
                          >
                            <Minus size={12} />
                          </button>
                          <button
                            onClick={() => deleteAttendee(ev.id, a.id)}
                            title="Delete permanently"
                            className="p-1.5 rounded text-muted hover:text-critical hover:bg-critical-tint transition-colors focus:outline-none"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Removed section */}
      {removed.length > 0 && (
        <details className="mt-5">
          <summary className="cursor-pointer text-[12px] font-medium text-muted uppercase tracking-wide select-none hover:text-ink transition-colors">
            Taken off the list ({removed.length})
          </summary>
          <div className="mt-2 overflow-x-auto rounded-card border border-border-soft">
            <table className="w-full text-sm">
              <tbody>
                {removed.map(a => (
                  <tr key={a.id} className="border-b border-border-soft last:border-0">
                    <td className="px-3 py-2 text-muted line-through text-[13px]">{a.name}</td>
                    <td className="px-3 py-2 text-muted text-[12.5px]">{a.org || ''}</td>
                    <td className="px-3 py-2">
                      {canManage(a) && (
                        <button
                          onClick={() => updateAttendee(ev.id, a.id, { status: 'invited' })}
                          className="flex items-center gap-1 text-[12px] font-medium text-ink px-2.5 py-1 border border-[#E5E7EB] rounded hover:border-[#C7CBD1] transition-colors"
                        >
                          <RotateCcw size={11} />
                          Restore
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </div>
  );
}
