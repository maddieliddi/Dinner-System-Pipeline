import { Calendar } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { computePacing, daysUntilDate, EVENT_TYPE_CONFIG, zoneBadgeClass, zoneLabel, zoneBg } from '../lib/pacing';
import { formatDate } from '../lib/utils';
import type { FullEvent, MilestoneKey } from '../lib/types';

const MILESTONE_ORDER: { key: MilestoneKey; label: string }[] = [
  { key: 'date_secured',  label: 'Date secured' },
  { key: 'page_created',  label: 'Page created' },
  { key: 'venue_secured', label: 'Venue secured' },
  { key: 'page_approved', label: 'Page approved' },
];

function MilestoneDots({ ev }: { ev: FullEvent }) {
  const milestones = ev.milestones ?? {};
  return (
    <div className="flex items-center gap-1">
      {MILESTONE_ORDER.map(m => {
        const done = milestones[m.key]?.done ?? false;
        return (
          <span
            key={m.key}
            title={`${m.label}: ${done ? 'done' : 'not done'}`}
            className={`w-2 h-2 rounded-full ${done ? 'bg-safe' : 'bg-[#E5E7EB]'}`}
          />
        );
      })}
    </div>
  );
}

export default function AllDinnersPage() {
  const { events, settings, openEvent } = useApp();

  const upcoming = events.filter(e => daysUntilDate(e.date) >= 0);
  const pacingByEvent = new Map(events.map(e => [e.id, computePacing(e, settings)]));

  const avgAttendanceRate = upcoming.length > 0
    ? upcoming.reduce((sum, e) => sum + (pacingByEvent.get(e.id)?.actualPct ?? 0), 0) / upcoming.length
    : 0;

  const sorted = [...events].sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="p-7 max-w-[1160px]">
      <div className="mb-6">
        <h1 className="font-display text-xl font-semibold text-ink">All dinners</h1>
        <p className="text-muted text-[12.5px] mt-1">Every dinner, milestone progress, and audience acquisition rate in one list.</p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-3 mb-7 max-w-[520px]">
        <div className="bg-white rounded-card border border-border-soft shadow-card p-4">
          <div className="font-display text-2xl font-bold text-ink">{upcoming.length}</div>
          <div className="text-[11px] text-muted uppercase tracking-wider mt-1.5">Upcoming dinners</div>
        </div>
        <div className="bg-white rounded-card border border-border-soft shadow-card p-4">
          <div className="font-display text-2xl font-bold text-ink">{Math.round(avgAttendanceRate)}%</div>
          <div className="text-[11px] text-muted uppercase tracking-wider mt-1.5">Avg attendance rate</div>
        </div>
      </div>

      {sorted.length === 0 ? (
        <div className="border border-dashed border-[#D1D5DB] rounded-card p-12 text-center">
          <Calendar size={32} className="mx-auto text-muted mb-3 opacity-50" />
          <p className="text-muted text-sm">No dinners in the pipeline yet.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-card border border-border-soft">
          <table className="w-full text-sm min-w-[760px]">
            <thead>
              <tr className="border-b border-border-soft bg-[#FAFAF8]">
                <th className="text-left px-3 py-2.5 text-[10.5px] uppercase tracking-wider text-muted font-semibold">Dinner</th>
                <th className="text-left px-3 py-2.5 text-[10.5px] uppercase tracking-wider text-muted font-semibold">Date</th>
                <th className="text-left px-3 py-2.5 text-[10.5px] uppercase tracking-wider text-muted font-semibold">T-minus</th>
                <th className="text-left px-3 py-2.5 text-[10.5px] uppercase tracking-wider text-muted font-semibold">Milestones</th>
                <th className="text-left px-3 py-2.5 text-[10.5px] uppercase tracking-wider text-muted font-semibold">Acquisition</th>
                <th className="text-left px-3 py-2.5 text-[10.5px] uppercase tracking-wider text-muted font-semibold">Zone</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map(ev => {
                const p = pacingByEvent.get(ev.id)!;
                const tLeft = daysUntilDate(ev.date);
                const typeConf = EVENT_TYPE_CONFIG[ev.type];
                return (
                  <tr
                    key={ev.id}
                    onClick={() => openEvent(ev.id)}
                    className="border-b border-border-soft last:border-0 hover:bg-[#FAFAF8] cursor-pointer transition-colors"
                  >
                    <td className="px-3 py-3">
                      <div className="font-medium text-[13px] text-ink">{ev.name}</div>
                      <div className="text-[10.5px] text-muted uppercase tracking-wide mt-0.5">{typeConf?.label}</div>
                    </td>
                    <td className="px-3 py-3 text-[12.5px] text-muted whitespace-nowrap">{formatDate(ev.date)}</td>
                    <td className="px-3 py-3 font-mono text-[11.5px] text-muted whitespace-nowrap">
                      {tLeft >= 0 ? `T-${tLeft}d` : `${Math.abs(tLeft)}d ago`}
                    </td>
                    <td className="px-3 py-3">
                      <MilestoneDots ev={ev} />
                    </td>
                    <td className="px-3 py-3 min-w-[140px]">
                      <div className="flex items-center gap-2">
                        <div className="gauge-track flex-1">
                          <div className="gauge-fill" style={{ width: `${Math.min(p.actualPct, 100)}%`, background: zoneBg(p.zone) }} />
                        </div>
                        <span className="font-mono text-[11px] text-muted whitespace-nowrap">{p.confirmed}/{p.target}</span>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <span className={`text-[10.5px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full whitespace-nowrap ${zoneBadgeClass(p.zone)}`}>
                        {zoneLabel(p.zone)}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
