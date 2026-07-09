import { LayoutDashboard, Table2, Settings, Plus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { computePacing, daysUntilDate, zoneBg, EVENT_TYPE_CONFIG } from '../lib/pacing';

export default function Sidebar() {
  const { events, settings, view, currentEventId, setView, openEvent, openModal } = useApp();

  const sorted = [...events].sort((a, b) => a.date.localeCompare(b.date));

  return (
    <aside className="w-[220px] shrink-0 bg-white border-r border-border-soft flex flex-col sticky top-0 h-screen overflow-y-auto">
      {/* Brand */}
      <div className="px-4 pt-5 pb-4 border-b border-border-soft">
        <div className="flex items-center gap-2.5">
          <span className="w-2.5 h-2.5 rounded-full bg-accent shrink-0" />
          <div>
            <div className="font-display font-bold text-sm tracking-tight text-ink">SINCUSA</div>
            <div className="font-mono text-[10px] text-muted tracking-widest uppercase mt-0.5">Dinner Pipeline</div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="px-3 pt-4 flex flex-col gap-0.5">
        <button
          onClick={() => setView('dashboard')}
          className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
            view === 'dashboard'
              ? 'bg-ink text-white'
              : 'text-muted hover:bg-[#F0F2F0] hover:text-ink'
          }`}
        >
          <LayoutDashboard size={15} strokeWidth={2} />
          Dashboard
        </button>
        <button
          onClick={() => setView('allDinners')}
          className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
            view === 'allDinners'
              ? 'bg-ink text-white'
              : 'text-muted hover:bg-[#F0F2F0] hover:text-ink'
          }`}
        >
          <Table2 size={15} strokeWidth={2} />
          All Dinners
        </button>
        <button
          onClick={() => setView('settings')}
          className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
            view === 'settings'
              ? 'bg-ink text-white'
              : 'text-muted hover:bg-[#F0F2F0] hover:text-ink'
          }`}
        >
          <Settings size={15} strokeWidth={2} />
          Pressure Points
        </button>
      </nav>

      {/* Events list */}
      <div className="px-3 pt-5 flex-1">
        <div className="font-mono text-[10px] text-muted uppercase tracking-widest px-2 mb-2">Events</div>
        <div className="flex flex-col gap-0.5">
          {sorted.length === 0 && (
            <p className="text-xs text-muted px-2 py-1">No events yet</p>
          )}
          {sorted.map(ev => {
            const p = computePacing(ev, settings);
            const isActive = view === 'event' && currentEventId === ev.id;
            const tLeft = daysUntilDate(ev.date);
            return (
              <button
                key={ev.id}
                onClick={() => openEvent(ev.id)}
                className={`w-full text-left flex items-start gap-2 px-3 py-2.5 rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  isActive ? 'bg-[#EEF0F0] text-ink' : 'hover:bg-[#F5F6F4] text-muted hover:text-ink'
                }`}
              >
                <span
                  className="mt-1 w-2 h-2 rounded-full shrink-0"
                  style={{ background: zoneBg(p.zone) }}
                />
                <div className="flex-1 min-w-0">
                  <div className={`text-xs font-medium truncate ${isActive ? 'text-ink' : ''}`}>
                    {ev.name}
                  </div>
                  <div className="text-[10.5px] text-muted mt-0.5 font-mono">
                    {tLeft >= 0 ? `T-${tLeft}` : `${Math.abs(tLeft)}d ago`} · {EVENT_TYPE_CONFIG[ev.type]?.label}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* New event button */}
      <div className="p-3 border-t border-border-soft mt-2">
        <button
          onClick={() => openModal({ type: 'newEvent' })}
          className="w-full flex items-center justify-center gap-2 bg-ink text-white rounded-lg py-2.5 text-sm font-semibold hover:bg-black transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <Plus size={14} strokeWidth={2.5} />
          New event
        </button>
      </div>
    </aside>
  );
}
