import { X } from 'lucide-react';
import { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { EVENT_TYPE_CONFIG } from '../../lib/pacing';
import type { EventType } from '../../lib/types';

interface Props { eventId?: string }

export default function EventModal({ eventId }: Props) {
  const { events, createEvent, updateEvent, closeModal } = useApp();
  const existing = eventId ? events.find(e => e.id === eventId) : null;

  const [name, setName]     = useState(existing?.name ?? '');
  const [type, setType]     = useState<EventType>((existing?.type ?? 'dinner') as EventType);
  const [date, setDate]     = useState(existing?.date ?? '');
  const [loc, setLoc]       = useState(existing?.location ?? '');
  const [target, setTarget] = useState(existing?.target_override?.toString() ?? '');
  const [saving, setSaving] = useState(false);
  const [err, setErr]       = useState('');

  const isEdit = !!existing;

  const handleSave = async () => {
    if (!name.trim() || !date) { setErr('Name and date are required.'); return; }
    setSaving(true);
    try {
      if (isEdit) {
        await updateEvent(existing!.id, {
          name: name.trim(), type, date,
          location: loc.trim() || null,
          target_override: target ? Number(target) : null,
        });
      } else {
        await createEvent({
          name: name.trim(), type, date,
          location: loc.trim(),
          target_override: target ? Number(target) : null,
        });
      }
      closeModal();
    } catch (e: unknown) {
      setErr((e as Error).message || 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-ink/40 flex items-start justify-center pt-16 px-4 z-50 overflow-y-auto">
      <div className="bg-white rounded-card shadow-modal w-full max-w-[540px] p-6">
        <div className="flex items-start justify-between mb-1">
          <h2 className="font-display font-bold text-[17px]">{isEdit ? 'Edit event' : 'New event'}</h2>
          <button onClick={closeModal} className="p-1 text-muted hover:text-ink transition-colors"><X size={16} /></button>
        </div>
        <p className="text-[12px] text-muted mb-5">
          {isEdit ? 'Update the details for this event.' : 'Tasks, approvals, and email workflow will be pre-filled from the standard template.'}
        </p>

        {err && <div className="text-[12px] text-critical bg-critical-tint rounded-lg px-3 py-2 mb-4">{err}</div>}

        <div className="flex flex-col gap-4">
          <div>
            <label className="text-[11px] font-semibold text-muted block mb-1.5">Event name *</label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. Austin Founders Dinner"
              autoFocus
              className="field-input"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-semibold text-muted block mb-1.5">Event type *</label>
              <select
                value={type}
                onChange={e => setType(e.target.value as EventType)}
                className="field-input"
              >
                {(Object.keys(EVENT_TYPE_CONFIG) as EventType[]).map(k => (
                  <option key={k} value={k}>
                    {EVENT_TYPE_CONFIG[k].label} ({EVENT_TYPE_CONFIG[k].defaultTarget} target)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-semibold text-muted block mb-1.5">Date *</label>
              <input
                type="date"
                value={date}
                onChange={e => setDate(e.target.value)}
                className="field-input font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-semibold text-muted block mb-1.5">Location</label>
              <input
                type="text"
                value={loc}
                onChange={e => setLoc(e.target.value)}
                placeholder="Optional (city, venue)"
                className="field-input"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-muted block mb-1.5">Target override</label>
              <input
                type="number"
                min={1}
                value={target}
                onChange={e => setTarget(e.target.value)}
                placeholder={`Default: ${EVENT_TYPE_CONFIG[type].defaultTarget}`}
                className="field-input font-mono"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 mt-6">
          <button
            onClick={closeModal}
            className="px-4 py-2 text-sm border border-[#E5E7EB] rounded-lg hover:border-[#C7CBD1] transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-4 py-2 text-sm font-semibold bg-ink text-white rounded-lg hover:bg-black transition-colors disabled:opacity-50"
          >
            {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Create event'}
          </button>
        </div>
      </div>
    </div>
  );
}
