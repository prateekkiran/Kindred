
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
import StaffProfile from './pages/StaffProfile';
import Payroll from './pages/Payroll';
import Supervision from './pages/Supervision'; 
import Settings from './pages/Settings'; 
import Payers from './pages/Payers';
import Offices from './pages/Offices'; 
import FeeSchedule from './pages/FeeSchedule'; 
import SessionNotes from './pages/SessionNotes';
import NoteReviewModal from './components/NoteReviewModal';
import { AddSessionModal } from './components/AddSessionModal';
import NewClientWizard from './components/NewClientWizard';
import { calculateSessionRevenue } from './services/billingService'; 
import { initSessionMonitor, CURRENT_USER, logAuditAction } from './services/securityService'; 
import { Lock, RefreshCw } from 'lucide-react';
import { getServiceDate, SYSTEM_TIMEZONE } from './services/dateUtils'; 
import { fetchRefData, saveAuthorization, deleteAuthorization, saveClient, markNotificationAsRead, markAllNotificationsAsRead, clearAllNotifications, createNotification } from './services/dataService'; 

// Keep Mock Imports for Fallback constants (like Arrays/Enums) if needed
import { 
} from './mockData';
import { Session, Claim, Authorization, EVVLog, SessionStatus, ClaimStatus, Client, Program, Task, Staff, BehaviorLog, SystemSettings, Unavailability, WaitlistRequest, Notification, Payer, Office } from './types';

const App: React.FC = () => {
  const [isLoading, setIsLoading] = useState(true); // Loading State
  const [isCloudConnected, setIsCloudConnected] = useState(false); // Connectivity State
  const [currentTab, setCurrentTab] = useState('dashboard');
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [selectedStaffId, setSelectedStaffId] = useState<string | null>(null); 
  
  // Navigation State
  const [viewMode, setViewMode] = useState<'LIST' | 'PROFILE' | 'PROGRAM'>('LIST');
  const [isPrivacyMode, setIsPrivacyMode] = useState(false);

  // Security State
  const [isLocked, setIsLocked] = useState(false);

  const [isNotificationPanelOpen, setIsNotificationPanelOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  
  // --- STATE ---
  const [clients, setClients] = useState<Client[]>([]);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [offices, setOffices] = useState<Office[]>([]);
  const [payers, setPayers] = useState<Payer[]>([]);
  const [authorizations, setAuthorizations] = useState<Authorization[]>([]);

  const [programs, setPrograms] = useState<Program[]>([]);
  const [claims, setClaims] = useState<Claim[]>([]);
  const [evvLogs, setEvvLogs] = useState<EVVLog[]>([]);
  const [behaviorLogs, setBehaviorLogs] = useState<BehaviorLog[]>([]);
  const [unavailability, setUnavailability] = useState<Unavailability[]>([]);
  const [waitlist, setWaitlist] = useState<WaitlistRequest[]>([]);
  
  const [settings, setSettings] = useState<SystemSettings>({
      rate97151: 100, rate97152: 70, rate97153: 80, rate97154: 40, 
      rate97155: 120, rate97156: 110, rate97157: 50, rate97158: 60,
      otThreshold: 40, cancellationWindow: 24, clinicName: 'Bright Future ABA', theme: 'EDITORIAL'
  });

  const [notifications, setNotifications] = useState<Notification[]>([]);

  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [sessionToReview, setSessionToReview] = useState<Session | null>(null);
  const [isAddSessionOpen, setIsAddSessionOpen] = useState(false);
  const [addSessionPrefill, setAddSessionPrefill] = useState<Partial<Session> | null>(null);
  const [isNewClientOpen, setIsNewClientOpen] = useState(false);

  // --- HYDRATION ---
  useEffect(() => {
      const load = async () => {
          setIsLoading(true);
          const data = await fetchRefData();
          setClients(data.clients);
          setStaff(data.staff);
          setOffices(data.offices);
          setPayers(data.payers);
          setAuthorizations(data.authorizations);
          setSessions(data.sessions);
          setPrograms(data.programs);
          setClaims(data.claims);
          setEvvLogs(data.evvLogs);
          setBehaviorLogs(data.behaviorLogs);
          setUnavailability(data.unavailability);
          setWaitlist(data.waitlist);
          setSettings(data.settings);
          setNotifications(data.notifications);
          setIsCloudConnected(!!data.isConnected);
          setIsLoading(false);

          // Check for expiring authorizations
          const expiringAuths = data.authorizations.filter(auth => {
              const utilization = auth.totalHours > 0 ? auth.usedHours / auth.totalHours : 0;
              const daysLeft = Math.ceil((new Date(auth.endDate).getTime() - Date.now()) / (1000 * 3600 * 24));
              return utilization > 0.85 || daysLeft < 45 || auth.status === 'WARNING';
          });

          if (expiringAuths.length > 0) {
              const hasRecentNotification = data.notifications.some(n => 
                  n.title === 'Authorizations Expiring' && 
                  (new Date().getTime() - new Date(n.timestamp).getTime()) < 24 * 60 * 60 * 1000 // Within 24 hours
              );

              if (!hasRecentNotification) {
                  createNotification({
                      title: 'Authorizations Expiring',
                      message: `${expiringAuths.length} authorization(s) are near expiration or high utilization.`,
                      type: 'WARNING',
                      category: 'BILLING',
                      actionLabel: 'View Compliance'
                  }).then(newNotif => {
                      if (newNotif) setNotifications(prev => [newNotif, ...prev]);
                  });
              }
          }
      };
      load();
  }, []);

  // THEME APPLICATION EFFECT
  useEffect(() => {
      document.body.setAttribute('data-theme', settings.theme || 'EDITORIAL');
  }, [settings.theme]);

  // Init Security Monitor
  useEffect(() => {
      const cleanup = initSessionMonitor(() => {
          setIsLocked(true);
      });
      return cleanup;
  }, []);

  // Dynamic Task Generation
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

  const handleNotificationClick = async (notification: Notification) => {
    setNotifications(prev => prev.map(n => n.id === notification.id ? { ...n, isRead: true } : n));
    setIsNotificationPanelOpen(false);
    
    if (!notification.isRead) {
      await markNotificationAsRead(notification.id);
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
        default:
            setCurrentTab('dashboard');
    }
  };

  const handleMarkAllAsRead = async () => {
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    await markAllNotificationsAsRead();
  };

  const handleClearAllNotifications = async () => {
    setNotifications([]);
    await clearAllNotifications();
  };

  const handleStartSession = (sessionId: string) => {
    setSessions(prev => prev.map(s => s.id === sessionId ? { ...s, status: SessionStatus.IN_PROGRESS } : s));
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
        paidAmount: 0 
      } : s
    );
    setSessions(updatedSessions);
    
    setBehaviorLogs(prev => [...prev, ...session.behaviorLogs]);

    const client = clients.find(c => c.id === session.clientId);
    const payer = payers.find(p => p.name === client?.payerName);
    const revenueCalc = calculateSessionRevenue(session, client, payer, offices);

    let serviceDate = new Date(session.startTime).toISOString().split('T')[0]; 
    if (client && client.officeIds && client.officeIds.length > 0) {
        const clientOffice = offices.find(o => o.id === client.officeIds[0]);
        if (clientOffice) {
            serviceDate = getServiceDate(session.startTime, clientOffice.timezone);
        }
    }

    const newClaim: Claim = {
      id: `c_${Math.random().toString(36).substr(2, 6)}`,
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

    const newEVV: EVVLog = {
      id: `e_${Math.random().toString(36).substr(2, 6)}`,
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

    // Audit Log
    logAuditAction(
        'COMPLETE',
        'SESSION',
        session.id,
        `Session completed for ${session.clientName}`,
        { 
            duration: session.durationMinutes, 
            targetsCompleted: session.targets.length,
            revenue: revenueCalc.amount
        }
    );

    // Create Notification
    createNotification({
      title: 'Session Completed',
      message: `Session for ${session.clientName} has been completed and is ready for billing.`,
      type: 'SUCCESS',
      category: 'BILLING',
      actionLabel: 'View Claim'
    }).then(newNotif => {
      if (newNotif) {
        setNotifications(prev => [newNotif, ...prev]);
      }
    });

    setActiveSessionId(null);
    setCurrentTab('billing'); 
  };

  const handleUpdateSession = (updatedSession: Session, scope: 'SINGLE' | 'SERIES' = 'SINGLE') => {
      // Optimistic update
      if (scope === 'SINGLE' || !updatedSession.seriesId) {
          setSessions(prev => prev.map(s => s.id === updatedSession.id ? updatedSession : s));
      } else {
          // Series logic placeholder
          setSessions(prev => prev.map(s => s.id === updatedSession.id ? updatedSession : s));
      }
  };

  const handleAddSessionSave = (sessionData: Session | Session[]) => {
      if (Array.isArray(sessionData)) {
          setSessions(prev => [...prev, ...sessionData]);
          createNotification({
            title: 'Sessions Scheduled',
            message: `${sessionData.length} new sessions have been scheduled.`,
            type: 'INFO',
            category: 'SCHEDULING',
            actionLabel: 'View Schedule'
          }).then(newNotif => {
            if (newNotif) setNotifications(prev => [newNotif, ...prev]);
          });
      } else {
          setSessions(prev => [...prev, sessionData]);
          createNotification({
            title: 'Session Scheduled',
            message: `A new session for ${sessionData.clientName} has been scheduled.`,
            type: 'INFO',
            category: 'SCHEDULING',
            actionLabel: 'View Schedule'
          }).then(newNotif => {
            if (newNotif) setNotifications(prev => [newNotif, ...prev]);
          });
      }
      setIsAddSessionOpen(false);
      setAddSessionPrefill(null);
  }

  // --- RENDERING ---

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

  // Helper to render content based on tab
  const renderContent = () => {
    // Nested Routes for Clients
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
                payers={payers}
                onBack={() => { setSelectedClientId(null); setViewMode('LIST'); }} 
                onEditProgram={() => setViewMode('PROGRAM')}
                onScheduleSession={() => { setAddSessionPrefill({clientId: client.id}); setIsAddSessionOpen(true); }}
                onUpdateClient={async (c) => {
                    setClients(prev => prev.map(cl => cl.id === c.id ? c : cl));
                    await saveClient(c);
                }}
                onUpdateAuth={async (auth) => {
                    setAuthorizations(prev => {
                        const exists = prev.some(a => a.id === auth.id);
                        if (exists) return prev.map(a => a.id === auth.id ? auth : a);
                        return [...prev, auth];
                    });
                    await saveAuthorization(auth);
                }}
                onDeleteAuth={async (id) => {
                    setAuthorizations(prev => prev.filter(a => a.id !== id));
                    await deleteAuthorization(id);
                }}
             />;
          }
       }
    }

    // Nested Routes for Staff
    if (currentTab === 'staff') {
        if (selectedStaffId) {
            const selectedStaff = staff.find(s => s.id === selectedStaffId);
            if (selectedStaff) {
                return <StaffProfile 
                    staff={selectedStaff}
                    onBack={() => setSelectedStaffId(null)}
                    onUpdateStaff={(s) => setStaff(prev => prev.map(st => st.id === s.id ? s : st))}
                    clients={clients}
                    offices={offices} 
                    sessions={sessions}
                />;
            }
        }
        return <StaffPage 
            staffList={staff} 
            onUpdateStaff={(s) => setStaff(prev => prev.map(st => st.id === s.id ? s : st))} 
            onAddStaff={(s) => setStaff(prev => [...prev, s])}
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
          onTaskClick={() => {}} 
          isCloudConnected={isCloudConnected}
        />;
      case 'clients':
        return <Clients 
            onSelectClient={(id) => { setSelectedClientId(id); setViewMode('PROFILE'); }} 
            onAddClient={() => setIsNewClientOpen(true)}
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
          setUnavailability={setUnavailability}
          waitlist={waitlist}
          isPrivacyMode={isPrivacyMode}
          programs={programs} 
          // Passing these handlers down
          onUpdateStaff={(updatedStaff) => setStaff(prev => prev.map(s => s.id === updatedStaff.id ? updatedStaff : s))}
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
        return <SessionNotes sessions={sessions} onUpdateSession={handleUpdateSession} />;
      case 'billing':
        return <Billing 
            claims={claims} 
            setClaims={setClaims} 
            sessions={sessions}
            evvLogs={evvLogs}
            clients={clients}
            payers={payers}
            isPrivacyMode={isPrivacyMode}
            onNotificationCreate={(notif) => {
              createNotification(notif).then(n => {
                if (n) setNotifications(prev => [n, ...prev]);
              });
            }}
        />;
      case 'insights':
        return <Insights sessions={sessions} clients={clients} staff={staff} />;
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
        return <FeeSchedule settings={settings} setSettings={setSettings} />;
      case 'settings':
        return <Settings settings={settings} setSettings={setSettings} isCloudConnected={isCloudConnected} />;
      
      default:
        return <Dashboard sessions={sessions} claims={claims} tasks={tasks} onStartSession={handleStartSession} isCloudConnected={isCloudConnected} />;
    }
  };

  return (
    <div className="flex h-screen bg-background font-sans text-foreground">
      <Navigation 
        currentTab={currentTab} 
        onTabChange={(tab) => { setCurrentTab(tab); setSelectedClientId(null); setSelectedStaffId(null); setViewMode('LIST'); }} 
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

      <NotificationPanel 
        isOpen={isNotificationPanelOpen} 
        onClose={() => setIsNotificationPanelOpen(false)} 
        notifications={notifications} 
        onNotificationClick={handleNotificationClick} 
        onMarkAllAsRead={handleMarkAllAsRead}
        onClearAll={handleClearAllNotifications}
      />
      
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
        // Pass handlers here too, just in case standalone sessions are added
        onUpdateStaff={(updatedStaff) => setStaff(prev => prev.map(s => s.id === updatedStaff.id ? updatedStaff : s))}
      />

      <NewClientWizard 
        isOpen={isNewClientOpen} 
        onClose={() => setIsNewClientOpen(false)} 
        onSave={async (c, a) => { 
            setClients(prev => [...prev, c]); 
            setAuthorizations(prev => [...prev, a]); 
            await saveClient(c);
            await saveAuthorization(a);
        }} 
        offices={offices} 
        payers={payers}
        onPayerCreate={(newPayer) => setPayers(prev => [...prev, newPayer])}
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
            onRequestChanges={() => { setSessionToReview(null); console.log("Feedback sent."); }}
          />
      )}
    </div>
  );
};

export default App;
