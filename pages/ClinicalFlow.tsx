
import React, { useState, useEffect, useRef } from 'react';
import { Session, TrialResponse, BehaviorLog, TargetType, SessionStatus, AssentStatus } from '../types';
import AdaptiveTextArea from '../components/AdaptiveTextArea';
import BillingRail from '../components/BillingRail';
import SyncIndicator from '../components/SyncIndicator';
import TargetGraph from '../components/TargetGraph';
import BehaviorTracker from '../components/BehaviorTracker';
import ABCModal from '../components/ABCModal';
import SessionCheckoutWizard from '../components/SessionCheckoutWizard';
import LiveSessionAssistant from '../components/LiveSessionAssistant'; // Import
import AssentTracker from '../components/AssentTracker'; // New Import
import SessionNoteBuilder from '../components/SessionNoteBuilder'; // Import SessionNoteBuilder
import { ThumbsUp, ThumbsDown, HelpCircle, ToggleRight, ToggleLeft, Activity, Zap, Scale, Users, RefreshCw, Trophy, Sparkles, MessageSquarePlus, History, Gauge, ChevronRight, Hand, Mic, Eye, X, List, Layout, FileText, ClipboardList, Clock, Play, Pause, RotateCcw, Timer, CheckCircle2, Calendar, BrainCircuit, ShieldCheck, Tag } from 'lucide-react';
import { generateSessionNote } from '../services/geminiService';
import { SoundService } from '../services/soundService'; 
import { logAuditAction } from '../services/securityService';
import { AlertTriangle } from 'lucide-react';

const CustomAlert = ({ isOpen, message, onClose }: { isOpen: boolean, message: string, onClose: () => void }) => {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 bg-stone-900/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden animate-in fade-in zoom-in-95 p-6 text-center">
                <div className="mx-auto w-12 h-12 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center mb-4">
                    <AlertTriangle size={24} />
                </div>
                <p className="text-stone-800 font-medium mb-6 whitespace-pre-wrap">{message}</p>
                <button onClick={onClose} className="w-full py-2 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700">OK</button>
            </div>
        </div>
    );
};

interface ClinicalFlowProps {
  sessionData: Session | null;
  allSessions: Session[];
  onSessionSelect: (id: string) => void;
  onSessionComplete: (session: Session) => void;
}

const ClinicalFlow: React.FC<ClinicalFlowProps> = ({ sessionData, allSessions, onSessionSelect, onSessionComplete }) => {
  // If sessionData is null, we show the selection screen. 
  // If it's provided, we initialize the tracker state.
  const [session, setSession] = useState<Session | null>(sessionData);
  
  useEffect(() => {
      setSession(sessionData);
      if (sessionData) {
          setActiveTargetId(sessionData.targets[0]?.id);
      }
  }, [sessionData]);

  const [activeTab, setActiveTab] = useState<'acquisition' | 'behavior'>('acquisition');
  const [activeTargetId, setActiveTargetId] = useState<string>(sessionData?.targets[0]?.id || '');
  const [isGeneratingNote, setIsGeneratingNote] = useState(false);
  
  // Main Session Timer
  const [elapsedTime, setElapsedTime] = useState(0);
  const [pauseDuration, setPauseDuration] = useState((sessionData?.pauseDurationMinutes || 0) * 60);
  const [isSessionPaused, setIsSessionPaused] = useState(false);
  
  // View Modes
  const [targetViewMode, setTargetViewMode] = useState<'CARDS' | 'LIST'>('CARDS');
  const [abcModalOpen, setAbcModalOpen] = useState(false);
  const [isBillingRailOpen, setIsBillingRailOpen] = useState(false);

  // Live Assistant State
  const [isLiveAssistantActive, setIsLiveAssistantActive] = useState(false);

  const [alertMessage, setAlertMessage] = useState<string | null>(null);
  const showAlert = (msg: string) => setAlertMessage(msg);

  // UX: Reinforcement & Momentum
  const [tokenCount, setTokenCount] = useState(0);
  const [tokenTarget, setTokenTarget] = useState(5); // VR-5 Schedule default
  const [showReinforceAlert, setShowReinforceAlert] = useState(false);
  const [lastTrialTime, setLastTrialTime] = useState<number>(Date.now());
  const [momentumScore, setMomentumScore] = useState(0); // 0-100
  const [showMasteryCelebration, setShowMasteryCelebration] = useState(false);

  // Widget specific states
  const [fluencyTimer, setFluencyTimer] = useState(60);
  const [isFluencyRunning, setIsFluencyRunning] = useState(false);
  const [fluencyCount, setFluencyCount] = useState(0);

  const [intervalTimer, setIntervalTimer] = useState(0);
  const [isIntervalRunning, setIsIntervalRunning] = useState(false);

  // DRO Timer State
  const [droTimer, setDroTimer] = useState(300); // 5 min default
  const [droActive, setDroActive] = useState(false);

  useEffect(() => {
      let interval: ReturnType<typeof setInterval>;
      if (droActive && droTimer > 0) {
          interval = setInterval(() => setDroTimer(t => t - 1), 1000);
      } else if (droTimer === 0) {
          setDroActive(false);
          SoundService.playAlert(); // Audio feedback on timer end
      }
      return () => clearInterval(interval);
  }, [droActive, droTimer]);

  const resetDRO = () => {
      setDroTimer(300);
      setDroActive(true);
      SoundService.playClick();
  };

  // Prompting UX
  const [showPromptMenu, setShowPromptMenu] = useState(false);

  // Session Timer Logic
  useEffect(() => {
      let interval: ReturnType<typeof setInterval>;
      if (!isSessionPaused && session?.status === SessionStatus.IN_PROGRESS) {
          interval = setInterval(() => {
              setElapsedTime(prev => prev + 1);
          }, 1000);
      }
      return () => clearInterval(interval);
  }, [isSessionPaused, session?.status]);

  // Pause Timer Logic
  useEffect(() => {
      let interval: ReturnType<typeof setInterval>;
      if (isSessionPaused && session?.status === SessionStatus.IN_PROGRESS) {
          interval = setInterval(() => {
              setPauseDuration(prev => {
                  const newVal = prev + 1;
                  // Sync periodically to session state (every minute)
                  if (newVal % 60 === 0) {
                      setSession(curr => curr ? ({ ...curr, pauseDurationMinutes: Math.floor(newVal / 60) }) : null);
                  }
                  return newVal;
              });
          }, 1000);
      }
      return () => clearInterval(interval);
  }, [isSessionPaused, session?.status]);

  // Fluency Timer Logic
  useEffect(() => {
      let interval: ReturnType<typeof setInterval>;
      if (isFluencyRunning && fluencyTimer > 0) {
          interval = setInterval(() => setFluencyTimer(prev => prev - 1), 1000);
      } else if (fluencyTimer === 0 && isFluencyRunning) {
          setIsFluencyRunning(false);
          SoundService.playAlert();
      }
      return () => clearInterval(interval);
  }, [isFluencyRunning, fluencyTimer]);

  // Interval Timer Logic
  useEffect(() => {
      let interval: ReturnType<typeof setInterval>;
      if (isIntervalRunning && session) {
          const target = session.targets.find(t => t.id === activeTargetId);
          const limit = target?.targetConfig?.intervalSeconds || 30;
          
          interval = setInterval(() => {
              setIntervalTimer(prev => {
                  if (prev >= limit) {
                      setIsIntervalRunning(false);
                      SoundService.playPrompt(); // Gentle sound for interval end
                      return limit;
                  }
                  return prev + 1;
              });
          }, 1000);
      }
      return () => clearInterval(interval);
  }, [isIntervalRunning, activeTargetId, session?.targets]);


  // IOA State
  const [isIOAMode, setIsIOAMode] = useState(false);
  const [ioaTrials, setIoaTrials] = useState<{primary: TrialResponse[], reliability: TrialResponse[]}>({ primary: [], reliability: [] });

  // Offline Simulation State
  const [isOffline, setIsOffline] = useState(false);
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const [showEndSessionModal, setShowEndSessionModal] = useState(false);
  
  // Assent State
  const [assentStatus, setAssentStatus] = useState<AssentStatus>(AssentStatus.UNKNOWN);

  const handleAssentChange = (newStatus: AssentStatus) => {
      setAssentStatus(newStatus);
      if (session) {
          setSession(prev => prev ? ({ 
              ...prev, 
              assentStatus: newStatus,
              assentLogs: [...(prev.assentLogs || []), { id: Math.random().toString(), timestamp: new Date().toISOString(), status: newStatus }]
          }) : null);
          logAuditAction('UPDATE', 'SESSION', session.id, `Learner assent changed to ${newStatus}`);
      }
  };

  // --- RENDERING SESSION SELECTOR (DOCKET) ---
  if (!session) {
      const today = new Date();
      const todaysSessions = allSessions.filter(s => {
          const sDate = new Date(s.startTime);
          return sDate.getDate() === today.getDate() && 
                 sDate.getMonth() === today.getMonth() && 
                 sDate.getFullYear() === today.getFullYear();
      }).sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

      return (
          <div className="flex h-screen items-center justify-center bg-warm-gray-10 p-4">
              <div className="max-w-2xl w-full">
                  <div className="text-center mb-8">
                      <div className="w-16 h-16 bg-indigo-100 rounded-2xl flex items-center justify-center mx-auto mb-4 text-indigo-600 shadow-sm border border-indigo-200 animate-float">
                          <Clock size={32} />
                      </div>
                      <h2 className="text-3xl font-bold text-stone-900">Daily Session Docket</h2>
                      <p className="text-stone-500 mt-2">Ready to start? Select a session from your schedule to launch the clinical workspace.</p>
                  </div>

                  <div className="space-y-4">
                      {todaysSessions.length === 0 ? (
                          <div className="bg-white p-8 rounded-2xl border border-stone-200 text-center shadow-sm">
                              <Calendar size={48} className="mx-auto text-stone-300 mb-3" />
                              <h3 className="text-lg font-bold text-stone-600">No Sessions Scheduled</h3>
                              <p className="text-stone-400 text-sm">You have a free day! Check the schedule to add sessions.</p>
                          </div>
                      ) : (
                          todaysSessions.map(s => {
                              const isCompleted = s.status === SessionStatus.COMPLETED;
                              const isCancelled = s.status === SessionStatus.CANCELLED;
                              const isActive = s.status === SessionStatus.IN_PROGRESS;

                              return (
                                  <div key={s.id} className={`bg-white p-6 rounded-2xl border transition-all hover:shadow-md flex items-center justify-between group
                                      ${isActive ? 'border-indigo-500 shadow-md ring-1 ring-indigo-100' : 'border-stone-200'}
                                      ${isCancelled ? 'opacity-60' : ''}
                                  `}>
                                      <div className="flex items-center space-x-4">
                                          <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold text-sm
                                              ${isActive ? 'bg-indigo-600 text-white animate-pulse' : isCompleted ? 'bg-emerald-100 text-emerald-700' : 'bg-stone-100 text-stone-500'}
                                          `}>
                                              {new Date(s.startTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}).replace(" AM", "").replace(" PM", "")}
                                          </div>
                                          <div>
                                              <h3 className="font-bold text-lg text-stone-900">{s.clientName}</h3>
                                              <div className="flex items-center text-xs text-stone-500 space-x-2">
                                                  <span className="uppercase font-bold tracking-wide">{s.durationMinutes} min</span>
                                                  <span>•</span>
                                                  <span>{s.targets.length} Targets</span>
                                              </div>
                                          </div>
                                      </div>

                                      <div>
                                          {isCompleted ? (
                                              <span className="px-4 py-2 bg-emerald-50 text-emerald-700 rounded-lg text-sm font-bold border border-emerald-100 flex items-center">
                                                  <CheckCircle2 size={16} className="mr-2" /> Completed
                                              </span>
                                          ) : isCancelled ? (
                                              <span className="px-4 py-2 bg-stone-100 text-stone-500 rounded-lg text-sm font-bold border border-stone-200">
                                                  Cancelled
                                              </span>
                                          ) : (
                                              <button 
                                                  onClick={() => { onSessionSelect(s.id); SoundService.playClick(); }}
                                                  className={`flex items-center px-6 py-2.5 rounded-xl font-bold text-sm transition-all active:scale-95
                                                      ${isActive 
                                                          ? 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-lg shadow-indigo-200' 
                                                          : 'bg-stone-900 text-white hover:bg-stone-800 shadow-md'}
                                                  `}
                                              >
                                                  {isActive ? (
                                                      <>Resume <ChevronRight size={16} className="ml-2"/></>
                                                  ) : (
                                                      <>Launch Workspace <Play size={16} className="ml-2"/></>
                                                  )}
                                              </button>
                                          )}
                                      </div>
                                  </div>
                              );
                          })
                      )}
                  </div>
              </div>
          </div>
      );
  }

  // --- ACTIVE SESSION WORKSPACE ---

  const activeTarget = session.targets.find(t => t.id === activeTargetId);
  const isAssentWithdrawn = assentStatus === AssentStatus.WITHDRAWN;

  // Sync Logic Simulation
  const addToSyncQueue = () => {
    if (isOffline) {
      setPendingSyncCount(prev => prev + 1);
    } else {
      setPendingSyncCount(1);
      setTimeout(() => setPendingSyncCount(0), 600);
    }
  };

  const toggleOfflineMode = () => {
    SoundService.playClick();
    const newStatus = !isOffline;
    setIsOffline(newStatus);
    if (!newStatus && pendingSyncCount > 0) {
      setTimeout(() => setPendingSyncCount(0), 1500);
    }
  };

  const toggleSessionPause = () => {
      SoundService.playClick();
      const nextPaused = !isSessionPaused;
      setIsSessionPaused(nextPaused);
      
      // Update session state immediately on toggle
      if (session) {
          setSession({
              ...session,
              pauseDurationMinutes: Math.floor(pauseDuration / 60)
          });
      }
  };

  const formatTime = (seconds: number) => {
      const h = Math.floor(seconds / 3600);
      const m = Math.floor((seconds % 3600) / 60);
      const s = seconds % 60;
      return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleTrial = (response: TrialResponse, observer: 'PRIMARY' | 'RELIABILITY' = 'PRIMARY', targetIdOverride?: string) => {
    if (isAssentWithdrawn) {
        SoundService.playError(); // Indicate blocked
        showAlert("Assent Withdrawn: Please re-establish consent before logging data.");
        return;
    }

    const tId = targetIdOverride || activeTargetId;
    if (!tId || !session) return;

    // AUDIO FEEDBACK
    if (response === TrialResponse.CORRECT) SoundService.playSuccess();
    else if (response === TrialResponse.INCORRECT) SoundService.playError();
    else SoundService.playPrompt();

    // Momentum Calculation
    const now = Date.now();
    const timeDiff = (now - lastTrialTime) / 1000; // seconds
    setLastTrialTime(now);
    
    // Simple momentum logic: fast trials (<30s) boost score, slow decay score
    let newMomentum = momentumScore;
    if (timeDiff < 30) newMomentum = Math.min(100, newMomentum + 15);
    else newMomentum = Math.max(0, newMomentum - 10);
    setMomentumScore(newMomentum);

    // Reinforcement Logic (Only DTT or Fluency Corrects)
    if (response === TrialResponse.CORRECT && observer === 'PRIMARY') {
        const newCount = tokenCount + 1;
        if (newCount >= tokenTarget) {
            SoundService.playMastery(); // Victory sound
            setShowReinforceAlert(true);
            setTokenCount(0);
            // Randomize next schedule slightly (VR schedule simulation)
            setTokenTarget(Math.floor(Math.random() * 3) + 3); // VR 3-5
            setTimeout(() => setShowReinforceAlert(false), 3000);
        } else {
            setTokenCount(newCount);
        }

        // Mastery Check (Mock: 3 in a row)
        const t = session.targets.find(tg => tg.id === tId);
        if (t) {
            const recentTrials = t.trials.slice(-2);
            if (recentTrials.every(tr => tr.response === TrialResponse.CORRECT)) {
                setShowMasteryCelebration(true);
                SoundService.playMastery();
                setTimeout(() => setShowMasteryCelebration(false), 3000);
            }
        }
    }

    if (isIOAMode) {
        if (observer === 'PRIMARY') {
            setIoaTrials(prev => ({ ...prev, primary: [...prev.primary, response] }));
        } else {
            setIoaTrials(prev => ({ ...prev, reliability: [...prev.reliability, response] }));
        }
    } else {
        const newTrial = {
            id: Math.random().toString(),
            timestamp: Date.now(),
            response,
            value: activeTarget?.type === TargetType.FLUENCY ? fluencyCount : undefined
        };

        const updatedTargets = session.targets.map(t => 
        t.id === tId 
            ? { ...t, trials: [...t.trials, newTrial] }
            : t
        );

        setSession({ ...session, targets: updatedTargets });
        addToSyncQueue();
    }
    
    // Reset menus & timers if needed
    setShowPromptMenu(false);
    if (activeTarget?.type === TargetType.INTERVAL) {
        setIntervalTimer(0);
        setIsIntervalRunning(true); // Auto-restart interval
    }
  };

  const handleBehaviorLog = (behaviorId: string, value: number, intensity?: number) => {
     if (!session) return;
     SoundService.playError(); // Distinct "Thud" for behavior log
     
     const newLog: BehaviorLog = {
         id: Math.random().toString(),
         behaviorId,
         timestamp: Date.now(),
         value,
         intensity, // Store structured intensity
         note: intensity ? `Logged at intensity level ${intensity}` : 'Logged during session'
     };
     
     setSession(prev => prev ? ({
         ...prev,
         behaviorLogs: [...prev.behaviorLogs, newLog]
     }) : null);
     
     // Reset DRO timer on behavior
     resetDRO();
     addToSyncQueue();
  };

  const handleNoteChange = (text: string) => {
    if (session) setSession({ ...session, notes: text });
  };

  const handleAIRequest = async () => {
    if (!session) return;
    SoundService.playClick();
    setIsGeneratingNote(true);
    const note = await generateSessionNote(session);
    setSession(prev => prev ? ({ ...prev, notes: note }) : null);
    setIsGeneratingNote(false);
    addToSyncQueue();
  };

  const handleFinalize = () => {
    if (!session) return;
    SoundService.playSuccess();
    
    // Ensure final pause duration is captured in session state before completing
    const finalSession = { 
        ...session, 
        pauseDurationMinutes: Math.floor(pauseDuration / 60) 
    };
    
    onSessionComplete(finalSession);
    setShowEndSessionModal(false);
  };

  const calculateIOA = () => {
      const minLen = Math.min(ioaTrials.primary.length, ioaTrials.reliability.length);
      if (minLen === 0) return 0;
      let agreements = 0;
      for (let i = 0; i < minLen; i++) {
          if (ioaTrials.primary[i] === ioaTrials.reliability[i]) agreements++;
      }
      return Math.round((agreements / minLen) * 100);
  };

  // Combine data for Timeline Feed
  const feedItems = [
      ...session.targets.flatMap(t => t.trials.map(tr => ({ ...tr, type: 'TRIAL', name: t.name }))),
      ...session.behaviorLogs.map(b => ({ ...b, type: 'BEHAVIOR', name: session.behaviors.find(bd => bd.id === b.behaviorId)?.name || 'Behavior' }))
  ].sort((a, b) => b.timestamp - a.timestamp);

  // Widget Components
  const FluencyWidget = ({ target }: { target: any }) => {
      const duration = target.targetConfig?.durationSeconds || 60;
      const progress = (fluencyTimer / duration) * 100;
      const rate = fluencyCount > 0 ? (fluencyCount / ((duration - fluencyTimer)/60)).toFixed(1) : 0;

      return (
          <div className="flex flex-col items-center justify-center py-4">
              <div className="relative w-48 h-48 flex items-center justify-center mb-6">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 192 192">
                      <circle cx="96" cy="96" r="88" stroke="#e5e7eb" strokeWidth="12" fill="none" />
                      <circle 
                          cx="96" cy="96" r="88" 
                          stroke="#6366f1" strokeWidth="12" fill="none" 
                          strokeDasharray={552}
                          strokeDashoffset={552 - (552 * progress) / 100}
                          className="transition-all duration-1000 ease-linear"
                      />
                  </svg>
                  <div className="absolute flex flex-col items-center animate-in zoom-in">
                      <span className="text-4xl font-mono font-bold text-stone-800">{fluencyTimer}s</span>
                      <span className="text-xs font-bold text-stone-400 uppercase">Remaining</span>
                  </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4 w-full max-w-sm">
                  <div className="bg-stone-50 p-3 rounded-xl text-center border border-stone-100">
                      <span className="text-xs text-stone-400 font-bold uppercase">Count</span>
                      <div key={fluencyCount} className="text-2xl font-bold text-stone-800 animate-pop">{fluencyCount}</div>
                  </div>
                  <div className="bg-stone-50 p-3 rounded-xl text-center border border-stone-100">
                      <span className="text-xs text-stone-400 font-bold uppercase">Rate / Min</span>
                      <div className="text-2xl font-bold text-indigo-600">{rate}</div>
                  </div>
              </div>

              <div className="flex space-x-3 mt-6 w-full max-w-sm">
                  <button 
                      onClick={() => { setIsFluencyRunning(!isFluencyRunning); if(fluencyTimer === 0) setFluencyTimer(duration); SoundService.playClick(); }} 
                      className={`flex-1 py-3 rounded-xl font-bold text-white shadow-md flex items-center justify-center transition-all active:scale-95 ${isFluencyRunning ? 'bg-amber-500 hover:bg-amber-600' : 'bg-emerald-500 hover:bg-emerald-600'}`}
                  >
                      {isFluencyRunning ? <Pause size={20} className="mr-2"/> : <Play size={20} className="mr-2"/>}
                      {isFluencyRunning ? 'Pause' : 'Start Timer'}
                  </button>
                  <button 
                      onClick={() => { setFluencyCount(c => c + 1); SoundService.playClick(); }}
                      disabled={!isFluencyRunning || isAssentWithdrawn}
                      className="flex-1 py-3 rounded-xl font-bold bg-indigo-600 text-white shadow-md hover:bg-indigo-700 active:scale-95 transition-all disabled:opacity-50 disabled:active:scale-100"
                  >
                      + Tap Count
                  </button>
              </div>
              
              <div className="flex justify-between w-full max-w-sm mt-4">
                  <button onClick={() => { setFluencyTimer(duration); setFluencyCount(0); setIsFluencyRunning(false); SoundService.playClick(); }} className="text-stone-400 hover:text-stone-600 text-xs flex items-center"><RotateCcw size={12} className="mr-1"/> Reset</button>
                  <button onClick={() => handleTrial(TrialResponse.CORRECT)} className="text-indigo-600 font-bold text-xs hover:underline">Log Result</button>
              </div>
          </div>
      );
  };

  const IntervalWidget = ({ target }: { target: any }) => {
      const duration = target.targetConfig?.intervalSeconds || 30;
      const progress = (intervalTimer / duration) * 100;

      return (
          <div className="flex flex-col items-center justify-center py-6">
              <div className="w-full max-w-md mb-2 flex justify-between text-xs font-bold text-stone-500 uppercase">
                  <span>Interval Timer</span>
                  <span>{intervalTimer} / {duration}s</span>
              </div>
              <div className="w-full max-w-md h-6 bg-stone-100 rounded-full overflow-hidden border border-stone-200 mb-8 relative">
                  <div 
                      className="h-full bg-indigo-500 transition-all duration-1000 ease-linear" 
                      style={{ width: `${progress}%` }}
                  />
                  {/* Ticks */}
                  <div className="absolute inset-0 flex justify-between px-2">
                      {[1,2,3,4].map(i => <div key={i} className="w-px h-full bg-white/50"></div>)}
                  </div>
              </div>

              <div className="grid grid-cols-2 gap-6 w-full max-w-md">
                  <button 
                      onClick={() => handleTrial(TrialResponse.OBSERVED)}
                      disabled={isAssentWithdrawn}
                      className="py-6 rounded-2xl bg-emerald-50 border-2 border-emerald-100 text-emerald-700 font-bold text-lg hover:bg-emerald-100 hover:scale-[1.02] active:scale-95 transition-all flex flex-col items-center justify-center disabled:opacity-50"
                  >
                      <CheckCircle2 size={32} className="mb-2" />
                      Observed (+)
                  </button>
                  <button 
                      onClick={() => handleTrial(TrialResponse.NOT_OBSERVED)}
                      disabled={isAssentWithdrawn}
                      className="py-6 rounded-2xl bg-stone-50 border-2 border-stone-200 text-stone-600 font-bold text-lg hover:bg-stone-100 hover:scale-[1.02] active:scale-95 transition-all flex flex-col items-center justify-center disabled:opacity-50"
                  >
                      <X size={32} className="mb-2" />
                      None (-)
                  </button>
              </div>

              <div className="mt-6 flex items-center space-x-4">
                  <button 
                      onClick={() => { setIsIntervalRunning(!isIntervalRunning); SoundService.playClick(); }}
                      className="flex items-center px-4 py-2 bg-white border border-stone-200 rounded-lg text-stone-600 font-bold hover:bg-stone-50 active:scale-95 transition-all"
                  >
                      {isIntervalRunning ? <Pause size={16} className="mr-2"/> : <Play size={16} className="mr-2"/>}
                      {isIntervalRunning ? 'Pause' : 'Resume'}
                  </button>
                  <span className="text-xs text-stone-400 italic">Auto-resets on log</span>
              </div>
          </div>
      );
  };

  return (
    <div className="flex h-screen overflow-hidden relative bg-warm-gray-10">
      {/* Main Clinical Area */}
      <div className="flex-1 flex flex-col h-full overflow-hidden relative">
        <header className="px-6 py-3 bg-white border-b border-stone-200 flex justify-between items-center z-10 shadow-sm">
          <div>
            <h2 className="text-lg font-bold text-stone-900 flex items-center">
              {session.clientName}
            </h2>
            <div className="flex items-center space-x-3 text-xs font-mono mt-1">
                {/* Visual Session Timer */}
                <div className={`flex items-center px-3 py-1 rounded-full border transition-colors ${isSessionPaused ? 'bg-amber-50 border-amber-200 text-amber-700' : 'bg-stone-100 border-stone-200 text-stone-600'}`}>
                    <Clock size={12} className={`mr-2 ${!isSessionPaused ? 'text-indigo-500' : ''}`} />
                    <span className="font-bold text-sm">
                        {isSessionPaused ? formatTime(pauseDuration) : formatTime(elapsedTime)}
                        {isSessionPaused && <span className="text-[10px] ml-1 uppercase">Paused</span>}
                    </span>
                    <button onClick={toggleSessionPause} className="ml-2 pl-2 border-l border-stone-300 hover:text-indigo-600 transition-colors" title={isSessionPaused ? "Resume Timer" : "Pause Timer"}>
                        {isSessionPaused ? <Play size={12} fill="currentColor" /> : <Pause size={12} fill="currentColor" />}
                    </button>
                </div>
                
                {session.serviceCode && (
                    <span className="flex items-center text-xs font-bold bg-indigo-50 text-indigo-700 px-2 py-1 rounded border border-indigo-100">
                        <Tag size={10} className="mr-1" /> {session.serviceCode}
                    </span>
                )}
                {session.modifiers && session.modifiers.length > 0 && (
                    <span className="flex items-center text-[10px] font-bold bg-stone-100 text-stone-600 px-2 py-1 rounded">
                        {session.modifiers.join(', ')}
                    </span>
                )}
                
                {momentumScore > 70 && (
                    <span className="flex items-center text-emerald-600 font-bold animate-in fade-in slide-in-from-left-2" title="High rate of responding detected">
                        <Gauge size={12} className="mr-1" /> High Momentum
                    </span>
                )}
            </div>
          </div>
          
          <div className="flex items-center space-x-3">
            {/* Live Assistant Toggle */}
            <button 
                onClick={() => setIsLiveAssistantActive(!isLiveAssistantActive)}
                className={`flex items-center px-3 py-1.5 rounded-lg border text-xs font-bold transition-all active:scale-95 ${isLiveAssistantActive ? 'bg-indigo-600 text-white border-indigo-600 animate-pulse' : 'bg-white text-stone-500 border-stone-200 hover:bg-stone-50'}`}
                title="Enable hands-free AI voice data collection"
            >
                <BrainCircuit size={14} className="mr-2" />
                <span>AI Live</span>
            </button>

            <button 
                onClick={() => setAbcModalOpen(true)}
                className="flex items-center px-3 py-1.5 rounded-lg border border-stone-200 text-xs font-bold text-stone-600 hover:bg-stone-50 active:scale-95 transition-all"
                title="Log Antecedent-Behavior-Consequence data"
            >
                <ClipboardList size={14} className="mr-2" /> Log ABC
            </button>

            {/* IOA Toggle */}
            <button 
                onClick={() => { setIsIOAMode(!isIOAMode); setIoaTrials({primary: [], reliability: []}); SoundService.playClick(); }}
                className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg border text-xs font-bold transition-all active:scale-95 ${isIOAMode ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-stone-500 border-stone-200'}`}
                title="Toggle Inter-Observer Agreement mode for reliability checks"
            >
                <Users size={14} />
                <span>IOA</span>
            </button>

            <div className="flex items-center space-x-2 bg-stone-50 px-2 py-1 rounded-lg border border-stone-200">
               <button onClick={toggleOfflineMode} className="text-stone-500 hover:text-stone-800 transition-colors p-1" title={isOffline ? "Go Online" : "Go Offline (Simulate)"}>
                  {isOffline ? <ToggleRight className="text-amber-500" size={20} /> : <ToggleLeft className="text-stone-300" size={20} />}
               </button>
               <SyncIndicator isOffline={isOffline} pendingSyncCount={pendingSyncCount} />
            </div>

            <button 
              onClick={() => { setIsBillingRailOpen(!isBillingRailOpen); SoundService.playClick(); }}
              className={`p-2 rounded-lg border transition-colors ${isBillingRailOpen ? 'bg-indigo-50 border-indigo-200 text-indigo-600' : 'bg-white border-stone-200 text-stone-500 hover:text-stone-800'}`}
              title="Toggle Real-time Billing Integrity Check"
            >
                <ShieldCheck size={18} />
            </button>

            <button 
              onClick={() => setShowEndSessionModal(true)}
              className="px-4 py-2 bg-stone-900 text-white rounded-lg text-xs font-bold hover:bg-stone-800 transition-colors shadow-sm active:scale-95"
              title="Finish session and proceed to checkout"
            >
              End Session
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 lg:p-6 space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Left Column: Targets & Interface */}
              <div className="lg:col-span-2 space-y-6">
                
                {/* Domain Toggle & View Switcher */}
                <div className="flex justify-between items-center">
                    <div className="bg-stone-200 p-1 rounded-xl flex w-fit">
                        <button 
                            onClick={() => { setActiveTab('acquisition'); SoundService.playClick(); }}
                            className={`flex items-center px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                                activeTab === 'acquisition' ? 'bg-white shadow-sm text-stone-800' : 'text-stone-500 hover:text-stone-700'
                            }`}
                        >
                            <Activity size={14} className="mr-2" /> Acquisition
                        </button>
                        <button 
                            onClick={() => { setActiveTab('behavior'); SoundService.playClick(); }}
                            className={`flex items-center px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                                activeTab === 'behavior' ? 'bg-white shadow-sm text-stone-800' : 'text-stone-500 hover:text-stone-700'
                            }`}
                        >
                            <Zap size={14} className="mr-2" /> Reduction
                        </button>
                    </div>
                    
                    {activeTab === 'acquisition' && (
                        <div className="bg-white border border-stone-200 p-1 rounded-lg flex">
                            <button onClick={() => setTargetViewMode('CARDS')} className={`p-1.5 rounded ${targetViewMode === 'CARDS' ? 'bg-indigo-50 text-indigo-600' : 'text-stone-400'}`} title="Card View"><Layout size={16}/></button>
                            <button onClick={() => setTargetViewMode('LIST')} className={`p-1.5 rounded ${targetViewMode === 'LIST' ? 'bg-indigo-50 text-indigo-600' : 'text-stone-400'}`} title="NET List View"><List size={16}/></button>
                        </div>
                    )}
                </div>

                {/* SKILL ACQUISITION VIEW */}
                {activeTab === 'acquisition' && (
                  <>
                    {targetViewMode === 'CARDS' && (
                        <div className="flex space-x-3 overflow-x-auto pb-2 no-scrollbar px-1">
                        {session.targets.length === 0 ? (
                            <div className="text-sm text-stone-400 italic p-2">No targets assigned for this session.</div>
                        ) : (
                            session.targets.map(target => (
                                <button
                                key={target.id}
                                onClick={() => { setActiveTargetId(target.id); SoundService.playClick(); }}
                                className={`flex-shrink-0 p-3 rounded-xl border text-left transition-all w-52 relative overflow-hidden group
                                    ${activeTargetId === target.id 
                                    ? 'bg-white border-indigo-500 shadow-md ring-1 ring-indigo-50' 
                                    : 'bg-white/50 border-stone-200 hover:bg-white hover:border-stone-300 text-stone-500'}
                                `}
                                >
                                    {target.status === 'MASTERED' && <div className="absolute top-0 right-0 w-3 h-3 bg-emerald-500 rounded-bl-lg"></div>}
                                    <div className="text-[10px] font-bold uppercase tracking-wider mb-1 opacity-60 truncate flex items-center">
                                        {target.type === TargetType.FLUENCY ? <Timer size={10} className="mr-1 text-indigo-500"/> : target.type === TargetType.INTERVAL ? <Clock size={10} className="mr-1 text-amber-500"/> : null}
                                        {target.program}
                                    </div>
                                    <div className={`font-bold text-sm truncate mb-2 ${activeTargetId === target.id ? 'text-stone-900' : ''}`}>
                                        {target.name}
                                    </div>
                                    <div className="flex justify-between items-center text-[10px]">
                                        <span className="bg-stone-100 px-1.5 py-0.5 rounded text-stone-600 font-mono">
                                            {target.trials.length} trials
                                        </span>
                                        {/* Mock Previous Data for Context */}
                                        <span className="flex items-center text-stone-400">
                                            <History size={10} className="mr-1" /> 80%
                                        </span>
                                    </div>
                                </button>
                            ))
                        )}
                        </div>
                    )}

                    {/* INTERFACE AREA */}
                    {activeTarget && targetViewMode === 'CARDS' && (
                    <div className={`bg-white rounded-2xl p-6 lg:p-8 border shadow-sm flex flex-col relative animate-in fade-in slide-in-from-left-2 duration-300 overflow-hidden
                        ${isIOAMode ? 'border-indigo-200 ring-4 ring-indigo-50' : 'border-stone-200'}
                        ${isAssentWithdrawn ? 'opacity-50 pointer-events-none filter grayscale' : ''}
                    `}>
                        {/* Token Board / Reinforcement Tracker */}
                        {!isIOAMode && (
                            <div className="absolute top-0 left-0 right-0 h-2 bg-stone-100 rounded-t-2xl overflow-hidden">
                                <div 
                                    className="h-full bg-indigo-500 transition-all duration-500 ease-out" 
                                    style={{ width: `${(tokenCount / tokenTarget) * 100}%` }}
                                />
                            </div>
                        )}

                        {/* Alerts Overlay */}
                        {showReinforceAlert && (
                            <div className="absolute top-12 left-1/2 -translate-x-1/2 bg-emerald-500 text-white px-6 py-2 rounded-full shadow-lg font-bold flex items-center animate-bounce z-20">
                                <Trophy size={18} className="mr-2" /> Deliver Reinforcement!
                            </div>
                        )}
                        
                        {showMasteryCelebration && (
                            <div className="absolute inset-0 bg-white/80 backdrop-blur-sm z-30 flex flex-col items-center justify-center animate-in fade-in zoom-in-95">
                                <Trophy size={64} className="text-yellow-500 mb-4 animate-bounce" />
                                <h3 className="text-2xl font-bold text-stone-800">Mastery Criteria Met!</h3>
                                <p className="text-stone-500">3 consecutive correct responses.</p>
                            </div>
                        )}

                        <div className="text-center w-full relative mb-6 mt-2">
                            {isIOAMode && (
                                <span className="absolute top-0 right-0 bg-indigo-600 text-white text-[10px] font-bold px-2 py-1 rounded uppercase tracking-wide">
                                    IOA Active
                                </span>
                            )}
                            <div className="flex justify-center mb-3">
                                <span className="inline-block px-3 py-1 bg-indigo-50 text-indigo-600 text-xs font-bold uppercase rounded-full tracking-wide">
                                    {activeTarget.type === TargetType.FLUENCY ? 'Fluency / Rate' : activeTarget.type === TargetType.INTERVAL ? 'Interval Recording' : 'Discrete Trial'}
                                </span>
                            </div>
                            <h3 className="text-2xl font-bold text-stone-800 mb-2">{activeTarget.name}</h3>
                            <p className="text-stone-500 font-medium">" {activeTarget.instructions || "Present SD. Wait for response."} "</p>
                        </div>

                        {/* Recent History Ticker */}
                        <div className="flex justify-center items-center space-x-2 mb-6 h-6">
                            {activeTarget.trials.slice(-8).map((t, i) => (
                                <div 
                                    key={i} 
                                    className={`w-2.5 h-2.5 rounded-full transition-all animate-pop
                                        ${t.response === 'CORRECT' ? 'bg-emerald-500' : t.response === 'INCORRECT' ? 'bg-red-500' : 'bg-amber-500'}
                                    `}
                                    title={t.response}
                                />
                            ))}
                            {activeTarget.trials.length === 0 && <span className="text-xs text-stone-300 italic">Ready to log</span>}
                        </div>

                        {/* DYNAMIC WIDGET BASED ON TYPE */}
                        {activeTarget.type === TargetType.FLUENCY ? (
                            <FluencyWidget target={activeTarget} />
                        ) : activeTarget.type === TargetType.INTERVAL ? (
                            <IntervalWidget target={activeTarget} />
                        ) : (
                            /* DEFAULT DTT INTERFACE */
                            isIOAMode ? (
                                <div className="w-full grid grid-cols-2 gap-8 border-t border-stone-100 pt-6">
                                    {/* Primary Observer */}
                                    <div className="text-center border-r border-stone-100 pr-4">
                                        <h4 className="text-xs font-bold text-stone-400 uppercase mb-4 tracking-widest">Primary RBT</h4>
                                        <div className="flex flex-col space-y-3">
                                            <button 
                                                onClick={() => handleTrial(TrialResponse.CORRECT, 'PRIMARY')}
                                                className="w-full py-4 bg-emerald-50 text-emerald-700 font-bold rounded-xl border border-emerald-100 hover:bg-emerald-100 hover:scale-[1.02] active:scale-95 transition-all"
                                            >+ Correct</button>
                                            <button 
                                                onClick={() => handleTrial(TrialResponse.INCORRECT, 'PRIMARY')}
                                                className="w-full py-4 bg-red-50 text-red-700 font-bold rounded-xl border border-red-100 hover:bg-red-100 hover:scale-[1.02] active:scale-95 transition-all"
                                            >- Incorrect</button>
                                        </div>
                                    </div>

                                    {/* Reliability Observer */}
                                    <div className="text-center pl-4">
                                        <h4 className="text-xs font-bold text-indigo-400 uppercase mb-4 tracking-widest">Reliability</h4>
                                        <div className="flex flex-col space-y-3">
                                            <button 
                                                onClick={() => handleTrial(TrialResponse.CORRECT, 'RELIABILITY')}
                                                className="w-full py-4 bg-indigo-50 text-indigo-700 font-bold rounded-xl border border-indigo-100 hover:bg-indigo-100 hover:scale-[1.02] active:scale-95 transition-all"
                                            >+ Correct</button>
                                            <button 
                                                onClick={() => handleTrial(TrialResponse.INCORRECT, 'RELIABILITY')}
                                                className="w-full py-4 bg-stone-50 text-stone-700 font-bold rounded-xl border border-stone-200 hover:bg-stone-100 hover:scale-[1.02] active:scale-95 transition-all"
                                            >- Incorrect</button>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="grid grid-cols-3 gap-4 lg:gap-6 w-full max-w-2xl mx-auto relative">
                                    {/* Prompt Menu Overlay */}
                                    {showPromptMenu && (
                                        <div className="absolute bottom-full left-0 right-0 mb-4 bg-white rounded-xl shadow-xl border border-stone-200 p-4 animate-in slide-in-from-bottom-2 z-10 grid grid-cols-2 gap-3">
                                            <button onClick={() => handleTrial(TrialResponse.PROMPTED)} className="flex items-center justify-center p-3 bg-amber-50 text-amber-800 rounded-lg font-bold hover:bg-amber-100">
                                                <Mic size={16} className="mr-2"/> Verbal
                                            </button>
                                            <button onClick={() => handleTrial(TrialResponse.PROMPTED)} className="flex items-center justify-center p-3 bg-amber-50 text-amber-800 rounded-lg font-bold hover:bg-amber-100">
                                                <Hand size={16} className="mr-2"/> Gestural
                                            </button>
                                            <button onClick={() => handleTrial(TrialResponse.PROMPTED)} className="flex items-center justify-center p-3 bg-amber-50 text-amber-800 rounded-lg font-bold hover:bg-amber-100">
                                                <Eye size={16} className="mr-2"/> Modeling
                                            </button>
                                            <button onClick={() => handleTrial(TrialResponse.PROMPTED)} className="flex items-center justify-center p-3 bg-amber-50 text-amber-800 rounded-lg font-bold hover:bg-amber-100">
                                                <Hand size={16} className="mr-2"/> Physical
                                            </button>
                                            <button onClick={() => setShowPromptMenu(false)} className="col-span-2 p-2 text-xs text-stone-400 hover:text-stone-600">Cancel</button>
                                        </div>
                                    )}

                                    <button 
                                        onClick={() => handleTrial(TrialResponse.CORRECT)}
                                        className="aspect-square rounded-2xl bg-emerald-50 border-2 border-emerald-100 text-emerald-700 hover:bg-emerald-100 hover:scale-[1.05] hover:shadow-lg transition-all active:scale-95 flex flex-col items-center justify-center"
                                        title="Mark trial as Correct (Independent)"
                                    >
                                        <ThumbsUp size={32} className="mb-2" />
                                        <span className="font-bold text-lg">Correct</span>
                                    </button>
                                    
                                    <button 
                                        onClick={() => { setShowPromptMenu(!showPromptMenu); SoundService.playClick(); }}
                                        className={`aspect-square rounded-2xl border-2 transition-all active:scale-95 flex flex-col items-center justify-center
                                            ${showPromptMenu 
                                                ? 'bg-amber-100 border-amber-300 text-amber-800 shadow-inner' 
                                                : 'bg-amber-50 border-amber-100 text-amber-700 hover:bg-amber-100 hover:scale-[1.05] hover:shadow-lg'}
                                        `}
                                        title="Log a Prompted response"
                                    >
                                        <HelpCircle size={32} className="mb-2" />
                                        <span className="font-bold text-lg">Prompt</span>
                                        {showPromptMenu && <span className="text-[10px] uppercase font-bold mt-1">Select Type</span>}
                                    </button>
                                    
                                    <button 
                                        onClick={() => handleTrial(TrialResponse.INCORRECT)}
                                        className="aspect-square rounded-2xl bg-red-50 border-2 border-red-100 text-red-700 hover:bg-red-100 hover:scale-[1.05] hover:shadow-lg transition-all active:scale-95 flex flex-col items-center justify-center"
                                        title="Mark trial as Incorrect"
                                    >
                                        <ThumbsDown size={32} className="mb-2" />
                                        <span className="font-bold text-lg">Incorrect</span>
                                    </button>
                                </div>
                            )
                        )}
                        
                        {/* Token Count Indicator */}
                        {!isIOAMode && (
                            <div className="mt-8 flex justify-center space-x-2">
                                {Array.from({length: tokenTarget}).map((_, i) => (
                                    <div 
                                        key={i} 
                                        className={`w-3 h-3 rounded-full transition-all duration-300 ${i < tokenCount ? 'bg-indigo-500 animate-pop' : 'bg-stone-200'}`}
                                        title={`Token ${i+1}`}
                                    />
                                ))}
                            </div>
                        )}
                    </div>
                    )}

                    {/* NET LIST MODE */}
                    {targetViewMode === 'LIST' && (
                        <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden animate-in fade-in slide-in-from-left-2">
                            <div className="p-4 bg-indigo-50 border-b border-indigo-100">
                                <h3 className="text-sm font-bold text-indigo-900">NET / Loose Training Mode</h3>
                                <p className="text-xs text-indigo-700">Quick-fire data collection for multiple targets.</p>
                            </div>
                            <div className={`divide-y divide-stone-100 max-h-[500px] overflow-y-auto ${isAssentWithdrawn ? 'opacity-50 pointer-events-none filter grayscale' : ''}`}>
                                {session.targets.map(target => {
                                    const correct = target.trials.filter(t => t.response === 'CORRECT').length;
                                    const total = target.trials.length;
                                    const percent = total > 0 ? Math.round((correct/total)*100) : 0;
                                    
                                    return (
                                        <div key={target.id} className="p-3 hover:bg-stone-50 flex items-center justify-between">
                                            <div className="flex-1">
                                                <div className="text-xs text-stone-400 uppercase font-bold">{target.program}</div>
                                                <div className="font-bold text-stone-800 text-sm">{target.name}</div>
                                                <div className="flex items-center mt-1 text-xs space-x-2">
                                                    <span className="text-stone-500">{total} trials</span>
                                                    <span className={`font-bold ${percent > 80 ? 'text-emerald-600' : 'text-amber-600'}`}>{percent}%</span>
                                                </div>
                                            </div>
                                            <div className="flex space-x-2">
                                                <button onClick={() => handleTrial(TrialResponse.CORRECT, 'PRIMARY', target.id)} className="w-10 h-10 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center hover:bg-emerald-100 shadow-sm active:scale-95 transition-all" title="Correct"><ThumbsUp size={16}/></button>
                                                <button onClick={() => handleTrial(TrialResponse.PROMPTED, 'PRIMARY', target.id)} className="w-10 h-10 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center hover:bg-amber-100 shadow-sm active:scale-95 transition-all" title="Prompted"><HelpCircle size={16}/></button>
                                                <button onClick={() => handleTrial(TrialResponse.INCORRECT, 'PRIMARY', target.id)} className="w-10 h-10 rounded-lg bg-red-50 border border-red-200 text-red-700 flex items-center justify-center hover:bg-red-100 shadow-sm active:scale-95 transition-all" title="Incorrect"><ThumbsDown size={16}/></button>
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                        </div>
                    )}
                  </>
                )}

                {/* BEHAVIOR REDUCTION VIEW */}
                {activeTab === 'behavior' && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in slide-in-from-right-2 duration-300">
                        {session.behaviors.map(b => (
                            <BehaviorTracker key={b.id} behavior={b} onLog={(val, intensity) => handleBehaviorLog(b.id, val, intensity)} />
                        ))}
                    </div>
                )}
                
                {/* Simplified Text Area for Raw Notes - Templates moved to Checkout */}
                <div className="space-y-4">
                    <SessionNoteBuilder 
                        session={session}
                        noteValue={session.notes}
                        onChange={handleNoteChange}
                        onGenerateAI={handleAIRequest}
                        isGenerating={isGeneratingNote}
                    />
                </div>
              </div>

              {/* Right Column: Graphs & Stats */}
              <div className="space-y-6">
                
                {/* Assent Tracker Widget */}
                <AssentTracker 
                    status={assentStatus} 
                    onChange={handleAssentChange} 
                    logs={session.assentLogs}
                />

                {/* DRO Timer */}
                <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-sm">
                    <div className="flex justify-between items-center mb-4">
                        <h4 className="font-bold text-stone-700 flex items-center"><Clock size={16} className="mr-2 text-indigo-500" /> DRO Interval</h4>
                        <div className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${droActive ? 'bg-emerald-100 text-emerald-700' : 'bg-stone-100 text-stone-500'}`}>
                            {droActive ? 'Active' : 'Paused'}
                        </div>
                    </div>
                    <div className="flex flex-col items-center justify-center relative h-32 w-32 mx-auto">
                        <svg className="h-full w-full transform -rotate-90" viewBox="0 0 128 128">
                            <circle cx="64" cy="64" r="56" stroke="#f5f5f4" strokeWidth="8" fill="none" />
                            <circle 
                                cx="64" cy="64" r="56" 
                                stroke={droActive ? "#10b981" : "#d1d5db"} 
                                strokeWidth="8" 
                                fill="none" 
                                strokeDasharray={351}
                                strokeDashoffset={351 - (351 * droTimer) / 300}
                                className="transition-all duration-1000 ease-linear"
                            />
                        </svg>
                        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-2xl font-mono font-bold text-stone-700">
                            {Math.floor(droTimer / 60)}:{(droTimer % 60).toString().padStart(2, '0')}
                        </div>
                    </div>
                    <div className="flex space-x-2 mt-4">
                        <button onClick={() => { setDroActive(!droActive); SoundService.playClick(); }} className={`flex-1 py-2 rounded-lg font-bold text-xs ${droActive ? 'bg-stone-100 text-stone-600' : 'bg-indigo-600 text-white'}`} title={droActive ? "Pause Timer" : "Start Timer"}>
                            {droActive ? 'Pause' : 'Start'}
                        </button>
                        <button onClick={resetDRO} className="px-3 py-2 bg-stone-100 text-stone-500 rounded-lg hover:bg-stone-200" title="Reset Timer"><RefreshCw size={14}/></button>
                    </div>
                </div>

                {/* Session Stream (Timeline) */}
                <div className="bg-white rounded-xl border border-stone-200 shadow-sm overflow-hidden flex flex-col max-h-[300px]">
                    <div className="p-3 bg-stone-50 border-b border-stone-100 font-bold text-xs text-stone-500 uppercase">Session Stream</div>
                    <div className="flex-1 overflow-y-auto p-3 space-y-3">
                        {feedItems.length === 0 ? (
                            <div className="text-center text-stone-400 text-xs italic py-4">No activity yet.</div>
                        ) : (
                            feedItems.map((item: any, idx) => (
                                <div key={idx} className="flex items-start text-xs animate-in slide-in-from-left-2 fade-in">
                                    <span className="text-stone-400 font-mono w-10">{new Date(item.timestamp).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</span>
                                    <div className="flex-1 ml-2">
                                        <span className={`font-bold ${item.type === 'TRIAL' ? 'text-indigo-600' : 'text-amber-600'}`}>{item.name}</span>
                                        <div className="text-stone-500">
                                            {item.type === 'TRIAL' ? item.response : `Value: ${item.value}`}
                                            {item.intensity && (
                                                <span className="ml-2 text-indigo-500 font-bold px-1.5 py-0.5 bg-indigo-50 rounded">Int: {item.intensity}</span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {activeTarget && activeTab === 'acquisition' && targetViewMode === 'CARDS' && (
                  <TargetGraph trials={activeTarget.trials} targetName={activeTarget.name} />
                )}
                
                {/* Session Stats Card */}
                <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-sm">
                  <h4 className="text-sm font-bold text-stone-700 mb-4">Session Totals</h4>
                  <div className="grid grid-cols-2 gap-4">
                     <div className="bg-stone-50 p-3 rounded-lg border border-stone-100">
                        <span className="text-xs text-stone-500 block mb-1">Duration</span>
                        <span className="font-mono font-bold text-lg text-stone-800">{session.durationMinutes}m</span>
                     </div>
                     <div className="bg-stone-50 p-3 rounded-lg border border-stone-100">
                        <span className="text-xs text-stone-500 block mb-1">Trials</span>
                        <span className="font-mono font-bold text-lg text-stone-800">{session.targets.reduce((acc, t) => acc + t.trials.length, 0)}</span>
                     </div>
                  </div>
                  {/* Mini Momentum Graph Visualization (Visual only for UX) */}
                  <div className="mt-4 pt-4 border-t border-stone-100">
                      <div className="flex justify-between items-end mb-1">
                          <span className="text-xs font-bold text-stone-400">Pace</span>
                          <span className={`text-xs font-bold ${momentumScore > 70 ? 'text-emerald-500' : 'text-stone-500'}`}>{momentumScore}/100</span>
                      </div>
                      <div className="h-1.5 w-full bg-stone-100 rounded-full overflow-hidden">
                          <div className={`h-full transition-all duration-1000 ${momentumScore > 70 ? 'bg-emerald-500' : 'bg-stone-400'}`} style={{width: `${momentumScore}%`}}></div>
                      </div>
                  </div>
                </div>
              </div>
            </div>
        </main>
      </div>

      {/* Zero-Click Billing Rail */}
      <BillingRail session={session} isOpen={isBillingRailOpen} onClose={() => setIsBillingRailOpen(false)} />

      <ABCModal 
        isOpen={abcModalOpen} 
        onClose={() => setAbcModalOpen(false)} 
        onSave={(entry) => console.log('Saved ABC', entry)} 
      />

      {/* Enhanced Checkout Wizard */}
      {showEndSessionModal && session && (
          <SessionCheckoutWizard 
            session={session}
            onUpdateSession={(updates) => setSession(prev => prev ? ({ ...prev, ...updates }) : null)}
            onComplete={handleFinalize}
            onCancel={() => setShowEndSessionModal(false)}
          />
      )}

      {/* Live Assistant Overlay */}
      {isLiveAssistantActive && session && (
          <LiveSessionAssistant 
            session={session}
            onLogTrial={(tid, resp) => handleTrial(resp, 'PRIMARY', tid)}
            onLogBehavior={(bid, val, int) => handleBehaviorLog(bid, val, int)}
            onClose={() => setIsLiveAssistantActive(false)}
          />
      )}

      <CustomAlert 
          isOpen={alertMessage !== null} 
          message={alertMessage || ''} 
          onClose={() => setAlertMessage(null)} 
      />
    </div>
  );
};

export default ClinicalFlow;
