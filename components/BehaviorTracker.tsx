
import React, { useState, useEffect } from 'react';
import { Play, Pause, Plus, StopCircle, Clock, Zap, Activity } from 'lucide-react';
import { BehaviorDefinition, BehaviorType } from '../types';
import { SoundService } from '../services/soundService';

interface BehaviorTrackerProps {
  behavior: BehaviorDefinition;
  onLog: (value: number, intensity?: number) => void;
}

const BehaviorTracker: React.FC<BehaviorTrackerProps> = ({ behavior, onLog }) => {
  const [count, setCount] = useState(0);
  const [timer, setTimer] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [intensity, setIntensity] = useState(1); // 1-5 Scale default

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (isRunning) {
      interval = setInterval(() => {
        setTimer((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isRunning]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleFrequency = () => {
    setCount(c => c + 1);
    onLog(1, intensity); // Log incidence with current intensity setting
  };

  const toggleTimer = () => {
    SoundService.playClick();
    if (isRunning) {
      setIsRunning(false);
      onLog(timer, intensity); // Log duration with intensity
      setTimer(0);
    } else {
      setIsRunning(true);
    }
  };

  return (
    <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm flex flex-col justify-between h-full transition-all hover:border-indigo-200">
      <div className="mb-4">
        <div className="flex items-center space-x-2 mb-1">
          {behavior.type === BehaviorType.FREQUENCY ? (
            <Zap size={16} className="text-amber-500" />
          ) : (
            <Clock size={16} className="text-blue-500" />
          )}
          <h4 className="font-bold text-stone-800">{behavior.name}</h4>
        </div>
        <p className="text-xs text-stone-500 line-clamp-2">{behavior.description}</p>
      </div>

      <div className="mb-4">
          <div className="flex justify-between items-center mb-1">
              <span className="text-[10px] font-bold text-stone-400 uppercase flex items-center">
                  <Activity size={10} className="mr-1" /> Intensity
              </span>
              <span className="text-xs font-bold text-stone-700">{intensity}</span>
          </div>
          <input 
            type="range" 
            min="1" 
            max="10" 
            value={intensity} 
            onChange={(e) => setIntensity(Number(e.target.value))}
            className="w-full h-1.5 bg-stone-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
          />
      </div>

      {behavior.type === BehaviorType.FREQUENCY && (
        <div className="flex items-center justify-between">
          <div key={count} className="text-3xl font-mono font-bold text-stone-700 animate-pop">{count}</div>
          <button 
            onClick={handleFrequency}
            className="w-14 h-14 rounded-full bg-stone-900 text-white flex items-center justify-center hover:bg-stone-700 active:scale-90 transition-all shadow-lg shadow-stone-200"
          >
            <Plus size={24} />
          </button>
        </div>
      )}

      {behavior.type === BehaviorType.DURATION && (
        <div>
           <div className={`text-3xl font-mono font-bold text-stone-700 mb-4 text-center py-2 bg-stone-50 rounded-lg border ${isRunning ? 'border-indigo-300 bg-indigo-50 text-indigo-700 animate-pulse' : 'border-stone-100'}`}>
             {formatTime(timer)}
           </div>
           <button 
             onClick={toggleTimer}
             className={`w-full py-3 rounded-xl font-bold flex items-center justify-center transition-all active:scale-95 ${
               isRunning 
                 ? 'bg-amber-100 text-amber-800 hover:bg-amber-200' 
                 : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-md shadow-indigo-200'
             }`}
           >
             {isRunning ? (
               <>
                 <StopCircle size={18} className="mr-2" /> Stop & Log
               </>
             ) : (
               <>
                 <Play size={18} className="mr-2" /> Start Timer
               </>
             )}
           </button>
        </div>
      )}
    </div>
  );
};

export default BehaviorTracker;
