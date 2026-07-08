import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { taskDueDate, formatDate } from '../../lib/utils';
import type { EmailStatus, FullEvent } from '../../lib/types';

const STATUS_OPTS: { value: EmailStatus; label: string; cls: string }[] = [
  { value: 'not_started', label: 'Not scheduled', cls: 'text-muted' },
  { value: 'scheduled',   label: 'Scheduled',     cls: 'text-accent' },
  { value: 'drafting',    label: 'Drafting',       cls: 'text-watch' },
  { value: 'sent',        label: 'Sent',           cls: 'text-safe' },
];

interface Props { ev: FullEvent }

export default function EmailsTab({ ev }: Props) {
  const { updateEmail, deleteEmail, addEmail } = useApp();
  const [addForm, setAddForm] = useState<{ open: boolean; type: string; offset: string }>({ open: false, type: '', offset: '-6' });

  const sorted = [...ev.emails].sort((a, b) => a.offset_days - b.offset_days);

  const handleAdd = () => {
    if (!addForm.type.trim()) return;
    addEmail(ev.id, { type: addForm.type.trim(), offset_days: Number(addForm.offset) || 0, status: 'not_started' });
    setAddForm({ open: false, type: '', offset: '-6' });
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-display font-semibold text-[14px]">Email workflow</h3>
        <button
          onClick={() => setAddForm(f => ({ ...f, open: !f.open }))}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-ink text-white rounded-lg text-sm font-semibold hover:bg-black transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <Plus size={13} />
          Add email
        </button>
      </div>

      {addForm.open && (
        <div className="bg-white border border-border-soft rounded-card p-4 mb-4 flex flex-wrap gap-3 items-end">
          <div>
            <label className="text-[11px] font-semibold text-muted block mb-1">Email name</label>
            <input
              type="text"
              value={addForm.type}
              onChange={e => setAddForm(f => ({ ...f, type: e.target.value }))}
              placeholder="e.g. VIP follow-up"
              className="text-sm border border-[#E5E7EB] rounded-md px-3 py-2 focus:outline-none focus:border-ink w-52"
            />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-muted block mb-1">Days from event (–before)</label>
            <input
              type="number"
              value={addForm.offset}
              onChange={e => setAddForm(f => ({ ...f, offset: e.target.value }))}
              className="font-mono text-sm border border-[#E5E7EB] rounded-md px-3 py-2 focus:outline-none focus:border-ink w-28"
            />
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleAdd}
              className="px-3 py-2 bg-ink text-white rounded-lg text-sm font-semibold hover:bg-black transition-colors"
            >
              Add
            </button>
            <button
              onClick={() => setAddForm({ open: false, type: '', offset: '-6' })}
              className="px-3 py-2 border border-[#E5E7EB] rounded-lg text-sm hover:border-[#C7CBD1] transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {sorted.length === 0 ? (
        <div className="border border-dashed border-[#D1D5DB] rounded-card p-10 text-center text-muted text-sm">
          No emails scheduled yet.
        </div>
      ) : (
        <div className="bg-white rounded-card border border-border-soft overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border-soft bg-[#FAFAF8]">
                <th className="text-left px-4 py-2.5 text-[10.5px] uppercase tracking-wider text-muted font-semibold">Email</th>
                <th className="text-left px-4 py-2.5 text-[10.5px] uppercase tracking-wider text-muted font-semibold">Scheduled for</th>
                <th className="text-left px-4 py-2.5 text-[10.5px] uppercase tracking-wider text-muted font-semibold">Status</th>
                <th className="px-4 py-2.5 w-12" />
              </tr>
            </thead>
            <tbody>
              {sorted.map(m => {
                const dueDate = taskDueDate(ev.date, m.offset_days);
                const status = STATUS_OPTS.find(o => o.value === m.status)!;
                return (
                  <tr key={m.id} className="border-b border-border-soft last:border-0 hover:bg-[#FAFAF8] transition-colors">
                    <td className="px-4 py-3 font-medium text-[13px]">{m.type}</td>
                    <td className="px-4 py-3 font-mono text-[12px] text-ink">
                      {formatDate(dueDate)}{' '}
                      <span className="text-muted">({m.offset_days <= 0 ? `T${m.offset_days}` : `T+${m.offset_days}`})</span>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={m.status}
                        onChange={e => updateEmail(ev.id, m.id, { status: e.target.value as EmailStatus })}
                        className={`text-[12px] border border-[#E5E7EB] rounded px-2 py-1 focus:outline-none focus:border-ink bg-white ${status.cls}`}
                      >
                        {STATUS_OPTS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => deleteEmail(ev.id, m.id)}
                        className="p-1 text-muted hover:text-critical transition-colors"
                      >
                        <Trash2 size={13} />
                      </button>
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
