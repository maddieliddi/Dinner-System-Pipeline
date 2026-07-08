import { Plus, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { taskDueDate, weekDateRange, weekIndexForOffset, formatDate } from '../../lib/utils';
import type { FullEvent, Task, TaskStatus } from '../../lib/types';

const STATUS_OPTS: { value: TaskStatus; label: string }[] = [
  { value: 'not_started', label: 'Not started' },
  { value: 'in_progress', label: 'In progress'  },
  { value: 'blocked',     label: 'Blocked'      },
  { value: 'done',        label: 'Done'         },
];

const STATUS_COLOR: Record<TaskStatus, string> = {
  not_started: 'text-muted',
  in_progress: 'text-watch',
  blocked:     'text-critical',
  done:        'text-safe',
};

interface Props { ev: FullEvent }

export default function TasksTab({ ev }: Props) {
  const { updateTask, deleteTask, openModal } = useApp();

  const tasks = [...ev.tasks].sort((a, b) => a.offset_days - b.offset_days);

  // Group by week relative to event date
  const groups: Map<number, Task[]> = new Map();
  for (const t of tasks) {
    const wk = weekIndexForOffset(ev.date, t.offset_days);
    if (!groups.has(wk)) groups.set(wk, []);
    groups.get(wk)!.push(t);
  }
  const weekIndices = [...groups.keys()].sort((a, b) => a - b);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const evDate = new Date(ev.date + 'T00:00:00');
  const mEvent = mondayOf(evDate);
  const currentWeekIdx = Math.round((mondayOf(today).getTime() - mEvent.getTime()) / (7 * 86400000));

  function mondayOf(d: Date): Date {
    const dt = new Date(d);
    const day = dt.getDay();
    dt.setDate(dt.getDate() + (day === 0 ? -6 : 1 - day));
    dt.setHours(0, 0, 0, 0);
    return dt;
  }

  function weekLabel(idx: number): { title: string; phase: string | null } {
    if (idx === -8 || idx < -8) return { title: 'Week 8+', phase: 'Booking phase' };
    if (idx === -7) return { title: 'Week 7', phase: 'Outreach complete' };
    if (idx >= -6 && idx <= -4) return { title: idx === -6 ? 'Weeks 6–4' : '', phase: 'Awaiting responses' };
    if (idx === -3) return { title: 'Week 3', phase: 'Follow-up emails' };
    if (idx === -2) return { title: 'Week 2', phase: 'Finalizing details' };
    if (idx === -1) return { title: 'Week 1', phase: 'Finalizing details' };
    if (idx === 0) return { title: 'Event week', phase: null };
    if (idx > 0) return { title: `Post-event · Week +${idx}`, phase: null };
    return { title: `Week ${Math.abs(idx)}`, phase: null };
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-display font-semibold text-[14px]">Kickoff-to-post-event</h3>
        <button
          onClick={() => openModal({ type: 'addTask', eventId: ev.id })}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-ink text-white rounded-lg text-sm font-semibold hover:bg-black transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <Plus size={13} />
          Add task
        </button>
      </div>

      {tasks.length === 0 ? (
        <div className="border border-dashed border-[#D1D5DB] rounded-card p-10 text-center text-muted text-sm">
          No tasks yet — the standard checklist will be pre-filled when you create events.
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {weekIndices.map((wk, wi) => {
            const list = groups.get(wk)!;
            const done = list.filter(t => t.status === 'done').length;
            const isCurrent = wk === currentWeekIdx;
            const { title, phase } = weekLabel(wk);

            // Check if this week is part of a contiguous range that shares a phase
            const prevWk = weekIndices[wi - 1];
            const nextWk = weekIndices[wi + 1];
            const isGrouped = prevWk !== undefined && nextWk !== undefined && (prevWk >= -6 && prevWk <= -4) && (wk >= -6 && wk <= -4) && (nextWk >= -6 && nextWk <= -4);
            const showPhase = phase && !isGrouped;

            return (
              <div key={wk} className={`rounded-lg overflow-hidden ${isCurrent ? 'ring-2 ring-accent/30' : ''}`}>
                <div className={`flex items-baseline justify-between px-4 py-2.5 border-b border-border-soft ${isCurrent ? 'bg-[#EEF4FB]' : 'bg-[#FAFAF8]'}`}>
                  <div className="flex items-center gap-2.5">
                    <span className={`font-display font-semibold text-[13.5px] ${isCurrent ? 'text-accent' : 'text-ink'}`}>{title}</span>
                    <span className="font-mono text-[10.5px] text-muted">{weekDateRange(ev.date, wk)}</span>
                    {showPhase && <span className="text-[10px] font-semibold tracking-wide text-safe bg-safe/10 px-1.5 py-0.5 rounded">{phase}</span>}
                    {isCurrent && <span className="text-[10px] font-semibold uppercase tracking-wider text-accent bg-accent/10 px-1.5 py-0.5 rounded">this week</span>}
                  </div>
                  <span className="font-mono text-[11px] text-muted">{done}/{list.length} done</span>
                </div>
                <div className="bg-white border border-t-0 border-border-soft rounded-b-lg">
                  {list.map(t => {
                    const dep = t.depends_on_task_id ? ev.tasks.find(x => x.id === t.depends_on_task_id)?.name : null;
                    const dueStr = taskDueDate(ev.date, t.offset_days);
                    const isPast = dueStr < new Date().toISOString().slice(0, 10);
                    return (
                      <div
                        key={t.id}
                        className={`flex items-start gap-3 px-4 py-3 border-b border-border-soft last:border-0 ${t.status === 'done' ? 'opacity-60' : ''}`}
                      >
                        <input
                          type="checkbox"
                          checked={t.status === 'done'}
                          onChange={e => updateTask(ev.id, t.id, { status: e.target.checked ? 'done' : 'not_started' })}
                          className="mt-0.5 w-4 h-4 rounded border-[#D1D5DB] accent-safe cursor-pointer shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <div className={`text-[13px] font-medium ${t.status === 'done' ? 'line-through text-muted' : 'text-ink'}`}>{t.name}</div>
                          <div className="flex flex-wrap items-center gap-2 mt-1">
                            <span className="text-[11px] text-muted">{t.owner}</span>
                            <span className="text-[10px] bg-[#F1F2EE] text-ink px-1.5 py-0.5 rounded-full">{t.category}</span>
                            {dep && <span className="text-[11px] text-muted">after "{dep}"</span>}
                          </div>
                        </div>
                        <div className="shrink-0 text-right flex flex-col items-end gap-1.5">
                          <span className={`font-mono text-[11px] ${isPast && t.status !== 'done' ? 'text-critical' : 'text-muted'}`}>
                            {formatDate(dueStr)}
                          </span>
                          <select
                            value={t.status}
                            onChange={e => updateTask(ev.id, t.id, { status: e.target.value as TaskStatus })}
                            className={`text-[11.5px] border border-[#E5E7EB] rounded px-2 py-0.5 focus:outline-none focus:border-ink bg-white ${STATUS_COLOR[t.status]}`}
                          >
                            {STATUS_OPTS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                          </select>
                        </div>
                        <button
                          onClick={() => deleteTask(ev.id, t.id)}
                          className="shrink-0 p-1 text-muted hover:text-critical transition-colors focus:outline-none mt-0.5"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
