
import React, { useState, useEffect } from 'react';
import Navigation from './components/Navigation';
import NotificationPanel from './components/NotificationPanel';
import CommandPalette from './components/CommandPalette';
import Dashboard from './pages/Dashboard';
import Schedule from './pages/Schedule';
import ClinicalFlow from './pages/ClinicalFlow';
import Billing from './pages/Billing';
import Compliance from './pages/Compliance';
import Insights from './pages/Insights';
import Clients from './pages/Clients';
import ClientProfile from './pages/ClientProfile';
import ProgramBuilder from './pages/ProgramBuilder';
import StaffPage from './pages/Staff';
import Supervision from './pages/Supervision'; 
import Settings from './pages/Settings'; 
import Payers from './pages/Payers'; // New Page
import NoteReviewModal from './components/NoteReviewModal';
import AddSessionModal from './components/AddSessionModal';
import NewClientWizard from './components/NewClientWizard';

import { 
  MOCK_NOTIFICATIONS, 
  MOCK_SESSIONS, 
  MOCK_CLAIMS, 
  MOCK_AUTHORIZATIONS, 
  MOCK_EVV_LOGS,
  MOCK_CLIENTS,
  MOCK_PROGRAMS,
  MOCK_STAFF,
  MOCK_BEHAVIOR_LOGS,
  MOCK_UNAVAILABILITY,
  MOCK_WAITLIST,
  MOCK_PAYERS, // New Mock
  generateHistoricalSessions 
} from './mockData';
import { Session, Claim, Authorization, EVVLog, SessionStatus, ClaimStatus, Client, Program, Task, Staff, BehaviorLog, SystemSettings, Unavailability, WaitlistRequest, Notification, Payer } from './types';

const App: React.FC = () => {
  const [currentTab, setCurrentTab] = useState('dashboard');
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  
  // Navigation State
  const [viewMode, setViewMode] = useState<'LIST' | 'PROFILE' | 'PROGRAM'>('LIST');
  const [isPrivacyMode, setIsPrivacyMode] = useState(false);

  const [isNotificationPanelOpen, setIsNotificationPanelOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [notifications, setNotifications] = useState(MOCK_NOTIFICATIONS);
  
  // --- CENTRALIZED STATE ---
  const [clients, setClients] = useState<Client[]>(() => {
      const saved = localStorage.getItem('clients');
      return saved ? JSON.parse(saved) : MOCK_CLIENTS;
  });
  const [programs, setPrograms] = useState<Program[]>(() => {
      const saved = localStorage.getItem('programs');
      return saved ? JSON.parse(saved) : MOCK_PROGRAMS;
  });
  
  const [sessions, setSessions] = useState<Session[]>(() => {
      const saved = localStorage.getItem('sessions');
      if (saved) return JSON.parse(saved);
      return [...MOCK_SESSIONS, ...generateHistoricalSessions()];
  });

  const [claims, setClaims] = useState<Claim[]>(() => {
      const saved = localStorage.getItem('claims');
      return saved ? JSON.parse(saved) : MOCK_CLAIMS;
  });
  const [authorizations, setAuthorizations] = useState<Authorization[]>(() => {
      const saved = localStorage.getItem('authorizations');
      return saved ? JSON.parse(saved) : MOCK_AUTHORIZATIONS;
  });
  const [evvLogs, setEvvLogs] = useState<EVVLog[]>(() => {
      const saved = localStorage.getItem('evvLogs');
      return saved ? JSON.parse(saved) : MOCK_EVV_LOGS;
  });
  const [staff, setStaff] = useState<Staff[]>(() => {
      const saved = localStorage.getItem('staff');
      return saved ? JSON.parse(saved) : MOCK_STAFF;
  });
  const [behaviorLogs, setBehaviorLogs] = useState<BehaviorLog[]>(() => {
      const saved = localStorage.getItem('behaviorLogs');
      return saved ? JSON.parse(saved) : MOCK_BEHAVIOR_LOGS;
  });
  const [unavailability, setUnavailability] = useState<Unavailability[]>(() => {
      const saved = localStorage.getItem('unavailability');
      return saved ? JSON.parse(saved) : MOCK_UNAVAILABILITY;
  });
  const [waitlist, setWaitlist] = useState<WaitlistRequest[]>(() => {
      const saved = localStorage.getItem('waitlist');
      return saved ? JSON.parse(saved) : MOCK_WAITLIST;
  });
  const [payers, setPayers] = useState<Payer[]>(() => {
      const saved = localStorage.getItem('payers');
      return saved ? JSON.parse(saved) : MOCK_PAYERS;
  });
  const [settings, setSettings] = useState<SystemSettings>(() => {
      const saved = localStorage.getItem('settings');
      return saved ? JSON.parse(saved) : {
          rate97153: 80,
          rate97155: 120,
          otThreshold: 40,
          cancellationWindow: 24,
          clinicName: 'Bright Future ABA'
      };
  });
  
  // Clinical Flow State
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);

  // Supervisory Flow State
  const [sessionToReview, setSessionToReview] = useState<Session | null>(null);

  // Global Action Modals
  const [isAddSessionOpen, setIsAddSessionOpen] = useState(false);
  const [addSessionPrefill, setAddSessionPrefill] = useState<Partial<Session> | null>(null);
  const [isNewClientOpen, setIsNewClientOpen] = useState(false);

  // PERSISTENCE EFFECTS
  useEffect(() => localStorage.setItem('clients', JSON.stringify(clients)), [clients]);
  useEffect(() => localStorage.setItem('programs', JSON.stringify(programs)), [programs]);
  useEffect(() => localStorage.setItem('sessions', JSON.stringify(sessions)), [sessions]);
  useEffect(() => localStorage.setItem('claims', JSON.stringify(claims)), [claims]);
  useEffect(() => localStorage.setItem('authorizations', JSON.stringify(authorizations)), [authorizations]);
  useEffect(() => localStorage.setItem('evvLogs', JSON.stringify(evvLogs)), [evvLogs]);
  useEffect(() => localStorage.setItem('staff', JSON.stringify(staff)), [staff]);
  useEffect(() => localStorage.setItem('behaviorLogs', JSON.stringify(behaviorLogs)), [behaviorLogs]);
  useEffect(() => localStorage.setItem('unavailability', JSON.stringify(unavailability)), [unavailability]);
  useEffect(() => localStorage.setItem('waitlist', JSON.stringify(waitlist)), [waitlist]);
  useEffect(() => localStorage.setItem('payers', JSON.stringify(payers)), [payers]);
  useEffect(() => localStorage.setItem('settings', JSON.stringify(settings)), [settings]);

  // Dynamic Task Generation
  const generateTasks = (): Task[] => {
      const tasks: Task[] = [];
      
      // 1. Pending Signatures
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

      // 2. Denied Claims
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

      // 3. Auth Renewals
      authorizations.forEach(a => {
          if ((a.usedHours / a.totalHours) > 0.9 || a.status === 'WARNING') {
              tasks.push({
                  id: a.id,
                  title: `Renew Authorization for ${a.clientName}`,
                  dueDate: a.endDate,
                  priority: 'MEDIUM',
                  type: 'REVIEW',
                  isCompleted: false
              });
          }
      });

      return tasks;
  };

  const tasks = generateTasks();

  const handleNotificationClick = (notification: Notification) => {
    setNotifications(prev => prev.map(n => n.id === notification.id ? { ...n, isRead: true } : n));
    setIsNotificationPanelOpen(false);
    switch (notification.category) {
        case 'BILLING':
            if (notification.title.toLowerCase().includes('auth')) {
                setCurrentTab('compliance');
            } else {
                setCurrentTab('billing');
            }
            break;
        case 'STAFF':
            setCurrentTab('team');
            break;
        case 'SCHEDULING':
            setCurrentTab('schedule');
            break;
        default:
            setCurrentTab('dashboard');
    }
  };

  const handleStartSession = (sessionId: string) => {
    setActiveSessionId(sessionId);
    setCurrentTab('clinical');
  };

  const handleSessionComplete = (session: Session) => {
    const updatedSessions = sessions.map(s => 
      s.id === session.id ? { 
        ...s, 
        status: SessionStatus.COMPLETED, 
        behaviorLogs: session.behaviorLogs, 
        targets: session.targets, 
        notes: session.notes,
        signedByBCBA: false,
        paidAmount: 0 // Ensure init
      } : s
    );
    setSessions(updatedSessions);
    setBehaviorLogs(prev => [...prev, ...session.behaviorLogs]);

    // Simple Logic to find rate from settings or payer - robust logic in Billing component
    const rate = session.serviceCode === '97155' ? settings.rate97155 : settings.rate97153;

    const newClaim: Claim = {
      id: `c_${Math.random().toString(36).substr(2, 6)}`,
      sessionId: session.id,
      clientName: session.clientName,
      dateOfService: session.startTime,
      amount: (session.durationMinutes / 60) * rate, 
      paidAmount: 0,
      status: ClaimStatus.DRAFT,
      scrubFailures: [],
      payer: 'BlueCross', // Default fallback
      cptCode: session.serviceCode || '97153',
      denialPrediction: undefined
    };
    setClaims(prev => [newClaim, ...prev]);

    const newEVV: EVVLog = {
      id: `e_${Math.random().toString(36).substr(2, 6)}`,
      sessionId: session.id,
      staffName: 'Dr. Smith', 
      clientName: session.clientName,
      checkInTime: session.startTime,
      checkOutTime: new Date().toISOString(),
      gpsMatch: true,
      signatureCaptured: true,
      status: 'COMPLIANT',
      locationName: 'Home'
    };
    setEvvLogs(prev => [newEVV, ...prev]);

    const updatedAuths = authorizations.map(auth => {
      if (auth.clientName === session.clientName) { 
        return { ...auth, usedHours: auth.usedHours + (session.durationMinutes / 60) };
      }
      return auth;
    });
    setAuthorizations(updatedAuths);

    setActiveSessionId(null);
    setCurrentTab('billing'); 
  };

  const handleTaskClick = (task: Task) => {
      if (task.type === 'SIGNATURE') {
          const session = sessions.find(s => s.id === task.id);
          if (session) setSessionToReview(session);
      } else if (task.type === 'BILLING') {
          setCurrentTab('billing');
      } else if (task.type === 'REVIEW') {
          setCurrentTab('compliance');
      }
  };

  const handleNoteApprove = (sessionId: string) => {
      setSessions(prev => prev.map(s => s.id === sessionId ? { ...s, signedByBCBA: true } : s));
      setSessionToReview(null);
  };

  const handleNoteRequestChanges = (sessionId: string, comment: string) => {
      setSessionToReview(null);
  };

  const handleAuthRenew = (id: string, newTotal: number, newEndDate: string) => {
      setAuthorizations(prev => prev.map(a => a.id === id ? { ...a, totalHours: newTotal, endDate: newEndDate, status: 'ACTIVE' } : a));
  };

  const handleUpdateStaff = (updatedStaff: Staff) => {
      setStaff(prev => prev.map(s => s.id === updatedStaff.id ? updatedStaff : s));
  };

  const handleAddStaff = (newStaff: Staff) => {
      setStaff(prev => [...prev, newStaff]);
  };

  const handleDeleteSession = (sessionId: string, scope: 'SINGLE' | 'SERIES') => {
      if (scope === 'SINGLE') {
          setSessions(prev => prev.filter(s => s.id !== sessionId));
      } else {
          const target = sessions.find(s => s.id === sessionId);
          if (target && target.seriesId) {
              setSessions(prev => prev.filter(s => s.seriesId !== target.seriesId));
          } else {
              setSessions(prev => prev.filter(s => s.id !== sessionId));
          }
      }
  };

  const handleUpdateSession = (updatedSession: Session, scope: 'SINGLE' | 'SERIES') => {
      if (scope === 'SINGLE' || !updatedSession.seriesId) {
          setSessions(prev => prev.map(s => s.id === updatedSession.id ? updatedSession : s));
      } else {
          const sourceStartTime = new Date(updatedSession.startTime);
          const sourceHours = sourceStartTime.getHours();
          const sourceMinutes = sourceStartTime.getMinutes();

          setSessions(prev => prev.map(s => {
              if (s.seriesId === updatedSession.seriesId && new Date(s.startTime) >= new Date(updatedSession.startTime)) {
                  const newStart = new Date(s.startTime);
                  newStart.setHours(sourceHours);
                  newStart.setMinutes(sourceMinutes);
                  return {
                      ...s,
                      clientId: updatedSession.clientId,
                      clientName: updatedSession.clientName,
                      staffId: updatedSession.staffId,
                      durationMinutes: updatedSession.durationMinutes,
                      startTime: newStart.toISOString(),
                      status: s.status === 'SCHEDULED' ? 'SCHEDULED' : s.status, 
                  };
              }
              return s;
          }));
      }
  };

  const handleAddSessionSave = (sessionData: Session | Session[]) => {
      if (Array.isArray(sessionData)) {
          setSessions(prev => [...prev, ...sessionData]);
      } else {
          setSessions(prev => [...prev, sessionData]);
      }
      setIsAddSessionOpen(false);
      setAddSessionPrefill(null);
  }

  const handleWaitlistPromote = (waitlistId: string) => {
      setWaitlist(prev => prev.filter(w => w.id !== waitlistId));
  };

  const handleNewClientSave = (client: Client, auth: Authorization) => {
      setClients(prev => [...prev, client]);
      setAuthorizations(prev => [...prev, auth]);
      setIsNewClientOpen(false);
  };

  const handleUpdateClient = (updatedClient: Client) => {
      setClients(prev => prev.map(c => c.id === updatedClient.id ? updatedClient : c));
  };

  const unreadCount = notifications.filter(n => !n.isRead).length;

  const renderContent = () => {
    // Client Module Routing
    if (currentTab === 'clients' && selectedClientId) {
       if (viewMode === 'PROGRAM') {
          return <ProgramBuilder 
            clientId={selectedClientId} 
            onBack={() => setViewMode('PROFILE')} 
            programs={programs}
            setPrograms={setPrograms}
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
                payers={payers} // Pass Payers
                onBack={() => { setSelectedClientId(null); setViewMode('LIST'); }} 
                onEditProgram={() => setViewMode('PROGRAM')}
                onScheduleSession={() => { setAddSessionPrefill({clientId: client.id}); setIsAddSessionOpen(true); }}
                onUpdateClient={handleUpdateClient}
             />;
          }
       }
    }

    switch (currentTab) {
      case 'dashboard':
        return <Dashboard 
          sessions={sessions} 
          claims={claims} 
          tasks={tasks}
          onStartSession={handleStartSession}
          onTaskClick={handleTaskClick} 
        />;
      case 'clients':
        return <Clients 
            onSelectClient={(id) => { setSelectedClientId(id); setViewMode('PROFILE'); }} 
            clients={clients}
            setClients={setClients}
        />;
      case 'team':
        return <StaffPage 
            staffList={staff} 
            onUpdateStaff={handleUpdateStaff} 
            onAddStaff={handleAddStaff}
            sessions={sessions}
            unavailability={unavailability}
            settings={settings}
        />;
      case 'schedule':
        return <Schedule 
          sessions={sessions} 
          setSessions={setSessions} 
          onStartSession={handleStartSession}
          authorizations={authorizations} 
          clients={clients}
          staffList={staff}
          onDeleteSession={handleDeleteSession}
          onUpdateSession={handleUpdateSession}
          unavailability={unavailability}
          setUnavailability={setUnavailability}
          waitlist={waitlist}
          onWaitlistPromote={handleWaitlistPromote}
          isPrivacyMode={isPrivacyMode}
          programs={programs} // Pass programs
        />;
      case 'clinical':
        const sessionToRun = sessions.find(s => s.id === activeSessionId) || null;
        return <ClinicalFlow 
          sessionData={sessionToRun} 
          allSessions={sessions}
          onSessionSelect={(id) => setActiveSessionId(id)}
          onSessionComplete={handleSessionComplete}
        />;
      case 'insights':
        return <Insights sessions={sessions} clients={clients} staff={staff} />;
      case 'billing':
        return <Billing claims={claims} setClaims={setClaims} sessions={sessions} evvLogs={evvLogs} settings={settings} clients={clients} payers={payers} isPrivacyMode={isPrivacyMode} />;
      case 'compliance':
        return <Compliance authorizations={authorizations} evvLogs={evvLogs} onRenewAuth={handleAuthRenew} />;
      case 'payers':
        return <Payers payers={payers} setPayers={setPayers} />;
      case 'supervision':
        return <Supervision sessions={sessions} staff={staff} onReviewSession={setSessionToReview} onScheduleObservation={() => setIsAddSessionOpen(true)} />;
      case 'settings':
        return <Settings settings={settings} setSettings={setSettings} />;
      default:
        return <Dashboard sessions={sessions} claims={claims} tasks={tasks} onStartSession={handleStartSession} />;
    }
  };

  return (
    <div className="flex h-screen bg-warm-gray-10 font-sans text-stone-900">
      <Navigation 
        currentTab={currentTab} 
        onTabChange={(tab) => { setCurrentTab(tab); setSelectedClientId(null); setViewMode('LIST'); }} 
        onOpenNotifications={() => setIsNotificationPanelOpen(true)}
        onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
        unreadCount={unreadCount}
        isPrivacyMode={isPrivacyMode}
        onTogglePrivacy={() => setIsPrivacyMode(!isPrivacyMode)}
      />
      
      <div className="flex-1 ml-20 transition-all duration-300 h-full overflow-auto">
        {renderContent()}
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

      {sessionToReview && (
          <NoteReviewModal 
            isOpen={!!sessionToReview}
            onClose={() => setSessionToReview(null)}
            session={sessionToReview}
            onApprove={handleNoteApprove}
            onRequestChanges={handleNoteRequestChanges}
          />
      )}

      <AddSessionModal 
        isOpen={isAddSessionOpen}
        onClose={() => { setIsAddSessionOpen(false); setAddSessionPrefill(null); }}
        onSave={handleAddSessionSave}
        clients={clients}
        staffList={staff}
        existingSessions={sessions}
        existingUnavailability={unavailability}
        authorizations={authorizations}
        prefillData={addSessionPrefill}
        payers={payers} // Pass payers for deeper validation
        programs={programs} // Pass programs to auto-fill targets
      />

      <NewClientWizard isOpen={isNewClientOpen} onClose={() => setIsNewClientOpen(false)} onSave={handleNewClientSave} />
    </div>
  );
};

export default App;
