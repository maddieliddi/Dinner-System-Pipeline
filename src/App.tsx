import { AppProvider, useApp } from './context/AppContext';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import AllDinnersPage from './components/AllDinnersPage';
import EventDetail from './components/EventDetail';
import PressurePointSettings from './components/PressurePointSettings';
import EventModal from './components/modals/EventModal';
import AttendeeModal from './components/modals/AttendeeModal';
import TaskModal from './components/modals/TaskModal';
import StaffModal from './components/modals/StaffModal';
import ApprovalModal from './components/modals/ApprovalModal';

function AppShell() {
  const { view, modal } = useApp();

  return (
    <div className="flex min-h-screen bg-paper">
      <Sidebar />
      <main className="flex-1 min-w-0 overflow-y-auto">
        {view === 'dashboard' && <Dashboard />}
        {view === 'allDinners' && <AllDinnersPage />}
        {view === 'event' && <EventDetail />}
        {view === 'settings' && <PressurePointSettings />}
      </main>

      {modal.type === 'newEvent' && <EventModal />}
      {modal.type === 'editEvent' && <EventModal eventId={modal.eventId} />}
      {modal.type === 'addAttendee' && <AttendeeModal eventId={modal.eventId} />}
      {modal.type === 'addTask' && <TaskModal eventId={modal.eventId} />}
      {modal.type === 'addStaff' && <StaffModal eventId={modal.eventId} />}
      {modal.type === 'addApproval' && <ApprovalModal eventId={modal.eventId} />}
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
