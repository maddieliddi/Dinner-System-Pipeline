import { useApp } from '../context/AppContext';
import { computePacing, pressureNote, zoneBadgeClass, zoneLabel, zoneBg } from '../lib/pacing';
import { formatDate, taskDueDate } from '../lib/utils';
import type { FullEvent } from '../lib/types';

interface Props { ev: FullEvent }

export default function PacingPanel({ ev }: Props) {
  const { settings, updateEvent } = useApp();
  const p = computePacing(ev, settings);
  const note = pressureNote(p);
  const color = zoneBg(p.zone);

  const kickoffTask = [...(ev.tasks || [])].sort((a, b) => a.offset_days - b.offset_days)[0];
  const kickoffDate = kickoffTask ? formatDate(taskDueDate(ev.date, kickoffTask.offset_days)) : '—';

  return (
    <div className="bg-white rounded-card border border-border-soft shadow-card p-5 mb-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-[11.5px] uppercase tracking-wider font-semibold text-muted">Pacing</h3>
        <span className={`text-[11px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full ${zoneBadgeClass(p.zone)}`}>
          {zoneLabel(p.zone)}
        </span>
      </div>

      {/* Big confirmed number */}
      <div className="font-display text-2xl font-bold mb-3">
        {p.confirmed}{' '}
        <span className="text-muted font-normal text-lg">/ {p.target} confirmed</span>
      </div>

      {/* Gauge */}
      <div style={{ paddingTop: '22px', position: 'relative' }}>
        <div className="big-gauge-track">
          <div className="big-gauge-fill" style={{ width: `${Math.min(p.actualPct, 100)}%`, background: color }} />
          <div className="big-gauge-tick" style={{ left: `${Math.min(p.expectedPct, 100)}%` }}>
            <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 whitespace-nowrap font-mono text-[9.5px] text-muted">
              benchmark {Math.round(p.expectedPct)}%
            </span>
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap justify-between mt-3 text-[11px] font-mono text-muted gap-2">
        <span>Started <strong className="text-ink">{kickoffDate}</strong></span>
        <span>
          Target today <strong className="text-ink">{Math.round(p.expectedPct)}%</strong>
          {' · '}
          Actual <strong className="text-ink">{Math.round(p.actualPct)}%</strong>
        </span>
        <span>Event <strong className="text-ink">{formatDate(ev.date)}</strong></span>
      </div>

      {/* Recommendation */}
      {note && (
        <div className={`mt-4 px-3.5 py-3 rounded-lg text-[12.5px] leading-relaxed ${note.cls}`}>
          {note.text}
        </div>
      )}

      {/* Manual override */}
      <div className="mt-4 pt-4 border-t border-border-soft flex flex-wrap items-center gap-3">
        <label className="text-xs text-muted font-medium shrink-0">Manual confirmed override:</label>
        <input
          type="number"
          min={0}
          value={ev.confirmed_override ?? ''}
          onChange={e => updateEvent(ev.id, { confirmed_override: e.target.value === '' ? null : Number(e.target.value) })}
          placeholder={`auto (${ev.attendees.filter(a => a.status === 'confirmed').length})`}
          className="font-mono text-xs w-28 border border-[#E5E7EB] rounded-md px-2 py-1.5 focus:outline-none focus:border-ink focus:ring-1 focus:ring-ink/10"
        />
        <span className="text-[11px] text-muted">Leave blank to auto-count from the Confirmed attendees below.</span>
      </div>
    </div>
  );
}
