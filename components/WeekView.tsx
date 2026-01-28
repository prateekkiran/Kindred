
import React, { useState, useEffect } from 'react';
import { Session, Staff, Unavailability } from '../types';
import { Clock, MapPin, Coffee, AlertOctagon, Copy, MousePointer2, Users, Eye } from 'lucide-react';
import { toWallTime, SYSTEM_TIMEZONE } from '../services/dateUtils';

interface WeekViewProps {
  currentDate: Date;
  sessions: Session[];
  unavailability?: Unavailability[];
  staffList: Staff[];
  selectedStaffId: string;
  onSessionClick: (session: Session) => void;
  onEmptySlotClick?: (date: Date, time: string, staffId: string) => void;
  onCopy?: (session: Session) => void;
  onSuperviseSession?: (anchorSession: Session) => void; // New Prop
  clipboardSession?: Session | null;
  timezone: string;
}

const WeekView: React.FC<WeekViewProps> = ({ 
    currentDate, 
    sessions, 
    unavailability = [], 
    staffList, 
    selectedStaffId, 
    onSessionClick,
    onEmptySlotClick,
    onCopy,
    onSuperviseSession,
    clipboardSession,
    timezone
}) => {
  const staff = staffList.find(s => s.id === selectedStaffId);
  const [now, setNow] = useState(new Date());
  const [hoveredSlot, setHoveredSlot] = useState<{date: Date, top: number} | null>(null);

  useEffect(() => {
      const interval = setInterval(() => setNow(new Date()), 60000);
      return () => clearInterval(interval);
  }, []);

  const getWeekDates = (baseDate: Date) => {
    const dates = [];
    const curr = new Date(baseDate); 
    const first = curr.getDate() - curr.getDay() + 1; 
    const startOffset = curr.getDay() === 0 ? -6 : 1; 
    const monday = new Date(curr.setDate(curr.getDate() - curr.getDay() + startOffset));

    for(let i = 0; i < 5; i++) {
        const next = new Date(monday);
        next.setDate(monday.getDate() + i);
        dates.push(next);
    }
    return dates;
  };

  const weekDates = getWeekDates(currentDate);
  const hours = Array.from({ length: 11 }, (_, i) => 8 + i);

  const getStyle = (startStr: string, durationMinutes: number) => {
      const wallTime = toWallTime(startStr, timezone);
      const minutesFrom8AM = wallTime.minutesFromMidnight - (8 * 60);
      const topOffset = Math.max(0, minutesFrom8AM) * 1.5;
      const height = durationMinutes * 1.5;
      return { top: `${topOffset}px`, height: `${height}px` };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>, date: Date) => {
      if (!clipboardSession) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const offsetY = e.clientY - rect.top;
      const rawMinutes = offsetY / 1.5;
      const snappedMinutes = Math.floor(rawMinutes / 15) * 15;
      const top = snappedMinutes * 1.5;
      setHoveredSlot({ date, top });
  };

  const handleSlotClick = (e: React.MouseEvent<HTMLDivElement>, date: Date) => {
      if (!onEmptySlotClick || !staff) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const offsetY = e.clientY - rect.top;
      const minutesFrom8AM = offsetY / 1.5;
      const hour = 8 + Math.floor(minutesFrom8AM / 60);
      const minute = Math.floor(minutesFrom8AM % 60);
      const roundedMinute = Math.round(minute / 15) * 15;
      
      const timeString = `${hour.toString().padStart(2, '0')}:${roundedMinute === 60 ? '00' : roundedMinute.toString().padStart(2, '0')}`;
      const finalTime = roundedMinute === 60 ? `${(hour + 1).toString().padStart(2, '0')}:00` : timeString;

      onEmptySlotClick(date, finalTime, staff.id);
  };

  if (!staff) {
      return <div className="h-[600px] flex items-center justify-center bg-stone-50 rounded-xl border border-dashed border-stone-300 text-stone-400 font-bold">Please select a staff member.</div>;
  }

  return (
    <div className={`bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden flex flex-col h-[700px] transition-all duration-300 ${clipboardSession ? 'ring-4 ring-indigo-100' : ''}`}>
        <div className="flex border-b border-stone-100 bg-stone-50">
            <div className="w-16 border-r border-stone-100 p-4 text-xs font-bold text-stone-400">{timezone === SYSTEM_TIMEZONE ? 'LOCAL' : 'ZONE'}</div>
            {weekDates.map(date => (
                <div key={date.toISOString()} className="flex-1 p-3 text-center border-r border-stone-100 last:border-r-0">
                    <div className="text-xs font-bold text-stone-500 uppercase">{date.toLocaleDateString('en-US', { weekday: 'short' })}</div>
                    <div className={`text-lg font-bold ${date.getDate() === new Date().getDate() ? 'text-indigo-600 bg-indigo-50 rounded-full w-8 h-8 flex items-center justify-center mx-auto' : 'text-stone-800'}`}>{date.getDate()}</div>
                </div>
            ))}
        </div>

        <div className="flex-1 overflow-y-auto relative">
            <div className="flex h-[1000px] relative">
                <div className="w-16 border-r border-stone-100 bg-stone-50">
                    {hours.map(hour => (
                        <div key={hour} className="h-[90px] border-b border-stone-100 text-[10px] font-bold text-stone-400 p-2 text-right">{hour > 12 ? hour - 12 : hour} {hour >= 12 ? 'PM' : 'AM'}</div>
                    ))}
                </div>

                {weekDates.map(date => {
                    const daySessions = sessions.filter(s => {
                        const sWall = toWallTime(s.startTime, timezone);
                        return sWall.obj.hasSame(date, 'day') && s.staffId === staff.id;
                    }).sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

                    return (
                        <div 
                            key={date.toISOString()} 
                            className="flex-1 border-r border-stone-100 relative group bg-[linear-gradient(rgba(0,0,0,0.02)_1px,transparent_1px)] bg-[length:100%_90px]"
                            onClick={(e) => handleSlotClick(e, date)}
                            onMouseMove={(e) => handleMouseMove(e, date)}
                            onMouseLeave={() => setHoveredSlot(null)}
                        >
                            {/* Sessions */}
                            {daySessions.map((session) => {
                                const isCompleted = session.status === 'COMPLETED';
                                const isSupervision = !!session.supervisionAnchorId || session.serviceCode === '97155';
                                const isGroup = !!session.groupId;
                                const wallTime = toWallTime(session.startTime, timezone);

                                return (
                                    <div 
                                        key={session.id}
                                        onClick={(e) => { e.stopPropagation(); onSessionClick(session); }}
                                        className={`absolute left-1 right-1 rounded-lg border-l-4 p-2 text-xs cursor-pointer hover:shadow-md transition-all z-10 flex flex-col justify-center group/card
                                            ${session.status === 'CANCELLED' ? 'bg-stone-100 border-stone-300 opacity-60' : 
                                              isSupervision ? 'bg-amber-50 border-amber-500 text-amber-900 border-2' :
                                              isCompleted ? 'bg-emerald-50 border-emerald-500 text-emerald-900' : 
                                              'bg-indigo-50 border-indigo-500 text-indigo-900'}
                                            ${isGroup ? 'border-r-4 border-r-indigo-300' : ''}
                                        `}
                                        style={getStyle(session.startTime, session.durationMinutes)}
                                    >
                                        <div className="flex justify-between items-start">
                                            <div className="font-bold truncate flex items-center">
                                                {isGroup && <Users size={10} className="mr-1"/>}
                                                {isSupervision && <Eye size={10} className="mr-1"/>}
                                                {session.clientName}
                                            </div>
                                            {/* Supervision Trigger */}
                                            {onSuperviseSession && !isSupervision && !isGroup && (
                                                <button 
                                                    onClick={(e) => { e.stopPropagation(); onSuperviseSession(session); }}
                                                    className="hidden group-hover/card:block bg-white/50 hover:bg-white rounded p-0.5 text-amber-700 transition-all ml-1"
                                                    title="Add Supervision"
                                                >
                                                    <Eye size={10} />
                                                </button>
                                            )}
                                        </div>
                                        <div className="flex items-center opacity-80 text-[10px]">
                                            <Clock size={10} className="mr-1" />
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

export default WeekView;
