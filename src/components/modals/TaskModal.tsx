import { X } from 'lucide-react';
import { useState } from 'react';
import { useApp } from '../../context/AppContext';

interface Props { eventId: string }

export default function TaskModal({ eventId }: Props) {
  const { addTask, closeModal } = useApp();
  const [name, setName]       = useState('');
  const [owner, setOwner]     = useState('');
  const [category, setCat]    = useState('Logistics');
  const [offset, setOffset]   = useState('-7');
  const [saving, setSaving]   = useState(false);
  const [err, setErr]         = useState('');

  const handleSave = async () => {
    if (!name.trim()) { setErr('Task name is required.'); return; }
    setSaving(true);
    try {
      await addTask(eventId, {
        name: name.trim(),
        owner: owner.trim() || 'Unassigned',
        category: category.trim() || 'General',
        offset_days: Number(offset) || 0,
        depends_on_task_id: null,
        status: 'not_started',
      });
      closeModal();
    } catch (e: unknown) {
      setErr((e as Error).message || 'Add failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-ink/40 flex items-start justify-center pt-16 px-4 z-50 overflow-y-auto">
      <div className="bg-white rounded-card shadow-modal w-full max-w-[480px] p-6">
        <div className="flex items-start justify-between mb-1">
          <h2 className="font-display font-bold text-[17px]">Add task</h2>
          <button onClick={closeModal} className="p-1 text-muted hover:text-ink transition-colors"><X size={16} /></button>
        </div>
        <p className="text-[12px] text-muted mb-5">Negative offset = before the event, 0 = day of, positive = after.</p>

        {err && <div className="text-[12px] text-critical bg-critical-tint rounded-lg px-3 py-2 mb-4">{err}</div>}

        <div className="flex flex-col gap-4">
          <div>
            <label className="text-[11px] font-semibold text-muted block mb-1.5">Task name *</label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. Confirm AV setup"
              autoFocus
              className="field-input"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-semibold text-muted block mb-1.5">Owner</label>
              <input
                type="text"
                value={owner}
                onChange={e => setOwner(e.target.value)}
                placeholder="e.g. Marketing Ops"
                className="field-input"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-muted block mb-1.5">Category</label>
              <input
                type="text"
                value={category}
                onChange={e => setCat(e.target.value)}
                className="field-input"
              />
            </div>
          </div>
          <div>
            <label className="text-[11px] font-semibold text-muted block mb-1.5">Days from event date</label>
            <input
              type="number"
              value={offset}
              onChange={e => setOffset(e.target.value)}
              className="field-input font-mono w-36"
            />
            <p className="text-[11px] text-muted mt-1">e.g. –7 means 7 days before the event</p>
          </div>
        </div>

        <div className="flex justify-end gap-2 mt-6">
          <button onClick={closeModal} className="px-4 py-2 text-sm border border-[#E5E7EB] rounded-lg hover:border-[#C7CBD1] transition-colors">
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-4 py-2 text-sm font-semibold bg-ink text-white rounded-lg hover:bg-black transition-colors disabled:opacity-50"
          >
            {saving ? 'Adding…' : 'Add task'}
          </button>
        </div>
      </div>
    </div>
  );
}
