export type EventType = 'learn_go' | 'dinner' | 'elevated' | 'activation' | 'forum';
export type AttendeeStatus = 'invited' | 'tentative' | 'confirmed' | 'declined' | 'cancelled' | 'removed';
export type TaskStatus = 'not_started' | 'in_progress' | 'blocked' | 'done';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected';
export type EmailStatus = 'not_started' | 'scheduled' | 'drafting' | 'sent';
export type VenueStatus = 'not_booked' | 'held' | 'deposit_paid' | 'booked';
export type Zone = 'safe' | 'watch' | 'critical' | 'past';

export interface Attendee {
  id: string;
  event_id: string;
  name: string;
  org: string;
  status: AttendeeStatus;
  outreach_date: string | null;
  response_date: string | null;
  late_note: string;
  created_by_device_id: string | null;
  alert_acknowledged: boolean;
  created_at: string;
}

export interface Task {
  id: string;
  event_id: string;
  name: string;
  owner: string;
  category: string;
  offset_days: number;
  depends_on_task_id: string | null;
  status: TaskStatus;
  created_at: string;
}

export interface Approval {
  id: string;
  event_id: string;
  stage: string;
  approver: string;
  status: ApprovalStatus;
  notes: string;
  sort_order: number;
  created_at: string;
}

export interface EventEmail {
  id: string;
  event_id: string;
  type: string;
  offset_days: number;
  status: EmailStatus;
  created_at: string;
}

export interface Venue {
  id: string;
  event_id: string;
  name: string;
  address: string;
  contact: string;
  phone: string;
  capacity: string;
  status: VenueStatus;
  notes: string;
  created_at: string;
}

export interface Staff {
  id: string;
  event_id: string;
  name: string;
  role: string;
  arrival_time: string;
  contact: string;
  notes: string;
  created_at: string;
}

export type MilestoneKey = 'date_secured' | 'page_created' | 'venue_secured' | 'page_approved';
export type Milestones = Record<MilestoneKey, { done: boolean; date: string | null }>;

export interface EventRecord {
  id: string;
  name: string;
  type: EventType;
  date: string;
  location: string | null;
  target_override: number | null;
  confirmed_override: number | null;
  milestones: Milestones;
  created_at: string;
}

export interface FullEvent extends EventRecord {
  attendees: Attendee[];
  tasks: Task[];
  approvals: Approval[];
  emails: EventEmail[];
  venue: Venue | null;
  staff: Staff[];
}

export interface CurvePoint {
  daysBefore: number;
  pct: number;
}

export interface Settings {
  targets: Partial<Record<EventType, number>>;
  curve: CurvePoint[];
}

export interface PacingInfo {
  target: number;
  daysLeft: number;
  confirmed: number;
  actualPct: number;
  expectedPct: number;
  diff: number;
  zone: Zone;
}

export interface AlertItem {
  id: string;
  severity: 'critical' | 'watch';
  text: string;
  kind?: 'cancellation';
  attendeeId?: string;
}

export type ModalState =
  | { type: 'none' }
  | { type: 'newEvent' }
  | { type: 'editEvent'; eventId: string }
  | { type: 'addAttendee'; eventId: string }
  | { type: 'addTask'; eventId: string }
  | { type: 'addStaff'; eventId: string }
  | { type: 'addApproval'; eventId: string };

export type TabKey = 'attendees' | 'tasks' | 'approvals' | 'emails' | 'venue' | 'dayof' | 'acquisition';
