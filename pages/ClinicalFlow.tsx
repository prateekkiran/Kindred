
import React, { useState, useEffect } from 'react';
import { Session, TrialResponse, BehaviorLog, TargetType, SessionStatus, AssentStatus } from '../types';
import BillingRail from '../components/BillingRail';
import SyncIndicator from '../components/SyncIndicator';
import BehaviorTracker from '../components/BehaviorTracker';
import ABCModal from '../components/ABCModal';
import SessionCheckoutWizard from '../components/SessionCheckoutWizard';
import LiveSessionAssistant from '../components/LiveSessionAssistant'; 
import AssentTracker from '../components/AssentTracker'; 
import SessionNoteBuilder from '../components/SessionNoteBuilder'; 
import TargetCard from '../components/TargetCard'; // New Import
import { Activity, Zap, Clock, Play, Pause, CheckCircle2, Calendar, BrainCircuit, ShieldCheck, Tag, ToggleLeft, ToggleRight, ClipboardList, Gauge, ChevronRight, RefreshCw } from 'lucide-react';
import { generateSessionNote } from '../services/geminiService';
import { SoundService } from '../services/soundService'; 
import { logAuditAction } from '../services/securityService';
import { Magnet, BlurFade } from '../components/ReactBits'; // Import animations

interface ClinicalFlowProps {
  sessionData: Session | null;
  allSessions: Session[];
  onSessionSelect: (id: string) => void;
  onSessionComplete: (session: Session) => void;
}

const ClinicalFlow: React.FC<ClinicalFlowProps> = ({ sessionData, allSessions, onSessionSelect, onSessionComplete }) => {
  const [session, setSession] = useState<Session | null>(sessionData);
  
  useEffect(() => {
      setSession(sessionData);
  }, [sessionData]);

  const [activeTab, setActiveTab] = useState<'acquisition' | 'behavior'>('acquisition');
  const [isGeneratingNote, setIsGeneratingNote] = useState(false);
  
  // Main Session Timer
  const [elapsedTime, setElapsedTime] = useState(0);
  const [pauseDuration, setPauseDuration] = useState((sessionData?.pauseDurationMinutes || 0) * 60);
  const [isSessionPaused, setIsSessionPaused] = useState(false);
  
  const [abcModalOpen, setAbcModalOpen] = useState(false);
  const [isBillingRailOpen, setIsBillingRailOpen] = useState(false);

  // Live Assistant State
  const [isLiveAssistantActive, setIsLiveAssistantActive] = useState(false);

  // UX: Reinforcement & Momentum
  const [tokenCount, setTokenCount] = useState(0);
  const [tokenTarget, setTokenTarget] = useState(5); 
  const [showReinforceAlert, setShowReinforceAlert] = useState(false);
  const [lastTrialTime, setLastTrialTime] = useState<number>(Date.now());
  const [momentumScore, setMomentumScore] = useState(0); 
  const [showMasteryCelebration, setShowMasteryCelebration] = useState(false);

  // DRO Timer State
  const [droTimer, setDroTimer] = useState(300); 
  const [droActive, setDroActive] = useState(false);

  useEffect(() => {
      let interval: ReturnType<typeof setInterval>;
      if (droActive && droTimer > 0) {
          interval = setInterval(() => setDroTimer(t => t - 1), 1000);
      } else if (droTimer === 0) {
          setDroActive(false);
          SoundService.playAlert(); 
      }
      return () => clearInterval(interval);
  }, [droActive, droTimer]);

  const resetDRO = () => {
      setDroTimer(300);
      setDroActive(true);
      SoundService.playClick();
  };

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
                  if (newVal % 60 === 0) {
                      setSession(curr => curr ? ({ ...curr, pauseDurationMinutes: Math.floor(newVal / 60) }) : null);
                  }
                  return newVal;
              });
          }, 1000);
      }
      return () => clearInterval(interval);
  }, [isSessionPaused, session?.status]);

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
                          todaysSessions.map((s, index) => {
                              const isCompleted = s.status === SessionStatus.COMPLETED;
                              const isCancelled = s.status === SessionStatus.CANCELLED;
                              const isActive = s.status === SessionStatus.IN_PROGRESS;

                              return (
                                  <BlurFade key={s.id} delay={0.1 * index}>
                                  <div className={`bg-white p-6 rounded-2xl border transition-all hover:shadow-md flex items-center justify-between group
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
                                  </BlurFade>
                              );
                          })
                      )}
                  </div>
              </div>
          </div>
      );
  }

  // --- ACTIVE SESSION WORKSPACE ---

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

  const handleTrial = (response: TrialResponse, observer: 'PRIMARY' | 'RELIABILITY' = 'PRIMARY', targetId: string) => {
    if (isAssentWithdrawn) {
        SoundService.playError(); // Indicate blocked
        alert("Assent Withdrawn: Please re-establish consent before logging data.");
        return;
    }

    if (!targetId || !session) return;

    // AUDIO FEEDBACK
    if (response === TrialResponse.CORRECT) SoundService.playSuccess();
    else if (response === TrialResponse.INCORRECT) SoundService.playError();
    else SoundService.playPrompt();

    // Momentum Calculation
    const now = Date.now();
    const timeDiff = (now - lastTrialTime) / 1000; // seconds
    setLastTrialTime(now);
    
    let newMomentum = momentumScore;
    if (timeDiff < 30) newMomentum = Math.min(100, newMomentum + 15);
    else newMomentum = Math.max(0, newMomentum - 10);
    setMomentumScore(newMomentum);

    // Reinforcement Logic (Only DTT Corrects)
    if (response === TrialResponse.CORRECT && observer === 'PRIMARY') {
        const newCount = tokenCount + 1;
        if (newCount >= tokenTarget) {
            SoundService.playMastery(); // Victory sound
            setShowReinforceAlert(true);
            setTokenCount(0);
            setTokenTarget(Math.floor(Math.random() * 3) + 3); // VR 3-5
            setTimeout(() => setShowReinforceAlert(false), 3000);
        } else {
            setTokenCount(newCount);
        }

        // Mastery Check
        const t = session.targets.find(tg => tg.id === targetId);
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
            // Value handling is now done inside TargetCard via onLog(resp, value) call usually, 
            // but for generic DTT we just log response.
            // If TargetCard passes value, we should use it.
            // Simplified here for the common DTT case. TargetCard will handle values.
        };

        const updatedTargets = session.targets.map(t => 
        t.id === targetId 
            ? { ...t, trials: [...t.trials, newTrial] }
            : t
        );

        setSession({ ...session, targets: updatedTargets });
        addToSyncQueue();
    }
  };

  const handleDetailedLog = (targetId: string, response: TrialResponse, value?: number) => {
      // Wrapper for TargetCard usage to support values (duration/count)
      if (isAssentWithdrawn) return;
      if (!session) return;

      const newTrial = {
          id: Math.random().toString(),
          timestamp: Date.now(),
          response,
          value
      };

      const updatedTargets = session.targets.map(t => 
          t.id === targetId 
              ? { ...t, trials: [...t.trials, newTrial] }
              : t
      );

      setSession({ ...session, targets: updatedTargets });
      addToSyncQueue();
      
      // Feedback
      if (response === TrialResponse.CORRECT) SoundService.playSuccess();
      else if (response === TrialResponse.INCORRECT) SoundService.playError();
      else SoundService.playPrompt();
  }

  const handleBehaviorLog = (behaviorId: string, value: number, intensity?: number) => {
     if (!session) return;
     SoundService.playError(); 
     
     const newLog: BehaviorLog = {
         id: Math.random().toString(),
         behaviorId,
         timestamp: Date.now(),
         value,
         intensity, 
         note: intensity ? `Logged at intensity level ${intensity}` : 'Logged during session'
     };
     
     setSession(prev => prev ? ({
         ...prev,
         behaviorLogs: [...prev.behaviorLogs, newLog]
     }) : null);
     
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
    const finalSession = { 
        ...session, 
        pauseDurationMinutes: Math.floor(pauseDuration / 60) 
    };
    onSessionComplete(finalSession);
    setShowEndSessionModal(false);
  };

  // Combine data for Timeline Feed
  const feedItems = [
      ...session.targets.flatMap(t => t.trials.map(tr => ({ ...tr, type: 'TRIAL', name: t.name }))),
      ...session.behaviorLogs.map(b => ({ ...b, type: 'BEHAVIOR', name: session.behaviors.find(bd => bd.id === b.behaviorId)?.name || 'Behavior' }))
  ].sort((a, b) => b.timestamp - a.timestamp);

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
                
                {momentumScore > 70 && (
                    <span className="flex items-center text-emerald-600 font-bold animate-in fade-in slide-in-from-left-2" title="High rate of responding detected">
                        <Gauge size={12} className="mr-1" /> High Momentum
                    </span>
                )}
            </div>
          </div>
          
          <div className="flex items-center space-x-3">
            {/* Live Assistant Toggle */}
            <Magnet>
              <button 
                  onClick={() => setIsLiveAssistantActive(!isLiveAssistantActive)}
                  className={`flex items-center px-3 py-1.5 rounded-lg border text-xs font-bold transition-all active:scale-95 ${isLiveAssistantActive ? 'bg-indigo-600 text-white border-indigo-600 animate-pulse' : 'bg-white text-stone-500 border-stone-200 hover:bg-stone-50'}`}
                  title="Enable hands-free AI voice data collection"
              >
                  <BrainCircuit size={14} className="mr-2" />
                  <span>AI Live</span>
              </button>
            </Magnet>

            <Magnet>
              <button 
                  onClick={() => setAbcModalOpen(true)}
                  className="flex items-center px-3 py-1.5 rounded-lg border border-stone-200 text-xs font-bold text-stone-600 hover:bg-stone-50 active:scale-95 transition-all"
                  title="Log Antecedent-Behavior-Consequence data"
              >
                  <ClipboardList size={14} className="mr-2" /> Log ABC
              </button>
            </Magnet>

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
                
                {/* Domain Toggle */}
                <BlurFade delay={0.1}>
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
                </div>
                </BlurFade>

                {/* SKILL ACQUISITION VIEW - GRID LAYOUT */}
                {/* CHANGED: Render always, toggle visibility with hidden class to preserve state */}
                <div className={activeTab === 'acquisition' ? 'block' : 'hidden'}>
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 animate-in fade-in">
                        {session.targets.length === 0 ? (
                            <div className="text-sm text-stone-400 italic p-6 col-span-full text-center border-2 border-dashed border-stone-200 rounded-xl">
                                No targets assigned for this session.
                            </div>
                        ) : (
                            session.targets.map((target, idx) => (
                                <BlurFade key={target.id} delay={0.05 * idx}>
                                <TargetCard 
                                    target={target} 
                                    onLog={(resp, val) => handleDetailedLog(target.id, resp, val)}
                                    isAssentWithdrawn={isAssentWithdrawn}
                                />
                                </BlurFade>
                            ))
                        )}
                    </div>
                </div>

                {/* BEHAVIOR REDUCTION VIEW */}
                {/* CHANGED: Render always, toggle visibility with hidden class to preserve state */}
                <div className={activeTab === 'behavior' ? 'block' : 'hidden'}>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in slide-in-from-right-2 duration-300">
                        {session.behaviors.map(b => (
                            <BehaviorTracker key={b.id} behavior={b} onLog={(val, intensity) => handleBehaviorLog(b.id, val, intensity)} />
                        ))}
                    </div>
                </div>
                
                {/* Simplified Text Area for Raw Notes */}
                <div className="space-y-4 pt-6 border-t border-stone-200">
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
                <BlurFade delay={0.2}>
                <AssentTracker 
                    status={assentStatus} 
                    onChange={handleAssentChange} 
                    logs={session.assentLogs}
                />
                </BlurFade>

                {/* DRO Timer */}
                <BlurFade delay={0.3}>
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
                </BlurFade>

                {/* Session Stream (Timeline) */}
                <BlurFade delay={0.4}>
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
                </BlurFade>
                
                {/* Session Stats Card */}
                <BlurFade delay={0.5}>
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
                </BlurFade>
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
    </div>
  );
};

export default ClinicalFlow;
