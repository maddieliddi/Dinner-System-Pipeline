import { UserPlus, Trash2, Building2, Users } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { FullEvent, VenueStatus } from '../../lib/types';

const VENUE_STATUS_LABELS: Record<VenueStatus, string> = {
  not_booked:   'Not booked',
  held:         'Held (tentative)',
  deposit_paid: 'Deposit paid',
  booked:       'Booked & confirmed',
};

const VENUE_STATUS_STYLE: Record<VenueStatus, string> = {
  not_booked:   'bg-critical-tint text-critical',
  held:         'bg-watch-tint text-watch-text',
  deposit_paid: 'bg-safe-tint text-safe-text',
  booked:       'bg-safe-tint text-safe-text',
};

interface Props { ev: FullEvent }

export default function VenueStaffTab({ ev }: Props) {
  const { updateVenue, deleteStaff, openModal } = useApp();
  const venue = ev.venue;

  const handleVenue = (field: string, value: string) => {
    updateVenue(ev.id, { [field]: value });
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Venue */}
      <section>
        <div className="flex items-center gap-2.5 mb-4">
          <Building2 size={16} className="text-muted" />
          <h3 className="font-display font-semibold text-[14px]">Venue</h3>
          {venue && (
            <span className={`text-[10.5px] font-semibold px-2.5 py-0.5 rounded-full ${VENUE_STATUS_STYLE[venue.status]}`}>
              {VENUE_STATUS_LABELS[venue.status]}
            </span>
          )}
        </div>

        <div className="bg-white border border-border-soft rounded-card p-5">
          <div className="grid grid-cols-2 gap-4">
            <Field label="Venue name">
              <input
                type="text"
                value={venue?.name || ''}
                onChange={e => handleVenue('name', e.target.value)}
                placeholder="e.g. The Contigo Room"
                className="field-input"
              />
            </Field>
            <Field label="Booking status">
              <select
                value={venue?.status || 'not_booked'}
                onChange={e => handleVenue('status', e.target.value)}
                className="field-input"
              >
                {(Object.entries(VENUE_STATUS_LABELS) as [VenueStatus, string][]).map(([v, l]) => (
                  <option key={v} value={v}>{l}</option>
                ))}
              </select>
            </Field>
            <Field label="Address">
              <input
                type="text"
                value={venue?.address || ''}
                onChange={e => handleVenue('address', e.target.value)}
                placeholder="Street, City, State"
                className="field-input"
              />
            </Field>
            <Field label="Capacity">
              <input
                type="text"
                value={venue?.capacity || ''}
                onChange={e => handleVenue('capacity', e.target.value)}
                placeholder="e.g. 24 seated"
                className="field-input"
              />
            </Field>
            <Field label="Venue contact">
              <input
                type="text"
                value={venue?.contact || ''}
                onChange={e => handleVenue('contact', e.target.value)}
                placeholder="Name / role"
                className="field-input"
              />
            </Field>
            <Field label="Contact phone">
              <input
                type="text"
                value={venue?.phone || ''}
                onChange={e => handleVenue('phone', e.target.value)}
                placeholder="555-000-0000"
                className="field-input"
              />
            </Field>
          </div>
          <div className="mt-4">
            <label className="text-[11px] font-semibold text-muted block mb-1.5">Notes</label>
            <textarea
              rows={2}
              value={venue?.notes || ''}
              onChange={e => handleVenue('notes', e.target.value)}
              placeholder="Parking info, AV setup notes, dietary restrictions, etc."
              className="field-input w-full resize-none"
            />
          </div>
        </div>
      </section>

      {/* Staff */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <Users size={16} className="text-muted" />
            <h3 className="font-display font-semibold text-[14px]">On-site staff</h3>
          </div>
          <button
            onClick={() => openModal({ type: 'addStaff', eventId: ev.id })}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-ink text-white rounded-lg text-sm font-semibold hover:bg-black transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <UserPlus size={13} />
            Add staff
          </button>
        </div>

        {ev.staff.length === 0 ? (
          <div className="border border-dashed border-[#D1D5DB] rounded-card p-10 text-center text-muted text-sm">
            No on-site staff assigned yet.
          </div>
        ) : (
          <div className="bg-white rounded-card border border-border-soft overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border-soft bg-[#FAFAF8]">
                  {['Name', 'Role', 'Arrival time', 'Contact', 'Notes', ''].map(h => (
                    <th key={h} className="text-left px-4 py-2.5 text-[10.5px] uppercase tracking-wider text-muted font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ev.staff.map(s => (
                  <tr key={s.id} className="border-b border-border-soft last:border-0 hover:bg-[#FAFAF8] transition-colors">
                    <td className="px-4 py-3 font-medium text-[13px]">{s.name}</td>
                    <td className="px-4 py-3">
                      <span className="text-[11px] bg-[#F1F2EE] text-ink px-2 py-0.5 rounded-full font-medium">{s.role}</span>
                    </td>
                    <td className="px-4 py-3 font-mono text-[12px] text-ink">{s.arrival_time || '—'}</td>
                    <td className="px-4 py-3 text-[12.5px] text-muted">{s.contact || '—'}</td>
                    <td className="px-4 py-3 text-[12.5px] text-muted">{s.notes || '—'}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => deleteStaff(ev.id, s.id)}
                        className="p-1 text-muted hover:text-critical transition-colors"
                      >
                        <Trash2 size={13} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-[11px] font-semibold text-muted block mb-1.5">{label}</label>
      {children}
    </div>
  );
}
