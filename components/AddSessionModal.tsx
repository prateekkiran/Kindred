
import React, { useState, useEffect, useMemo } from 'react';
import { X, Clock, AlertTriangle, Battery, BatteryWarning, ShieldCheck, UserCheck, Calendar, Repeat, CheckCircle, Trash2, ArrowRight, SkipForward, AlertOctagon, Briefcase, ChevronRight, ChevronLeft, User, List, Tag, ShieldAlert, Globe } from 'lucide-react';
import { Client, Session, Authorization, Staff, Unavailability, Payer, Program, BehaviorType, Office } from '../types';
import { toUTC, generateRecurringSessions, toWallTime, SYSTEM_TIMEZONE } from '../services/dateUtils';

interface AddSessionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (sessionData: any | any[], scope?: 'SINGLE' | 'SERIES') => void;
  onDelete?: (sessionId: string, scope: 'SINGLE' | 'SERIES') => void;
  clients: Client[];
  existingSessions: Session[];
  existingUnavailability?: Unavailability[];
  authorizations: Authorization[];
  staffList: Staff[];
  initialData?: Session | null;
  prefillData?: Partial<Session> | null;
  payers?: Payer[]; 
  programs?: Program[];
  offices?: Office[]; 
}

type WizardStep = 1 | 2 | 3 | 4;

const SERVICE_CODES = [
    { code: '97151', label: 'Behavior Identification Assessment', allowedRoles: ['BCBA'] },
    { code: '97153', label: 'Adaptive Behavior Treatment', allowedRoles: ['RBT', 'BCBA'] },
    { code: '97155', label: 'Adaptive Behavior Treatment (Protocol Mod)', allowedRoles: ['BCBA'] },
    { code: '97156', label: 'Family Guidance', allowedRoles: ['BCBA'] },
    { code: '97154', label: 'Group Adaptive Behavior Treatment', allowedRoles: ['RBT', 'BCBA'] },
    { code: '97158', label: 'Group Adaptive Behavior (Protocol Mod)', allowedRoles: ['BCBA'] },
];

const MODIFIERS = [
    { code: '95', label: 'Telehealth' },
    { code: 'HM', label: 'Less than Bachelor (RBT)' },
    { code: 'HN', label: 'Bachelor Level' },
    { code: 'HO', label: 'Master Level' },
    { code: 'HP', label: 'Doctoral Level' },
    { code: 'XP', label: 'Separate Practitioner' },
];

const AddSessionModal: React.FC<AddSessionModalProps> = ({ 
  isOpen, 
  onClose, 
  onSave, 
  onDelete,
  clients,
  existingSessions,
  existingUnavailability = [],
  authorizations,
  staffList,
  initialData,
  prefillData,
  payers = [],
  programs = [],
  offices = []
}) => {
  const [currentStep, setCurrentStep] = useState<WizardStep>(1);
  const [conflictMode, setConflictMode] = useState(false);
  
  const [potentialSessions, setPotentialSessions] = useState<Session[]>([]);
  const [conflicts, setConflicts] = useState<{ index: number, session: Session, conflictWith: string }[]>([]);
  const [skippedIndices, setSkippedIndices] = useState<Set<number>>(new Set());

  // Form State
  const [clientId, setClientId] = useState('');
  const [staffId, setStaffId] = useState('');
  const [serviceCode, setServiceCode] = useState('97153');
  const [selectedModifiers, setSelectedModifiers] = useState<string[]>([]);
  const [startDate, setStartDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [duration, setDuration] = useState(60);
  const [fatigueScore, setFatigueScore] = useState(0);
  
  // Recurrence State
  const [recurrence, setRecurrence] = useState<'NONE' | 'DAILY' | 'WEEKLY'>('NONE');
  const [recurrenceEndType, setRecurrenceEndType] = useState<'COUNT' | 'DATE'>('COUNT');
  const [recurrenceCount, setRecurrenceCount] = useState(4);
  const [recurrenceEndDate, setRecurrenceEndDate] = useState('');
  const [selectedDays, setSelectedDays] = useState<number[]>([]); 

  // Edit Scope State
  const [editScope, setEditScope] = useState<'SINGLE' | 'SERIES'>('SINGLE');

  // Compliance State (Computed Real-Time)
  const [authStatus, setAuthStatus] = useState<'OK' | 'WARNING' | 'ERROR'>('OK');
  const [authMessage, setAuthMessage] = useState('');
  const [credStatus, setCredStatus] = useState<'OK' | 'ERROR'>('OK');
  const [credMessage, setCredMessage] = useState('');
  const [conflictStatus, setConflictStatus] = useState<'OK' | 'CONFLICT' | 'BLOCKED'>('OK');
  const [conflictMessage, setConflictMessage] = useState('');
  const [clientConflictStatus, setClientConflictStatus] = useState<'OK' | 'ERROR'>('OK');
  const [clientConflictMessage, setClientConflictMessage] = useState('');
  
  const [payerStatus, setPayerStatus] = useState<'OK' | 'ERROR'>('OK');
  const [payerMessage, setPayerMessage] = useState('');

  // TIMEZONE DETECTION
  const detectedTimezone = useMemo(() => {
      if (!clientId) return SYSTEM_TIMEZONE;
      const client = clients.find(c => c.id === clientId);
      if (client && client.officeIds && client.officeIds.length > 0) {
          const office = offices.find(o => o.id === client.officeIds[0]);
          if (office) return office.timezone;
      }
      return SYSTEM_TIMEZONE;
  }, [clientId, clients, offices]);

  // Filtered Lists
  const filteredClients = clients.filter(c => {
      if (!staffId) return true;
      const selectedStaff = staffList.find(s => s.id === staffId);
      if (!selectedStaff || !selectedStaff.officeUnits) return true; 
      return c.officeIds.some(oid => selectedStaff.officeUnits?.includes(oid));
  });

  const filteredStaff = staffList.filter(s => {
      if (!clientId) return true;
      const selectedClient = clients.find(c => c.id === clientId);
      if (!selectedClient || !selectedClient.officeIds) return true;
      return s.officeUnits?.some(oid => selectedClient.officeIds.includes(oid));
  });

  // Reset/Init form
  useEffect(() => {
    if (isOpen) {
      setCurrentStep(1);
      setConflictMode(false);
      setPotentialSessions([]);
      setConflicts([]);
      setSkippedIndices(new Set());
      setSelectedDays([]);
      setRecurrenceEndType('COUNT');
      
      const nextMonth = new Date();
      nextMonth.setDate(nextMonth.getDate() + 30);
      setRecurrenceEndDate(nextMonth.toISOString().split('T')[0]);

      if (initialData) {
        // EDIT MODE: Convert stored UTC back to Wall Time for the input fields
        // We use the derived timezone to ensure they see "9:00 AM" if it was booked as 9 AM in that zone
        const tz = detectedTimezone; // This might be tricky on load if clientId isn't set yet, but state updates will catch it
        
        // Temporarily, we need the client ID to determine the TZ *before* setting times? 
        // React batching handles this, but for precise initialization:
        const initClient = clients.find(c => c.id === initialData.clientId);
        const initOffice = initClient?.officeIds[0] ? offices.find(o => o.id === initClient.officeIds[0]) : null;
        const initZone = initOffice ? initOffice.timezone : SYSTEM_TIMEZONE;

        const wallTime = toWallTime(initialData.startTime, initZone);
        
        setClientId(initialData.clientId);
        setStaffId(initialData.staffId);
        setStartDate(wallTime.date || '');
        setStartTime(wallTime.time || '');
        setDuration(initialData.durationMinutes);
        setRecurrence('NONE');
        setEditScope('SINGLE'); 
        setServiceCode(initialData.serviceCode || '97153');
        setSelectedModifiers(initialData.modifiers || []);
      } else if (prefillData) {
        setClientId(prefillData.clientId || '');
        setStaffId(prefillData.staffId || '');
        
        // Prefill assumes inputs are already wall time strings if provided
        if (prefillData.startTime && prefillData.startTime.includes('T')) {
             const wallTime = toWallTime(prefillData.startTime, SYSTEM_TIMEZONE);
             setStartDate(wallTime.date || '');
             setStartTime(wallTime.time || '');
        } else {
            // Default next hour
            const now = new Date();
            now.setDate(now.getDate() + 1);
            setStartDate(now.toISOString().split('T')[0]);
            setStartTime('09:00');
        }
        
        setDuration(prefillData.durationMinutes || 60);
        setRecurrence('NONE');
        setServiceCode('97153');
        setSelectedModifiers([]);
      } else {
        setClientId('');
        setStaffId('');
        const now = new Date();
        setStartDate(now.toISOString().split('T')[0]);
        setStartTime('09:00');
        setDuration(60);
        setRecurrence('NONE');
        setServiceCode('97153');
        setSelectedModifiers([]);
      }
    }
  }, [isOpen, initialData, prefillData]);

  // Real-Time Validation
  useEffect(() => {
    // 1. Context Validations (Step 1)
    if (clientId && staffId && serviceCode) {
        // Payer Contract Validation
        const client = clients.find(c => c.id === clientId);
        const payer = payers.find(p => p.name === client?.payerName);
        
        if (payer) {
            const allowedRate = payer.rates.find(r => r.code === serviceCode);
            if (!allowedRate) {
                setPayerStatus('ERROR');
                setPayerMessage(`Code ${serviceCode} not found in ${payer.name} contract.`);
            } else {
                setPayerStatus('OK');
                setPayerMessage(`Covered by ${payer.name}.`);
            }
        } else {
            setPayerStatus('OK');
            setPayerMessage('No payer contract linked.');
        }

        // Auth
        const auth = authorizations.find(a => a.clientId === clientId && a.serviceCode === serviceCode);
        if (!auth) {
            setAuthStatus('WARNING');
            setAuthMessage(`No active authorization found for ${serviceCode}.`);
        } else {
            const remaining = auth.totalHours - auth.usedHours;
            if (remaining <= 0) {
                setAuthStatus('ERROR');
                setAuthMessage('Authorization exhausted.');
            } else if (remaining < 5) {
                setAuthStatus('WARNING');
                setAuthMessage(`Low balance: ${remaining.toFixed(1)}h remaining.`);
            } else {
                setAuthStatus('OK');
                setAuthMessage(`Authorized. ${remaining.toFixed(1)}h available.`);
            }
        }

        // Credentials Logic
        const staff = staffList.find(s => s.id === staffId);
        const serviceDef = SERVICE_CODES.find(s => s.code === serviceCode);
        
        let validCreds = true;
        let credErrorMsg = '';

        if (staff && serviceDef) {
            if (!serviceDef.allowedRoles.includes(staff.role)) {
                validCreds = false;
                credErrorMsg = `Role mismatch: ${staff.role} cannot bill ${serviceCode}.`;
            }
        }

        if (!validCreds) {
            setCredStatus('ERROR');
            setCredMessage(credErrorMsg);
        } else {
            setCredStatus('OK');
            setCredMessage('Credentials valid & active.');
        }
    }

    // 2. Logistics Validations (Step 2) - TIMEZONE AWARE
    if (startDate && startTime && duration && staffId) {
        // Convert proposed time to UTC for comparison
        const proposedStartUTC = toUTC(startDate, startTime, detectedTimezone);
        const proposedEndUTC = new Date(new Date(proposedStartUTC).getTime() + duration * 60000).toISOString();
        
        const pStart = new Date(proposedStartUTC);
        const pEnd = new Date(proposedEndUTC);

        // Staff Conflict
        let staffConflict = false;
        const staffSessions = existingSessions.filter(s => s.staffId === staffId && s.status !== 'CANCELLED' && s.id !== initialData?.id);
        for (const s of staffSessions) {
            const sStart = new Date(s.startTime);
            const sEnd = new Date(sStart.getTime() + s.durationMinutes * 60000);
            if (pStart < sEnd && pEnd > sStart) {
                staffConflict = true;
                break;
            }
        }
        setConflictStatus(staffConflict ? 'CONFLICT' : 'OK');
        setConflictMessage(staffConflict ? 'Staff has an overlapping session.' : 'Staff available.');

        // Workload / Fatigue
        const hour = parseInt(startTime.split(':')[0]); // Local time hour
        let score = 10;
        if (hour >= 17) score += 40;
        if (duration > 90) score += 30;
        setFatigueScore(Math.min(100, score));

        // Client Conflict
        let clientConflict = false;
        const clientSessions = existingSessions.filter(s => s.clientId === clientId && s.status !== 'CANCELLED' && s.id !== initialData?.id);
        for (const s of clientSessions) {
            const sStart = new Date(s.startTime);
            const sEnd = new Date(sStart.getTime() + s.durationMinutes * 60000);
            if (pStart < sEnd && pEnd > sStart) {
                clientConflict = true;
                break;
            }
        }
        setClientConflictStatus(clientConflict ? 'ERROR' : 'OK');
        setClientConflictMessage(clientConflict ? 'Client is double-booked.' : 'Client available.');
    }

  }, [clientId, staffId, serviceCode, duration, startDate, startTime, authorizations, staffList, existingSessions, payers, clients, detectedTimezone]);

  const toggleModifier = (modCode: string) => {
      setSelectedModifiers(prev => prev.includes(modCode) ? prev.filter(c => c !== modCode) : [...prev, modCode]);
  };

  const handleFinalSubmit = () => {
      const generatedSessions = generatePotentialSessions();
      
      // Check for series conflicts
      if (recurrence !== 'NONE') {
          const foundConflicts: any[] = [];
          const staffSessions = existingSessions.filter(s => s.staffId === staffId && s.status !== 'CANCELLED');
          generatedSessions.forEach((sess, idx) => {
              const pStart = new Date(sess.startTime);
              const pEnd = new Date(pStart.getTime() + sess.durationMinutes * 60000);
              const conflict = staffSessions.find(e => {
                  const eStart = new Date(e.startTime);
                  const eEnd = new Date(eStart.getTime() + e.durationMinutes * 60000);
                  return pStart < eEnd && pEnd > eStart;
              });
              if (conflict) foundConflicts.push({ index: idx, session: sess, conflictWith: conflict.clientName });
          });

          if (foundConflicts.length > 0) {
              setPotentialSessions(generatedSessions);
              setConflicts(foundConflicts);
              setSkippedIndices(new Set(foundConflicts.map(c => c.index)));
              setConflictMode(true);
              return;
          }
      }
      finalizeSave(generatedSessions);
  };

  const generatePotentialSessions = () => {
      const client = clients.find(c => c.id === clientId);
      const startDateTimeUTC = toUTC(startDate, startTime, detectedTimezone);
      const sessionsToCreate: Session[] = [];
      const seriesId = initialData?.seriesId || Math.random().toString(36).substr(2, 9);

      // Auto-populate active targets from programs
      const clientPrograms = programs.filter(p => p.clientId === clientId && p.status === 'ACTIVE');
      const activeTargets = clientPrograms.flatMap(p => 
          p.targets.filter(t => t.status === 'IN_PROGRESS' || t.status === 'MAINTENANCE')
      );

      const defaultBehaviors = [
          { id: 'b1', name: 'Maladaptive Behavior', type: BehaviorType.FREQUENCY, description: 'General tracking' }
      ];

      const createSession = (utcIso: string) => ({
        id: Math.random().toString(),
        clientId,
        clientName: client?.name || 'Unknown',
        staffId,
        startTime: utcIso, // Storing in UTC
        durationMinutes: duration,
        burnoutRiskScore: fatigueScore,
        travelMinutes: 15,
        seriesId,
        status: 'SCHEDULED',
        notes: '',
        targets: activeTargets, 
        behaviors: defaultBehaviors, 
        behaviorLogs: [],
        serviceCode,
        modifiers: selectedModifiers
      } as Session);

      if (recurrence === 'NONE') {
          sessionsToCreate.push({ ...createSession(startDateTimeUTC), id: initialData ? initialData.id : Math.random().toString() });
      } else {
          // Use DateUtils to generate UTC strings respecting wall time rules
          const utcTimestamps = generateRecurringSessions(
              `${startDate}T${startTime}`, // Wall Time input
              detectedTimezone,
              recurrenceCount,
              recurrence as 'DAILY' | 'WEEKLY',
              selectedDays
          );

          utcTimestamps.forEach(ts => {
              sessionsToCreate.push(createSession(ts));
          });
      }
      return sessionsToCreate;
  };

  const finalizeSave = (sessions: Session[]) => {
      if (recurrence === 'NONE' || initialData) onSave(sessions[0], editScope);
      else onSave(sessions);
      onClose();
  };

  const toggleDay = (dayIndex: number) => {
      if (selectedDays.includes(dayIndex)) {
          if (selectedDays.length > 1) setSelectedDays(selectedDays.filter(d => d !== dayIndex));
      } else {
          setSelectedDays([...selectedDays, dayIndex].sort());
      }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-stone-100 flex justify-between items-center bg-stone-50">
          <div>
             <h3 className="font-bold text-lg text-stone-800">{conflictMode ? 'Resolve Conflicts' : initialData ? 'Edit Session' : 'Schedule Session'}</h3>
             {!conflictMode && (
                 <p className="text-xs text-stone-500">Step {currentStep} of 4</p>
             )}
          </div>
          <button onClick={onClose} className="text-stone-400 hover:text-stone-600 transition-colors bg-white p-1 rounded-full hover:bg-stone-200">
            <X size={20} />
          </button>
        </div>

        {/* Wizard Progress */}
        {!conflictMode && (
            <div className="flex border-b border-stone-100">
                {[
                    { step: 1, label: 'Context', icon: User },
                    { step: 2, label: 'Logistics', icon: Clock },
                    { step: 3, label: 'Cadence', icon: Repeat },
                    { step: 4, label: 'Review', icon: ShieldCheck }
                ].map((s) => (
                    <div 
                        key={s.step} 
                        className={`flex-1 py-3 flex items-center justify-center text-xs font-bold border-b-2 transition-colors
                            ${currentStep === s.step ? 'border-indigo-600 text-indigo-600 bg-indigo-50/50' : 
                              currentStep > s.step ? 'border-emerald-500 text-emerald-600' : 'border-transparent text-stone-400'}
                        `}
                    >
                        {currentStep > s.step ? <CheckCircle size={14} className="mr-1.5"/> : <s.icon size={14} className="mr-1.5"/>}
                        <span className="hidden sm:inline">{s.label}</span>
                    </div>
                ))}
            </div>
        )}

        <div className="flex-1 overflow-y-auto p-6 bg-warm-gray-10">
            {conflictMode ? (
                // CONFLICT RESOLUTION UI
                <div className="space-y-6">
                    <div className="bg-amber-50 border-l-4 border-amber-500 p-4 rounded-r-xl">
                        <h4 className="text-amber-800 font-bold mb-1 flex items-center"><AlertTriangle size={18} className="mr-2" /> Conflicts Detected</h4>
                        <p className="text-amber-700 text-sm">Review overlapping sessions in the series.</p>
                    </div>
                    <div className="max-h-[300px] overflow-y-auto space-y-2 border border-stone-200 rounded-xl divide-y divide-stone-100 bg-white">
                        {potentialSessions.map((session, idx) => {
                            const conflict = conflicts.find(c => c.index === idx);
                            const isSkipped = skippedIndices.has(idx);
                            const wallTime = toWallTime(session.startTime, detectedTimezone);
                            return (
                                <div key={idx} className={`p-3 flex items-center justify-between ${conflict ? 'bg-red-50/50' : ''}`}>
                                    <div>
                                        <div className="flex items-center">
                                            <span className={`text-sm font-bold ${isSkipped ? 'text-stone-400 line-through' : 'text-stone-800'}`}>
                                                {wallTime.displayDate}
                                            </span>
                                            {conflict && <span className="ml-2 text-[10px] font-bold bg-red-100 text-red-700 px-1.5 py-0.5 rounded">CONFLICT</span>}
                                        </div>
                                        <div className="text-xs text-stone-500 mt-0.5">{conflict ? `Clash: ${conflict.conflictWith}` : 'Available'}</div>
                                    </div>
                                    <button onClick={() => {
                                        const newSet = new Set(skippedIndices);
                                        if (newSet.has(idx)) newSet.delete(idx); else newSet.add(idx);
                                        setSkippedIndices(newSet);
                                    }} className={`flex items-center px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${isSkipped ? 'bg-stone-100 text-stone-500' : 'bg-white text-emerald-600 border-emerald-200'}`}>
                                        {isSkipped ? <><span className="mr-1">Skipped</span> <SkipForward size={12}/></> : <><span className="mr-1">Schedule</span> <CheckCircle size={12}/></>}
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                </div>
            ) : (
                <>
                    {/* STEP 1: CONTEXT */}
                    {currentStep === 1 && (
                        <div className="space-y-6 animate-in slide-in-from-right-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Client</label>
                                    <select 
                                        value={clientId} 
                                        onChange={(e) => setClientId(e.target.value)}
                                        disabled={!!initialData}
                                        className="w-full p-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm font-bold text-stone-800 shadow-sm"
                                    >
                                        <option value="">-- Select Client --</option>
                                        {filteredClients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                    </select>
                                    
                                    {clientId && (
                                        <div className="mt-2 flex items-center text-xs text-indigo-600 bg-indigo-50 px-2 py-1 rounded w-fit border border-indigo-100 animate-in fade-in">
                                            <Globe size={12} className="mr-1" />
                                            Scheduling in: {detectedTimezone}
                                        </div>
                                    )}
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Staff</label>
                                    <select 
                                        value={staffId} 
                                        onChange={(e) => setStaffId(e.target.value)}
                                        className="w-full p-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm font-bold text-stone-800 shadow-sm"
                                    >
                                        <option value="">-- Select Staff --</option>
                                        {filteredStaff.map(s => <option key={s.id} value={s.id}>{s.name} ({s.role})</option>)}
                                    </select>
                                </div>
                            </div>

                            {/* Service Code Selector */}
                            <div>
                                <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Billing Code (CPT)</label>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-40 overflow-y-auto pr-1 custom-scrollbar">
                                    {SERVICE_CODES.map(s => (
                                        <button 
                                            key={s.code}
                                            onClick={() => setServiceCode(s.code)} 
                                            className={`p-3 rounded-xl border-2 text-left transition-all relative ${serviceCode === s.code ? 'border-indigo-600 bg-indigo-50' : 'border-stone-200 bg-white hover:border-indigo-200'}`}
                                        >
                                            <div className="flex justify-between items-center">
                                                <div className={`font-bold text-sm ${serviceCode === s.code ? 'text-indigo-700' : 'text-stone-700'}`}>{s.code}</div>
                                                <div className="flex gap-1">
                                                    {s.allowedRoles.map(r => <span key={r} className="text-[9px] bg-stone-100 px-1 rounded text-stone-500">{r}</span>)}
                                                </div>
                                            </div>
                                            <div className="text-[10px] text-stone-500 mt-1 truncate">{s.label}</div>
                                            {serviceCode === s.code && <CheckCircle size={16} className="absolute top-2 right-2 text-indigo-500" />}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Modifiers */}
                            <div>
                                <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Modifiers</label>
                                <div className="flex flex-wrap gap-2">
                                    {MODIFIERS.map(mod => (
                                        <button 
                                            key={mod.code}
                                            onClick={() => toggleModifier(mod.code)}
                                            className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-all flex items-center ${selectedModifiers.includes(mod.code) ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-stone-600 border-stone-200 hover:border-indigo-300'}`}
                                        >
                                            {mod.code} <span className="opacity-70 font-normal ml-1 hidden sm:inline">- {mod.label}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Live Validations Step 1 */}
                            {(authStatus !== 'OK' || credStatus !== 'OK' || payerStatus !== 'OK') && (
                                <div className="space-y-2 mt-4 animate-in slide-in-from-top-2">
                                    {authStatus !== 'OK' && (
                                        <div className={`p-3 rounded-lg border flex items-center text-xs font-bold ${authStatus === 'ERROR' ? 'bg-red-50 border-red-200 text-red-700' : 'bg-amber-50 border-amber-200 text-amber-700'}`}>
                                            <ShieldAlert size={14} className="mr-2" />
                                            {authMessage}
                                        </div>
                                    )}
                                    {credStatus !== 'OK' && (
                                        <div className="p-3 rounded-lg border bg-red-50 border-red-200 text-red-700 text-xs font-bold flex items-center">
                                            <UserCheck size={14} className="mr-2" />
                                            {credMessage}
                                        </div>
                                    )}
                                    {payerStatus !== 'OK' && (
                                        <div className="p-3 rounded-lg border bg-red-50 border-red-200 text-red-700 text-xs font-bold flex items-center">
                                            <AlertOctagon size={14} className="mr-2" />
                                            {payerMessage}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    )}

                    {/* STEP 2: LOGISTICS */}
                    {currentStep === 2 && (
                        <div className="space-y-6 animate-in slide-in-from-right-4">
                            <div className="bg-blue-50 border border-blue-200 p-3 rounded-lg flex items-start">
                                <Globe size={16} className="text-blue-600 mt-0.5 mr-2 flex-shrink-0" />
                                <div className="text-xs text-blue-800">
                                    <strong>Timezone Aware:</strong> Times entered below are relative to <strong>{detectedTimezone}</strong>.
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Date</label>
                                    <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full p-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-bold text-stone-800 shadow-sm text-sm"/>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Time</label>
                                    <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="w-full p-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-bold text-stone-800 shadow-sm text-sm"/>
                                </div>
                            </div>
                            
                            <div>
                                <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Duration (Mins)</label>
                                <div className="flex gap-2 mb-2">
                                    {[60, 90, 120, 180].map(mins => (
                                        <button key={mins} onClick={() => setDuration(mins)} className={`flex-1 py-2 text-xs font-bold rounded-lg border transition-colors ${duration === mins ? 'bg-stone-800 text-white border-stone-800' : 'bg-white text-stone-500 border-stone-200 hover:bg-stone-50'}`}>
                                            {mins/60} hrs
                                        </button>
                                    ))}
                                </div>
                                <input type="range" min="15" max="300" step="15" value={duration} onChange={(e) => setDuration(Number(e.target.value))} className="w-full accent-indigo-600"/>
                                <div className="text-center text-xs font-bold text-stone-500">{duration} minutes</div>
                            </div>

                            {/* Live Validations Step 2 */}
                            {(conflictStatus !== 'OK' || clientConflictStatus !== 'OK' || fatigueScore > 50) && (
                                <div className="space-y-2 mt-4 animate-in slide-in-from-top-2">
                                    {conflictStatus !== 'OK' && (
                                        <div className="p-3 rounded-lg border bg-red-50 border-red-200 text-red-700 text-xs font-bold flex items-center">
                                            <AlertOctagon size={14} className="mr-2" /> {conflictMessage}
                                        </div>
                                    )}
                                    {clientConflictStatus !== 'OK' && (
                                        <div className="p-3 rounded-lg border bg-red-50 border-red-200 text-red-700 text-xs font-bold flex items-center">
                                            <UserCheck size={14} className="mr-2" /> {clientConflictMessage}
                                        </div>
                                    )}
                                    <div className={`p-3 rounded-lg border flex items-center text-xs font-bold ${fatigueScore > 70 ? 'bg-amber-50 border-amber-200 text-amber-700' : 'bg-stone-50 border-stone-200 text-stone-600'}`}>
                                        <BatteryWarning size={14} className="mr-2" />
                                        Fatigue Risk Score: {fatigueScore}/100
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* STEP 3: CADENCE */}
                    {currentStep === 3 && (
                        <div className="space-y-6 animate-in slide-in-from-right-4">
                            {initialData && (
                                <div className="p-4 bg-indigo-50 border border-indigo-100 rounded-xl mb-4">
                                    <h4 className="text-xs font-bold text-indigo-800 uppercase mb-2">Modification Scope</h4>
                                    <div className="flex space-x-4">
                                        <label className="flex items-center space-x-2 text-sm cursor-pointer">
                                            <input type="radio" checked={editScope === 'SINGLE'} onChange={() => setEditScope('SINGLE')} className="text-indigo-600"/>
                                            <span>Single Session</span>
                                        </label>
                                        <label className="flex items-center space-x-2 text-sm cursor-pointer">
                                            <input type="radio" checked={editScope === 'SERIES'} onChange={() => setEditScope('SERIES')} className="text-indigo-600"/>
                                            <span>Future Series</span>
                                        </label>
                                    </div>
                                </div>
                            )}

                            <div>
                                <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Recurrence Pattern</label>
                                <div className="grid grid-cols-3 gap-3">
                                    {['NONE', 'DAILY', 'WEEKLY'].map(opt => (
                                        <button 
                                            key={opt}
                                            onClick={() => setRecurrence(opt as any)}
                                            className={`py-3 rounded-xl border-2 text-xs font-bold transition-all ${recurrence === opt ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-stone-200 bg-white text-stone-600 hover:border-indigo-200'}`}
                                        >
                                            {opt}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {recurrence !== 'NONE' && (
                                <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 space-y-4">
                                    {recurrence === 'WEEKLY' && (
                                        <div>
                                            <label className="block text-[10px] font-bold text-stone-400 uppercase mb-2">Repeat On</label>
                                            <div className="flex justify-between">
                                                {['S','M','T','W','T','F','S'].map((d, i) => (
                                                    <button key={i} onClick={() => toggleDay(i)} className={`w-8 h-8 rounded-lg text-xs font-bold flex items-center justify-center transition-all ${selectedDays.includes(i) ? 'bg-indigo-600 text-white shadow-md' : 'bg-white border border-stone-200 text-stone-400'}`}>
                                                        {d}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                    <div className="flex items-center space-x-2">
                                        <span className="text-xs font-bold text-stone-500">End after</span>
                                        <input type="number" value={recurrenceCount} onChange={(e) => setRecurrenceCount(Number(e.target.value))} className="w-16 p-2 rounded-lg border border-stone-200 text-center font-bold text-sm outline-none focus:border-indigo-500" min={2} max={52}/>
                                        <span className="text-xs font-bold text-stone-500">occurrences</span>
                                    </div>
                                    <p className="text-[10px] text-stone-400 italic">
                                        Note: Recurrence generates instances in {detectedTimezone}. DST shifts will be handled automatically (9:00 AM stays 9:00 AM).
                                    </p>
                                </div>
                            )}
                        </div>
                    )}

                    {/* STEP 4: REVIEW */}
                    {currentStep === 4 && (
                        <div className="space-y-6 animate-in slide-in-from-right-4">
                            {/* Summary Card */}
                            <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-sm">
                                <div className="flex justify-between items-start mb-4">
                                    <div>
                                        <h4 className="text-xl font-bold text-stone-900">{clients.find(c => c.id === clientId)?.name}</h4>
                                        <div className="flex items-center text-sm text-stone-500 mt-1">
                                            <Calendar size={14} className="mr-1.5"/> 
                                            {new Date(startDate).toLocaleDateString()}
                                            <span className="mx-2">•</span>
                                            <Clock size={14} className="mr-1.5"/>
                                            {startTime} ({duration}m)
                                        </div>
                                        <div className="flex items-center text-xs text-stone-400 mt-2">
                                            <Globe size={12} className="mr-1"/> Timezone: {detectedTimezone}
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <div className="text-lg font-bold text-indigo-600">{serviceCode}</div>
                                        <div className="text-xs text-stone-400 font-bold">{staffList.find(s => s.id === staffId)?.name}</div>
                                    </div>
                                </div>
                                
                                <div className="flex flex-wrap gap-2">
                                    {selectedModifiers.length > 0 ? selectedModifiers.map(mod => (
                                        <span key={mod} className="text-[10px] font-bold bg-stone-100 text-stone-600 px-2 py-1 rounded flex items-center">
                                            <Tag size={10} className="mr-1" /> {mod}
                                        </span>
                                    )) : <span className="text-[10px] text-stone-400 italic">No modifiers selected</span>}
                                </div>
                            </div>

                            {/* Final Status */}
                            <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 text-center">
                                <p className="text-xs font-bold text-stone-500 uppercase mb-2">System Check</p>
                                <div className="flex justify-center gap-4 text-xs font-bold">
                                    <span className={`flex items-center ${authStatus === 'OK' ? 'text-emerald-600' : 'text-red-600'}`}>
                                        <ShieldCheck size={14} className="mr-1"/> Auth
                                    </span>
                                    <span className={`flex items-center ${payerStatus === 'OK' ? 'text-emerald-600' : 'text-red-600'}`}>
                                        <Briefcase size={14} className="mr-1"/> Payer
                                    </span>
                                    <span className={`flex items-center ${conflictStatus === 'OK' ? 'text-emerald-600' : 'text-red-600'}`}>
                                        <AlertOctagon size={14} className="mr-1"/> Schedule
                                    </span>
                                    <span className={`flex items-center ${credStatus === 'OK' ? 'text-emerald-600' : 'text-red-600'}`}>
                                        <UserCheck size={14} className="mr-1"/> Creds
                                    </span>
                                </div>
                            </div>
                        </div>
                    )}
                </>
            )}
        </div>

        {/* Footer Navigation */}
        <div className="px-6 py-4 bg-stone-50 border-t border-stone-100 flex justify-between items-center">
            {conflictMode ? (
                <>
                    <button onClick={() => setConflictMode(false)} className="px-6 py-2.5 text-stone-600 font-bold hover:bg-stone-200 rounded-xl">Back</button>
                    <button onClick={() => finalizeSave(potentialSessions.filter((_, i) => !skippedIndices.has(i)))} className="px-8 py-2.5 bg-stone-900 text-white font-bold rounded-xl shadow-lg hover:bg-stone-800">Confirm Schedule</button>
                </>
            ) : (
                <>
                    {currentStep === 1 ? (
                        <div className="flex gap-2">
                            {initialData && onDelete && (
                                <button onClick={() => { if(confirm('Delete?')) { onDelete(initialData.id, editScope); onClose(); } }} className="p-2.5 text-red-500 hover:bg-red-50 rounded-xl"><Trash2 size={20}/></button>
                            )}
                            <button onClick={onClose} className="px-6 py-2.5 text-stone-500 font-bold hover:text-stone-800">Cancel</button>
                        </div>
                    ) : (
                        <button onClick={() => setCurrentStep(prev => Math.max(1, prev - 1) as WizardStep)} className="px-6 py-2.5 text-stone-600 font-bold hover:bg-stone-200 rounded-xl flex items-center">
                            <ChevronLeft size={16} className="mr-1"/> Back
                        </button>
                    )}

                    <button 
                        onClick={() => {
                            if (currentStep < 4) setCurrentStep(prev => Math.min(4, prev + 1) as WizardStep);
                            else handleFinalSubmit();
                        }}
                        disabled={currentStep === 1 && (!clientId || !staffId)}
                        className={`px-8 py-2.5 text-white font-bold rounded-xl shadow-lg flex items-center transition-all disabled:opacity-50 disabled:shadow-none
                            ${authStatus === 'ERROR' || credStatus === 'ERROR' || payerStatus === 'ERROR' ? 'bg-red-600 hover:bg-red-700' : 'bg-stone-900 hover:bg-stone-800'}
                        `}
                    >
                        {currentStep === 4 
                            ? (authStatus === 'ERROR' || payerStatus === 'ERROR' ? 'Force Schedule' : 'Confirm & Schedule') 
                            : <>Next <ChevronRight size={16} className="ml-1"/></>
                        }
                    </button>
                </>
            )}
        </div>

      </div>
    </div>
  );
};

export default AddSessionModal;
