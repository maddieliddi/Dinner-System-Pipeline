/*
# SINCUSA Dinner Pipeline Console — Initial Schema

A shared event-operations tool for a marketing ops team. No user authentication —
all data is intentionally shared/public within the team, so all policies use
TO anon, authenticated with USING (true).

## New Tables

### events
Core event record. Five event types: learn_go, dinner, elevated, activation, forum.
Stores date, optional location, and optional overrides for target + confirmed headcount.

### attendees
Per-event roster. Tracks status (invited/tentative/confirmed/declined/cancelled/removed),
outreach + response dates, day-of notes, and a device ID (never shown in UI) to determine
which browser "owns" an entry for delete permission purposes.

### tasks
Pre/post-event checklist items with days-from-event offset (negative = before),
owner, category, optional dependency on another task, and status.

### approvals
Approval workflow stages (Budget, Venue, Guest List, Recap). Supports custom stages.

### event_emails
Scheduled email touchpoints. Type, days-from-event offset, and status.

### venues
One venue record per event (enforced by UNIQUE on event_id). Address, capacity,
booking status, contact info.

### staff
On-site staff roster per event. Name, role, arrival time, contact.

### pipeline_settings
Key-value store for global settings: per-type attendee target overrides and the
shared fill-rate benchmark curve.

## Security
RLS enabled on all tables. All policies use TO anon, authenticated since this is
an intentionally shared, no-auth internal tool.
*/

-- Events
CREATE TABLE IF NOT EXISTS events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  type text NOT NULL CHECK (type IN ('learn_go', 'dinner', 'elevated', 'activation', 'forum')),
  date date NOT NULL,
  location text,
  target_override integer,
  confirmed_override integer,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "events_select" ON events;
CREATE POLICY "events_select" ON events FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "events_insert" ON events;
CREATE POLICY "events_insert" ON events FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "events_update" ON events;
CREATE POLICY "events_update" ON events FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "events_delete" ON events;
CREATE POLICY "events_delete" ON events FOR DELETE TO anon, authenticated USING (true);

-- Attendees
CREATE TABLE IF NOT EXISTS attendees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  name text NOT NULL,
  org text DEFAULT '',
  status text NOT NULL DEFAULT 'invited' CHECK (status IN ('invited', 'tentative', 'confirmed', 'declined', 'cancelled', 'removed')),
  outreach_date date,
  response_date date,
  late_note text DEFAULT '',
  created_by_device_id text,
  alert_acknowledged boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS attendees_event_id_idx ON attendees(event_id);
ALTER TABLE attendees ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "attendees_select" ON attendees;
CREATE POLICY "attendees_select" ON attendees FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "attendees_insert" ON attendees;
CREATE POLICY "attendees_insert" ON attendees FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "attendees_update" ON attendees;
CREATE POLICY "attendees_update" ON attendees FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "attendees_delete" ON attendees;
CREATE POLICY "attendees_delete" ON attendees FOR DELETE TO anon, authenticated USING (true);

-- Tasks
CREATE TABLE IF NOT EXISTS tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  name text NOT NULL,
  owner text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT '',
  offset_days integer NOT NULL DEFAULT 0,
  depends_on_task_id uuid REFERENCES tasks(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'not_started' CHECK (status IN ('not_started', 'in_progress', 'blocked', 'done')),
  created_at timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS tasks_event_id_idx ON tasks(event_id);
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "tasks_select" ON tasks;
CREATE POLICY "tasks_select" ON tasks FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "tasks_insert" ON tasks;
CREATE POLICY "tasks_insert" ON tasks FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "tasks_update" ON tasks;
CREATE POLICY "tasks_update" ON tasks FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "tasks_delete" ON tasks;
CREATE POLICY "tasks_delete" ON tasks FOR DELETE TO anon, authenticated USING (true);

-- Approvals
CREATE TABLE IF NOT EXISTS approvals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  stage text NOT NULL,
  approver text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  notes text DEFAULT '',
  sort_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS approvals_event_id_idx ON approvals(event_id);
ALTER TABLE approvals ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "approvals_select" ON approvals;
CREATE POLICY "approvals_select" ON approvals FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "approvals_insert" ON approvals;
CREATE POLICY "approvals_insert" ON approvals FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "approvals_update" ON approvals;
CREATE POLICY "approvals_update" ON approvals FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "approvals_delete" ON approvals;
CREATE POLICY "approvals_delete" ON approvals FOR DELETE TO anon, authenticated USING (true);

-- Email workflow
CREATE TABLE IF NOT EXISTS event_emails (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  type text NOT NULL,
  offset_days integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'not_started' CHECK (status IN ('not_started', 'scheduled', 'drafting', 'sent')),
  created_at timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS event_emails_event_id_idx ON event_emails(event_id);
ALTER TABLE event_emails ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "event_emails_select" ON event_emails;
CREATE POLICY "event_emails_select" ON event_emails FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "event_emails_insert" ON event_emails;
CREATE POLICY "event_emails_insert" ON event_emails FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "event_emails_update" ON event_emails;
CREATE POLICY "event_emails_update" ON event_emails FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "event_emails_delete" ON event_emails;
CREATE POLICY "event_emails_delete" ON event_emails FOR DELETE TO anon, authenticated USING (true);

-- Venues (one per event)
CREATE TABLE IF NOT EXISTS venues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL UNIQUE REFERENCES events(id) ON DELETE CASCADE,
  name text DEFAULT '',
  address text DEFAULT '',
  contact text DEFAULT '',
  phone text DEFAULT '',
  capacity text DEFAULT '',
  status text NOT NULL DEFAULT 'not_booked' CHECK (status IN ('not_booked', 'held', 'deposit_paid', 'booked')),
  notes text DEFAULT '',
  created_at timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS venues_event_id_idx ON venues(event_id);
ALTER TABLE venues ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "venues_select" ON venues;
CREATE POLICY "venues_select" ON venues FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "venues_insert" ON venues;
CREATE POLICY "venues_insert" ON venues FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "venues_update" ON venues;
CREATE POLICY "venues_update" ON venues FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "venues_delete" ON venues;
CREATE POLICY "venues_delete" ON venues FOR DELETE TO anon, authenticated USING (true);

-- Staff
CREATE TABLE IF NOT EXISTS staff (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  name text NOT NULL,
  role text NOT NULL DEFAULT '',
  arrival_time text DEFAULT '',
  contact text DEFAULT '',
  notes text DEFAULT '',
  created_at timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS staff_event_id_idx ON staff(event_id);
ALTER TABLE staff ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "staff_select" ON staff;
CREATE POLICY "staff_select" ON staff FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "staff_insert" ON staff;
CREATE POLICY "staff_insert" ON staff FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "staff_update" ON staff;
CREATE POLICY "staff_update" ON staff FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "staff_delete" ON staff;
CREATE POLICY "staff_delete" ON staff FOR DELETE TO anon, authenticated USING (true);

-- Pipeline Settings (global key-value)
CREATE TABLE IF NOT EXISTS pipeline_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text UNIQUE NOT NULL,
  value jsonb NOT NULL DEFAULT '{}',
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE pipeline_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pipeline_settings_select" ON pipeline_settings;
CREATE POLICY "pipeline_settings_select" ON pipeline_settings FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "pipeline_settings_insert" ON pipeline_settings;
CREATE POLICY "pipeline_settings_insert" ON pipeline_settings FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "pipeline_settings_update" ON pipeline_settings;
CREATE POLICY "pipeline_settings_update" ON pipeline_settings FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "pipeline_settings_delete" ON pipeline_settings;
CREATE POLICY "pipeline_settings_delete" ON pipeline_settings FOR DELETE TO anon, authenticated USING (true);
