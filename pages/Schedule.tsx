
import React, { useState, useEffect } from 'react';
import { MapPin, Clock, AlertTriangle, Plus, XCircle, Play, Sparkles, ChevronLeft, ChevronRight, Edit2, Filter, LayoutList, Calendar as CalendarIcon, AlertOctagon, List, UserPlus, MoreHorizontal, X, UserX, Columns, Copy, Clipboard, Check, PieChart, Users, EyeOff, MousePointer2, Globe } from 'lucide-react';
import { Session, SessionStatus, Authorization, Client, Staff, CancellationReason, Unavailability, WaitlistRequest, Program, Office } from '../types';
import { MOCK_COVERAGE_RECOMMENDATIONS, MOCK_OFFICES } from '../mockData';
import { AddSessionModal } from '../components/AddSessionModal';
import CoverageModal from '../components/CoverageModal';
import RouteOptimizerModal from '../components/RouteOptimizerModal';
import WeekView from '../components/WeekView';
import AvailabilityModal from '../components/AvailabilityModal';
import TeamDayView from '../components/TeamDayView';
import { SYSTEM_TIMEZONE, toWallTime } from '../services/dateUtils';

import { autoScheduleWaitlist } from '../services/geminiService';

// --- Custom Modals ---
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

const CustomPrompt = ({ isOpen, message, defaultValue, onSubmit, onCancel }: { isOpen: boolean, message: string, defaultValue: string, onSubmit: (val: string) => void, onCancel: () => void }) => {
    const [val, setVal] = useState(defaultValue);
    
    // Reset value when modal opens
    useEffect(() => {
        if (isOpen) setVal(defaultValue);
    }, [isOpen, defaultValue]);

    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 bg-stone-900/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden animate-in fade-in zoom-in-95 p-6 text-center">
                <p className="text-stone-800 font-medium mb-4 whitespace-pre-wrap">{message}</p>
                <input 
                    type="text" 
                    value={val} 
                    onChange={e => setVal(e.target.value)} 
                    className="w-full px-3 py-2 border border-stone-200 rounded-xl mb-6 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    autoFocus
                />
                <div className="flex space-x-3">
                    <button onClick={onCancel} className="flex-1 py-2 bg-stone-100 text-stone-700 rounded-xl font-bold hover:bg-stone-200">Cancel</button>
                    <button onClick={() => onSubmit(val)} className="flex-1 py-2 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700">Submit</button>
                </div>
            </div>
        </div>
    );
};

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
  // New props for quick fixes
  onUpdateStaff?: (staff: Staff) => void;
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
    programs,
    onUpdateStaff
}) => {
  const [currentDate, setCurrentDate] = useState(new Date());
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
  
  // Bulk Actions State
  const [selectedSessionIds, setSelectedSessionIds] = useState<Set<string>>(new Set());
  const [isBulkReassignOpen, setIsBulkReassignOpen] = useState(false);
  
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
      // Use wall time conversion for accurate day filtering in local/system timezone
      const wallTime = toWallTime(s.startTime, SYSTEM_TIMEZONE);
      
      // Convert currentDate state to comparable YYYY-MM-DD string in local time
      const cYear = currentDate.getFullYear();
      const cMonth = String(currentDate.getMonth() + 1).padStart(2, '0');
      const cDay = String(currentDate.getDate()).padStart(2, '0');
      const currentDateStr = `${cYear}-${cMonth}-${cDay}`;
      
      const isSameDay = wallTime.date === currentDateStr;
      
      const isStaffMatch = selectedStaffId === 'ALL' || s.staffId === selectedStaffId;
      const isRoleMatch = roleFilter === 'ALL' || staffList.find(staff => staff.id === s.staffId)?.role === roleFilter;
      
      return isSameDay && isStaffMatch && isRoleMatch;
  });

  const sortedSessions = [...filteredSessions].sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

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
    showPrompt("Enter cancellation reason code (CLIENT_SICK, PROVIDER_SICK, WEATHER, OTHER):", "CLIENT_SICK", (reason) => {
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
        setPromptConfig(null);
    });
  };

  const quickStatusUpdate = (session: Session, reason: CancellationReason) => {
      setSessions(prev => prev.map(s => s.id === session.id ? { ...s, status: SessionStatus.CANCELLED, cancellationReason: reason } : s));
      setActiveMenuId(null);
  };

  const handleCoverageSelect = (staffId: string) => {
    if (sessionToCancel) {
        const newStaff = staffList.find(s => s.id === staffId);
        if (newStaff) {
             showAlert(`Reassigned to ${newStaff.name}`);
             setSessions(prev => prev.map(s => s.id === sessionToCancel.id ? { ...s, staffId, status: SessionStatus.SCHEDULED, burnoutRiskScore: 10 } : s));
        }
    }
    setCoverageModalOpen(false);
    setSessionToCancel(null);
  };

  const handleOptimizationApply = (optimized: Session[]) => {
      // Validate optimized sessions
      let hasConflicts = false;
      for (let i = 0; i < optimized.length; i++) {
          const opt = optimized[i];
          const pStart = new Date(opt.startTime);
          const pEnd = new Date(pStart.getTime() + opt.durationMinutes * 60000);
          
          // Check against other optimized sessions
          for (let j = i + 1; j < optimized.length; j++) {
              const other = optimized[j];
              if (opt.staffId === other.staffId || opt.clientId === other.clientId) {
                  const oStart = new Date(other.startTime);
                  const oEnd = new Date(oStart.getTime() + other.durationMinutes * 60000);
                  if (pStart < oEnd && pEnd > oStart) {
                      hasConflicts = true;
                      break;
                  }
              }
          }
          if (hasConflicts) break;
          
          // Check against non-optimized sessions
          const hasExternalConflict = sessions.some(existing => {
              if (existing.status === SessionStatus.CANCELLED) return false;
              if (optimized.some(o => o.id === existing.id)) return false; // Skip if it's one of the optimized ones
              if (existing.staffId !== opt.staffId && existing.clientId !== opt.clientId) return false;
              
              const eStart = new Date(existing.startTime);
              const eEnd = new Date(eStart.getTime() + existing.durationMinutes * 60000);
              return pStart < eEnd && pEnd > eStart;
          });
          
          if (hasExternalConflict) {
              hasConflicts = true;
              break;
          }
      }

      if (hasConflicts) {
          showAlert("Optimization failed: The AI suggested a schedule with conflicts. Please try again or adjust manually.");
          return;
      }

      showAlert("Optimization Applied! Schedule updated to minimize travel.");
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

  const [isAutoScheduling, setIsAutoScheduling] = useState(false);
  
  // Custom Modals State
  const [alertMessage, setAlertMessage] = useState<string | null>(null);
  const [confirmConfig, setConfirmConfig] = useState<{ message: string, onConfirm: () => void } | null>(null);
  const [promptConfig, setPromptConfig] = useState<{ message: string, defaultValue: string, onSubmit: (val: string) => void } | null>(null);

  const showAlert = (msg: string) => setAlertMessage(msg);
  const showConfirm = (msg: string, onConfirm: () => void) => setConfirmConfig({ message: msg, onConfirm });
  const showPrompt = (msg: string, defaultValue: string, onSubmit: (val: string) => void) => setPromptConfig({ message: msg, defaultValue, onSubmit });

  const handleAutoScheduleWaitlist = async () => {
      setIsAutoScheduling(true);
      const result = await autoScheduleWaitlist(waitlist, staffList, sessions, currentDate);
      setIsAutoScheduling(false);
      
      if (result && result.scheduledSessions && result.scheduledSessions.length > 0) {
          const validSessions: Session[] = [];
          const conflicts: any[] = [];
          
          result.scheduledSessions.forEach((s: any) => {
              const pStart = new Date(s.startTime);
              const pEnd = new Date(pStart.getTime() + s.durationMinutes * 60000);
              
              // Check for conflicts with existing sessions
              const hasConflict = sessions.some(existing => {
                  if (existing.status === SessionStatus.CANCELLED) return false;
                  if (existing.staffId !== s.staffId && existing.clientId !== s.clientId) return false;
                  
                  const eStart = new Date(existing.startTime);
                  const eEnd = new Date(eStart.getTime() + existing.durationMinutes * 60000);
                  return pStart < eEnd && pEnd > eStart;
              });
              
              if (hasConflict) {
                  conflicts.push(s);
              } else {
                  validSessions.push({
                      id: `auto-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                      clientId: s.clientId,
                      clientName: s.clientName,
                      staffId: s.staffId,
                      startTime: s.startTime,
                      durationMinutes: s.durationMinutes,
                      status: SessionStatus.SCHEDULED,
                      burnoutRiskScore: 10,
                      travelMinutes: 15,
                      notes: "Auto-scheduled from waitlist",
                      targets: [],
                      behaviorLogs: [],
                      behaviors: []
                  });
              }
          });
          
          if (validSessions.length > 0) {
              setSessions(prev => [...prev, ...validSessions]);
              
              // Remove from waitlist
              const scheduledWaitlistIds = new Set(result.scheduledSessions.filter((s:any) => !conflicts.includes(s)).map((s: any) => s.waitlistId));
              if (onWaitlistPromote) {
                  scheduledWaitlistIds.forEach(id => onWaitlistPromote(id));
              }
              
              let msg = `Auto-scheduled ${validSessions.length} waitlist requests successfully!`;
              if (conflicts.length > 0) {
                  msg += `\n\nSkipped ${conflicts.length} requests due to conflicts.`;
              }
              msg += `\n\nReasoning:\n${result.reasoningTrace}`;
              showAlert(msg);
          } else {
              showAlert(`AI suggested ${result.scheduledSessions.length} sessions, but all had conflicts with existing schedule.\n\nReasoning:\n${result.reasoningTrace}`);
          }
      } else {
          showAlert("Could not auto-schedule any waitlist requests. Please check API key or try again.");
      }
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

      {/* Bulk Reassign Modal */}
      {isBulkReassignOpen && (
          <div className="fixed inset-0 bg-stone-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95">
                  <div className="p-6 border-b border-stone-100 flex justify-between items-center">
                      <h2 className="text-xl font-bold text-stone-900">Reassign {selectedSessionIds.size} Sessions</h2>
                      <button onClick={() => setIsBulkReassignOpen(false)} className="text-stone-400 hover:text-stone-600"><X size={20}/></button>
                  </div>
                  <div className="p-6 space-y-4">
                      <p className="text-sm text-stone-600">Select a staff member to reassign all selected sessions to.</p>
                      <div className="space-y-2 max-h-60 overflow-y-auto">
                          {staffList.map(staff => {
                              // Check for conflicts
                              let conflictCount = 0;
                              const selectedSessions = sessions.filter(s => selectedSessionIds.has(s.id));
                              const staffSessions = sessions.filter(s => s.staffId === staff.id && s.status !== SessionStatus.CANCELLED && !selectedSessionIds.has(s.id));
                              
                              for (const sel of selectedSessions) {
                                  const pStart = new Date(sel.startTime);
                                  const pEnd = new Date(pStart.getTime() + sel.durationMinutes * 60000);
                                  for (const s of staffSessions) {
                                      const sStart = new Date(s.startTime);
                                      const sEnd = new Date(sStart.getTime() + s.durationMinutes * 60000);
                                      if (pStart < sEnd && pEnd > sStart) {
                                          conflictCount++;
                                          break;
                                      }
                                  }
                              }

                              return (
                                  <button 
                                      key={staff.id}
                                      onClick={() => {
                                          const doReassign = () => {
                                              setSessions(prev => prev.map(s => selectedSessionIds.has(s.id) ? { ...s, staffId: staff.id, status: SessionStatus.SCHEDULED } : s));
                                              setSelectedSessionIds(new Set());
                                              setIsBulkReassignOpen(false);
                                              showAlert(`Successfully reassigned ${selectedSessionIds.size} sessions to ${staff.name}.`);
                                          };
                                          
                                          if (conflictCount > 0) {
                                              showConfirm(`Warning: ${staff.name} has ${conflictCount} scheduling conflicts. Proceed anyway?`, doReassign);
                                          } else {
                                              doReassign();
                                          }
                                      }}
                                      className={`w-full text-left px-4 py-3 rounded-xl border transition-colors flex items-center justify-between ${conflictCount > 0 ? 'border-red-200 hover:border-red-300 hover:bg-red-50' : 'border-stone-200 hover:border-indigo-300 hover:bg-indigo-50'}`}
                                  >
                                      <div>
                                          <span className="font-bold text-stone-800">{staff.name}</span>
                                          {conflictCount > 0 && <span className="ml-2 text-xs font-bold text-red-600">({conflictCount} conflicts)</span>}
                                      </div>
                                      <span className="text-xs font-bold text-stone-500 bg-stone-100 px-2 py-1 rounded">{staff.role}</span>
                                  </button>
                              );
                          })}
                      </div>
                  </div>
              </div>
          </div>
      )}

      <div className="flex-1 p-6 overflow-y-auto flex flex-col h-full relative" onClick={() => setActiveMenuId(null)}>
        {/* Controls */}
        <div className={`transition-opacity duration-300 flex-shrink-0 ${clipboard ? 'opacity-25 pointer-events-none filter blur-[1px]' : 'opacity-100'}`}>
            <header className="mb-6 space-y-6">
                {/* Row 1: Title & Main Action */}
                <div className="flex justify-between items-center">
                    <h1 className="text-3xl font-bold text-stone-900">Schedule Prism</h1>
                    <div className="flex space-x-3">
                        {selectedSessionIds.size > 0 && (
                            <div className="flex items-center space-x-2 bg-indigo-50 border border-indigo-200 rounded-xl px-3 py-1.5 animate-in fade-in slide-in-from-right-4">
                                <span className="text-sm font-bold text-indigo-700">{selectedSessionIds.size} selected</span>
                                <div className="w-px h-4 bg-indigo-200 mx-1"></div>
                                <button 
                                    onClick={() => {
                                        showConfirm(`Cancel ${selectedSessionIds.size} sessions?`, () => {
                                            setSessions(prev => prev.map(s => selectedSessionIds.has(s.id) ? { ...s, status: SessionStatus.CANCELLED, cancellationReason: CancellationReason.OTHER } : s));
                                            setSelectedSessionIds(new Set());
                                        });
                                    }}
                                    className="text-xs font-bold text-red-600 hover:text-red-800 px-2 py-1 rounded hover:bg-red-50 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button 
                                    onClick={() => setIsBulkReassignOpen(true)}
                                    className="text-xs font-bold text-indigo-600 hover:text-indigo-800 px-2 py-1 rounded hover:bg-indigo-100 transition-colors"
                                >
                                    Reassign
                                </button>
                                <button 
                                    onClick={() => {
                                        const selectedSessions = sessions.filter(s => selectedSessionIds.has(s.id));
                                        setOptimizerModalOpen(true);
                                    }}
                                    className="text-xs font-bold text-emerald-600 hover:text-emerald-800 px-2 py-1 rounded hover:bg-emerald-50 transition-colors flex items-center"
                                >
                                    <Sparkles size={12} className="mr-1" /> Smart Schedule
                                </button>
                                <button onClick={() => setSelectedSessionIds(new Set())} className="text-stone-400 hover:text-stone-600 ml-1"><X size={14}/></button>
                            </div>
                        )}
                        <button 
                            onClick={() => { setSessionToEdit(null); setPrefillData(null); setIsAddModalOpen(true); }} 
                            className="flex items-center bg-stone-900 text-white px-5 py-2.5 rounded-xl font-bold hover:bg-stone-800 transition-colors shadow-lg shadow-stone-200" 
                            title="Schedule a new session"
                        >
                            <Plus size={18} className="mr-2" /> Add Session
                        </button>
                    </div>
                </div>

                {/* Row 2: Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-4 p-1">
                    
                    {/* Left: Date Nav */}
                    <div className="flex items-center space-x-3">
                        <div className="flex items-center bg-white border border-stone-200 rounded-xl p-1 shadow-sm">
                            <button onClick={() => handleDateChange(-1)} className="p-2 hover:bg-stone-100 rounded-lg transition-all text-stone-500" title="Previous Day"><ChevronLeft size={20} /></button>
                            <span className="px-4 font-bold text-stone-800 text-sm w-36 text-center">
                                {currentDate.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
                            </span>
                            <button onClick={() => handleDateChange(1)} className="p-2 hover:bg-stone-100 rounded-lg transition-all text-stone-500" title="Next Day"><ChevronRight size={20} /></button>
                        </div>
                        <button onClick={() => setCurrentDate(new Date())} className="px-3 py-2 bg-white border border-stone-200 text-stone-600 rounded-xl text-xs font-bold hover:bg-stone-50 shadow-sm" title="Jump to Today">Today</button>
                    </div>

                    {/* Center: View Modes */}
                    <div className="flex items-center bg-stone-100 p-1.5 rounded-xl">
                        <button onClick={() => setViewMode('TIMELINE')} className={`flex items-center px-3 py-1.5 rounded-lg text-sm font-bold transition-all ${viewMode === 'TIMELINE' ? 'bg-white shadow text-indigo-600' : 'text-stone-500 hover:text-stone-700'}`} title="Timeline View">
                            <LayoutList size={16} className="mr-2" /> Timeline
                        </button>
                        <button onClick={() => setViewMode('WEEK')} className={`flex items-center px-3 py-1.5 rounded-lg text-sm font-bold transition-all ${viewMode === 'WEEK' ? 'bg-white shadow text-indigo-600' : 'text-stone-500 hover:text-stone-700'}`} title="Week View">
                            <CalendarIcon size={16} className="mr-2" /> Week
                        </button>
                        <button onClick={() => setViewMode('TEAM_DAY')} className={`flex items-center px-3 py-1.5 rounded-lg text-sm font-bold transition-all ${viewMode === 'TEAM_DAY' ? 'bg-white shadow text-indigo-600' : 'text-stone-500 hover:text-stone-700'}`} title="Team View">
                            <Columns size={16} className="mr-2" /> Team
                        </button>
                    </div>

                    {/* Right: Filters & Tools */}
                    <div className="flex items-center space-x-3">
                        
                        {/* Filters Group */}
                        <div className="flex items-center space-x-2 bg-white border border-stone-200 rounded-xl p-1 shadow-sm">
                            <div className="relative" title="Filter by Staff Role">
                                <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value as any)} className="pl-8 pr-3 py-1.5 bg-transparent text-xs font-bold text-stone-600 appearance-none outline-none cursor-pointer w-28 hover:text-stone-900">
                                    <option value="ALL">All Roles</option>
                                    <option value="RBT">RBT Only</option>
                                    <option value="BCBA">BCBA Only</option>
                                </select>
                                <Users size={14} className="absolute left-2.5 top-2 text-stone-400 pointer-events-none" />
                            </div>
                            <div className="w-px h-4 bg-stone-200"></div>
                            <div className="relative" title="Filter by Specific Staff Member">
                                <select value={selectedStaffId} onChange={(e) => setSelectedStaffId(e.target.value)} className="pl-8 pr-3 py-1.5 bg-transparent text-xs font-bold text-stone-600 appearance-none outline-none cursor-pointer w-32 hover:text-stone-900">
                                    <option value="ALL">All Staff</option>
                                    {filteredStaffList.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                                </select>
                                <Filter size={14} className="absolute left-2.5 top-2 text-stone-400 pointer-events-none" />
                            </div>
                        </div>

                        {/* Tools Group */}
                        <div className="flex items-center space-x-2">
                            <button onClick={() => setAvailabilityModalOpen(true)} className="p-2.5 bg-white border border-stone-200 text-stone-500 rounded-xl hover:bg-stone-50 hover:text-amber-600 transition-colors shadow-sm" title="Block Unavailable Time">
                                <AlertOctagon size={18} />
                            </button>
                            <button onClick={() => setShowWaitlist(!showWaitlist)} className={`p-2.5 border rounded-xl transition-colors shadow-sm ${showWaitlist ? 'bg-indigo-50 border-indigo-200 text-indigo-600' : 'bg-white border-stone-200 text-stone-500 hover:bg-stone-50'}`} title="Waitlist">
                                <List size={18} />
                            </button>
                            {viewMode === 'TIMELINE' && (
                                <button onClick={() => setOptimizerModalOpen(true)} className="p-2.5 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-xl hover:bg-indigo-100 transition-colors shadow-sm" title="AI Route Optimization">
                                    <Sparkles size={18} />
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </header>
        </div>

        {/* View Container */}
        <div className={`flex-1 relative transition-all duration-300 ${clipboard ? 'z-30 scale-[1.01]' : 'z-0'}`}>
            {viewMode === 'TIMELINE' ? (
                <div className="space-y-6 relative pl-8 border-l-2 border-stone-200 min-h-[400px]">
                    {sortedSessions.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-12 text-stone-400 border-2 border-dashed border-stone-200 rounded-xl bg-stone-50/50">
                            <CalendarIcon size={32} className="mb-2 opacity-50" />
                            <p className="font-bold text-sm">No sessions scheduled for this day.</p>
                            <p className="text-xs mt-1">Try switching days or adding a session.</p>
                        </div>
                    ) : (
                        sortedSessions.map((session: Session) => {
                        const wallTime = toWallTime(session.startTime, SYSTEM_TIMEZONE);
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
                                <div className="flex items-start">
                                    <input 
                                        type="checkbox" 
                                        checked={selectedSessionIds.has(session.id)}
                                        onChange={(e) => {
                                            const newSet = new Set(selectedSessionIds);
                                            if (e.target.checked) newSet.add(session.id);
                                            else newSet.delete(session.id);
                                            setSelectedSessionIds(newSet);
                                        }}
                                        className="mt-1.5 mr-3 w-4 h-4 text-indigo-600 rounded border-stone-300 focus:ring-indigo-500 cursor-pointer"
                                    />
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
                        })
                    )}
                </div>
            ) : viewMode === 'WEEK' ? (
                <WeekView 
                    currentDate={currentDate}
                    sessions={sessions}
                    unavailability={unavailability}
                    staffList={filteredStaffList}
                    selectedStaffId={selectedStaffId === 'ALL' ? undefined : selectedStaffId}
                    onSessionClick={handleReschedule}
                    onEmptySlotClick={handleEmptySlotClick}
                    onCopy={handleCopySession}
                    onSuperviseSession={handleSuperviseSession}
                    clipboardSession={clipboard}
                    timezone={SYSTEM_TIMEZONE}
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
                    timezone={SYSTEM_TIMEZONE}
                />
            )}
        </div>
      </div>

      {showWaitlist && (
          <div className={`w-80 bg-white border-l border-stone-200 flex flex-col animate-in slide-in-from-right duration-200 transition-opacity ${clipboard ? 'opacity-25 pointer-events-none' : ''}`}>
              <div className="p-4 border-b border-stone-100 bg-stone-50 flex justify-between items-center">
                  <h3 className="font-bold text-stone-800 flex items-center"><List size={18} className="mr-2 text-indigo-500" /> Waitlist</h3>
                  <span className="bg-indigo-100 text-indigo-700 text-xs font-bold px-2 py-0.5 rounded-full">{waitlist.length}</span>
              </div>
              
              {waitlist.length > 0 && (
                  <div className="p-3 border-b border-stone-100 bg-white">
                      <button 
                          onClick={handleAutoScheduleWaitlist}
                          disabled={isAutoScheduling}
                          className="w-full py-2 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-lg text-sm font-bold flex items-center justify-center transition-colors disabled:opacity-50"
                      >
                          {isAutoScheduling ? (
                              <span className="flex items-center"><Sparkles size={16} className="mr-2 animate-pulse" /> Scheduling...</span>
                          ) : (
                              <span className="flex items-center"><Sparkles size={16} className="mr-2" /> Auto-Schedule All</span>
                          )}
                      </button>
                  </div>
              )}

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
        onUpdateStaff={onUpdateStaff}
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
        sessions={selectedSessionIds.size > 0 ? sessions.filter(s => selectedSessionIds.has(s.id)) : filteredSessions}
        onApplyOptimization={handleOptimizationApply}
      />

      <CustomAlert 
          isOpen={alertMessage !== null} 
          message={alertMessage || ''} 
          onClose={() => setAlertMessage(null)} 
      />
      
      <CustomConfirm 
          isOpen={confirmConfig !== null} 
          message={confirmConfig?.message || ''} 
          onConfirm={() => {
              if (confirmConfig) confirmConfig.onConfirm();
              setConfirmConfig(null);
          }} 
          onCancel={() => setConfirmConfig(null)} 
      />

      <CustomPrompt
          isOpen={promptConfig !== null}
          message={promptConfig?.message || ''}
          defaultValue={promptConfig?.defaultValue || ''}
          onSubmit={(val) => {
              if (promptConfig) promptConfig.onSubmit(val);
          }}
          onCancel={() => setPromptConfig(null)}
      />
    </div>
  );
};

export default Schedule;
