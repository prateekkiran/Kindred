
import React, { useState, useEffect, useRef } from 'react';
import { Target, TargetType, TrialResponse } from '../types';
import { Play, Pause, RotateCcw, CheckCircle2, X, HelpCircle, Clock, Hash, Timer, Activity, ThumbsUp, ThumbsDown, Plus } from 'lucide-react';
import { SoundService } from '../services/soundService';

interface TargetCardProps {
  target: Target;
  onLog: (response: TrialResponse, value?: number) => void;
  isAssentWithdrawn: boolean;
}

const TargetCard: React.FC<TargetCardProps> = ({ target, onLog, isAssentWithdrawn }) => {
  // Local State for Timers/Counters
  const [isRunning, setIsRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0); // For Duration/Interval
  const [count, setCount] = useState(0); // For Frequency/Fluency
  
  // Timer Ref to prevent closure staleness
  const timerRef = useRef<number | null>(null);

  // Cleanup on unmount (Junking data requirement)
  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, []);

  const toggleTimer = () => {
    SoundService.playClick();
    if (isRunning) {
      // Pause/Stop
      if (timerRef.current) window.clearInterval(timerRef.current);
      setIsRunning(false);
    } else {
      // Start
      setIsRunning(true);
      timerRef.current = window.setInterval(() => {
        setElapsed(prev => prev + 1);
      }, 1000);
    }
  };

  const reset = () => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    setIsRunning(false);
    setElapsed(0);
    setCount(0);
  };

  // --- Handlers per Type ---

  // FLUENCY: Counts down. Logs on timeout.
  useEffect(() => {
    if (target.type === TargetType.FLUENCY && isRunning) {
        const duration = target.targetConfig?.durationSeconds || 60;
        if (elapsed >= duration) {
            // Timer Finished
            if (timerRef.current) window.clearInterval(timerRef.current);
            setIsRunning(false);
            SoundService.playAlert();
            // Log automatically? Or wait for user? 
            // Usually fluency is "See how many you did in 1 min".
            // We'll require a manual save or auto-save. Let's auto-save to be helpful.
            onLog(TrialResponse.CORRECT, count); 
            setElapsed(0); // Reset for next run
            setCount(0);
        }
    }
  }, [elapsed, target.type, isRunning, count, onLog, target.targetConfig]);

  const handleFluencyTap = () => {
      if (!isRunning) return;
      setCount(c => c + 1);
      SoundService.playClick();
  };

  // INTERVAL: Loops. 
  useEffect(() => {
    if (target.type === TargetType.INTERVAL && isRunning) {
        const interval = target.targetConfig?.intervalSeconds || 30;
        if (elapsed >= interval) {
            // Interval Ended
            setElapsed(0); // Loop
            SoundService.playPrompt(); // Audio cue
            // Note: We don't auto-log interval usually, RBT must mark +/-. 
            // Or if MOMENTARY, mark at the beep.
        }
    }
  }, [elapsed, target.type, isRunning, target.targetConfig]);

  const handleLogStandard = (response: TrialResponse) => {
      if (isAssentWithdrawn) return;
      onLog(response);
  };

  const handleLogDuration = () => {
      // Stop and Log
      if (timerRef.current) window.clearInterval(timerRef.current);
      setIsRunning(false);
      onLog(TrialResponse.CORRECT, elapsed); // Value is seconds
      setElapsed(0);
  };

  // --- RENDERERS ---

  const renderDTTControls = () => (
      <div className="grid grid-cols-3 gap-2 mt-4">
          <button 
            onClick={() => handleLogStandard(TrialResponse.CORRECT)}
            className="flex flex-col items-center justify-center p-3 bg-emerald-50 text-emerald-700 rounded-xl font-bold border border-emerald-100 hover:bg-emerald-100 transition-all active:scale-95"
          >
              <ThumbsUp size={20} className="mb-1"/>
              <span className="text-[10px]">CORRECT</span>
          </button>
          <button 
            onClick={() => handleLogStandard(TrialResponse.PROMPTED)}
            className="flex flex-col items-center justify-center p-3 bg-amber-50 text-amber-700 rounded-xl font-bold border border-amber-100 hover:bg-amber-100 transition-all active:scale-95"
          >
              <HelpCircle size={20} className="mb-1"/>
              <span className="text-[10px]">PROMPT</span>
          </button>
          <button 
            onClick={() => handleLogStandard(TrialResponse.INCORRECT)}
            className="flex flex-col items-center justify-center p-3 bg-red-50 text-red-700 rounded-xl font-bold border border-red-100 hover:bg-red-100 transition-all active:scale-95"
          >
              <ThumbsDown size={20} className="mb-1"/>
              <span className="text-[10px]">INCORRECT</span>
          </button>
      </div>
  );

  const renderFluencyControls = () => {
      const duration = target.targetConfig?.durationSeconds || 60;
      const remaining = Math.max(0, duration - elapsed);
      return (
          <div className="mt-4 space-y-3">
              <div className="flex justify-between items-center bg-stone-100 p-2 rounded-lg">
                  <div className="text-2xl font-mono font-bold text-stone-700 w-16 text-center">{remaining}s</div>
                  <div className="text-sm font-bold text-stone-500 uppercase">Count: <span className="text-xl text-indigo-600">{count}</span></div>
              </div>
              <div className="flex space-x-2">
                  <button 
                    onClick={toggleTimer}
                    className={`flex-1 py-3 rounded-xl font-bold text-white flex items-center justify-center transition-all ${isRunning ? 'bg-amber-500 hover:bg-amber-600' : 'bg-indigo-600 hover:bg-indigo-700'}`}
                  >
                      {isRunning ? <Pause size={16} className="mr-2"/> : <Play size={16} className="mr-2"/>}
                      {isRunning ? 'Pause' : 'Start'}
                  </button>
                  <button 
                    onClick={handleFluencyTap}
                    disabled={!isRunning}
                    className="flex-1 py-3 bg-white border-2 border-stone-200 text-stone-700 rounded-xl font-bold hover:bg-stone-50 disabled:opacity-50 active:scale-95"
                  >
                      + 1
                  </button>
              </div>
          </div>
      );
  };

  const renderDurationControls = () => {
      const mins = Math.floor(elapsed / 60);
      const secs = elapsed % 60;
      const timeStr = `${mins}:${secs.toString().padStart(2, '0')}`;
      
      return (
          <div className="mt-4 space-y-3">
              <div className="bg-stone-100 p-3 rounded-xl text-center">
                  <span className="text-3xl font-mono font-bold text-stone-800">{timeStr}</span>
              </div>
              <div className="flex space-x-2">
                  <button 
                    onClick={toggleTimer}
                    className={`flex-1 py-2 rounded-xl font-bold flex items-center justify-center text-sm ${isRunning ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}
                  >
                      {isRunning ? 'Pause' : 'Start'}
                  </button>
                  <button 
                    onClick={handleLogDuration}
                    disabled={elapsed === 0}
                    className="flex-1 py-2 bg-indigo-600 text-white rounded-xl font-bold text-sm shadow-sm hover:bg-indigo-700 disabled:opacity-50"
                  >
                      Log & Reset
                  </button>
              </div>
          </div>
      );
  };

  const renderIntervalControls = () => {
      const interval = target.targetConfig?.intervalSeconds || 30;
      const progress = (elapsed / interval) * 100;
      
      return (
          <div className="mt-4 space-y-3">
              <div className="relative h-2 bg-stone-100 rounded-full overflow-hidden">
                  <div className="absolute top-0 left-0 h-full bg-indigo-500 transition-all duration-1000 ease-linear" style={{ width: `${progress}%` }}></div>
              </div>
              <div className="flex justify-between items-center text-xs text-stone-400 font-mono">
                  <span>{elapsed}s</span>
                  <span>{interval}s</span>
              </div>
              
              <div className="flex space-x-2">
                  <button onClick={toggleTimer} className="p-3 rounded-xl bg-stone-100 text-stone-600 hover:bg-stone-200">
                      {isRunning ? <Pause size={16}/> : <Play size={16}/>}
                  </button>
                  <button 
                    onClick={() => { onLog(TrialResponse.OBSERVED); setElapsed(0); }}
                    className="flex-1 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-xl font-bold text-xs"
                  >
                      Observed (+)
                  </button>
                  <button 
                    onClick={() => { onLog(TrialResponse.NOT_OBSERVED); setElapsed(0); }}
                    className="flex-1 bg-white text-stone-500 border border-stone-200 rounded-xl font-bold text-xs"
                  >
                      None (-)
                  </button>
              </div>
          </div>
      );
  };

  // --- Main Render ---
  const getTypeIcon = () => {
      switch (target.type) {
          case TargetType.FLUENCY: return <Timer size={14} className="text-indigo-500" />;
          case TargetType.DURATION: return <Clock size={14} className="text-blue-500" />;
          case TargetType.INTERVAL: return <Activity size={14} className="text-amber-500" />;
          case TargetType.FREQUENCY: return <Hash size={14} className="text-purple-500" />;
          default: return <CheckCircle2 size={14} className="text-emerald-500" />;
      }
  };

  return (
    <div className={`bg-white rounded-2xl p-4 border shadow-sm transition-all hover:shadow-md flex flex-col justify-between
        ${isAssentWithdrawn ? 'opacity-50 pointer-events-none grayscale' : 'border-stone-200'}
    `}>
        <div>
            <div className="flex justify-between items-start mb-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 bg-stone-50 px-2 py-0.5 rounded flex items-center w-fit">
                    {getTypeIcon()} 
                    <span className="ml-1">{target.type}</span>
                </span>
                <span className="text-[10px] font-bold text-stone-400">{target.program}</span>
            </div>
            <h4 className="font-bold text-stone-800 text-sm mb-1 leading-tight">{target.name}</h4>
            
            {/* Last 5 Trials Mini-Viz */}
            <div className="flex space-x-1 h-1.5 mt-2 mb-2">
                {target.trials.slice(-5).map((t, i) => (
                    <div key={i} className={`flex-1 rounded-full ${t.response === 'CORRECT' ? 'bg-emerald-400' : t.response === 'INCORRECT' ? 'bg-red-400' : 'bg-amber-300'}`}></div>
                ))}
                {target.trials.length === 0 && <div className="w-full bg-stone-100 rounded-full"></div>}
            </div>
        </div>

        {/* Controls Body */}
        <div>
            {target.type === TargetType.FLUENCY && renderFluencyControls()}
            {target.type === TargetType.DURATION && renderDurationControls()}
            {target.type === TargetType.INTERVAL && renderIntervalControls()}
            {(target.type === TargetType.DTT || target.type === TargetType.NET) && renderDTTControls()}
            {target.type === TargetType.FREQUENCY && (
                <div className="flex items-center justify-between mt-4">
                    <span className="text-2xl font-mono font-bold text-stone-700">{target.trials.length}</span>
                    <button 
                        onClick={() => handleLogStandard(TrialResponse.CORRECT)}
                        className="bg-indigo-600 text-white w-12 h-12 rounded-full flex items-center justify-center shadow-lg active:scale-90 transition-transform"
                    >
                        <Plus size={24} />
                    </button>
                </div>
            )}
        </div>
    </div>
  );
};

export default TargetCard;
