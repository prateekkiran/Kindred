
import React, { useState, useEffect } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient, useUIStore } from './services/stateManager';
import Navigation from './components/Navigation';
import NotificationPanel from './components/NotificationPanel';
import CommandPalette from './components/CommandPalette';
import Dashboard from './pages/Dashboard';
import Schedule from './pages/Schedule';
import ClinicalFlow from './pages/ClinicalFlow';
import Billing from './pages/Billing';
import Compliance from './pages/Compliance';
import Clients from './pages/Clients';
import ClientProfile from './pages/ClientProfile';
import ProgramBuilder from './pages/ProgramBuilder';
import StaffPage from './pages/Staff';
import StaffProfile from './pages/StaffProfile';
import Payroll from './pages/Payroll';
import Supervision from './pages/Supervision'; 
import Settings from './pages/Settings'; 
import Payers from './pages/Payers';
import Offices from './pages/Offices'; 
import FeeSchedule from './pages/FeeSchedule'; 
import SessionNotes from './pages/SessionNotes';
import NoteReviewModal from './components/NoteReviewModal';
import Reports from './pages/Reports';
import { AddSessionModal } from './components/AddSessionModal';
import NewClientWizard from './components/NewClientWizard';
import { calculateSessionRevenue } from './services/billingService'; 
import { initSessionMonitor, CURRENT_USER } from './services/securityService'; 
import { Lock, RefreshCw, CheckCircle2, AlertTriangle, Info } from 'lucide-react';
import { getServiceDate, SYSTEM_TIMEZONE } from './services/dateUtils'; 
import { fetchRefData, upsertSession, upsertClaim, upsertClient, upsertStaff, upsertAuthorization, upsertProgram, upsertSettings, upsertUnavailability, deleteUnavailability, getFinancialTrends, getStalledTargets, getOutcomeTrends } from './services/dataService'; 
import { generateNotifications } from './services/notificationService';

import { 
  MOCK_BEHAVIOR_LOGS,
  MOCK_WAITLIST
} from './mockData';
import { Session, Claim, Authorization, EVVLog, SessionStatus, ClaimStatus, Client, Program, Task, Staff, BehaviorLog, SystemSettings, Unavailability, WaitlistRequest, Notification, Payer, Office, NotificationSettings } from './types';

// Helper to generate UUIDs compliant with Postgres
const generateUUID = () => {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
        return crypto.randomUUID();
    }
    // Fallback for older browsers
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        var r = Math.random() * 16 | 0, v = c == 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
};

const DEFAULT_NOTIFICATIONS_SETTINGS: NotificationSettings = {
    billing_denials: true,
    billing_high_value: true,
    auth_expiry: true,
    auth_low_units: true,
    staff_burnout: true,
    clinical_stalled: true
};

const Toast = () => {
    const { toast, hideToast } = useUIStore();
    if (!toast) return null;

    const bgColors = {
        success: 'bg-emerald-50 border-emerald-200 text-emerald-800',
        error: 'bg-red-50 border-red-200 text-red-800',
        info: 'bg-indigo-50 border-indigo-200 text-indigo-800'
    };

    const Icons = {
        success: CheckCircle2,
        error: AlertTriangle,
        info: Info
    };

    const Icon = Icons[toast.type];

    return (
        <div className={`fixed bottom-4 right-4 z-[100] px-4 py-3 rounded-xl border shadow-lg flex items-center animate-in slide-in-from-bottom-2 fade-in duration-300 ${bgColors[toast.type]}`} onClick={hideToast}>
            <Icon size={18} className="mr-2" />
            <span className="text-sm font-bold">{toast.message}</span>
        </div>
    );
};

const MainContent = () => {
  const [isLoading, setIsLoading] = useState(true); 
  const [isCloudConnected, setIsCloudConnected] = useState(false); 
  const [currentTab, setCurrentTab] = useState('dashboard');
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [selectedStaffId, setSelectedStaffId] = useState<string | null>(null); 
  
  const [viewMode, setViewMode] = useState<'LIST' | 'PROFILE' | 'PROGRAM'>('LIST');
  const [isPrivacyMode, setIsPrivacyMode] = useState(false);
  const [navTargetId, setNavTargetId] = useState<string | null>(null); 

  const [isLocked, setIsLocked] = useState(false);

  const [isNotificationPanelOpen, setIsNotificationPanelOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  
  const [clients, setClients] = useState<Client[]>([]);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [offices, setOffices] = useState<Office[]>([]);
  const [payers, setPayers] = useState<Payer[]>([]);
  const [authorizations, setAuthorizations] = useState<Authorization[]>([]);
  const [claims, setClaims] = useState<Claim[]>([]); 
  const [programs, setPrograms] = useState<Program[]>([]);
  const [unavailability, setUnavailability] = useState<Unavailability[]>([]);
  const [settings, setSettings] = useState<SystemSettings>({
      rate97151: 100, rate97152: 70, rate97153: 80, rate97154: 40, rate97155: 120, 
      rate97156: 110, rate97157: 50, rate97158: 60, otThreshold: 40, cancellationWindow: 24,
      clinicName: 'Bright Future ABA', theme: 'EDITORIAL',
      notifications: DEFAULT_NOTIFICATIONS_SETTINGS
  });

  const [evvLogs, setEvvLogs] = useState<EVVLog[]>([]); 
  const [behaviorLogs, setBehaviorLogs] = useState<BehaviorLog[]>(MOCK_BEHAVIOR_LOGS);
  const [waitlist, setWaitlist] = useState<WaitlistRequest[]>(MOCK_WAITLIST);
  
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [sessionToReview, setSessionToReview] = useState<Session | null>(null);
  const [isAddSessionOpen, setIsAddSessionOpen] = useState(false);
  const [addSessionPrefill, setAddSessionPrefill] = useState<Partial<Session> | null>(null);
  const [isNewClientOpen, setIsNewClientOpen] = useState(false);

  const { showToast } = useUIStore();

  // Load Data
  useEffect(() => {
      loadData();
  }, []);

  const loadData = async () => {
      setIsLoading(true);
      const data = await fetchRefData();
      setClients(data.clients);
      setStaff(data.staff);
      setOffices(data.offices);
      setPayers(data.payers);
      setAuthorizations(data.authorizations);
      setSessions(data.sessions);
      setClaims(data.claims); 
      setPrograms(data.programs);
      setUnavailability(data.unavailability);
      if (data.settings) setSettings(data.settings);
      
      setIsCloudConnected(!!data.isConnected);
      setIsLoading(false);
  };

  // Notification Engine Trigger
  useEffect(() => {
      if (!isLoading) {
          const generated = generateNotifications(
              claims, 
              authorizations, 
              staff, 
              sessions, 
              settings.notifications || DEFAULT_NOTIFICATIONS_SETTINGS
          );
          setNotifications(generated);
      }
  }, [claims, authorizations, staff, sessions, settings.notifications, isLoading]);

  const handleUpdateProgram = (program: Program) => {
      setPrograms(prev => prev.map(p => p.id === program.id ? program : p));
      if (!programs.find(p => p.id === program.id)) setPrograms(prev => [...prev, program]);
      upsertProgram(program);
  };

  const handleUpdateSettings = (newSettings: SystemSettings) => {
      setSettings(newSettings);
      upsertSettings(newSettings);
  };

  const handleUpdateUnavailability = (blocks: Unavailability[], action: 'ADD' | 'REMOVE', id?: string) => {
      if (action === 'ADD') {
          setUnavailability(prev => [...prev, ...blocks]);
          blocks.forEach(b => upsertUnavailability(b));
      } else if (action === 'REMOVE' && id) {
          setUnavailability(prev => prev.filter(u => u.id !== id));
          deleteUnavailability(id);
      }
  };

  useEffect(() => {
      document.body.setAttribute('data-theme', settings.theme || 'EDITORIAL');
  }, [settings.theme]);

  useEffect(() => {
      const cleanup = initSessionMonitor(() => {
          setIsLocked(true);
      });
      return cleanup;
  }, []);

  const generateTasks = (): Task[] => {
      const tasks: Task[] = [];
      sessions.forEach(s => {
          if (s.status === SessionStatus.COMPLETED && !s.signedByBCBA) {
              tasks.push({
                  id: s.id,
                  title: `Sign Session Note for ${s.clientName}`,
                  dueDate: new Date(new Date(s.startTime).getTime() + 24 * 60 * 60 * 1000).toISOString(),
                  priority: 'HIGH',
                  type: 'SIGNATURE',
                  isCompleted: false
              });
          }
      });
      claims.forEach(c => {
          if (c.status === ClaimStatus.DENIED) {
              tasks.push({
                  id: c.id,
                  title: `Fix Denied Claim #${c.id.substring(0,6)}`,
                  dueDate: new Date().toISOString(),
                  priority: 'HIGH',
                  type: 'BILLING',
                  isCompleted: false
              });
          }
      });
      return tasks;
  };

  const tasks = generateTasks();

  const handleTaskClick = (task: Task) => {
      if (task.type === 'SIGNATURE') {
          setNavTargetId(task.id);
          setCurrentTab('notes');
      } else if (task.type === 'BILLING') {
          setNavTargetId(task.id);
          setCurrentTab('billing');
      }
  };

  const handleNotificationClick = (notification: Notification) => {
    // Optimistically mark read
    setNotifications(prev => prev.map(n => n.id === notification.id ? { ...n, isRead: true } : n));
    setIsNotificationPanelOpen(false);
    
    // Navigate based on context
    if (notification.resourceId) {
        setNavTargetId(notification.resourceId);
    }

    switch (notification.category) {
        case 'BILLING':
            if (notification.title.toLowerCase().includes('auth')) {
                setCurrentTab('compliance');
            } else {
                setCurrentTab('billing');
            }
            break;
        case 'STAFF':
            setCurrentTab('staff');
            break;
        case 'SCHEDULING':
            setCurrentTab('schedule');
            break;
        case 'CLINICAL':
            setCurrentTab('notes');
            break;
        default:
            setCurrentTab('dashboard');
    }
  };

  const handleStartSession = (sessionId: string) => {
    setSessions(prev => prev.map(s => s.id === sessionId ? { ...s, status: SessionStatus.IN_PROGRESS } : s));
    const session = sessions.find(s => s.id === sessionId);
    if (session) upsertSession({ ...session, status: SessionStatus.IN_PROGRESS });
    setActiveSessionId(sessionId);
    setCurrentTab('clinical');
  };

  const handleSessionComplete = async (session: Session) => {
    const updatedSession = { 
        ...session, 
        status: SessionStatus.COMPLETED, 
        signedByBCBA: false,
        paidAmount: 0 
    };

    setSessions(prev => prev.map(s => s.id === session.id ? updatedSession : s));
    setBehaviorLogs(prev => [...prev, ...session.behaviorLogs]);
    await upsertSession(updatedSession);

    const client = clients.find(c => c.id === session.clientId);
    const payer = payers.find(p => p.name === client?.payerName);
    const revenueCalc = calculateSessionRevenue(session, client, payer, offices);

    let serviceDate = new Date(session.startTime).toISOString().split('T')[0]; 
    if (client && client.officeIds && client.officeIds.length > 0) {
        const clientOffice = offices.find(o => o.id === client.officeIds[0]);
        if (clientOffice) serviceDate = getServiceDate(session.startTime, clientOffice.timezone);
    }

    // FIX: Generate valid UUID for Claims to ensure DB persistence
    const newClaim: Claim = {
      id: generateUUID(),
      sessionId: session.id,
      clientName: session.clientName,
      dateOfService: serviceDate,
      amount: revenueCalc.amount, 
      paidAmount: 0,
      status: ClaimStatus.DRAFT,
      scrubFailures: [],
      payer: payer?.name || 'Private Pay', 
      cptCode: session.serviceCode || '97153',
      denialPrediction: undefined
    };
    
    setClaims(prev => [newClaim, ...prev]);
    await upsertClaim(newClaim);

    const newEVV: EVVLog = {
      id: generateUUID(),
      sessionId: session.id,
      staffName: staff.find(s => s.id === session.staffId)?.name || 'Unknown Provider', 
      clientName: session.clientName,
      checkInTime: session.startTime,
      checkOutTime: new Date().toISOString(),
      gpsMatch: true,
      signatureCaptured: true,
      status: 'COMPLIANT',
      locationName: 'Home' 
    };
    setEvvLogs(prev => [newEVV, ...prev]);

    setActiveSessionId(null);
    setCurrentTab('billing'); 
  };

  const handleUpdateSession = (updatedSession: Session, scope: 'SINGLE' | 'SERIES' = 'SINGLE') => {
      setSessions(prev => prev.map(s => s.id === updatedSession.id ? updatedSession : s));
      upsertSession(updatedSession);
  };

  const handleBulkUpdateSessions = (updatedSessions: Session[]) => {
      // 1. Atomic State Update to prevent UI jitter
      setSessions(prev => {
          const updatesMap = new Map(updatedSessions.map(s => [s.id, s]));
          return prev.map(s => updatesMap.get(s.id) || s);
      });
      // 2. Persist All
      updatedSessions.forEach(s => upsertSession(s));

      showToast(`Successfully signed ${updatedSessions.length} session notes.`, 'success');
  };

  const handleAddSessionSave = async (sessionData: Session | Session[]) => {
      if (Array.isArray(sessionData)) {
          setSessions(prev => [...prev, ...sessionData]);
          await Promise.all(sessionData.map(s => upsertSession(s)));
      } else {
          setSessions(prev => [...prev, sessionData]);
          await upsertSession(sessionData);
      }
      setIsAddSessionOpen(false);
      setAddSessionPrefill(null);
  }

  if (isLoading) {
      return (
          <div className="flex h-screen items-center justify-center bg-stone-50">
              <div className="text-center">
                  <RefreshCw size={48} className="animate-spin text-indigo-600 mx-auto mb-4" />
                  <h2 className="text-xl font-bold text-stone-800">Booting PracticeOS</h2>
                  <p className="text-stone-500 mt-2">Syncing clinical data from secure cloud...</p>
              </div>
          </div>
      );
  }

  if (isLocked) {
      return (
          <div className="flex h-screen items-center justify-center bg-stone-900 text-white animate-in fade-in duration-500 font-sans">
              <div className="text-center space-y-6 max-w-sm border-3 border-stone-700 p-10 rounded-blob shadow-pop">
                  <div className="w-20 h-20 bg-stone-800 rounded-full flex items-center justify-center mx-auto mb-4 border-2 border-stone-600">
                      <Lock size={32} className="text-stone-400" />
                  </div>
                  <h2 className="text-3xl font-heading font-extrabold">Session Locked</h2>
                  <p className="text-stone-400 text-sm">Your session timed out due to inactivity to protect PHI.</p>
                  
                  <div className="bg-stone-800 p-4 rounded-xl border border-stone-700">
                      <div className="flex items-center space-x-3 mb-4">
                          <div className="w-10 h-10 rounded-full bg-indigo-600 flex items-center justify-center text-sm font-bold border-2 border-indigo-400">DK</div>
                          <div className="text-left">
                              <p className="font-bold text-sm">{CURRENT_USER.name}</p>
                              <p className="text-xs text-stone-400">{CURRENT_USER.role}</p>
                          </div>
                      </div>
                      <button 
                          onClick={() => setIsLocked(false)}
                          className="w-full bg-white text-stone-900 font-bold py-3 rounded-full hover:bg-stone-200 transition-all shadow-pop hover:shadow-pop-hover active:shadow-pop-active border-2 border-stone-900"
                      >
                          Resume Session
                      </button>
                  </div>
              </div>
          </div>
      );
  }

  const renderContent = () => {
    if (currentTab === 'clients' && selectedClientId) {
       if (viewMode === 'PROGRAM') {
          return <ProgramBuilder 
            clientId={selectedClientId} 
            onBack={() => setViewMode('PROFILE')} 
            programs={programs}
            onUpdateProgram={handleUpdateProgram} 
            clients={clients}
          />;
       }
       if (viewMode === 'PROFILE') {
          const client = clients.find(c => c.id === selectedClientId);
          if (client) {
             return <ClientProfile 
                client={client} 
                authorizations={authorizations} 
                sessions={sessions}
                programs={programs}
                behaviorLogs={behaviorLogs}
                payers={payers}
                onBack={() => { setSelectedClientId(null); setViewMode('LIST'); }} 
                onEditProgram={() => setViewMode('PROGRAM')}
                onScheduleSession={() => { setAddSessionPrefill({clientId: client.id}); setIsAddSessionOpen(true); }}
                onUpdateClient={(c) => {
                    setClients(prev => prev.map(cl => cl.id === c.id ? c : cl));
                    upsertClient(c); 
                }}
             />;
          }
       }
    }

    if (currentTab === 'staff') {
        if (selectedStaffId) {
            const selectedStaff = staff.find(s => s.id === selectedStaffId);
            if (selectedStaff) {
                return <StaffProfile 
                    staff={selectedStaff}
                    onBack={() => setSelectedStaffId(null)}
                    onUpdateStaff={(s) => {
                        setStaff(prev => prev.map(st => st.id === s.id ? s : st));
                        upsertStaff(s); 
                    }}
                    clients={clients}
                    offices={offices} 
                    sessions={sessions}
                />;
            }
        }
        return <StaffPage 
            staffList={staff} 
            onUpdateStaff={(s) => {
                setStaff(prev => prev.map(st => st.id === s.id ? s : st));
                upsertStaff(s); 
            }} 
            onAddStaff={(s) => {
                setStaff(prev => [...prev, s]);
                upsertStaff(s); 
            }}
            sessions={sessions}
            unavailability={unavailability}
            settings={settings}
            onSelectStaff={(id) => setSelectedStaffId(id)}
        />;
    }

    switch (currentTab) {
      case 'dashboard':
        return <Dashboard 
          sessions={sessions} 
          claims={claims} 
          tasks={tasks}
          onStartSession={handleStartSession}
          onTaskClick={handleTaskClick} 
          isCloudConnected={isCloudConnected}
          revenueData={getFinancialTrends(claims)} 
        />;
      case 'clients':
        return <Clients 
            onSelectClient={(id) => { setSelectedClientId(id); setViewMode('PROFILE'); }} 
            clients={clients}
            setClients={setClients}
        />;
      case 'schedule':
        return <Schedule 
          sessions={sessions} 
          setSessions={setSessions} 
          onStartSession={handleStartSession}
          authorizations={authorizations} 
          clients={clients}
          staffList={staff}
          onDeleteSession={(id) => setSessions(prev => prev.filter(s => s.id !== id))}
          onUpdateSession={handleUpdateSession}
          unavailability={unavailability}
          setUnavailability={(action) => {
              if (typeof action === 'function') {
                  const newUnavail = action(unavailability);
                  setUnavailability(newUnavail);
              } 
          }}
          onAddUnavailability={(u) => handleUpdateUnavailability([u], 'ADD')}
          onRemoveUnavailability={(id) => handleUpdateUnavailability([], 'REMOVE', id)}
          waitlist={waitlist}
          isPrivacyMode={isPrivacyMode}
          programs={programs} 
          onUpdateStaff={(updatedStaff) => {
              setStaff(prev => prev.map(s => s.id === updatedStaff.id ? updatedStaff : s));
              upsertStaff(updatedStaff); 
          }}
        />;
      case 'clinical':
        const sessionToRun = sessions.find(s => s.id === activeSessionId) || null;
        return <ClinicalFlow 
          sessionData={sessionToRun} 
          allSessions={sessions}
          onSessionSelect={(id) => setActiveSessionId(id)}
          onSessionComplete={handleSessionComplete}
        />;
      case 'notes':
        return <SessionNotes 
            sessions={sessions} 
            onUpdateSession={handleUpdateSession}
            onBulkUpdate={handleBulkUpdateSessions}
            initialSessionId={navTargetId} 
        />;
      case 'billing':
        return <Billing 
            claims={claims} 
            setClaims={setClaims} 
            sessions={sessions}
            evvLogs={evvLogs}
            clients={clients}
            payers={payers}
            isPrivacyMode={isPrivacyMode}
            onNavigate={(tab, id) => { setCurrentTab(tab); if(id) setNavTargetId(id); }} 
            onUpdateSession={handleUpdateSession}
            initialClaimId={navTargetId}
        />;
      case 'insights':
        return <Reports 
            staffList={staff}
            stalledTargets={getStalledTargets(sessions, programs)}
            outcomeTrends={getOutcomeTrends(sessions)}
            sessions={sessions}
            clients={clients}
        />;
      case 'compliance':
        return <Compliance authorizations={authorizations} evvLogs={evvLogs} />;
      case 'payroll':
        return <Payroll staffList={staff} sessions={sessions} unavailability={unavailability} settings={settings} />;
      case 'supervision':
        return <Supervision 
            sessions={sessions} 
            staff={staff} 
            onReviewSession={(s) => setSessionToReview(s)} 
            onScheduleObservation={() => {}} 
        />;
      case 'offices':
        return <Offices offices={offices} setOffices={setOffices} />;
      case 'payers':
        return <Payers payers={payers} setPayers={setPayers} />;
      case 'rates':
        return <FeeSchedule settings={settings} setSettings={handleUpdateSettings} />;
      case 'settings':
        return <Settings 
            settings={settings} 
            setSettings={handleUpdateSettings} 
            staff={staff}
        />;
      
      default:
        return <Dashboard 
            sessions={sessions} 
            claims={claims} 
            tasks={tasks} 
            onStartSession={handleStartSession} 
            isCloudConnected={isCloudConnected} 
            revenueData={getFinancialTrends(claims)} 
        />;
    }
  };

  return (
    <div className="flex h-screen bg-background font-sans text-foreground">
      <Navigation 
        currentTab={currentTab} 
        onTabChange={(tab) => { setCurrentTab(tab); setSelectedClientId(null); setSelectedStaffId(null); setViewMode('LIST'); setNavTargetId(null); }} 
        onOpenNotifications={() => setIsNotificationPanelOpen(true)}
        onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
        unreadCount={notifications.filter(n => !n.isRead).length}
        isPrivacyMode={isPrivacyMode}
        onTogglePrivacy={() => setIsPrivacyMode(!isPrivacyMode)}
      />
      
      <div className="flex-1 ml-20 lg:ml-24 transition-all duration-300 h-full overflow-auto p-4 lg:p-6">
        <div className="max-w-[1600px] mx-auto h-full flex flex-col">
            {renderContent()}
        </div>
      </div>

      <NotificationPanel isOpen={isNotificationPanelOpen} onClose={() => setIsNotificationPanelOpen(false)} notifications={notifications} onNotificationClick={handleNotificationClick} />
      
      <CommandPalette 
         isOpen={isCommandPaletteOpen}
         onClose={() => setIsCommandPaletteOpen(false)}
         clients={clients}
         staff={staff}
         onNavigate={(tab, id) => { setCurrentTab(tab); if (id && tab === 'clients') { setSelectedClientId(id); setViewMode('PROFILE'); } }}
         onAction={(action) => { if (action === 'add_session') setIsAddSessionOpen(true); if (action === 'new_client') setIsNewClientOpen(true); }}
      />

      <AddSessionModal 
        isOpen={isAddSessionOpen}
        onClose={() => { setIsAddSessionOpen(false); setAddSessionPrefill(null); }}
        onSave={handleAddSessionSave}
        clients={clients}
        staffList={staff}
        existingSessions={sessions}
        authorizations={authorizations}
        prefillData={addSessionPrefill}
        payers={payers}
        programs={programs}
        offices={offices} 
        onUpdateStaff={(updatedStaff) => {
            setStaff(prev => prev.map(s => s.id === updatedStaff.id ? updatedStaff : s));
            upsertStaff(updatedStaff);
        }}
      />

      <NewClientWizard 
        isOpen={isNewClientOpen} 
        onClose={() => setIsNewClientOpen(false)} 
        onSave={(c, a) => { 
            setClients(prev => [...prev, c]); 
            setAuthorizations(prev => [...prev, a]); 
            upsertClient(c);
            upsertAuthorization(a);
        }} 
        offices={offices} 
      />

      {sessionToReview && (
          <NoteReviewModal 
            isOpen={!!sessionToReview}
            onClose={() => setSessionToReview(null)}
            session={sessionToReview}
            onApprove={(id) => { 
                handleUpdateSession({ ...sessionToReview, signedByBCBA: true }); 
                setSessionToReview(null); 
            }}
            onRequestChanges={() => { setSessionToReview(null); alert("Feedback sent."); }}
          />
      )}
      
      <Toast />
    </div>
  );
};

const App: React.FC = () => {
    return (
        <QueryClientProvider client={queryClient}>
            <MainContent />
        </QueryClientProvider>
    );
}

export default App;
