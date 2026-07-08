import { Plus, Trash2, Check, X, Clock } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { ApprovalStatus, FullEvent } from '../../lib/types';

const STATUS_CONFIG: Record<ApprovalStatus, { label: string; cls: string; icon: React.ReactNode }> = {
  pending:  { label: 'Pending',  cls: 'bg-[#F0F2EE] text-muted',            icon: <Clock size={12} /> },
  approved: { label: 'Approved', cls: 'bg-safe-tint text-safe-text',         icon: <Check size={12} /> },
  rejected: { label: 'Rejected', cls: 'bg-critical-tint text-critical-text', icon: <X size={12} /> },
};

interface Props { ev: FullEvent }

export default function ApprovalsTab({ ev }: Props) {
  const { updateApproval, deleteApproval, openModal } = useApp();

  const sorted = [...ev.approvals].sort((a, b) => a.sort_order - b.sort_order);

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <h3 className="font-display font-semibold text-[14px]">Approval workflow</h3>
        <button
          onClick={() => openModal({ type: 'addApproval', eventId: ev.id })}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-ink text-white rounded-lg text-sm font-semibold hover:bg-black transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <Plus size={13} />
          Add stage
        </button>
      </div>

      {sorted.length === 0 ? (
        <div className="border border-dashed border-[#D1D5DB] rounded-card p-10 text-center text-muted text-sm">
          No approval stages yet.
        </div>
      ) : (
        <div className="flex gap-0 overflow-x-auto pb-2">
          {sorted.map((a, idx) => {
            const conf = STATUS_CONFIG[a.status];
            const isFirst = idx === 0;
            const isLast = idx === sorted.length - 1;
            return (
              <div
                key={a.id}
                className={`flex-1 min-w-[180px] bg-white border border-border-soft p-4 relative ${
                  isFirst ? 'rounded-l-card' : ''
                } ${isLast ? 'rounded-r-card' : ''} ${!isFirst ? 'border-l-0' : ''}`}
              >
                {/* Step connector */}
                {!isLast && (
                  <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-[9px] z-10 w-4 h-4 bg-white border border-border-soft rotate-45 border-l-0 border-b-0" />
                )}

                <div className="text-[10.5px] uppercase tracking-wider font-semibold text-muted mb-1">Stage {idx + 1}</div>
                <div className="font-medium text-[13px] mb-1">{a.stage}</div>
                <div className="text-[12px] text-muted mb-3">Approver: {a.approver}</div>

                <select
                  value={a.status}
                  onChange={e => updateApproval(ev.id, a.id, { status: e.target.value as ApprovalStatus })}
                  className="w-full text-[12px] border border-[#E5E7EB] rounded px-2 py-1.5 focus:outline-none focus:border-ink bg-white mb-2"
                >
                  <option value="pending">Pending</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                </select>

                <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold ${conf.cls}`}>
                  {conf.icon}
                  {conf.label}
                </div>

                <button
                  onClick={() => deleteApproval(ev.id, a.id)}
                  className="absolute top-2 right-2 p-1 text-muted hover:text-critical transition-colors focus:outline-none"
                  aria-label="Remove"
                >
                  <Trash2 size={11} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
