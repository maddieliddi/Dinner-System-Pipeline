import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { Attendee, Approval, EventEmail, EventRecord, FullEvent, ModalState, Settings, Staff, TabKey, Task, Venue } from '../lib/types';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { DEFAULT_CURVE } from '../lib/pacing';
import { DEFAULT_APPROVALS, DEFAULT_EMAILS, DEFAULT_TASKS } from '../lib/defaults';
import {
  addAttendeeInSupabase, addApprovalInSupabase, addEmailInSupabase, addStaffInSupabase,
  addTaskInSupabase, createEventInSupabase, deleteAttendeeFromSupabase, deleteApprovalFromSupabase,
  deleteEmailFromSupabase, deleteEventFromSupabase, deleteStaffFromSupabase, deleteTaskFromSupabase,
  loadAllFromSupabase, loadFromLS, saveSettingsToSupabase, saveToLS, seedLocalStorage,
  seedSupabase, updateAttendeeInSupabase, updateApprovalInSupabase, updateEmailInSupabase,
  updateEventInSupabase, updateTaskInSupabase, upsertVenueInSupabase,
} from '../lib/storage';
import { getDeviceId, uid } from '../lib/utils';

interface AppContextValue {
  events: FullEvent[];
  settings: Settings;
  loading: boolean;
  error: string | null;
  usingLocalStorage: boolean;
  deviceId: string;

  // Navigation
  view: 'dashboard' | 'event' | 'settings' | 'allDinners';
  currentEventId: string | null;
  currentTab: TabKey;
  setView: (v: 'dashboard' | 'event' | 'settings' | 'allDinners') => void;
  openEvent: (id: string) => void;
  setTab: (t: TabKey) => void;

  // Modal
  modal: ModalState;
  openModal: (m: ModalState) => void;
  closeModal: () => void;

  // CRUD – Events
  createEvent: (data: { name: string; type: string; date: string; location: string; target_override: number | null }) => Promise<void>;
  updateEvent: (id: string, data: Partial<EventRecord>) => Promise<void>;
  deleteEvent: (id: string) => Promise<void>;

  // CRUD – Attendees
  addAttendee: (eventId: string, data: Omit<Attendee, 'id' | 'event_id' | 'created_at'>) => Promise<void>;
  updateAttendee: (eventId: string, id: string, data: Partial<Attendee>) => Promise<void>;
  deleteAttendee: (eventId: string, id: string) => Promise<void>;

  // CRUD – Tasks
  addTask: (eventId: string, data: Omit<Task, 'id' | 'event_id' | 'created_at'>) => Promise<void>;
  updateTask: (eventId: string, id: string, data: Partial<Task>) => Promise<void>;
  deleteTask: (eventId: string, id: string) => Promise<void>;

  // CRUD – Approvals
  addApproval: (eventId: string, data: Omit<Approval, 'id' | 'event_id' | 'created_at'>) => Promise<void>;
  updateApproval: (eventId: string, id: string, data: Partial<Approval>) => Promise<void>;
  deleteApproval: (eventId: string, id: string) => Promise<void>;

  // CRUD – Emails
  addEmail: (eventId: string, data: Omit<EventEmail, 'id' | 'event_id' | 'created_at'>) => Promise<void>;
  updateEmail: (eventId: string, id: string, data: Partial<EventEmail>) => Promise<void>;
  deleteEmail: (eventId: string, id: string) => Promise<void>;

  // CRUD – Venue
  updateVenue: (eventId: string, data: Partial<Venue>) => Promise<void>;

  // CRUD – Staff
  addStaff: (eventId: string, data: Omit<Staff, 'id' | 'event_id' | 'created_at'>) => Promise<void>;
  deleteStaff: (eventId: string, id: string) => Promise<void>;

  // Settings
  updateSettings: (s: Settings) => Promise<void>;

  refetch: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

function makeLocalId() { return uid(); }

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [events, setEvents] = useState<FullEvent[]>([]);
  const [settings, setSettings] = useState<Settings>({ targets: {}, curve: DEFAULT_CURVE });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [usingLocalStorage, setUsingLocalStorage] = useState(false);
  const deviceId = useRef(getDeviceId()).current;

  // Navigation state
  const [view, setViewState] = useState<'dashboard' | 'event' | 'settings' | 'allDinners'>('dashboard');
  const [currentEventId, setCurrentEventId] = useState<string | null>(null);
  const [currentTab, setCurrentTab] = useState<TabKey>('attendees');
  const [modal, setModal] = useState<ModalState>({ type: 'none' });

  const eventsRef = useRef(events);
  eventsRef.current = events;
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  // Dedupes concurrent seed calls (e.g. React StrictMode's double effect
  // invocation in dev) so "seed if empty" can't race and double-insert.
  const seedingRef = useRef<Promise<void> | null>(null);

  // ── Load ───────────────────────────────────────────────────────
  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (isSupabaseConfigured) {
        const result = await loadAllFromSupabase();
        if (result.events.length === 0) {
          if (!seedingRef.current) seedingRef.current = seedSupabase();
          await seedingRef.current;
          const seeded = await loadAllFromSupabase();
          setEvents(seeded.events);
          setSettings(seeded.settings);
        } else {
          setEvents(result.events);
          setSettings(result.settings);
        }
        setUsingLocalStorage(false);
      } else {
        throw new Error('Supabase not configured');
      }
    } catch {
      const ls = loadFromLS();
      if (ls.events.length === 0) {
        const seeded = seedLocalStorage();
        setEvents(seeded.events);
        setSettings(seeded.settings);
      } else {
        setEvents(ls.events);
        setSettings(ls.settings);
      }
      setUsingLocalStorage(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // ── Realtime ───────────────────────────────────────────────────
  useEffect(() => {
    if (!isSupabaseConfigured || usingLocalStorage) return;
    const channel = supabase
      .channel('pipeline-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'events' }, load)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'attendees' }, load)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tasks' }, load)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'approvals' }, load)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'event_emails' }, load)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'venues' }, load)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'staff' }, load)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pipeline_settings' }, load)
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [usingLocalStorage, load]);

  // ── Helpers ────────────────────────────────────────────────────
  const mutateEvents = useCallback((updater: (prev: FullEvent[]) => FullEvent[]) => {
    setEvents(prev => {
      const next = updater(prev);
      if (!isSupabaseConfigured) saveToLS(next, settingsRef.current);
      return next;
    });
  }, []);

  const patchEvent = useCallback((eventId: string, patcher: (ev: FullEvent) => FullEvent) => {
    mutateEvents(evs => evs.map(e => e.id === eventId ? patcher(e) : e));
  }, [mutateEvents]);

  // ── Navigation ─────────────────────────────────────────────────
  const setView = useCallback((v: 'dashboard' | 'event' | 'settings' | 'allDinners') => {
    setViewState(v);
    if (v !== 'event') setCurrentEventId(null);
  }, []);

  const openEvent = useCallback((id: string) => {
    setCurrentEventId(id);
    setViewState('event');
    setCurrentTab('attendees');
  }, []);

  const setTab = useCallback((t: TabKey) => setCurrentTab(t), []);
  const openModal = useCallback((m: ModalState) => setModal(m), []);
  const closeModal = useCallback(() => setModal({ type: 'none' }), []);

  // ── Event CRUD ─────────────────────────────────────────────────
  const createEvent = useCallback(async (data: { name: string; type: string; date: string; location: string; target_override: number | null }) => {
    if (!usingLocalStorage) {
      await createEventInSupabase(data);
      await load();
    } else {
      const id = makeLocalId();
      const now = new Date().toISOString();
      const tasks = DEFAULT_TASKS.map(t => ({ id: makeLocalId(), event_id: id, name: t.name, owner: t.owner, category: t.category, offset_days: t.offsetDays, depends_on_task_id: null, status: 'not_started' as const, created_at: now }));
      const approvals = DEFAULT_APPROVALS.map(a => ({ id: makeLocalId(), event_id: id, stage: a.stage, approver: a.approver, status: 'pending' as const, notes: '', sort_order: a.sortOrder, created_at: now }));
      const emails = DEFAULT_EMAILS.map(e => ({ id: makeLocalId(), event_id: id, type: e.type, offset_days: e.offsetDays, status: 'not_started' as const, created_at: now }));
      const venue = { id: makeLocalId(), event_id: id, name: '', address: '', contact: '', phone: '', capacity: '', status: 'not_booked' as const, notes: '', created_at: now };
      const newEv: FullEvent = { id, name: data.name, type: data.type as FullEvent['type'], date: data.date, location: data.location || null, target_override: data.target_override, confirmed_override: null, milestones: {} as FullEvent['milestones'], created_at: now, attendees: [], tasks, approvals, emails, venue, staff: [] };
      mutateEvents(evs => [...evs, newEv].sort((a, b) => a.date.localeCompare(b.date)));
    }
  }, [usingLocalStorage, load, mutateEvents]);

  const updateEvent = useCallback(async (id: string, data: Partial<EventRecord>) => {
    patchEvent(id, ev => ({ ...ev, ...data }));
    if (!usingLocalStorage) await updateEventInSupabase(id, data);
    else saveToLS(eventsRef.current, settingsRef.current);
  }, [usingLocalStorage, patchEvent]);

  const deleteEvent = useCallback(async (id: string) => {
    mutateEvents(evs => evs.filter(e => e.id !== id));
    if (!usingLocalStorage) await deleteEventFromSupabase(id);
    if (currentEventId === id) setView('dashboard');
  }, [usingLocalStorage, mutateEvents, currentEventId, setView]);

  // ── Attendee CRUD ──────────────────────────────────────────────
  const addAttendee = useCallback(async (eventId: string, data: Omit<Attendee, 'id' | 'event_id' | 'created_at'>) => {
    const now = new Date().toISOString();
    if (!usingLocalStorage) {
      const row = await addAttendeeInSupabase({ event_id: eventId, ...data });
      patchEvent(eventId, ev => ({ ...ev, attendees: [...ev.attendees, row] }));
    } else {
      const row: Attendee = { id: makeLocalId(), event_id: eventId, created_at: now, ...data };
      patchEvent(eventId, ev => ({ ...ev, attendees: [...ev.attendees, row] }));
    }
  }, [usingLocalStorage, patchEvent]);

  const updateAttendee = useCallback(async (eventId: string, id: string, data: Partial<Attendee>) => {
    patchEvent(eventId, ev => ({ ...ev, attendees: ev.attendees.map(a => a.id === id ? { ...a, ...data } : a) }));
    if (!usingLocalStorage) await updateAttendeeInSupabase(id, data);
    else saveToLS(eventsRef.current, settingsRef.current);
  }, [usingLocalStorage, patchEvent]);

  const deleteAttendee = useCallback(async (eventId: string, id: string) => {
    patchEvent(eventId, ev => ({ ...ev, attendees: ev.attendees.filter(a => a.id !== id) }));
    if (!usingLocalStorage) await deleteAttendeeFromSupabase(id);
    else saveToLS(eventsRef.current, settingsRef.current);
  }, [usingLocalStorage, patchEvent]);

  // ── Task CRUD ──────────────────────────────────────────────────
  const addTask = useCallback(async (eventId: string, data: Omit<Task, 'id' | 'event_id' | 'created_at'>) => {
    const now = new Date().toISOString();
    if (!usingLocalStorage) {
      const row = await addTaskInSupabase({ event_id: eventId, ...data });
      patchEvent(eventId, ev => ({ ...ev, tasks: [...ev.tasks, row] }));
    } else {
      const row: Task = { id: makeLocalId(), event_id: eventId, created_at: now, ...data };
      patchEvent(eventId, ev => ({ ...ev, tasks: [...ev.tasks, row] }));
    }
  }, [usingLocalStorage, patchEvent]);

  const updateTask = useCallback(async (eventId: string, id: string, data: Partial<Task>) => {
    patchEvent(eventId, ev => ({ ...ev, tasks: ev.tasks.map(t => t.id === id ? { ...t, ...data } : t) }));
    if (!usingLocalStorage) await updateTaskInSupabase(id, data);
    else saveToLS(eventsRef.current, settingsRef.current);
  }, [usingLocalStorage, patchEvent]);

  const deleteTask = useCallback(async (eventId: string, id: string) => {
    patchEvent(eventId, ev => ({ ...ev, tasks: ev.tasks.filter(t => t.id !== id) }));
    if (!usingLocalStorage) await deleteTaskFromSupabase(id);
    else saveToLS(eventsRef.current, settingsRef.current);
  }, [usingLocalStorage, patchEvent]);

  // ── Approval CRUD ──────────────────────────────────────────────
  const addApproval = useCallback(async (eventId: string, data: Omit<Approval, 'id' | 'event_id' | 'created_at'>) => {
    const now = new Date().toISOString();
    if (!usingLocalStorage) {
      const row = await addApprovalInSupabase({ event_id: eventId, ...data });
      patchEvent(eventId, ev => ({ ...ev, approvals: [...ev.approvals, row] }));
    } else {
      const row: Approval = { id: makeLocalId(), event_id: eventId, created_at: now, ...data };
      patchEvent(eventId, ev => ({ ...ev, approvals: [...ev.approvals, row] }));
    }
  }, [usingLocalStorage, patchEvent]);

  const updateApproval = useCallback(async (eventId: string, id: string, data: Partial<Approval>) => {
    patchEvent(eventId, ev => ({ ...ev, approvals: ev.approvals.map(a => a.id === id ? { ...a, ...data } : a) }));
    if (!usingLocalStorage) await updateApprovalInSupabase(id, data);
    else saveToLS(eventsRef.current, settingsRef.current);
  }, [usingLocalStorage, patchEvent]);

  const deleteApproval = useCallback(async (eventId: string, id: string) => {
    patchEvent(eventId, ev => ({ ...ev, approvals: ev.approvals.filter(a => a.id !== id) }));
    if (!usingLocalStorage) await deleteApprovalFromSupabase(id);
    else saveToLS(eventsRef.current, settingsRef.current);
  }, [usingLocalStorage, patchEvent]);

  // ── Email CRUD ─────────────────────────────────────────────────
  const addEmail = useCallback(async (eventId: string, data: Omit<EventEmail, 'id' | 'event_id' | 'created_at'>) => {
    const now = new Date().toISOString();
    if (!usingLocalStorage) {
      const row = await addEmailInSupabase({ event_id: eventId, ...data });
      patchEvent(eventId, ev => ({ ...ev, emails: [...ev.emails, row] }));
    } else {
      const row: EventEmail = { id: makeLocalId(), event_id: eventId, created_at: now, ...data };
      patchEvent(eventId, ev => ({ ...ev, emails: [...ev.emails, row] }));
    }
  }, [usingLocalStorage, patchEvent]);

  const updateEmail = useCallback(async (eventId: string, id: string, data: Partial<EventEmail>) => {
    patchEvent(eventId, ev => ({ ...ev, emails: ev.emails.map(e => e.id === id ? { ...e, ...data } : e) }));
    if (!usingLocalStorage) await updateEmailInSupabase(id, data);
    else saveToLS(eventsRef.current, settingsRef.current);
  }, [usingLocalStorage, patchEvent]);

  const deleteEmail = useCallback(async (eventId: string, id: string) => {
    patchEvent(eventId, ev => ({ ...ev, emails: ev.emails.filter(e => e.id !== id) }));
    if (!usingLocalStorage) await deleteEmailFromSupabase(id);
    else saveToLS(eventsRef.current, settingsRef.current);
  }, [usingLocalStorage, patchEvent]);

  // ── Venue ──────────────────────────────────────────────────────
  const updateVenue = useCallback(async (eventId: string, data: Partial<Venue>) => {
    patchEvent(eventId, ev => ({ ...ev, venue: ev.venue ? { ...ev.venue, ...data } : { id: makeLocalId(), event_id: eventId, name: '', address: '', contact: '', phone: '', capacity: '', status: 'not_booked', notes: '', created_at: new Date().toISOString(), ...data } }));
    if (!usingLocalStorage) await upsertVenueInSupabase(eventId, data);
    else saveToLS(eventsRef.current, settingsRef.current);
  }, [usingLocalStorage, patchEvent]);

  // ── Staff ──────────────────────────────────────────────────────
  const addStaff = useCallback(async (eventId: string, data: Omit<Staff, 'id' | 'event_id' | 'created_at'>) => {
    const now = new Date().toISOString();
    if (!usingLocalStorage) {
      const row = await addStaffInSupabase({ event_id: eventId, ...data });
      patchEvent(eventId, ev => ({ ...ev, staff: [...ev.staff, row] }));
    } else {
      const row: Staff = { id: makeLocalId(), event_id: eventId, created_at: now, ...data };
      patchEvent(eventId, ev => ({ ...ev, staff: [...ev.staff, row] }));
    }
  }, [usingLocalStorage, patchEvent]);

  const deleteStaff = useCallback(async (eventId: string, id: string) => {
    patchEvent(eventId, ev => ({ ...ev, staff: ev.staff.filter(s => s.id !== id) }));
    if (!usingLocalStorage) await deleteStaffFromSupabase(id);
    else saveToLS(eventsRef.current, settingsRef.current);
  }, [usingLocalStorage, patchEvent]);

  // ── Settings ───────────────────────────────────────────────────
  const updateSettings = useCallback(async (s: Settings) => {
    setSettings(s);
    if (!usingLocalStorage) await saveSettingsToSupabase(s);
    else saveToLS(eventsRef.current, s);
  }, [usingLocalStorage]);

  const value: AppContextValue = {
    events, settings, loading, error, usingLocalStorage, deviceId,
    view, currentEventId, currentTab,
    setView, openEvent, setTab,
    modal, openModal, closeModal,
    createEvent, updateEvent, deleteEvent,
    addAttendee, updateAttendee, deleteAttendee,
    addTask, updateTask, deleteTask,
    addApproval, updateApproval, deleteApproval,
    addEmail, updateEmail, deleteEmail,
    updateVenue,
    addStaff, deleteStaff,
    updateSettings,
    refetch: load,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
