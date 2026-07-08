import { X } from 'lucide-react';
import { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { todayStr } from '../../lib/utils';
import type { AttendeeStatus } from '../../lib/types';

interface Props { eventId: string }

export default function AttendeeModal({ eventId }: Props) {
  const { addAttendee, closeModal, deviceId } = useApp();
  const [name, setName]     = useState('');
  const [org, setOrg]       = useState('');
  const [date, setDate]     = useState(todayStr());
  const [status, setStatus] = useState<AttendeeStatus>('invited');
  const [saving, setSaving] = useState(false);
  const [err, setErr]       = useState('');

  const handleSave = async () => {
    if (!name.trim()) { setErr('Name is required.'); return; }
    setSaving(true);
    try {
      await addAttendee(eventId, {
        name: name.trim(),
        org: org.trim(),
        status,
        outreach_date: date || null,
        response_date: status !== 'invited' ? todayStr() : null,
        late_note: '',
        created_by_device_id: deviceId,
        alert_acknowledged: false,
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
          <h2 className="font-display font-bold text-[17px]">Add attendee</h2>
          <button onClick={closeModal} className="p-1 text-muted hover:text-ink transition-colors"><X size={16} /></button>
        </div>
        <p className="text-[12px] text-muted mb-5">Add someone from your own network as you reach out to them.</p>

        {err && <div className="text-[12px] text-critical bg-critical-tint rounded-lg px-3 py-2 mb-4">{err}</div>}

        <div className="flex flex-col gap-4">
          <div>
            <label className="text-[11px] font-semibold text-muted block mb-1.5">Name *</label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. Jordan Lee"
              autoFocus
              className="field-input"
            />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-muted block mb-1.5">Organization / company</label>
            <input
              type="text"
              value={org}
              onChange={e => setOrg(e.target.value)}
              placeholder="Optional"
              className="field-input"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-semibold text-muted block mb-1.5">Reached out on</label>
              <input
                type="date"
                value={date}
                onChange={e => setDate(e.target.value)}
                className="field-input font-mono"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-muted block mb-1.5">Status</label>
              <select
                value={status}
                onChange={e => setStatus(e.target.value as AttendeeStatus)}
                className="field-input"
              >
                <option value="invited">Awaiting response</option>
                <option value="tentative">Tentative — maybe</option>
                <option value="confirmed">Confirmed — yes</option>
                <option value="declined">Declined — no</option>
              </select>
            </div>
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
            {saving ? 'Adding…' : 'Add attendee'}
          </button>
        </div>
      </div>
    </div>
  );
}
