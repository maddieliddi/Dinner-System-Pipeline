import { Plus, Trash2, Info } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DEFAULT_CURVE, EVENT_TYPE_CONFIG } from '../lib/pacing';
import type { EventType } from '../lib/types';

export default function PressurePointSettings() {
  const { settings, updateSettings, usingLocalStorage } = useApp();

  const targets = settings.targets;
  const curve = settings.curve.length > 0 ? settings.curve : DEFAULT_CURVE;
  const sortedCurve = [...curve].sort((a, b) => b.daysBefore - a.daysBefore);

  const setTarget = (type: EventType, val: number) => {
    updateSettings({ ...settings, targets: { ...targets, [type]: val || EVENT_TYPE_CONFIG[type].defaultTarget } });
  };

  const updateCurvePoint = (idx: number, field: 'daysBefore' | 'pct', val: number) => {
    const updated = sortedCurve.map((pt, i) => i === idx ? { ...pt, [field]: val } : pt);
    updateSettings({ ...settings, curve: updated });
  };

  const removeCurvePoint = (idx: number) => {
    const updated = sortedCurve.filter((_, i) => i !== idx);
    updateSettings({ ...settings, curve: updated });
  };

  const addCurvePoint = () => {
    const updated = [...sortedCurve, { daysBefore: 1, pct: 100 }];
    updateSettings({ ...settings, curve: updated });
  };

  return (
    <div className="p-7 max-w-[780px]">
      <div className="mb-7">
        <h1 className="font-display text-xl font-semibold text-ink">Pressure point settings</h1>
        <p className="text-muted text-[12.5px] mt-1">
          Tune per-type attendee targets and the fill-rate benchmark curve used to compute safe / push / critical zones.
        </p>
      </div>

      {usingLocalStorage && (
        <div className="flex items-start gap-2 text-[12px] text-watch bg-watch-tint border border-watch/20 rounded-lg px-3.5 py-3 mb-6">
          <Info size={14} className="shrink-0 mt-0.5" />
          Running in local mode — changes save to this browser only and won't sync to other team members.
        </div>
      )}

      {/* Per-type targets */}
      <section className="mb-8">
        <h2 className="font-display font-semibold text-[14px] mb-1">Attendee targets by event type</h2>
        <p className="text-[12px] text-muted mb-4">Override the SINCUSA defaults. Leave blank to use the built-in target.</p>
        <div className="flex flex-col gap-2">
          {(Object.keys(EVENT_TYPE_CONFIG) as EventType[]).map(type => {
            const conf = EVENT_TYPE_CONFIG[type];
            const current = targets[type] ?? conf.defaultTarget;
            return (
              <div key={type} className="flex items-center gap-4 bg-white border border-border-soft rounded-lg px-4 py-3">
                <div className="flex-1 font-medium text-[13.5px]">{conf.label}</div>
                <div className="flex items-center gap-2">
                  <label className="text-[11px] text-muted">Target</label>
                  <input
                    type="number"
                    min={1}
                    value={current}
                    onChange={e => setTarget(type, Number(e.target.value))}
                    className="w-20 font-mono text-sm border border-[#E5E7EB] rounded-md px-2 py-1.5 text-center focus:outline-none focus:border-ink focus:ring-1 focus:ring-ink/10"
                  />
                </div>
                <div className="text-[11px] text-muted w-28 text-right">Default: {conf.defaultTarget}</div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Benchmark curve */}
      <section>
        <h2 className="font-display font-semibold text-[14px] mb-1">Fill-rate benchmark curve</h2>
        <p className="text-[12px] text-muted mb-4 max-w-[580px]">
          Expected % of target confirmed at each checkpoint before the event. The pacing gauge compares actual RSVPs against this line to compute whether you're in the safe, push, or critical zone.
        </p>
        <div className="bg-white border border-border-soft rounded-card overflow-hidden mb-3">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border-soft bg-[#FAFAF8]">
                <th className="text-left px-4 py-2.5 text-[11px] uppercase tracking-wider text-muted font-semibold">Days before event</th>
                <th className="text-left px-4 py-2.5 text-[11px] uppercase tracking-wider text-muted font-semibold">Expected % confirmed</th>
                <th className="px-4 py-2.5 w-12" />
              </tr>
            </thead>
            <tbody>
              {sortedCurve.map((pt, i) => (
                <tr key={i} className="border-b border-border-soft last:border-0">
                  <td className="px-4 py-2">
                    <input
                      type="number"
                      value={pt.daysBefore}
                      onChange={e => updateCurvePoint(i, 'daysBefore', Number(e.target.value))}
                      className="font-mono text-sm w-24 border border-[#E5E7EB] rounded-md px-2 py-1.5 focus:outline-none focus:border-ink"
                    />
                    <span className="text-muted text-xs ml-2">days before</span>
                  </td>
                  <td className="px-4 py-2">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={pt.pct}
                        onChange={e => updateCurvePoint(i, 'pct', Number(e.target.value))}
                        className="font-mono text-sm w-20 border border-[#E5E7EB] rounded-md px-2 py-1.5 focus:outline-none focus:border-ink"
                      />
                      <span className="text-muted text-xs">%</span>
                    </div>
                  </td>
                  <td className="px-4 py-2 text-right">
                    <button
                      onClick={() => removeCurvePoint(i)}
                      className="text-muted hover:text-critical transition-colors p-1 rounded"
                      aria-label="Remove checkpoint"
                    >
                      <Trash2 size={13} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button
          onClick={addCurvePoint}
          className="flex items-center gap-1.5 text-sm font-medium text-ink px-3 py-1.5 border border-[#E5E7EB] rounded-lg hover:border-[#C7CBD1] hover:shadow-card transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <Plus size={13} />
          Add checkpoint
        </button>
      </section>

      {/* Info about shared state */}
      <div className="mt-8 text-[11.5px] text-muted p-3.5 bg-[#FAFAF8] border border-border-soft rounded-lg leading-relaxed">
        All event data — rosters, tasks, approvals, emails, venue, and staff — is shared across the team. Changes made here apply to the benchmark curve for all events. Each browser silently remembers which attendees it personally added (for the delete-permission check), but nothing in the roster shows who added whom.
      </div>
    </div>
  );
}
