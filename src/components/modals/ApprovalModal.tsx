import { X } from 'lucide-react';
import { useState } from 'react';
import { useApp } from '../../context/AppContext';

interface Props { eventId: string }

export default function ApprovalModal({ eventId }: Props) {
  const { events, addApproval, closeModal } = useApp();
  const ev = events.find(e => e.id === eventId);
  const [stage, setStage]       = useState('');
  const [approver, setApprover] = useState('');
  const [saving, setSaving]     = useState(false);
  const [err, setErr]           = useState('');

  const handleSave = async () => {
    if (!stage.trim()) { setErr('Stage name is required.'); return; }
    setSaving(true);
    try {
      await addApproval(eventId, {
        stage: stage.trim(),
        approver: approver.trim() || 'TBD',
        status: 'pending',
        notes: '',
        sort_order: (ev?.approvals.length ?? 0),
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
      <div className="bg-white rounded-card shadow-modal w-full max-w-[420px] p-6">
        <div className="flex items-start justify-between mb-1">
          <h2 className="font-display font-bold text-[17px]">Add approval stage</h2>
          <button onClick={closeModal} className="p-1 text-muted hover:text-ink transition-colors"><X size={16} /></button>
        </div>
        <p className="text-[12px] text-muted mb-5">Add a custom stage to the approval workflow for this event.</p>

        {err && <div className="text-[12px] text-critical bg-critical-tint rounded-lg px-3 py-2 mb-4">{err}</div>}

        <div className="flex flex-col gap-4">
          <div>
            <label className="text-[11px] font-semibold text-muted block mb-1.5">Stage name *</label>
            <input type="text" value={stage} onChange={e => setStage(e.target.value)} placeholder="e.g. Legal review" autoFocus className="field-input" />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-muted block mb-1.5">Approver / role</label>
            <input type="text" value={approver} onChange={e => setApprover(e.target.value)} placeholder="e.g. General Counsel" className="field-input" />
          </div>
        </div>

        <div className="flex justify-end gap-2 mt-6">
          <button onClick={closeModal} className="px-4 py-2 text-sm border border-[#E5E7EB] rounded-lg hover:border-[#C7CBD1] transition-colors">Cancel</button>
          <button onClick={handleSave} disabled={saving} className="px-4 py-2 text-sm font-semibold bg-ink text-white rounded-lg hover:bg-black transition-colors disabled:opacity-50">
            {saving ? 'Adding…' : 'Add stage'}
          </button>
        </div>
      </div>
    </div>
  );
}
