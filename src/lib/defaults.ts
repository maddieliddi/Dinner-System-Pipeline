import type { EventType } from './types';
import { addDays } from './utils';

export interface TaskTemplate { name: string; owner: string; category: string; offsetDays: number }
export interface ApprovalTemplate { stage: string; approver: string; sortOrder: number }
export interface EmailTemplate { type: string; offsetDays: number }

export const DEFAULT_TASKS: TaskTemplate[] = [
  { name: 'Confirm budget & date',                       owner: 'Marketing Ops',       category: 'Approval',       offsetDays: -21 },
  { name: 'Secure venue & vendor',                       owner: 'Event Coordination',  category: 'Logistics',      offsetDays: -18 },
  { name: 'Build outreach / lead list',                  owner: 'Marketing Ops',       category: 'Outreach',       offsetDays: -16 },
  { name: 'Launch invite email',                         owner: 'Marketing Ops',       category: 'Email',          offsetDays: -14 },
  { name: 'Pacing checkpoint #1 — safe zone check',      owner: 'Marketing Ops',       category: 'Pressure Point', offsetDays: -10 },
  { name: 'Pacing checkpoint #2 — push outreach if low', owner: 'Marketing Ops',       category: 'Pressure Point', offsetDays: -7  },
  { name: 'Send reminder email',                         owner: 'Marketing Ops',       category: 'Email',          offsetDays: -5  },
  { name: 'Finalize headcount & catering order',         owner: 'Event Coordination',  category: 'Logistics',      offsetDays: -4  },
  { name: 'Confirm final attendee list with venue',      owner: 'Event Coordination',  category: 'Logistics',      offsetDays: -2  },
  { name: 'Send day-of logistics email',                 owner: 'Marketing Ops',       category: 'Email',          offsetDays: -1  },
  { name: 'Post-event thank-you & lead capture into CRM',owner: 'Marketing Ops',       category: 'Email',          offsetDays: 2   },
];

export const DEFAULT_APPROVALS: ApprovalTemplate[] = [
  { stage: 'Budget Approval',         approver: 'Manager',  sortOrder: 0 },
  { stage: 'Venue / Vendor Approval', approver: 'Ops Lead', sortOrder: 1 },
  { stage: 'Final Guest List',        approver: 'Manager',  sortOrder: 2 },
  { stage: 'Post-Event Recap',        approver: 'Manager',  sortOrder: 3 },
];

export const DEFAULT_EMAILS: EmailTemplate[] = [
  { type: 'Invite',               offsetDays: -14 },
  { type: 'Reminder',             offsetDays: -5  },
  { type: 'Day-of Logistics',     offsetDays: -1  },
  { type: 'Post-Event Thank You', offsetDays: 2   },
];

// Seed events for a fresh installation
export interface SeedEvent {
  name: string;
  type: EventType;
  dateOffset: number; // days from today
  location: string;
  venueData: { name: string; address: string; contact: string; phone: string; capacity: string; status: 'not_booked' | 'held' | 'deposit_paid' | 'booked'; notes: string };
  seedAttendees: { name: string; org: string; status: 'invited' | 'tentative' | 'confirmed' | 'declined' | 'cancelled'; outreachOffset: number; responseOffset: number | null; lateNote?: string }[];
  staffData: { name: string; role: string; arrival_time: string; contact: string }[];
}

export const SEED_EVENTS: SeedEvent[] = [
  {
    name: 'Austin Q3 Founders Dinner',
    type: 'dinner',
    dateOffset: 9,
    location: 'Austin, TX',
    venueData: {
      name: 'The Contigo Room',
      address: '2027 Anchor Ln, Austin, TX 78722',
      contact: 'Dana Reeves (venue mgr)',
      phone: '512-555-0114',
      capacity: '24 seated',
      status: 'held',
      notes: 'Holding pending deposit payment — deadline is T-7.',
    },
    seedAttendees: [
      { name: 'Jordan Lee',    org: 'Acme Ventures',   status: 'confirmed', outreachOffset: -12, responseOffset: -9,  lateNote: '' },
      { name: 'Sarah Chen',   org: 'Northwind Capital',status: 'confirmed', outreachOffset: -11, responseOffset: -8,  lateNote: '' },
      { name: 'Marcus Webb',  org: 'Apex Founders',    status: 'confirmed', outreachOffset: -11, responseOffset: -8,  lateNote: 'Running 10 min late' },
      { name: 'Priya Nair',   org: 'Crestline Group',  status: 'tentative', outreachOffset: -10, responseOffset: -7,  lateNote: '' },
      { name: 'David Torres', org: 'Horizon Labs',     status: 'invited',   outreachOffset: -8,  responseOffset: null, lateNote: '' },
      { name: 'Nina Okafor',  org: 'Verge Capital',    status: 'invited',   outreachOffset: -7,  responseOffset: null, lateNote: '' },
      { name: 'Tom Caldwell', org: 'Summit Partners',  status: 'invited',   outreachOffset: -6,  responseOffset: null, lateNote: '' },
      { name: 'Lucy Braun',   org: 'Redpoint Ops',     status: 'declined',  outreachOffset: -9,  responseOffset: -6,  lateNote: '' },
      { name: 'James Kim',    org: 'Tidewater VC',     status: 'cancelled', outreachOffset: -10, responseOffset: -2,  lateNote: '' },
    ],
    staffData: [
      { name: 'Marcus (staff)', role: 'Host / check-in', arrival_time: '5:30 PM', contact: '555-0101' },
      { name: 'Priya (staff)',  role: 'Program lead',    arrival_time: '5:45 PM', contact: '555-0102' },
    ],
  },
  {
    name: 'H2 Partner Forum',
    type: 'forum',
    dateOffset: 24,
    location: 'Dallas, TX',
    venueData: {
      name: 'The Glass Pavilion',
      address: '421 Durrell Blvd, Los Angeles, CA 90037',
      contact: 'Ryan Moss',
      phone: '214-555-0193',
      capacity: '80 seated',
      status: 'booked',
      notes: '',
    },
    seedAttendees: [
      { name: 'Ava Mitchell',  org: 'Launchpad Co.',   status: 'confirmed', outreachOffset: -20, responseOffset: -16, lateNote: '' },
      { name: 'Ben Carter',    org: 'Pinnacle Group',  status: 'confirmed', outreachOffset: -19, responseOffset: -15, lateNote: '' },
      { name: 'Cleo Sanders',  org: 'Echo Ventures',   status: 'confirmed', outreachOffset: -18, responseOffset: -14, lateNote: '' },
      { name: 'Derek Owens',   org: 'Solstice Labs',   status: 'invited',   outreachOffset: -14, responseOffset: null, lateNote: '' },
      { name: 'Elena Ruiz',    org: 'Brightline VC',   status: 'invited',   outreachOffset: -13, responseOffset: null, lateNote: '' },
      { name: 'Felix Huang',   org: 'Arc Founders',    status: 'tentative', outreachOffset: -15, responseOffset: -10, lateNote: '' },
    ],
    staffData: [],
  },
  {
    name: 'SF AI Infrastructure Dinner',
    type: 'dinner',
    dateOffset: 3,
    location: 'San Francisco, CA',
    venueData: {
      name: '',
      address: '',
      contact: '',
      phone: '',
      capacity: '',
      status: 'not_booked',
      notes: '',
    },
    seedAttendees: [
      { name: 'Alex Rivera',  org: 'DeepStack AI',    status: 'confirmed', outreachOffset: -14, responseOffset: -10, lateNote: '' },
      { name: 'Mia Tanaka',   org: 'Quorum Labs',     status: 'confirmed', outreachOffset: -13, responseOffset: -9,  lateNote: '' },
      { name: 'Chris Moon',   org: 'Vertex Systems',  status: 'invited',   outreachOffset: -7,  responseOffset: null, lateNote: '' },
      { name: 'Dana Fox',     org: 'Lattice Capital', status: 'invited',   outreachOffset: -6,  responseOffset: null, lateNote: '' },
      { name: 'Sam Blake',    org: 'Neural Bridge',   status: 'declined',  outreachOffset: -8,  responseOffset: -5,  lateNote: '' },
    ],
    staffData: [],
  },
];

export function makeSeedAttendees(today: string, event: SeedEvent): Omit<{ name: string; org: string; status: string; outreach_date: string; response_date: string | null; late_note: string; created_by_device_id: null; alert_acknowledged: boolean }, 'id' | 'event_id' | 'created_at'>[] {
  return event.seedAttendees.map(a => ({
    name: a.name,
    org: a.org,
    status: a.status,
    outreach_date: addDays(today, a.outreachOffset),
    response_date: a.responseOffset != null ? addDays(today, a.responseOffset) : null,
    late_note: a.lateNote ?? '',
    created_by_device_id: null,
    alert_acknowledged: false,
  }));
}
