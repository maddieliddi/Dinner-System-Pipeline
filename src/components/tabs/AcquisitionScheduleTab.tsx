import { CheckCircle2, AlertTriangle, Clock } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ACQUISITION_SCHEDULE, getConfirmedCount, getEffectiveTarget } from '../../lib/pacing';
import { weekDateRange, weekIndexForOffset, taskDueDate, todayStr } from '../../lib/utils';
import type { FullEvent } from '../../lib/types';

interface Props { ev: FullEvent }

export default function AcquisitionScheduleTab({ ev }: Props) {
  const { settings } = useApp();
  const target = getEffectiveTarget(ev, settings);
  const confirmed = getConfirmedCount(ev);
  const actualPct = target > 0 ? (confirmed / target) * 100 : 0;
  const today = todayStr();

  const rows = [...ACQUISITION_SCHEDULE]
    .sort((a, b) => b.daysBefore - a.daysBefore)
    .map(cp => {
      const offsetDays = -cp.daysBefore;
      const weekIdx = weekIndexForOffset(ev.date, offsetDays);
      const dueDate = taskDueDate(ev.date, offsetDays);
      const isPast = dueDate < today;
      const expectedCount = Math.round((target * cp.pct) / 100);
      const met = actualPct >= cp.pct;
      return { ...cp, weekIdx, dueDate, isPast, expectedCount, met };
    });

  return (
    <div>
      <div className="mb-3">
        <h3 className="font-display font-semibold text-[14px]">6-week acquisition schedule</h3>
        <p className="text-[12px] text-muted mt-1">
          Weekly checkpoints for how audience acquisition should build toward the {target}-person target. Compares the current confirmed count against each week's benchmark.
        </p>
      </div>

      <div className="overflow-x-auto rounded-card border border-border-soft">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border-soft bg-[#FAFAF8]">
              <th className="text-left px-3 py-2.5 text-[10.5px] uppercase tracking-wider text-muted font-semibold">Week</th>
              <th className="text-left px-3 py-2.5 text-[10.5px] uppercase tracking-wider text-muted font-semibold">Dates</th>
              <th className="text-left px-3 py-2.5 text-[10.5px] uppercase tracking-wider text-muted font-semibold">Expected</th>
              <th className="text-left px-3 py-2.5 text-[10.5px] uppercase tracking-wider text-muted font-semibold">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(r => (
              <tr key={r.week} className="border-b border-border-soft last:border-0">
                <td className="px-3 py-2.5">
                  <span className="font-medium text-[13px]">{r.week === 0 ? 'Event week' : `Week ${r.week}`}</span>
                </td>
                <td className="px-3 py-2.5 font-mono text-[11.5px] text-muted">{weekDateRange(ev.date, r.weekIdx)}</td>
                <td className="px-3 py-2.5 text-[12.5px]">
                  <strong className="text-ink font-mono">{r.expectedCount}</strong>
                  <span className="text-muted"> / {target} ({r.pct}%)</span>
                </td>
                <td className="px-3 py-2.5">
                  {!r.isPast ? (
                    <span className="flex items-center gap-1.5 text-[12px] text-muted">
                      <Clock size={13} />
                      Upcoming
                    </span>
                  ) : r.met ? (
                    <span className="flex items-center gap-1.5 text-[12px] text-safe-text font-medium">
                      <CheckCircle2 size={13} />
                      On pace ({Math.round(actualPct)}%)
                    </span>
                  ) : (
                    <span className="flex items-center gap-1.5 text-[12px] text-critical font-medium">
                      <AlertTriangle size={13} />
                      Behind ({Math.round(actualPct)}% vs {r.pct}%)
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
