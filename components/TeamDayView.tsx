
import React, { useState, useEffect } from 'react';
import { Session, Staff, Unavailability } from '../types';
import { Clock, Coffee, AlertOctagon, Trash2, Copy, MousePointer2, AlertTriangle } from 'lucide-react';
import { toWallTime, SYSTEM_TIMEZONE } from '../services/dateUtils';

const CustomConfirm = ({ isOpen, message, onConfirm, onCancel }: { isOpen: boolean, message: string, onConfirm: () => void, onCancel: () => void }) => {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 bg-stone-900/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden animate-in fade-in zoom-in-95 p-6 text-center">
                <div className="mx-auto w-12 h-12 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mb-4">
                    <AlertTriangle size={24} />
                </div>
                <p className="text-stone-800 font-medium mb-6 whitespace-pre-wrap">{message}</p>
                <div className="flex space-x-3">
                    <button onClick={onCancel} className="flex-1 py-2 bg-stone-100 text-stone-700 rounded-xl font-bold hover:bg-stone-200">Cancel</button>
                    <button onClick={onConfirm} className="flex-1 py-2 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700">Confirm</button>
                </div>
            </div>
        </div>
    );
};

interface TeamDayViewProps {
  currentDate: Date;
  sessions: Session[];
  unavailability?: Unavailability[];
  staffList: Staff[];
  onSessionClick: (session: Session) => void;
  onEmptySlotClick?: (date: Date, time: string, staffId: string) => void;
  onDeleteUnavailability?: (id: string) => void;
  onCopy?: (session: Session) => void;
  clipboardSession?: Session | null;
  timezone: string; // New
}

const TeamDayView: React.FC<TeamDayViewProps> = ({ 
    currentDate, 
    sessions, 
    unavailability = [], 
    staffList, 
    onSessionClick,
    onEmptySlotClick,
    onDeleteUnavailability,
    onCopy,
    clipboardSession,
    timezone
}) => {
  const [now, setNow] = useState(new Date());
  const [hoveredSlot, setHoveredSlot] = useState<{staffId: string, top: number} | null>(null);
  const [confirmConfig, setConfirmConfig] = useState<{ message: string, onConfirm: () => void } | null>(null);

  const showConfirm = (msg: string, onConfirm: () => void) => setConfirmConfig({ message: msg, onConfirm });

  // Update "Now" line every minute
  useEffect(() => {
      const interval = setInterval(() => setNow(new Date()), 60000);
      return () => clearInterval(interval);
  }, []);

  const hours = Array.from({ length: 11 }, (_, i) => 8 + i); // 8 AM to 6 PM

  const getStyle = (startStr: string, durationMinutes: number) => {
      const wallTime = toWallTime(startStr, timezone);
      const minutesFrom8AM = wallTime.minutesFromMidnight - (8 * 60); // 8AM start offset
      
      const topOffset = Math.max(0, minutesFrom8AM) * 1.5;
      const height = durationMinutes * 1.5;
      return { top: `${topOffset}px`, height: `${height}px` };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>, staffId: string) => {
      if (!clipboardSession) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const offsetY = e.clientY - rect.top;
      
      const rawMinutes = offsetY / 1.5;
      const snappedMinutes = Math.floor(rawMinutes / 15) * 15;
      const top = snappedMinutes * 1.5;
      
      setHoveredSlot({ staffId, top });
  };

  const handleMouseLeave = () => {
      setHoveredSlot(null);
  };

  const handleSlotClick = (e: React.MouseEvent<HTMLDivElement>, staffId: string) => {
      if (!onEmptySlotClick) return;
      
      const rect = e.currentTarget.getBoundingClientRect();
      const offsetY = e.clientY - rect.top;
      
      // 90px per hour => 1.5px per minute
      const minutesFrom8AM = offsetY / 1.5;
      const hour = 8 + Math.floor(minutesFrom8AM / 60);
      const minute = Math.floor(minutesFrom8AM % 60);
      const roundedMinute = Math.round(minute / 15) * 15;
      
      const timeString = `${hour.toString().padStart(2, '0')}:${roundedMinute === 60 ? '00' : roundedMinute.toString().padStart(2, '0')}`;
      const finalTime = roundedMinute === 60 ? `${(hour + 1).toString().padStart(2, '0')}:00` : timeString;

      onEmptySlotClick(currentDate, finalTime, staffId);
  };

  const CurrentTimeLine = () => {
      const wallNow = toWallTime(new Date().toISOString(), timezone);
      const currentHour = wallNow.obj.hour;
      
      if (currentHour < 8 || currentHour > 18) return null;
      
      const minutes = wallNow.obj.minute;
      const topOffset = ((currentHour - 8) * 60 + minutes) * 1.5;
      
      return (
          <div 
            className="absolute left-0 right-0 border-t-2 border-red-500 z-50 pointer-events-none flex items-center"
            style={{ top: `${topOffset}px` }}
          >
              <div className="w-2 h-2 bg-red-500 rounded-full -ml-1"></div>
          </div>
      );
  };

  return (
    <div className={`bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden flex flex-col h-[700px] transition-all duration-300 ${clipboardSession ? 'ring-4 ring-indigo-100 ring-offset-2' : ''}`}>
        {/* Header Row: Staff Names */}
        <div className="flex border-b border-stone-100 bg-stone-50 overflow-x-auto no-scrollbar">
            <div className="w-16 border-r border-stone-100 p-4 text-xs font-bold text-stone-400 flex-shrink-0 sticky left-0 bg-stone-50 z-20">Time</div>
            {staffList.map(staff => (
                <div key={staff.id} className="min-w-[160px] flex-1 p-3 text-center border-r border-stone-100 last:border-r-0 flex flex-col items-center justify-center">
                    <div className="w-8 h-8 rounded-full bg-white border border-stone-200 flex items-center justify-center mb-1 text-stone-500 font-bold text-xs shadow-sm">
                        {staff.avatarUrl ? <img src={staff.avatarUrl} alt="" className="w-full h-full rounded-full object-cover" /> : staff.name.charAt(0)}
                    </div>
                    <div className="text-sm font-bold text-stone-800 truncate w-full px-2">{staff.name}</div>
                    <div className="text-[10px] text-stone-400">{staff.role}</div>
                </div>
            ))}
        </div>

        <div className="flex-1 overflow-y-auto relative bg-white">
            <div className="flex h-[1000px] relative">
                {/* Time Column */}
                <div className="w-16 border-r border-stone-100 bg-stone-50 flex-shrink-0 sticky left-0 z-10">
                    {hours.map(hour => (
                        <div key={hour} className="h-[90px] border-b border-stone-100 text-[10px] font-bold text-stone-400 p-2 text-right">
                            {hour > 12 ? hour - 12 : hour} {hour >= 12 ? 'PM' : 'AM'}
                        </div>
                    ))}
                </div>

                {/* Staff Columns */}
                {staffList.map(staff => {
                    const isHoveredCol = clipboardSession && hoveredSlot && hoveredSlot.staffId === staff.id;

                    // Filter logic using timezone aware matching
                    const daySessions = sessions.filter(s => {
                        const sWall = toWallTime(s.startTime, timezone);
                        return sWall.obj.hasSame(currentDate, 'day') && 
                               s.staffId === staff.id &&
                               s.status !== 'CANCELLED';
                    });

                    const dayBlocks = unavailability.filter(u => {
                        const uWall = toWallTime(u.startTime, timezone);
                        return uWall.obj.hasSame(currentDate, 'day') && 
                               u.staffId === staff.id;
                    });

                    const isToday = currentDate.getDate() === now.getDate() && currentDate.getMonth() === now.getMonth();

                    return (
                        <div 
                            key={staff.id} 
                            className={`min-w-[160px] flex-1 border-r border-stone-100 relative group bg-[linear-gradient(rgba(0,0,0,0.02)_1px,transparent_1px)] bg-[length:100%_90px] transition-all
                                ${clipboardSession ? 'cursor-crosshair hover:bg-indigo-50/20' : 'cursor-pointer hover:bg-stone-50/30'}
                            `}
                            onClick={(e) => handleSlotClick(e, staff.id)}
                            onMouseMove={(e) => handleMouseMove(e, staff.id)}
                            onMouseLeave={handleMouseLeave}
                        >
                            {isToday && <CurrentTimeLine />}

                            {/* Ghost Card */}
                            {isHoveredCol && clipboardSession && (
                                <div 
                                    className="absolute left-1 right-1 rounded-lg border-2 border-dashed border-indigo-400 bg-indigo-100/50 z-20 flex items-center justify-center pointer-events-none"
                                    style={{ top: `${hoveredSlot?.top}px`, height: `${clipboardSession.durationMinutes * 1.5}px` }}
                                >
                                    <span className="text-xs font-bold text-indigo-700 bg-white/80 px-2 py-1 rounded">Paste {clipboardSession.clientName}</span>
                                </div>
                            )}

                            {dayBlocks.map(block => {
                                const duration = (new Date(block.endTime).getTime() - new Date(block.startTime).getTime()) / 60000;
                                return (
                                    <div 
                                        key={block.id}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            if(onDeleteUnavailability) {
                                                showConfirm('Remove this block?', () => onDeleteUnavailability(block.id));
                                            }
                                        }}
                                        className="absolute left-1 right-1 bg-stone-100 border border-stone-200 z-10 flex items-center justify-center text-stone-400 opacity-80 cursor-pointer hover:bg-red-50 hover:text-red-400 hover:border-red-200 transition-colors group/block"
                                        style={{ ...getStyle(block.startTime, duration), backgroundImage: 'repeating-linear-gradient(45deg, transparent, transparent 5px, #e7e5e4 5px, #e7e5e4 10px)' }}
                                    >
                                        <div className="bg-white/90 px-2 py-1 rounded text-[10px] font-bold uppercase flex items-center shadow-sm">
                                            {block.type === 'LUNCH' ? <Coffee size={10} className="mr-1"/> : <AlertOctagon size={10} className="mr-1"/>}
                                            <span className="truncate max-w-[80px]">{block.type}</span>
                                            <Trash2 size={10} className="ml-2 hidden group-hover/block:block" />
                                        </div>
                                    </div>
                                );
                            })}

                            {daySessions.map(session => {
                                const isCompleted = session.status === 'COMPLETED';
                                const wallTime = toWallTime(session.startTime, timezone);
                                return (
                                    <div 
                                        key={session.id}
                                        onClick={(e) => { e.stopPropagation(); onSessionClick(session); }}
                                        className={`absolute left-1 right-1 rounded-lg border-l-4 p-2 text-xs cursor-pointer hover:shadow-md transition-all z-20 flex flex-col justify-center overflow-hidden group/card
                                            ${isCompleted ? 'bg-emerald-50 border-emerald-500 text-emerald-900' : 
                                              'bg-indigo-50 border-indigo-500 text-indigo-900'}
                                        `}
                                        style={getStyle(session.startTime, session.durationMinutes)}
                                    >
                                        <div className="flex justify-between items-start">
                                            <div className="font-bold truncate">{session.clientName}</div>
                                            {onCopy && !clipboardSession && (
                                                <button 
                                                    onClick={(e) => { e.stopPropagation(); onCopy(session); }}
                                                    className="hidden group-hover/card:block bg-white/50 hover:bg-white rounded p-0.5 text-indigo-700 transition-all hover:scale-110"
                                                    title="Copy Session"
                                                >
                                                    <Copy size={10} />
                                                </button>
                                            )}
                                        </div>
                                        <div className="text-[10px] opacity-90 truncate">{staff.name}</div>
                                        <div className="flex items-center opacity-80 text-[10px] truncate">
                                            <Clock size={10} className="mr-1 flex-shrink-0" />
                                            {wallTime.displayTime}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    );
                })}
            </div>
        </div>
    </div>
  );
};

export default TeamDayView;
