import { Check } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { todayStr } from '../lib/utils';
import type { FullEvent, MilestoneKey, Milestones } from '../lib/types';

const MILESTONE_LABELS: Record<MilestoneKey, string> = {
  date_secured:   'Date secured',
  page_created:   'Page created',
  venue_secured:  'Venue secured',
  page_approved:  'Page approved',
};

const MILESTONE_KEYS = Object.keys(MILESTONE_LABELS) as MilestoneKey[];

interface Props { ev: FullEvent }

export default function MilestonesStrip({ ev }: Props) {
  const { updateEvent } = useApp();
  const milestones: Partial<Milestones> = ev.milestones ?? {};

  const toggle = (key: MilestoneKey, done: boolean) => {
    const next: Milestones = {
      ...(milestones as Milestones),
      [key]: { done, date: done ? (milestones[key]?.date ?? todayStr()) : milestones[key]?.date ?? null },
    };
    updateEvent(ev.id, { milestones: next });
  };

  const setDate = (key: MilestoneKey, date: string) => {
    const next: Milestones = {
      ...(milestones as Milestones),
      [key]: { done: milestones[key]?.done ?? true, date: date || null },
    };
    updateEvent(ev.id, { milestones: next });
  };

  return (
    <div className="bg-white rounded-card border border-border-soft shadow-card p-5 mb-5">
      <h3 className="text-[11.5px] uppercase tracking-wider font-semibold text-muted mb-3">Milestones</h3>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-3">
        {MILESTONE_KEYS.map(key => {
          const m = milestones[key];
          const done = m?.done ?? false;
          return (
            <div
              key={key}
              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg border ${done ? 'border-safe/20 bg-safe-tint' : 'border-[#E5E7EB]'}`}
            >
              <button
                onClick={() => toggle(key, !done)}
                className={`shrink-0 w-5 h-5 rounded-md border flex items-center justify-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  done ? 'bg-safe border-safe text-white' : 'border-[#C7CBD1] bg-white'
                }`}
                aria-label={`Toggle ${MILESTONE_LABELS[key]}`}
              >
                {done && <Check size={13} strokeWidth={3} />}
              </button>
              <div className="flex-1 min-w-0">
                <div className={`text-[12.5px] font-medium ${done ? 'text-safe-text' : 'text-ink'}`}>
                  {MILESTONE_LABELS[key]}
                </div>
                {done && (
                  <input
                    type="date"
                    value={m?.date ?? ''}
                    onChange={e => setDate(key, e.target.value)}
                    className="font-mono text-[11px] text-muted border-0 bg-transparent p-0 mt-0.5 focus:outline-none focus:text-ink"
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
