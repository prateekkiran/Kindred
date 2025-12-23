import React from 'react';
import { Wifi, WifiOff, RefreshCw, Database } from 'lucide-react';

interface SyncIndicatorProps {
  isOffline: boolean;
  pendingSyncCount: number;
}

const SyncIndicator: React.FC<SyncIndicatorProps> = ({ isOffline, pendingSyncCount }) => {
  return (
    <div className={`
      flex items-center space-x-3 px-3 py-1.5 rounded-full border transition-all duration-300
      ${isOffline 
        ? 'bg-amber-50 border-amber-200 text-amber-700' 
        : pendingSyncCount > 0 
          ? 'bg-blue-50 border-blue-200 text-blue-700'
          : 'bg-emerald-50 border-emerald-200 text-emerald-700'}
    `}>
      {isOffline ? (
        <WifiOff size={14} className="animate-pulse" />
      ) : pendingSyncCount > 0 ? (
        <RefreshCw size={14} className="animate-spin" />
      ) : (
        <Wifi size={14} />
      )}
      
      <div className="flex flex-col leading-none">
        <span className="text-[10px] font-bold uppercase tracking-wider">
          {isOffline ? 'Offline Mode' : 'Connected'}
        </span>
        {pendingSyncCount > 0 && (
          <span className="text-[10px] opacity-80 flex items-center mt-0.5">
            <Database size={8} className="mr-1" />
            {pendingSyncCount} pending
          </span>
        )}
      </div>
    </div>
  );
};

export default SyncIndicator;
