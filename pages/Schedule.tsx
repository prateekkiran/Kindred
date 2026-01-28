
import React, { useState, useEffect } from 'react';
import { MapPin, Clock, AlertTriangle, Plus, XCircle, Play, Sparkles, ChevronLeft, ChevronRight, Edit2, Filter, LayoutList, Calendar as CalendarIcon, AlertOctagon, List, UserPlus, MoreHorizontal, X, UserX, Columns, Copy, Clipboard, Check, PieChart, Users, EyeOff, MousePointer2, Globe } from 'lucide-react';
import { Session, SessionStatus, Authorization, Client, Staff, CancellationReason, Unavailability, WaitlistRequest, Program, Office } from '../types';
import { MOCK_COVERAGE_RECOMMENDATIONS, MOCK_OFFICES } from '../mockData';
import AddSessionModal from '../components/AddSessionModal';
import CoverageModal from '../components/CoverageModal';
import RouteOptimizerModal from '../components/RouteOptimizerModal';
import WeekView from '../components/WeekView';
import AvailabilityModal from '../components/AvailabilityModal';
import TeamDayView from '../components/TeamDayView';
import { SYSTEM_TIMEZONE, toWallTime } from '../services/dateUtils';

interface ScheduleProps {
  sessions: Session[];
  setSessions: React.Dispatch<React.SetStateAction<Session[]>>;
  onStartSession: (sessionId: string) => void;
  authorizations: Authorization[];
  clients: Client[];
  staffList: Staff[];
  onDeleteSession?: (sessionId: string, scope: 'SINGLE' | 'SERIES') => void;
  onUpdateSession?: (session: Session, scope: 'SINGLE' | 'SERIES') => void;
  unavailability?: Unavailability[];
  setUnavailability?: React.Dispatch<React.SetStateAction<Unavailability[]>>;
  waitlist?: WaitlistRequest[];
  onWaitlistPromote?: (waitlistId: string) => void;
  isPrivacyMode?: boolean; 
  programs: Program[];
}

// In a real app, offices would be passed down as props
const offices: Office[] = MOCK_OFFICES;

const Schedule: React.FC<ScheduleProps> = ({ 
    sessions, 
    setSessions, 
    onStartSession, 
    authorizations, 
    clients, 
    staffList, 
    onDeleteSession,
    onUpdateSession,
    unavailability = [],
    setUnavailability,
    waitlist = [],
    onWaitlistPromote,
    isPrivacyMode = false,
    programs
}) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [displayTimezone, setDisplayTimezone] = useState<string>(SYSTEM_TIMEZONE);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [coverageModalOpen, setCoverageModalOpen] = useState(false);
  const [optimizerModalOpen, setOptimizerModalOpen] = useState(false);
  const [availabilityModalOpen, setAvailabilityModalOpen] = useState(false);
  
  const [sessionToCancel, setSessionToCancel] = useState<Session | null>(null);
  const [sessionToEdit, setSessionToEdit] = useState<Session | null>(null);
  const [prefillData, setPrefillData] = useState<Partial<Session> | null>(null);
  const [selectedStaffId, setSelectedStaffId] = useState<string>('ALL');
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'RBT' | 'BCBA'>('ALL'); 
  const [viewMode, setViewMode] = useState<'TIMELINE' | 'WEEK' | 'TEAM_DAY'>('TIMELINE');
  const [showWaitlist, setShowWaitlist] = useState(false);
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [promotedWaitlistId, setPromotedWaitlistId] = useState<string | null>(null);
  
  // Clipboard State for Copy/Paste
  const [clipboard, setClipboard] = useState<Session | null>(null);

  // Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape' && clipboard) {
            setClipboard(null);
        }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [clipboard]);

  // Helper to format name based on Privacy Mode
  const getDisplayName = (clientName: string) => {
      if (!isPrivacyMode) return clientName;
      const client = clients.find(c => c.name === clientName);
      return client ? client.alias : clientName.split(' ').map(n => n[0]).join('.') + '.';
  };

  // Filter staff list based on role
  const filteredStaffList = staffList.filter(s => roleFilter === 'ALL' || s.role === roleFilter);

  // Filter sessions by Date AND Staff (For Timeline View)
  const filteredSessions = sessions.filter(s => {
      // Use wall time conversion for accurate day filtering in the selected timezone
      const wallTime = toWallTime(s.startTime, displayTimezone);
      const sessionDate = new Date(wallTime.date); 
      
      const isSameDay = sessionDate.getDate() === currentDate.getDate() &&
                        sessionDate.getMonth() === currentDate.getMonth() &&
                        sessionDate.getFullYear() === currentDate.getFullYear();
      
      const isStaffMatch = selectedStaffId === 'ALL' || s.staffId === selectedStaffId;
      const isRoleMatch = roleFilter === 'ALL' || staffList.find(staff => staff.id === s.staffId)?.role === roleFilter;
      
      return isSameDay && isStaffMatch && isRoleMatch;
  });

  const sortedSessions = [...filteredSessions].sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

  // Calculate Utilization Metrics for the visible view
  const calculateUtilization = () => {
      const totalHours = filteredSessions.reduce((acc, s) => acc + (s.durationMinutes / 60), 0);
      const totalCapacity = filteredStaffList.reduce((acc, s) => acc + (s.weeklyHours / 5), 0); // Approx daily capacity
      const percent = totalCapacity > 0 ? Math.round((totalHours / totalCapacity) * 100) : 0;
      return { totalHours, percent };
  };
  const utilization = calculateUtilization();

  const getBurnoutColor = (score: number) => {
    if (score > 80) return 'bg-inverse-01 border-inverse-02 text-inverse-02';
    if (score > 50) return 'bg-amber-50 border-amber-300 text-amber-800';
    return 'bg-white border-stone-200 text-stone-800';
  };

  const handleSaveSession = (data: Session | Session[], scope?: 'SINGLE' | 'SERIES') => {
    if (Array.isArray(data)) {
        setSessions(prev => [...prev, ...data]);
    } else {
        if (onUpdateSession && scope) {
            onUpdateSession(data, scope);
        } else {
            if (sessions.some(s => s.id === data.id)) {
                setSessions(prev => prev.map(s => s.id === data.id ? data : s));
            } else {
                setSessions(prev => [...prev, data]);
            }
        }
    }
    
    // Handle Waitlist Promotion
    if (promotedWaitlistId && onWaitlistPromote) {
        onWaitlistPromote(promotedWaitlistId);
        setPromotedWaitlistId(null);
    }

    setSessionToEdit(null);
    setPrefillData(null);
    setClipboard(null); // Clear clipboard after successful paste
  };

  const handleReschedule = (session: Session) => {
      setSessionToEdit(session);
      setIsAddModalOpen(true);
  };

  const handleDelete = (id: string, scope: 'SINGLE' | 'SERIES') => {
      if (onDeleteSession) onDeleteSession(id, scope);
  };

  const initCancelSession = (session: Session) => {
    const reason = prompt("Enter cancellation reason code (CLIENT_SICK, PROVIDER_SICK, WEATHER, OTHER):", "CLIENT_SICK");
    if (reason) {
        const typedReason = Object.values(CancellationReason).includes(reason as CancellationReason) 
            ? reason as CancellationReason 
            : CancellationReason.OTHER;

        const updatedSession = { ...session, cancellationReason: typedReason };
        if (typedReason === CancellationReason.PROVIDER_SICK || typedReason === CancellationReason.PROVIDER_EMERGENCY) {
            setSessionToCancel(updatedSession);
            setCoverageModalOpen(true);
        } else {
             setSessions(prev => prev.map(s => s.id === session.id ? { ...s, status: SessionStatus.CANCELLED, cancellationReason: typedReason } : s));
        }
    }
  };

  const quickStatusUpdate = (session: Session, reason: CancellationReason) => {
      setSessions(prev => prev.map(s => s.id === session.id ? { ...s, status: SessionStatus.CANCELLED, cancellationReason: reason } : s));
      setActiveMenuId(null);
  };

  const handleCoverageSelect = (staffId: string) => {
    if (sessionToCancel) {
        const newStaff = staffList.find(s => s.id === staffId);
        if (newStaff) {
             alert(`Reassigned to ${newStaff.name}`);
             setSessions(prev => prev.map(s => s.id === sessionToCancel.id ? { ...s, staffId, status: SessionStatus.SCHEDULED, burnoutRiskScore: 10 } : s));
        }
    }
    setCoverageModalOpen(false);
    setSessionToCancel(null);
  };

  const handleOptimizationApply = (optimized: Session[]) => {
      alert("Optimization Applied! Schedule updated to minimize travel.");
      setSessions(prev => {
          const newMap = new Map(optimized.map(s => [s.id, s]));
          return prev.map(s => newMap.get(s.id) || s);
      });
  };

  const handleDateChange = (days: number) => {
      const newDate = new Date(currentDate);
      newDate.setDate(newDate.getDate() + days);
      setCurrentDate(newDate);
  };

  const handleBlockTimeSave = (block: Unavailability) => {
      if (setUnavailability) setUnavailability(prev => [...prev, block]);
  };

  const handleDeleteUnavailability = (id: string) => {
      if (setUnavailability) setUnavailability(prev => prev.filter(u => u.id !== id));
  };

  const handleWaitlistAssign = (req: WaitlistRequest) => {
      setPromotedWaitlistId(req.id);
      setPrefillData({
          clientId: req.clientId,
      });
      setIsAddModalOpen(true);
  };

  const handleEmptySlotClick = (date: Date, time: string, staffId: string) => {
      if (clipboard) {
          // Paste Mode
          setPrefillData({
              clientId: clipboard.clientId,
              startTime: `${date.toISOString().split('T')[0]}T${time}`, 
              staffId: staffId,
              durationMinutes: clipboard.durationMinutes,
              notes: '' 
          });
      } else {
          setPrefillData({
              startTime: `${date.toISOString().split('T')[0]}T${time}`,
              staffId: staffId
          });
      }
      setIsAddModalOpen(true);
  };

  const handleCopySession = (session: Session) => {
      setClipboard(session);
      if (viewMode === 'TIMELINE') {
          setViewMode('TEAM_DAY');
      }
  };

  // SUPERVISION WORKFLOW TRIGGER
  const handleSuperviseSession = (anchorSession: Session) => {
      setPrefillData({
          supervisionAnchorId: anchorSession.id
      });
      setIsAddModalOpen(true);
  };

  return (
    <div className="flex h-full w-full max-w-full relative">
      
      {/* Paste Mode Backdrop */}
      {clipboard && (
          <div 
            className="absolute inset-0 bg-stone-900/30 z-20 backdrop-blur-[1px] animate-in fade-in duration-300"
            onClick={() => setClipboard(null)} 
          />
      )}

      <div className="flex-1 p-6 overflow-y-auto flex flex-col h-full relative" onClick={() => setActiveMenuId(null)}>
        {/* Controls */}
        <div className={`transition-opacity duration-300 flex-shrink-0 ${clipboard ? 'opacity-25 pointer-events-none filter blur-[1px]' : 'opacity-100'}`}>
            <header className="mb-8 flex justify-between items-end">
                <div>
                <h1 className="text-3xl font-bold text-stone-900">Schedule Prism</h1>
                <div className="flex items-center space-x-4 mt-2">
                    <div className="flex items-center bg-stone-100 rounded-lg p-1">
                        <button onClick={() => handleDateChange(-1)} className="p-1 hover:bg-white hover:shadow-sm rounded transition-all" title="Previous Day"><ChevronLeft size={20} className="text-stone-500" /></button>
                        <span className="px-4 font-bold text-stone-800 text-sm w-32 text-center">
                            {currentDate.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
                        </span>
                        <button onClick={() => handleDateChange(1)} className="p-1 hover:bg-white hover:shadow-sm rounded transition-all" title="Next Day"><ChevronRight size={20} className="text-stone-500" /></button>
                    </div>
                    <button onClick={() => setCurrentDate(new Date())} className="text-xs font-bold text-indigo-600 hover:underline" title="Jump to Today">Today</button>
                    
                    {/* Timezone Selector */}
                    <div className="flex items-center space-x-2 pl-4 border-l border-stone-200">
                        <Globe size={16} className="text-stone-400" />
                        <select 
                            value={displayTimezone} 
                            onChange={(e) => setDisplayTimezone(e.target.value)}
                            className="text-xs font-bold text-stone-600 bg-transparent outline-none cursor-pointer hover:text-indigo-600"
                        >
                            <option value={SYSTEM_TIMEZONE}>My Local Time ({SYSTEM_TIMEZONE})</option>
                            <option disabled>--- Offices ---</option>
                            {offices.map(o => (
                                <option key={o.id} value={o.timezone}>{o.name} ({o.timezone})</option>
                            ))}
                        </select>
                    </div>

                    {/* Utilization Widget */}
                    <div className="flex items-center space-x-2 pl-4 border-l border-stone-200" title="Percentage of total staff capacity utilized for the current view">
                        <PieChart size={16} className="text-stone-400" />
                        <span className="text-xs font-bold text-stone-500">Utilization:</span>
                        <div className="flex items-center bg-stone-100 px-2 py-1 rounded-lg">
                            <div className={`w-2 h-2 rounded-full mr-2 ${utilization.percent > 90 ? 'bg-emerald-500' : utilization.percent < 50 ? 'bg-amber-500' : 'bg-indigo-500'}`}></div>
                            <span className="text-xs font-bold text-stone-800">{utilization.percent}% ({utilization.totalHours.toFixed(1)} hrs)</span>
                        </div>
                    </div>
                </div>
                </div>
                
                <div className="flex items-center space-x-3">
                    <div className="bg-stone-100 p-1 rounded-xl flex mr-2">
                        <button onClick={() => setViewMode('TIMELINE')} className={`p-2 rounded-lg transition-all ${viewMode === 'TIMELINE' ? 'bg-white shadow-sm text-indigo-600' : 'text-stone-400 hover:text-stone-600'}`} title="Timeline View: List of sessions for the selected day"><LayoutList size={18} /></button>
                        <button onClick={() => setViewMode('WEEK')} className={`p-2 rounded-lg transition-all ${viewMode === 'WEEK' ? 'bg-white shadow-sm text-indigo-600' : 'text-stone-400 hover:text-stone-600'}`} title="Week View: 5-day view for a single staff member"><CalendarIcon size={18} /></button>
                        <button onClick={() => setViewMode('TEAM_DAY')} className={`p-2 rounded-lg transition-all ${viewMode === 'TEAM_DAY' ? 'bg-white shadow-sm text-indigo-600' : 'text-stone-400 hover:text-stone-600'}`} title="Team Day View: Side-by-side comparison of all staff for today"><Columns size={18} /></button>
                    </div>

                    {/* Filters */}
                    <div className="flex space-x-2">
                        <div className="relative" title="Filter by Staff Role">
                            <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value as any)} className="pl-9 pr-4 py-2.5 bg-white border border-stone-200 rounded-xl text-sm font-bold text-stone-600 appearance-none focus:ring-2 focus:ring-indigo-100 outline-none w-32 cursor-pointer hover:border-stone-300 transition-colors">
                                <option value="ALL">All Roles</option>
                                <option value="RBT">RBT</option>
                                <option value="BCBA">BCBA</option>
                            </select>
                            <Users size={16} className="absolute left-3 top-3 text-stone-400" />
                        </div>

                        <div className="relative" title="Filter by Specific Staff Member">
                            <select value={selectedStaffId} onChange={(e) => setSelectedStaffId(e.target.value)} className="pl-9 pr-4 py-2.5 bg-white border border-stone-200 rounded-xl text-sm font-bold text-stone-600 appearance-none focus:ring-2 focus:ring-indigo-100 outline-none w-40 cursor-pointer hover:border-stone-300 transition-colors">
                                <option value="ALL">All Staff</option>
                                {filteredStaffList.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                            </select>
                            <Filter size={16} className="absolute left-3 top-3 text-stone-400" />
                        </div>
                    </div>

                    <button onClick={() => setAvailabilityModalOpen(true)} className="p-2.5 bg-white border border-stone-200 text-stone-500 rounded-xl hover:bg-stone-50 hover:text-amber-600 transition-colors" title="Block Unavailable Time (PTO, Lunch, Admin)"><AlertOctagon size={18} /></button>
                    <button onClick={() => setShowWaitlist(!showWaitlist)} className={`p-2.5 border rounded-xl transition-colors ${showWaitlist ? 'bg-indigo-50 border-indigo-200 text-indigo-600' : 'bg-white border-stone-200 text-stone-500 hover:bg-stone-50'}`} title="Toggle Waitlist Sidebar"><List size={18} /></button>

                    {viewMode === 'TIMELINE' && (
                        <button onClick={() => setOptimizerModalOpen(true)} className="flex items-center bg-indigo-50 text-indigo-700 px-4 py-2.5 rounded-xl font-bold hover:bg-indigo-100 transition-colors" title="AI-Powered Route Optimization to minimize travel time">
                            <Sparkles size={18} className="mr-2" /> Optimize
                        </button>
                    )}
                    <button onClick={() => { setSessionToEdit(null); setPrefillData(null); setIsAddModalOpen(true); }} className="flex items-center bg-stone-900 text-white px-4 py-2.5 rounded-xl font-bold hover:bg-stone-800 transition-colors shadow-lg shadow-stone-200" title="Schedule a new session">
                        <Plus size={18} className="mr-2" /> Add Session
                    </button>
                </div>
            </header>
        </div>

        {/* View Container */}
        <div className={`flex-1 relative transition-all duration-300 ${clipboard ? 'z-30 scale-[1.01]' : 'z-0'}`}>
            {viewMode === 'TIMELINE' ? (
                <div className="space-y-6 relative pl-8 border-l-2 border-stone-200 min-h-[400px]">
                    {sortedSessions.map((session: Session) => {
                    const wallTime = toWallTime(session.startTime, displayTimezone);
                    const cardStyle = session.status === SessionStatus.CANCELLED ? 'bg-stone-100 text-stone-400 border-stone-200 opacity-60' : getBurnoutColor(session.burnoutRiskScore);
                    const isCompleted = session.status === SessionStatus.COMPLETED;
                    const staffMember = staffList.find(s => s.id === session.staffId);
                    const isGroup = !!session.groupId;
                    const isSupervision = !!session.supervisionAnchorId || session.serviceCode === '97155';

                    return (
                        <div key={session.id} className="relative group">
                        <div className={`absolute -left-[41px] top-6 w-5 h-5 rounded-full border-4 z-10 transition-colors ${session.status === SessionStatus.CANCELLED ? 'bg-stone-200 border-stone-300' : isCompleted ? 'bg-emerald-500 border-emerald-200' : 'bg-white border-stone-300 group-hover:border-indigo-500'}`}></div>
                        
                        <div className={`p-5 rounded-xl border-l-4 shadow-sm transition-all hover:-translate-y-1 hover:shadow-md ${cardStyle} ${isGroup ? 'border-r-4 border-r-indigo-300' : ''} ${isSupervision ? 'border-2 border-amber-300 bg-amber-50' : ''}`}>
                            <div className="flex justify-between items-start">
                            <div>
                                <h3 className={`font-bold text-lg ${session.status === SessionStatus.CANCELLED && 'line-through'} flex items-center`}>
                                    {getDisplayName(session.clientName)}
                                    {isPrivacyMode && <EyeOff size={14} className="ml-2 text-stone-400"/>}
                                    {isGroup && <span className="ml-2 text-[10px] bg-indigo-100 text-indigo-700 px-1.5 py-0.5 rounded uppercase font-bold flex items-center"><Users size={12} className="mr-1"/> Group</span>}
                                    {isSupervision && <span className="ml-2 text-[10px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded uppercase font-bold">Supervision</span>}
                                </h3>
                                <div className="flex items-center text-sm mt-1 opacity-80">
                                <Clock size={14} className="mr-1" />
                                <span>{wallTime.displayTime} ({session.durationMinutes} min)</span>
                                <span className="mx-2">•</span>
                                <span>{staffMember?.name || 'Unknown Staff'}</span>
                                {session.status === SessionStatus.CANCELLED && <span className="ml-2 font-bold text-stone-500 uppercase text-xs">Cancelled ({session.cancellationReason || 'N/A'})</span>}
                                {isCompleted && <span className="ml-2 font-bold text-emerald-600 uppercase text-xs">Completed</span>}
                                {session.seriesId && <span className="ml-2 px-1.5 py-0.5 rounded bg-stone-200 text-stone-600 text-[10px] font-bold">RECURRING</span>}
                                </div>
                            </div>
                            
                            {session.status !== SessionStatus.CANCELLED && !isCompleted && (
                                <div className="flex space-x-2 relative">
                                    <button onClick={() => handleCopySession(session)} className="bg-white border border-stone-200 text-stone-500 p-2 rounded-lg hover:text-indigo-600 transition-colors shadow-sm" title="Copy to Clipboard"><Copy size={16} /></button>
                                    <button onClick={() => handleReschedule(session)} className="bg-white border border-stone-200 text-stone-500 p-2 rounded-lg hover:text-indigo-600 transition-colors shadow-sm" title="Edit Session"><Edit2 size={16} /></button>
                                    <button onClick={() => onStartSession(session.id)} className="bg-indigo-600 text-white p-2 rounded-lg hover:bg-indigo-700 transition-colors shadow-sm" title="Launch Session"><Play size={16} fill="currentColor" /></button>
                                    
                                    {/* Quick Actions Menu */}
                                    <div className="relative">
                                        <button 
                                            onClick={(e) => { e.stopPropagation(); setActiveMenuId(activeMenuId === session.id ? null : session.id); }}
                                            className="text-stone-400 hover:text-stone-700 transition-colors p-2"
                                            title="More Options"
                                        >
                                            <MoreHorizontal size={20} />
                                        </button>
                                        {activeMenuId === session.id && (
                                            <div className="absolute right-0 top-full mt-1 bg-white border border-stone-200 shadow-xl rounded-xl w-40 z-20 py-1 overflow-hidden animate-in fade-in zoom-in-95">
                                                {!isSupervision && !isGroup && (
                                                    <button onClick={() => { setActiveMenuId(null); handleSuperviseSession(session); }} className="w-full text-left px-4 py-2 text-xs font-bold text-amber-700 hover:bg-amber-50 flex items-center">
                                                        <Users size={12} className="mr-2"/> Add Supervision
                                                    </button>
                                                )}
                                                <button onClick={() => quickStatusUpdate(session, CancellationReason.CLIENT_NO_SHOW)} className="w-full text-left px-4 py-2 text-xs font-bold text-stone-600 hover:bg-stone-50 flex items-center"><UserX size={12} className="mr-2 text-amber-500"/>Client No-Show</button>
                                                <button onClick={() => quickStatusUpdate(session, CancellationReason.CLIENT_SICK)} className="w-full text-left px-4 py-2 text-xs font-bold text-stone-600 hover:bg-stone-50 flex items-center"><XCircle size={12} className="mr-2 text-red-500"/>Late Cancel</button>
                                                <div className="h-px bg-stone-100 my-1"></div>
                                                <button onClick={() => initCancelSession(session)} className="w-full text-left px-4 py-2 text-xs font-bold text-stone-600 hover:bg-stone-50">Full Options...</button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}
                            </div>

                            <div className="mt-4 flex items-center space-x-6 text-sm opacity-90">
                            <div className="flex items-center"><MapPin size={16} className="mr-2" /><span>Home Visit</span></div>
                            <div className="flex items-center"><span className="font-semibold mr-1">Drive:</span><span>{session.travelMinutes} min</span></div>
                            </div>
                        </div>
                        </div>
                    );
                    })}
                </div>
            ) : viewMode === 'WEEK' ? (
                <WeekView 
                    currentDate={currentDate}
                    sessions={sessions}
                    unavailability={unavailability}
                    staffList={filteredStaffList}
                    selectedStaffId={selectedStaffId === 'ALL' ? staffList[0]?.id : selectedStaffId}
                    onSessionClick={handleReschedule}
                    onEmptySlotClick={handleEmptySlotClick}
                    onCopy={handleCopySession}
                    onSuperviseSession={handleSuperviseSession}
                    clipboardSession={clipboard}
                    timezone={displayTimezone}
                />
            ) : (
                <TeamDayView 
                    currentDate={currentDate}
                    sessions={sessions}
                    unavailability={unavailability}
                    staffList={filteredStaffList}
                    onSessionClick={handleReschedule}
                    onEmptySlotClick={handleEmptySlotClick}
                    onDeleteUnavailability={handleDeleteUnavailability}
                    onCopy={handleCopySession}
                    clipboardSession={clipboard}
                    timezone={displayTimezone}
                />
            )}
        </div>
      </div>

      {showWaitlist && (
          <div className={`w-80 bg-white border-l border-stone-200 flex flex-col animate-in slide-in-from-right duration-200 transition-opacity ${clipboard ? 'opacity-25 pointer-events-none' : ''}`}>
              {/* Waitlist Content (Unchanged) */}
              <div className="p-4 border-b border-stone-100 bg-stone-50 flex justify-between items-center">
                  <h3 className="font-bold text-stone-800 flex items-center"><List size={18} className="mr-2 text-indigo-500" /> Waitlist</h3>
                  <span className="bg-indigo-100 text-indigo-700 text-xs font-bold px-2 py-0.5 rounded-full">{waitlist.length}</span>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {waitlist.length === 0 ? (
                      <div className="text-center text-stone-400 py-8 text-sm italic">Waitlist empty</div>
                  ) : (
                      waitlist.map(req => (
                        <div key={req.id} className="p-3 bg-stone-50 rounded-xl border border-stone-100 hover:bg-white hover:shadow-md hover:border-indigo-200 transition-all cursor-pointer group" onClick={() => handleWaitlistAssign(req)}>
                            <div className="flex justify-between items-start mb-2">
                                <h4 className="font-bold text-stone-800 text-sm">{req.clientName}</h4>
                                <span className="text-[10px] font-bold text-stone-400 uppercase">{req.serviceCode}</span>
                            </div>
                            <p className="text-xs text-stone-500 mb-2">{req.notes}</p>
                            <div className="flex flex-wrap gap-1">
                                {req.preferredDays.map(day => <span key={day} className="px-1.5 py-0.5 bg-white border border-stone-200 rounded text-[10px] text-stone-600 font-bold">{day}</span>)}
                                <span className="px-1.5 py-0.5 bg-indigo-50 text-indigo-700 rounded text-[10px] font-bold">{req.preferredTime}</span>
                            </div>
                            <div className="mt-3 pt-2 border-t border-stone-200 hidden group-hover:flex text-xs font-bold text-indigo-600 items-center justify-center"><UserPlus size={12} className="mr-1" /> Quick Schedule</div>
                        </div>
                      ))
                  )}
              </div>
          </div>
      )}

      {/* Floating Clipboard Action Bar */}
      {clipboard && (
          <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 z-[60] flex items-center bg-stone-900 text-white px-4 py-3 rounded-2xl shadow-2xl animate-in slide-in-from-bottom-4 zoom-in-95 border border-stone-700">
              <div className="p-2 bg-indigo-600 rounded-xl mr-3 shadow-sm">
                  <Clipboard size={20} className="text-white" />
              </div>
              <div className="mr-6">
                  <p className="text-xs text-stone-400 uppercase font-bold tracking-wide mb-0.5">Paste Mode Active</p>
                  <p className="text-sm font-bold">Select a time slot to copy {clipboard.clientName}</p>
              </div>
              <div className="h-8 w-px bg-stone-700 mr-4"></div>
              <button 
                  onClick={() => setClipboard(null)}
                  className="flex items-center px-3 py-1.5 bg-stone-800 hover:bg-stone-700 rounded-lg text-xs font-bold transition-colors"
              >
                  <X size={14} className="mr-1.5" /> Cancel (Esc)
              </button>
          </div>
      )}

      <AddSessionModal 
        isOpen={isAddModalOpen} 
        onClose={() => setIsAddModalOpen(false)} 
        onSave={handleSaveSession}
        onDelete={handleDelete}
        clients={clients}
        staffList={staffList}
        existingSessions={sessions}
        existingUnavailability={unavailability}
        authorizations={authorizations}
        initialData={sessionToEdit}
        prefillData={prefillData}
        programs={programs}
        offices={offices} 
      />

      <AvailabilityModal 
        isOpen={availabilityModalOpen}
        onClose={() => setAvailabilityModalOpen(false)}
        staffList={staffList}
        onSave={handleBlockTimeSave}
      />

      {sessionToCancel && (
          <CoverageModal 
            isOpen={coverageModalOpen}
            onClose={() => setCoverageModalOpen(false)}
            clientName={sessionToCancel.clientName}
            recommendations={MOCK_COVERAGE_RECOMMENDATIONS}
            onSelect={handleCoverageSelect}
          />
      )}

      <RouteOptimizerModal 
        isOpen={optimizerModalOpen}
        onClose={() => setOptimizerModalOpen(false)}
        sessions={filteredSessions}
        onApplyOptimization={handleOptimizationApply}
      />
    </div>
  );
};

export default Schedule;
