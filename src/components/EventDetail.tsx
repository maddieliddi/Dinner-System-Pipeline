import { ArrowLeft, Pencil, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { EVENT_TYPE_CONFIG, daysUntilDate } from '../lib/pacing';
import { formatDate } from '../lib/utils';
import AlertsBanner from './AlertsBanner';
import PacingPanel from './PacingPanel';
import MilestonesStrip from './MilestonesStrip';
import AttendeesTab from './tabs/AttendeesTab';
import TasksTab from './tabs/TasksTab';
import ApprovalsTab from './tabs/ApprovalsTab';
import EmailsTab from './tabs/EmailsTab';
import VenueStaffTab from './tabs/VenueStaffTab';
import DayOfTab from './tabs/DayOfTab';
import AcquisitionScheduleTab from './tabs/AcquisitionScheduleTab';
import type { TabKey } from '../lib/types';

const TABS: { key: TabKey; label: string }[] = [
  { key: 'attendees',    label: 'Attendee roster' },
  { key: 'acquisition',  label: 'Acquisition schedule' },
  { key: 'tasks',        label: 'Tasks & timing' },
  { key: 'approvals',    label: 'Approvals' },
  { key: 'emails',       label: 'Email workflow' },
  { key: 'venue',        label: 'Venue & staff' },
  { key: 'dayof',        label: 'Day-of view' },
];

export default function EventDetail() {
  const { events, currentEventId, currentTab, setView, setTab, openModal, deleteEvent } = useApp();
  const ev = events.find(e => e.id === currentEventId);

  if (!ev) {
    setView('dashboard');
    return null;
  }

  const tLeft = daysUntilDate(ev.date);
  const typeConf = EVENT_TYPE_CONFIG[ev.type];

  const handleDelete = () => {
    if (window.confirm(`Delete "${ev.name}"? This cannot be undone.`)) {
      deleteEvent(ev.id);
    }
  };

  return (
    <div className="p-6 max-w-[1100px]">
      {/* Back */}
      <button
        onClick={() => setView('dashboard')}
        className="flex items-center gap-1.5 text-muted text-[12.5px] mb-4 hover:text-ink transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
      >
        <ArrowLeft size={13} />
        Back to dashboard
      </button>

      {/* Header */}
      <div className="flex items-start justify-between mb-4 gap-4">
        <div>
          <div className="text-[11px] uppercase tracking-wider font-semibold text-muted mb-1">
            {typeConf?.label}
          </div>
          <h1 className="font-display text-[22px] font-bold text-ink mb-1">{ev.name}</h1>
          <p className="text-muted text-[12.5px]">
            {formatDate(ev.date)}
            {ev.location && ` · ${ev.location}`}
            {' · '}
            {tLeft >= 0 ? `T-${tLeft} days` : `${Math.abs(tLeft)} days ago`}
          </p>
        </div>
        <div className="flex gap-2 shrink-0 mt-1">
          <button
            onClick={() => openModal({ type: 'editEvent', eventId: ev.id })}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5E7EB] text-sm font-medium text-ink hover:border-[#C7CBD1] hover:shadow-card transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <Pencil size={13} />
            Edit
          </button>
          <button
            onClick={handleDelete}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-critical/20 text-sm font-medium text-critical hover:bg-critical-tint transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-critical"
          >
            <Trash2 size={13} />
            Delete
          </button>
        </div>
      </div>

      {/* Alerts */}
      <AlertsBanner ev={ev} />

      {/* Milestones */}
      <MilestonesStrip ev={ev} />

      {/* Pacing */}
      <PacingPanel ev={ev} />

      {/* Tabs */}
      <div className="flex gap-0 border-b border-[#E5E7EB] mb-5 overflow-x-auto">
        {TABS.map(tab => (
          <button
            key={tab.key}
            onClick={() => setTab(tab.key)}
            className={`px-4 py-2.5 text-[13px] font-medium whitespace-nowrap border-b-2 -mb-px transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
              currentTab === tab.key
                ? 'text-ink border-ink'
                : 'text-muted border-transparent hover:text-ink'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {currentTab === 'attendees'   && <AttendeesTab ev={ev} />}
      {currentTab === 'acquisition' && <AcquisitionScheduleTab ev={ev} />}
      {currentTab === 'tasks'       && <TasksTab ev={ev} />}
      {currentTab === 'approvals'   && <ApprovalsTab ev={ev} />}
      {currentTab === 'emails'      && <EmailsTab ev={ev} />}
      {currentTab === 'venue'       && <VenueStaffTab ev={ev} />}
      {currentTab === 'dayof'       && <DayOfTab ev={ev} />}
    </div>
  );
}
