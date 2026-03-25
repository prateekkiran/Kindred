
import React, { useState, useEffect } from 'react';
import { Session, Staff, Unavailability } from '../types';
import { Clock, MapPin, Coffee, AlertOctagon, Copy, MousePointer2 } from 'lucide-react';
import { toWallTime, SYSTEM_TIMEZONE } from '../services/dateUtils';

interface WeekViewProps {
  currentDate: Date;
  sessions: Session[];
  unavailability?: Unavailability[];
  staffList: Staff[];
  selectedStaffId?: string;
  onSessionClick: (session: Session) => void;
  onEmptySlotClick?: (date: Date, time: string, staffId: string) => void;
  onCopy?: (session: Session) => void;
  clipboardSession?: Session | null;
  timezone: string; // New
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
    clipboardSession,
    timezone
}) => {
  const staff = staffList.find(s => s.id === selectedStaffId);
  const [now, setNow] = useState(new Date());
  
  // Ghost State
  const [hoveredSlot, setHoveredSlot] = useState<{date: Date, top: number} | null>(null);

  // Update "Now" line every minute
  useEffect(() => {
      const interval = setInterval(() => setNow(new Date()), 60000);
      return () => clearInterval(interval);
  }, []);

  const getWeekDates = (baseDate: Date) => {
    const dates = [];
    const curr = new Date(baseDate); 
    const first = curr.getDate() - curr.getDay() + 1; // Start Monday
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

  // Helper to convert ISO string to pixels from top (8AM)
  const getStyle = (startStr: string, durationMinutes: number) => {
      const wallTime = toWallTime(startStr, timezone);
      const minutesFrom8AM = wallTime.minutesFromMidnight - (8 * 60); // 8AM start offset
      
      const topOffset = Math.max(0, minutesFrom8AM) * 1.5; // 1.5px per minute
      const height = durationMinutes * 1.5;
      
      return { top: `${topOffset}px`, height: `${height}px` };
  };

  const getGapStyle = (prevSession: Session, nextSession: Session) => {
      const prevEnd = new Date(prevSession.startTime).getTime() + prevSession.durationMinutes * 60000;
      const nextStart = new Date(nextSession.startTime).getTime();
      const gapMinutes = (nextStart - prevEnd) / 60000;
      if (gapMinutes <= 0) return null;
      
      // We calculate position based on prev session end time in correct timezone
      // However, simplified approach: use getStyle of next start minus gap height?
      // Better: Calculate end of previous session in target timezone
      
      // Let's use the toWallTime utility on the UTC end timestamp
      const prevEndISO = new Date(prevEnd).toISOString();
      const wallTime = toWallTime(prevEndISO, timezone);
      const minutesFrom8AM = wallTime.minutesFromMidnight - (8 * 60);
      
      const topOffset = Math.max(0, minutesFrom8AM) * 1.5;
      const height = gapMinutes * 1.5;

      return {
          top: `${topOffset}px`,
          height: `${height}px`,
          isTight: gapMinutes < 30,
          minutes: Math.round(gapMinutes)
      };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>, date: Date) => {
      if (!clipboardSession) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const offsetY = e.clientY - rect.top;
      
      // Snap to 15 mins (15 mins = 22.5px at 1.5px/min)
      const rawMinutes = offsetY / 1.5;
      const snappedMinutes = Math.floor(rawMinutes / 15) * 15;
      const top = snappedMinutes * 1.5;
      
      setHoveredSlot({ date, top });
  };

  const handleMouseLeave = () => {
      setHoveredSlot(null);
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

  const CurrentTimeLine = () => {
      // Must calculate "now" in the target timezone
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

  if (!staff) {
      return (
          <div className="h-[600px] flex items-center justify-center bg-stone-50 rounded-xl border border-dashed border-stone-300">
              <p className="text-stone-400 font-bold">Please select a staff member to view their week.</p>
          </div>
      );
  }

  return (
    <div className={`bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden flex flex-col h-[700px] transition-all duration-300 ${clipboardSession ? 'ring-4 ring-indigo-100 ring-offset-2' : ''}`}>
        <div className="bg-stone-50 border-b border-stone-200 p-3 flex justify-between items-center">
            <div className="font-bold text-stone-800 flex items-center">
                <img src={staff.avatarUrl} alt={staff.name} className="w-6 h-6 rounded-full mr-2" />
                {staff.name} <span className="ml-2 text-xs font-normal text-stone-500 bg-stone-200 px-2 py-0.5 rounded-full">{staff.role}</span>
            </div>
        </div>
        <div className="flex border-b border-stone-100 bg-stone-50">
            <div className="w-16 border-r border-stone-100 p-4 text-xs font-bold text-stone-400">{timezone === SYSTEM_TIMEZONE ? 'LOCAL' : 'ZONE'}</div>
            {weekDates.map(date => (
                <div key={date.toISOString()} className="flex-1 p-3 text-center border-r border-stone-100 last:border-r-0">
                    <div className="text-xs font-bold text-stone-500 uppercase">{date.toLocaleDateString('en-US', { weekday: 'short' })}</div>
                    <div className={`text-lg font-bold ${date.getDate() === new Date().getDate() ? 'text-indigo-600 bg-indigo-50 rounded-full w-8 h-8 flex items-center justify-center mx-auto' : 'text-stone-800'}`}>
                        {date.getDate()}
                    </div>
                </div>
            ))}
        </div>

        <div className="flex-1 overflow-y-auto relative">
            <div className="flex h-[1000px] relative">
                <div className="w-16 border-r border-stone-100 bg-stone-50">
                    {hours.map(hour => (
                        <div key={hour} className="h-[90px] border-b border-stone-100 text-[10px] font-bold text-stone-400 p-2 text-right">
                            {hour > 12 ? hour - 12 : hour} {hour >= 12 ? 'PM' : 'AM'}
                        </div>
                    ))}
                </div>

                {weekDates.map(date => {
                    const isToday = date.getDate() === now.getDate() && date.getMonth() === now.getMonth();
                    const isHoveredCol = clipboardSession && hoveredSlot && hoveredSlot.date.toDateString() === date.toDateString();

                    // Filter Logic: Must check date in target timezone
                    const daySessions = sessions.filter(s => {
                        const sWall = toWallTime(s.startTime, timezone);
                        const sDate = new Date(sWall.date); // This creates a local date 00:00, sufficient for comparison
                        // Need strict day comparison
                        return sWall.obj.hasSame(date, 'day') && s.staffId === staff.id;
                    }).sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

                    const dayBlocks = unavailability.filter(u => {
                        // Similar logic for unavailability
                        const uWall = toWallTime(u.startTime, timezone);
                        return uWall.obj.hasSame(date, 'day') && u.staffId === staff.id;
                    });

                    return (
                        <div 
                            key={date.toISOString()} 
                            className={`flex-1 border-r border-stone-100 relative group bg-[linear-gradient(rgba(0,0,0,0.02)_1px,transparent_1px)] bg-[length:100%_90px] transition-all
                                ${clipboardSession ? 'cursor-crosshair hover:bg-indigo-50/20' : 'cursor-pointer hover:bg-stone-50/50'}
                            `}
                            onClick={(e) => handleSlotClick(e, date)}
                            onMouseMove={(e) => handleMouseMove(e, date)}
                            onMouseLeave={handleMouseLeave}
                        >
                            {isToday && <CurrentTimeLine />}
                            
                            {/* Ghost Card for Paste */}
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
                                        className="absolute left-0 right-0 bg-stone-100 border border-stone-200 z-0 flex items-center justify-center text-stone-400 opacity-80 pointer-events-none"
                                        style={{ ...getStyle(block.startTime, duration), backgroundImage: 'repeating-linear-gradient(45deg, transparent, transparent 5px, #e7e5e4 5px, #e7e5e4 10px)' }}
                                    >
                                        <div className="bg-white/80 px-2 py-1 rounded text-[10px] font-bold uppercase flex items-center">
                                            {block.type === 'LUNCH' ? <Coffee size={10} className="mr-1"/> : <AlertOctagon size={10} className="mr-1"/>}
                                            {block.type}
                                        </div>
                                    </div>
                                );
                            })}

                            {daySessions.map((session, idx) => {
                                let gapVisual = null;
                                if (idx < daySessions.length - 1) {
                                    const nextSession = daySessions[idx + 1];
                                    const style = getGapStyle(session, nextSession);
                                    if (style) {
                                        gapVisual = (
                                            <div className={`absolute left-1/2 -translate-x-1/2 w-0.5 border-l-2 border-dashed flex items-center justify-center z-0 ${style.isTight ? 'border-amber-300' : 'border-stone-300'}`} style={{ top: style.top, height: style.height }}>
                                                <div className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full whitespace-nowrap ${style.isTight ? 'bg-amber-100 text-amber-700' : 'bg-stone-100 text-stone-500'}`}>
                                                    <span className="flex items-center"><MapPin size={8} className="mr-1"/> {style.minutes}m drive</span>
                                                </div>
                                            </div>
                                        );
                                    }
                                }

                                const isCompleted = session.status === 'COMPLETED';
                                const isCancelled = session.status === 'CANCELLED';
                                const wallTime = toWallTime(session.startTime, timezone);

                                return (
                                    <React.Fragment key={session.id}>
                                        <div 
                                            onClick={(e) => { e.stopPropagation(); onSessionClick(session); }}
                                            className={`absolute left-1 right-1 rounded-lg border-l-4 p-2 text-xs cursor-pointer hover:shadow-md transition-all z-10 flex flex-col justify-center group/card
                                                ${isCancelled ? 'bg-stone-100 border-stone-300 opacity-60' : 
                                                  isCompleted ? 'bg-emerald-50 border-emerald-500 text-emerald-900' : 
                                                  'bg-indigo-50 border-indigo-500 text-indigo-900'}
                                            `}
                                            style={getStyle(session.startTime, session.durationMinutes)}
                                        >
                                            <div className="flex justify-between items-start">
                                                <div className={`font-bold truncate ${isCancelled && 'line-through'}`}>{session.clientName}</div>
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
                                            <div className="flex items-center opacity-80 text-[10px]">
                                                <Clock size={10} className="mr-1" />
                                                {wallTime.displayTime}
                                            </div>
                                            {session.seriesId && <div className="absolute top-1 right-1 w-2 h-2 bg-indigo-300 rounded-full" />}
                                        </div>
                                        {gapVisual}
                                    </React.Fragment>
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
