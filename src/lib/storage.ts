import { supabase } from './supabase';
import type { Attendee, Approval, EventEmail, EventRecord, FullEvent, Settings, Staff, Task, Venue } from './types';
import { DEFAULT_CURVE } from './pacing';
import { DEFAULT_APPROVALS, DEFAULT_EMAILS, DEFAULT_TASKS, SEED_EVENTS, makeSeedAttendees } from './defaults';
import { todayStr } from './utils';

const LS_KEY = 'sincusa_state';

// ── LocalStorage helpers ────────────────────────────────────────
export function loadFromLS(): { events: FullEvent[]; settings: Settings } {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        events: parsed.events ?? [],
        settings: parsed.settings ?? { targets: {}, curve: DEFAULT_CURVE },
      };
    }
  } catch { /* ignore */ }
  return { events: [], settings: { targets: {}, curve: DEFAULT_CURVE } };
}

export function saveToLS(events: FullEvent[], settings: Settings): void {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify({ events, settings }));
  } catch { /* ignore */ }
}

// ── Supabase load ────────────────────────────────────────────────
export async function loadAllFromSupabase(): Promise<{ events: FullEvent[]; settings: Settings }> {
  const [evRes, settingsRes] = await Promise.all([
    supabase
      .from('events')
      .select('*, attendees(*), tasks(*), approvals(*), event_emails(*), venues(*), staff(*)')
      .order('date', { ascending: true }),
    supabase
      .from('pipeline_settings')
      .select('value')
      .eq('key', 'global')
      .maybeSingle(),
  ]);

  if (evRes.error) throw evRes.error;

  const events: FullEvent[] = (evRes.data || []).map(ev => ({
    ...ev,
    venue: ev.venues?.[0] ?? null,
    emails: ev.event_emails ?? [],
    attendees: (ev.attendees ?? []) as Attendee[],
    tasks: (ev.tasks ?? []) as Task[],
    approvals: (ev.approvals ?? []) as Approval[],
    staff: (ev.staff ?? []) as Staff[],
  }));

  const settings: Settings = settingsRes.data?.value ?? { targets: {}, curve: DEFAULT_CURVE };

  return { events, settings };
}

// ── Seeding ──────────────────────────────────────────────────────
export async function seedSupabase(): Promise<void> {
  const today = todayStr();

  for (const seed of SEED_EVENTS) {
    const eventDate = addDaysToStr(today, seed.dateOffset);

    const { data: ev, error: evErr } = await supabase
      .from('events')
      .insert({ name: seed.name, type: seed.type, date: eventDate, location: seed.location })
      .select()
      .single();

    if (evErr || !ev) continue;

    const eventId = ev.id;

    const tasksPayload = DEFAULT_TASKS.map(t => ({
      event_id: eventId,
      name: t.name,
      owner: t.owner,
      category: t.category,
      offset_days: t.offsetDays,
      depends_on_task_id: null,
      status: 'not_started',
    }));

    const approvalsPayload = DEFAULT_APPROVALS.map(a => ({
      event_id: eventId,
      stage: a.stage,
      approver: a.approver,
      status: 'pending',
      sort_order: a.sortOrder,
      notes: '',
    }));

    const emailsPayload = DEFAULT_EMAILS.map(e => ({
      event_id: eventId,
      type: e.type,
      offset_days: e.offsetDays,
      status: 'not_started',
    }));

    const venuePayload = {
      event_id: eventId,
      ...seed.venueData,
    };

    const attendeesPayload = makeSeedAttendees(today, seed).map(a => ({ event_id: eventId, ...a }));

    const staffPayload = seed.staffData.map(s => ({ event_id: eventId, ...s, notes: '' }));

    await Promise.all([
      supabase.from('tasks').insert(tasksPayload),
      supabase.from('approvals').insert(approvalsPayload),
      supabase.from('event_emails').insert(emailsPayload),
      supabase.from('venues').insert(venuePayload),
      attendeesPayload.length ? supabase.from('attendees').insert(attendeesPayload) : Promise.resolve(),
      staffPayload.length ? supabase.from('staff').insert(staffPayload) : Promise.resolve(),
    ]);
  }
}

export function seedLocalStorage(): { events: FullEvent[]; settings: Settings } {
  const today = todayStr();
  const uid = () => Math.random().toString(36).slice(2, 14);

  const events: FullEvent[] = SEED_EVENTS.map(seed => {
    const id = uid();
    const eventDate = addDaysToStr(today, seed.dateOffset);

    const tasks: Task[] = DEFAULT_TASKS.map(t => ({
      id: uid(), event_id: id, name: t.name, owner: t.owner, category: t.category,
      offset_days: t.offsetDays, depends_on_task_id: null, status: 'not_started' as const,
      created_at: new Date().toISOString(),
    }));

    const approvals: Approval[] = DEFAULT_APPROVALS.map(a => ({
      id: uid(), event_id: id, stage: a.stage, approver: a.approver,
      status: 'pending' as const, notes: '', sort_order: a.sortOrder,
      created_at: new Date().toISOString(),
    }));

    const emails: EventEmail[] = DEFAULT_EMAILS.map(e => ({
      id: uid(), event_id: id, type: e.type, offset_days: e.offsetDays,
      status: 'not_started' as const, created_at: new Date().toISOString(),
    }));

    const venue: Venue = {
      id: uid(), event_id: id, created_at: new Date().toISOString(), ...seed.venueData,
    };

    const attendees: Attendee[] = makeSeedAttendees(today, seed).map(a => ({
      id: uid(), event_id: id, created_at: new Date().toISOString(), ...a,
    } as Attendee));

    const staff: Staff[] = seed.staffData.map(s => ({
      id: uid(), event_id: id, notes: '', created_at: new Date().toISOString(), ...s,
    }));

    return {
      id, name: seed.name, type: seed.type, date: eventDate,
      location: seed.location, target_override: null, confirmed_override: null,
      milestones: {} as FullEvent['milestones'],
      created_at: new Date().toISOString(),
      attendees, tasks, approvals, emails, venue, staff,
    };
  });

  const state = { events, settings: { targets: {}, curve: DEFAULT_CURVE } };
  saveToLS(events, state.settings);
  return state;
}

// ── Supabase event CRUD ──────────────────────────────────────────
export async function createEventInSupabase(data: {
  name: string; type: string; date: string; location: string; target_override: number | null;
}): Promise<EventRecord> {
  const { data: ev, error } = await supabase.from('events').insert(data).select().single();
  if (error) throw error;

  const eventId = ev.id;

  const tasksPayload = DEFAULT_TASKS.map(t => ({
    event_id: eventId, name: t.name, owner: t.owner, category: t.category,
    offset_days: t.offsetDays, depends_on_task_id: null, status: 'not_started',
  }));
  const approvalsPayload = DEFAULT_APPROVALS.map(a => ({
    event_id: eventId, stage: a.stage, approver: a.approver, status: 'pending', sort_order: a.sortOrder, notes: '',
  }));
  const emailsPayload = DEFAULT_EMAILS.map(e => ({
    event_id: eventId, type: e.type, offset_days: e.offsetDays, status: 'not_started',
  }));

  await Promise.all([
    supabase.from('tasks').insert(tasksPayload),
    supabase.from('approvals').insert(approvalsPayload),
    supabase.from('event_emails').insert(emailsPayload),
    supabase.from('venues').insert({ event_id: eventId, status: 'not_booked' }),
  ]);

  return ev as EventRecord;
}

export async function updateEventInSupabase(id: string, data: Partial<EventRecord>): Promise<void> {
  const { error } = await supabase.from('events').update(data).eq('id', id);
  if (error) throw error;
}

export async function deleteEventFromSupabase(id: string): Promise<void> {
  const { error } = await supabase.from('events').delete().eq('id', id);
  if (error) throw error;
}

// ── Attendee CRUD ────────────────────────────────────────────────
export async function addAttendeeInSupabase(data: Omit<Attendee, 'id' | 'created_at'>): Promise<Attendee> {
  const { data: row, error } = await supabase.from('attendees').insert(data).select().single();
  if (error) throw error;
  return row as Attendee;
}

export async function updateAttendeeInSupabase(id: string, data: Partial<Attendee>): Promise<void> {
  const { error } = await supabase.from('attendees').update(data).eq('id', id);
  if (error) throw error;
}

export async function deleteAttendeeFromSupabase(id: string): Promise<void> {
  const { error } = await supabase.from('attendees').delete().eq('id', id);
  if (error) throw error;
}

// ── Task CRUD ────────────────────────────────────────────────────
export async function addTaskInSupabase(data: Omit<Task, 'id' | 'created_at'>): Promise<Task> {
  const { data: row, error } = await supabase.from('tasks').insert(data).select().single();
  if (error) throw error;
  return row as Task;
}

export async function updateTaskInSupabase(id: string, data: Partial<Task>): Promise<void> {
  const { error } = await supabase.from('tasks').update(data).eq('id', id);
  if (error) throw error;
}

export async function deleteTaskFromSupabase(id: string): Promise<void> {
  const { error } = await supabase.from('tasks').delete().eq('id', id);
  if (error) throw error;
}

// ── Approval CRUD ────────────────────────────────────────────────
export async function addApprovalInSupabase(data: Omit<Approval, 'id' | 'created_at'>): Promise<Approval> {
  const { data: row, error } = await supabase.from('approvals').insert(data).select().single();
  if (error) throw error;
  return row as Approval;
}

export async function updateApprovalInSupabase(id: string, data: Partial<Approval>): Promise<void> {
  const { error } = await supabase.from('approvals').update(data).eq('id', id);
  if (error) throw error;
}

export async function deleteApprovalFromSupabase(id: string): Promise<void> {
  const { error } = await supabase.from('approvals').delete().eq('id', id);
  if (error) throw error;
}

// ── Email CRUD ───────────────────────────────────────────────────
export async function addEmailInSupabase(data: Omit<EventEmail, 'id' | 'created_at'>): Promise<EventEmail> {
  const { data: row, error } = await supabase.from('event_emails').insert(data).select().single();
  if (error) throw error;
  return row as EventEmail;
}

export async function updateEmailInSupabase(id: string, data: Partial<EventEmail>): Promise<void> {
  const { error } = await supabase.from('event_emails').update(data).eq('id', id);
  if (error) throw error;
}

export async function deleteEmailFromSupabase(id: string): Promise<void> {
  const { error } = await supabase.from('event_emails').delete().eq('id', id);
  if (error) throw error;
}

// ── Venue CRUD ───────────────────────────────────────────────────
export async function upsertVenueInSupabase(eventId: string, data: Partial<Venue>): Promise<void> {
  const { data: existing } = await supabase.from('venues').select('id').eq('event_id', eventId).maybeSingle();
  if (existing) {
    await supabase.from('venues').update(data).eq('event_id', eventId);
  } else {
    await supabase.from('venues').insert({ event_id: eventId, ...data });
  }
}

// ── Staff CRUD ───────────────────────────────────────────────────
export async function addStaffInSupabase(data: Omit<Staff, 'id' | 'created_at'>): Promise<Staff> {
  const { data: row, error } = await supabase.from('staff').insert(data).select().single();
  if (error) throw error;
  return row as Staff;
}

export async function deleteStaffFromSupabase(id: string): Promise<void> {
  const { error } = await supabase.from('staff').delete().eq('id', id);
  if (error) throw error;
}

// ── Settings ─────────────────────────────────────────────────────
export async function saveSettingsToSupabase(settings: Settings): Promise<void> {
  await supabase
    .from('pipeline_settings')
    .upsert({ key: 'global', value: settings, updated_at: new Date().toISOString() }, { onConflict: 'key' });
}

// ── Helper ────────────────────────────────────────────────────────
function addDaysToStr(dateStr: string, days: number): string {
  const d = new Date(dateStr + 'T00:00:00');
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}
