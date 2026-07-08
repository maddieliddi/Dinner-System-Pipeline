import { useApp } from '../../context/AppContext';
import { computePacing, daysUntilDate } from '../../lib/pacing';
import type { FullEvent } from '../../lib/types';

interface Props { ev: FullEvent }

export default function DayOfTab({ ev }: Props) {
  const { settings } = useApp();
  const dLeft = daysUntilDate(ev.date);
  const p = computePacing(ev, settings);

  const confirmed = ev.attendees.filter(a => a.status === 'confirmed');
  const flagged   = ev.attendees.filter(a => (a.status === 'cancelled' || a.late_note) && a.status !== 'removed');
  const venue     = ev.venue;

  const statusLine =
    dLeft === 0 ? 'LIVE TODAY' :
    dLeft < 0   ? `EVENT HAS PASSED (${Math.abs(dLeft)} days ago)` :
    `${dLeft} DAY${dLeft === 1 ? '' : 'S'} OUT`;

  return (
    <div>
      <p className="text-muted text-[12px] mb-4">
        Quick-reference view for whoever is at the venue — dark, high-contrast, and optimized for a phone screen.
      </p>

      <div className="dayof-dark max-w-[420px]">
        {/* Live status */}
        <div className="flex items-center gap-2.5 mb-5">
          <span className="dayof-live-dot" />
          <span className="font-mono text-[11px] text-[#8CA0B8] uppercase tracking-widest">
            {statusLine} · {ev.name}
          </span>
        </div>

        {/* Venue */}
        <DarkBlock title="Venue">
          <div className="font-display font-semibold text-[17px] text-[#EAF0F5] mb-1">
            {venue?.name || <span className="text-[#8CA0B8]">Venue not yet named</span>}
          </div>
          {venue?.address  && <div className="text-[13px] text-[#B0C4D8] mt-0.5">{venue.address}</div>}
          {venue?.capacity && <div className="text-[13px] text-[#B0C4D8] mt-0.5">Capacity: <strong className="font-mono">{venue.capacity}</strong></div>}
          {(venue?.contact || venue?.phone) && (
            <div className="text-[13px] text-[#B0C4D8] mt-0.5">
              Contact: {venue.contact || '—'}{venue?.phone ? ` · ${venue.phone}` : ''}
            </div>
          )}
          {venue?.notes && <div className="text-[12px] text-[#8CA0B8] mt-1 italic">{venue.notes}</div>}
        </DarkBlock>

        {/* Staff */}
        <DarkBlock title="Staff on-site">
          {ev.staff.length === 0 ? (
            <p className="text-[13px] text-[#8CA0B8]">No staff assigned — add under Venue & staff tab.</p>
          ) : (
            <div className="flex flex-col gap-1.5">
              {[...ev.staff].sort((a, b) => a.arrival_time.localeCompare(b.arrival_time)).map(s => (
                <div key={s.id} className="text-[13px] text-[#EAF0F5]">
                  <strong className="font-mono text-[#3FCB7C]">{s.arrival_time || '—'}</strong>
                  {' — '}{s.name}, {s.role}
                  {s.contact && <span className="text-[#8CA0B8]"> ({s.contact})</span>}
                </div>
              ))}
            </div>
          )}
        </DarkBlock>

        {/* Headcount */}
        <DarkBlock title="Headcount">
          <div className="font-display font-bold text-[32px] text-[#EAF0F5] leading-none">
            {p.confirmed}
            <span className="text-[#8CA0B8] font-normal text-lg"> / {p.target}</span>
          </div>
          <div className="text-[12px] text-[#8CA0B8] mt-1">confirmed</div>
        </DarkBlock>

        {/* Flagged items */}
        <DarkBlock title="Flagged — read before doors open">
          {flagged.length === 0 ? (
            <div className="flex items-center gap-2 text-[13px] text-[#3FCB7C]">
              <span>Nothing flagged.</span>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {flagged.map(a => {
                const isCancelled = a.status === 'cancelled';
                const text = isCancelled
                  ? `${a.name} — cancelled, seat open`
                  : `${a.name}: ${a.late_note}`;
                return (
                  <div key={a.id} className={`text-[13px] font-medium ${isCancelled ? 'text-[#F0645F]' : 'text-[#F0A93C]'}`}>
                    ⚠ {text}
                  </div>
                );
              })}
            </div>
          )}
        </DarkBlock>

        {/* Guest list */}
        <DarkBlock title={`Confirmed guest list (${confirmed.length})`}>
          {confirmed.length === 0 ? (
            <p className="text-[13px] text-[#8CA0B8]">No confirmed attendees yet.</p>
          ) : (
            <div className="flex flex-col gap-1">
              {[...confirmed].sort((a, b) => a.name.localeCompare(b.name)).map(a => (
                <div key={a.id} className="text-[13px] text-[#EAF0F5]">
                  {a.name}
                  {a.org && <span className="text-[#8CA0B8]"> — {a.org}</span>}
                  {a.late_note && <span className="text-[#F0A93C]"> ({a.late_note})</span>}
                </div>
              ))}
            </div>
          )}
        </DarkBlock>
      </div>
    </div>
  );
}

function DarkBlock({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl mb-3 p-4" style={{ background: '#182238', border: '1px solid #2A3550' }}>
      <div className="text-[10.5px] font-mono uppercase tracking-widest text-[#8CA0B8] mb-2.5">{title}</div>
      {children}
    </div>
  );
}
