import { Plus, Calendar, MapPin } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { computePacing, daysUntilDate, EVENT_TYPE_CONFIG, zoneBadgeClass, zoneLabel, zoneBg } from '../lib/pacing';
import { formatDate } from '../lib/utils';

function PacingGauge({ actual, expected, zoneColor }: { actual: number; expected: number; zoneColor: string }) {
  return (
    <div className="gauge-track mt-3">
      <div className="gauge-fill" style={{ width: `${Math.min(actual, 100)}%`, background: zoneColor }} />
      <div className="gauge-tick" style={{ left: `${Math.min(expected, 100)}%` }} />
    </div>
  );
}

export default function Dashboard() {
  const { events, settings, openEvent, openModal } = useApp();

  const upcoming = events.filter(e => daysUntilDate(e.date) >= 0);
  const safeCt  = upcoming.filter(e => computePacing(e, settings).zone === 'safe').length;
  const watchCt = upcoming.filter(e => computePacing(e, settings).zone === 'watch').length;
  const critCt  = upcoming.filter(e => computePacing(e, settings).zone === 'critical').length;

  const sorted = [...events].sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="p-7 max-w-[1160px]">
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="font-display text-xl font-semibold text-ink">Pipeline dashboard</h1>
          <p className="text-muted text-[12.5px] mt-1">Every event, its pressure-point status, and where to focus today.</p>
        </div>
        <button
          onClick={() => openModal({ type: 'newEvent' })}
          className="flex items-center gap-2 bg-ink text-white rounded-lg px-4 py-2 text-sm font-semibold hover:bg-black transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <Plus size={14} strokeWidth={2.5} />
          New event
        </button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-4 gap-3 mb-7">
        {[
          { num: upcoming.length,  label: 'Upcoming events',  color: 'text-ink' },
          { num: safeCt,           label: 'In safe zone',     color: 'text-safe' },
          { num: watchCt,          label: 'In push zone',     color: 'text-watch' },
          { num: critCt,           label: 'Critical',         color: 'text-critical' },
        ].map(card => (
          <div key={card.label} className="bg-white rounded-card border border-border-soft shadow-card p-4">
            <div className={`font-display text-2xl font-bold ${card.color}`}>{card.num}</div>
            <div className="text-[11px] text-muted uppercase tracking-wider mt-1.5">{card.label}</div>
          </div>
        ))}
      </div>

      {/* Event grid */}
      {sorted.length === 0 ? (
        <div className="border border-dashed border-[#D1D5DB] rounded-card p-12 text-center">
          <Calendar size={32} className="mx-auto text-muted mb-3 opacity-50" />
          <p className="text-muted text-sm">No events in the pipeline yet.</p>
          <p className="text-muted text-xs mt-1">Click <strong>+ New event</strong> to add your first dinner, forum, activation, or elevated experience.</p>
        </div>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-4">
          {sorted.map(ev => {
            const p = computePacing(ev, settings);
            const tLeft = daysUntilDate(ev.date);
            const badgeClass = zoneBadgeClass(p.zone);
            const color = zoneBg(p.zone);
            const typeConf = EVENT_TYPE_CONFIG[ev.type];

            return (
              <button
                key={ev.id}
                onClick={() => openEvent(ev.id)}
                className="bg-white rounded-card border border-border-soft shadow-card p-4 text-left hover:shadow-hover hover:-translate-y-[1px] transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <div className="flex items-start justify-between">
                  <span className="text-[10.5px] uppercase tracking-wider font-semibold text-muted">{typeConf?.label}</span>
                  <span className={`text-[10.5px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full ${badgeClass}`}>
                    {zoneLabel(p.zone)}
                  </span>
                </div>

                <div className="font-display font-semibold text-[15.5px] text-ink mt-2 mb-1">{ev.name}</div>

                <div className="flex flex-wrap items-center gap-3 text-[12px] text-muted">
                  <span className="flex items-center gap-1">
                    <Calendar size={11} />
                    {formatDate(ev.date)}
                  </span>
                  <span className="font-mono text-[11px]">
                    {tLeft >= 0 ? `T-${tLeft} days` : `${Math.abs(tLeft)}d ago`}
                  </span>
                  {ev.location && (
                    <span className="flex items-center gap-1">
                      <MapPin size={11} />
                      {ev.location}
                    </span>
                  )}
                </div>

                {/* Pacing gauge */}
                <PacingGauge actual={p.actualPct} expected={p.expectedPct} zoneColor={color} />
                <div className="flex justify-between mt-2 text-[11.5px] font-mono text-muted">
                  <span>
                    <strong className="text-ink">{p.confirmed}</strong>/{p.target} confirmed
                  </span>
                  <span>
                    {Math.round(p.actualPct)}% vs {Math.round(p.expectedPct)}% benchmark
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
