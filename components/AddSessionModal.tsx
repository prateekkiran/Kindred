
import React, { useState, useEffect, useMemo } from 'react';
import { X, Clock, AlertTriangle, Battery, BatteryWarning, ShieldCheck, UserCheck, Calendar, Repeat, CheckCircle, Trash2, ArrowRight, SkipForward, AlertOctagon, Briefcase, ChevronRight, ChevronLeft, User, List, Tag, ShieldAlert, Globe, MapPin, Plus, Link } from 'lucide-react';
import { Client, Session, Authorization, Staff, Unavailability, Payer, Program, BehaviorType, Office } from '../types';
import { toUTC, generateRecurringSessions, toWallTime, SYSTEM_TIMEZONE } from '../services/dateUtils';
import { logAuditAction } from '../services/securityService';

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
  onUpdateStaff?: (staff: Staff) => void;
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

export const AddSessionModal: React.FC<AddSessionModalProps> = ({ 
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
  offices = [],
  onUpdateStaff
}) => {
  const [currentStep, setCurrentStep] = useState<WizardStep>(1);
  const [confirmConfig, setConfirmConfig] = useState<{ message: string, onConfirm: () => void } | null>(null);

  const showConfirm = (msg: string, onConfirm: () => void) => setConfirmConfig({ message: msg, onConfirm });

  const [conflictMode, setConflictMode] = useState(false);
  
  const [potentialSessions, setPotentialSessions] = useState<Session[]>([]);
  const [conflicts, setConflicts] = useState<{ index: number, session: Session, conflictWith: string }[]>([]);
  const [skippedIndices, setSkippedIndices] = useState<Set<number>>(new Set());

  // Form State
  const [clientId, setClientId] = useState('');
  const [staffId, setStaffId] = useState('');
  const [serviceCode, setServiceCode] = useState('');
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
  const [scopeStatus, setScopeStatus] = useState<'OK' | 'WARNING'>('OK');
  const [scopeMessage, setScopeMessage] = useState('');
  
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

  // COMPUTED: Filter Service Codes based on Client Auth
  const filteredServiceCodes = useMemo(() => {
      // STRICT FILTERING: Return nothing if no client is selected
      if (!clientId) return [];
      
      // Get list of authorized codes for this client
      const authorizedCodes = authorizations
        .filter(a => a.clientId === clientId && (a.status === 'ACTIVE' || a.status === 'WARNING'))
        .map(a => a.serviceCode);
        
      return SERVICE_CODES.filter(sc => authorizedCodes.includes(sc.code));
  }, [clientId, authorizations]);

  // EFFECT: Reset serviceCode if not in filtered list
  useEffect(() => {
      if (clientId && filteredServiceCodes.length > 0) {
          // If current selection is invalid for new client, select first available
          const isValid = filteredServiceCodes.some(sc => sc.code === serviceCode);
          if (!isValid) {
              setServiceCode(filteredServiceCodes[0].code);
          }
      } else {
          // If no client or no auths, clear code
          setServiceCode('');
      }
  }, [clientId, filteredServiceCodes]);

  const availableClients = clients;
  const availableStaff = staffList;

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
        setServiceCode(initialData.serviceCode || '');
        setSelectedModifiers(initialData.modifiers || []);
      } else if (prefillData) {
        setClientId(prefillData.clientId || '');
        setStaffId(prefillData.staffId || '');
        
        if (prefillData.startTime && prefillData.startTime.includes('T')) {
             const wallTime = toWallTime(prefillData.startTime, SYSTEM_TIMEZONE);
             setStartDate(wallTime.date || '');
             setStartTime(wallTime.time || '');
        } else {
            const now = new Date();
            now.setDate(now.getDate() + 1);
            setStartDate(now.toISOString().split('T')[0]);
            setStartTime('09:00');
        }
        
        setDuration(prefillData.durationMinutes || 60);
        setRecurrence('NONE');
        // Do not pre-set serviceCode here, let the Effect handle it based on auth
        setSelectedModifiers([]);
      } else {
        setClientId('');
        setStaffId('');
        const now = new Date();
        setStartDate(now.toISOString().split('T')[0]);
        setStartTime('09:00');
        setDuration(60);
        setRecurrence('NONE');
        setServiceCode('');
        setSelectedModifiers([]);
      }
    }
  }, [isOpen, initialData, prefillData]);

  // Real-Time Validation
  useEffect(() => {
    // 1. Context Validations (Step 1)
    if (clientId && staffId) {
        // Scope / Office Match
        const client = clients.find(c => c.id === clientId);
        const staff = staffList.find(s => s.id === staffId);
        
        if (client && staff) {
            const isAssigned = staff.assignedClientIds?.includes(clientId);
            const hasOfficeOverlap = staff.officeUnits?.some(oid => client.officeIds.includes(oid));
            
            if (isAssigned || hasOfficeOverlap || (client.officeIds.length === 0)) {
                setScopeStatus('OK');
                setScopeMessage('');
            } else {
                setScopeStatus('WARNING');
                setScopeMessage(`Location mismatch: ${staff.name} is not assigned to ${client.name}.`);
            }
        }

        // Payer Contract Validation
        const payer = payers.find(p => p.name === client?.payerName);
        if (payer && serviceCode) {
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
        const auth = authorizations.find(a => a.clientId === clientId && a.serviceCode === serviceCode && a.status !== 'EXPIRED' && a.status !== 'EXHAUSTED');
        if (!auth) {
            // Note: with strict filtering this branch should rarely be hit unless data is stale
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
        const staffDef = staffList.find(s => s.id === staffId);
        const serviceDef = SERVICE_CODES.find(s => s.code === serviceCode);
        
        let validCreds = true;
        let credErrorMsg = '';

        if (staffDef && serviceDef) {
            if (!serviceDef.allowedRoles.includes(staffDef.role)) {
                validCreds = false;
                credErrorMsg = `Role mismatch: ${staffDef.role} cannot bill ${serviceCode}.`;
            }
        }

        if (!validCreds) {
            setCredStatus('ERROR');
            setCredMessage(credErrorMsg);
        } else {
            setCredStatus('OK');
            setCredMessage('Credentials valid & active.');
        }
    } else {
        setScopeStatus('OK');
        setScopeMessage('');
    }

    // 2. Logistics Validations (Step 2)
    if (startDate && startTime && duration && staffId) {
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

        const hour = parseInt(startTime.split(':')[0]); 
        let score = 10;
        if (hour >= 17) score += 40;
        if (duration > 90) score += 30;
        setFatigueScore(Math.min(100, score));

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

  // --- QUICK FIX HANDLERS ---

  const handleFixScope = () => {
      const staff = staffList.find(s => s.id === staffId);
      if (staff && onUpdateStaff && clientId) {
          // Add client to assigned list
          const currentAssigns = staff.assignedClientIds || [];
          if (!currentAssigns.includes(clientId)) {
              onUpdateStaff({
                  ...staff,
                  assignedClientIds: [...currentAssigns, clientId]
              });
              // The validation useEffect will trigger automatically due to staffList changing
          }
      }
  };

  const toggleModifier = (modCode: string) => {
      setSelectedModifiers(prev => prev.includes(modCode) ? prev.filter(c => c !== modCode) : [...prev, modCode]);
  };

  const handleFinalSubmit = () => {
      const generatedSessions = generatePotentialSessions();
      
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

      const clientPrograms = programs.filter(p => p.clientId === clientId && p.status === 'ACTIVE');
      const activeTargets = clientPrograms.flatMap(p => 
          p.targets.filter(t => t.status === 'IN_PROGRESS' || t.status === 'MAINTENANCE')
      );

      // Use unique IDs for default behaviors to avoid analytics collision
      const defaultBehaviors = [
          { id: Math.random().toString(36).substr(2, 9), name: 'Maladaptive Behavior', type: BehaviorType.FREQUENCY, description: 'General tracking' }
      ];

      const createSession = (utcIso: string) => ({
        id: Math.random().toString(),
        clientId,
        clientName: client?.name || 'Unknown',
        staffId,
        startTime: utcIso, 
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
          const utcTimestamps = generateRecurringSessions(
              `${startDate}T${startTime}`, 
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

  const finalizeSave = async (sessions: Session[]) => {
      if (recurrence === 'NONE' || initialData) onSave(sessions[0], editScope);
      else onSave(sessions);
      
      const sessionCount = sessions.length;
      const clientName = sessions[0].clientName;
      const actionType = initialData ? 'UPDATE' : 'CREATE';
      
      await logAuditAction(
          actionType,
          'SESSION',
          sessions[0].id,
          `${actionType === 'CREATE' ? 'Scheduled' : 'Updated'} ${sessionCount} session(s) for ${clientName}`,
          { 
              count: sessionCount, 
              recurrence,
              staffId: sessions[0].staffId 
          }
      );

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
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-stone-900/60 backdrop-blur-sm p-4 animate-in fade-in duration-300">
      <div className="bg-white rounded-3xl shadow-pop w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh] border-3 border-stone-900 transform transition-transform scale-100">
        
        {/* Header */}
        <div className="px-6 py-5 border-b-3 border-stone-900 flex justify-between items-center bg-white relative">
          <div className="absolute top-0 right-0 w-24 h-24 bg-stone-100 rounded-bl-full -z-0"></div>
          
          <div className="relative z-10">
             <h3 className="font-heading font-extrabold text-2xl text-stone-900">{conflictMode ? 'Resolve Conflicts' : initialData ? 'Edit Session' : 'Schedule Session'}</h3>
             {!conflictMode && (
                 <p className="text-sm font-bold text-stone-500 mt-1">Step {currentStep} of 4</p>
             )}
          </div>
          <button 
            onClick={onClose} 
            className="text-stone-900 hover:text-stone-700 transition-colors p-2 rounded-xl border-2 border-stone-200 hover:border-stone-900 hover:shadow-pop-sm active:translate-y-0.5 active:shadow-none bg-white relative z-10"
          >
            <X size={20} strokeWidth={2.5} />
          </button>
        </div>

        {/* Wizard Progress */}
        {!conflictMode && (
            <div className="flex border-b-2 border-stone-200">
                {[
                    { step: 1, label: 'Context', icon: User },
                    { step: 2, label: 'Logistics', icon: Clock },
                    { step: 3, label: 'Cadence', icon: Repeat },
                    { step: 4, label: 'Review', icon: ShieldCheck }
                ].map((s) => {
                    const isActive = currentStep === s.step;
                    const isCompleted = currentStep > s.step;
                    
                    return (
                        <div 
                            key={s.step} 
                            className={`flex-1 py-4 flex items-center justify-center text-xs font-bold border-b-2 transition-colors
                                ${isActive 
                                    ? 'border-indigo-600 text-indigo-700 bg-indigo-50' 
                                    : isCompleted 
                                        ? 'border-emerald-500 text-emerald-600' 
                                        : 'border-transparent text-stone-400 bg-white'}
                            `}
                        >
                            <div className={`p-1 rounded-full mr-2 ${isActive ? 'bg-indigo-200' : isCompleted ? 'bg-emerald-100' : 'bg-stone-100'}`}>
                                {isCompleted ? <CheckCircle size={14} strokeWidth={3} className="text-emerald-600"/> : <s.icon size={14} strokeWidth={2.5}/>}
                            </div>
                            <span className="hidden sm:inline font-extrabold tracking-wide uppercase">{s.label}</span>
                        </div>
                    );
                })}
            </div>
        )}

        <div className="flex-1 overflow-y-auto p-8 bg-background relative">
            <div className="absolute inset-0 opacity-10 pointer-events-none" style={{backgroundImage: 'radial-gradient(#1E293B 1px, transparent 1px)', backgroundSize: '16px 16px'}}></div>

            <div className="relative z-10">
                {conflictMode ? (
                    // CONFLICT RESOLUTION UI
                    <div className="space-y-6">
                        <div className="bg-amber-50 border-3 border-amber-900 shadow-pop-sm p-5 rounded-2xl">
                            <h4 className="text-amber-900 font-heading font-extrabold text-lg mb-1 flex items-center">
                                <AlertTriangle size={24} className="mr-3" strokeWidth={2.5} /> Conflicts Detected
                            </h4>
                            <p className="text-amber-800 text-sm font-medium">Review overlapping sessions in the series.</p>
                        </div>
                        <div className="max-h-[300px] overflow-y-auto space-y-3 p-1">
                            {potentialSessions.map((session, idx) => {
                                const conflict = conflicts.find(c => c.index === idx);
                                const isSkipped = skippedIndices.has(idx);
                                const wallTime = toWallTime(session.startTime, detectedTimezone);
                                return (
                                    <div key={idx} className={`p-4 rounded-xl border-2 flex items-center justify-between transition-all ${conflict ? 'border-red-200 bg-red-50' : 'border-stone-200 bg-white'}`}>
                                        <div>
                                            <div className="flex items-center">
                                                <span className={`text-sm font-bold ${isSkipped ? 'text-stone-400 line-through' : 'text-stone-800'}`}>
                                                    {wallTime.displayDate}
                                                </span>
                                                {conflict && <span className="ml-3 text-[10px] font-black bg-red-500 text-white px-2 py-1 rounded-full uppercase tracking-wider shadow-sm">CONFLICT</span>}
                                            </div>
                                            <div className="text-xs text-stone-500 mt-1 font-bold">{conflict ? `Clash: ${conflict.conflictWith}` : 'Available'}</div>
                                        </div>
                                        <button onClick={() => {
                                            const newSet = new Set(skippedIndices);
                                            if (newSet.has(idx)) newSet.delete(idx); else newSet.add(idx);
                                            setSkippedIndices(newSet);
                                        }} className={`flex items-center px-4 py-2 rounded-lg text-xs font-bold border-2 transition-all shadow-sm active:translate-y-0.5 active:shadow-none ${isSkipped ? 'bg-stone-100 text-stone-500 border-stone-200' : 'bg-white text-emerald-600 border-emerald-500 hover:bg-emerald-50'}`}>
                                            {isSkipped ? <><span className="mr-1">Skipped</span> <SkipForward size={14}/></> : <><span className="mr-1">Schedule</span> <CheckCircle size={14}/></>}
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
                                <div className="grid grid-cols-2 gap-6">
                                    <div>
                                        <label className="block text-xs font-black text-stone-500 uppercase tracking-widest mb-2">Client</label>
                                        <select 
                                            value={clientId} 
                                            onChange={(e) => setClientId(e.target.value)}
                                            disabled={!!initialData}
                                            className="w-full p-3 bg-white border-2 border-stone-300 rounded-xl focus:border-accent focus:ring-4 focus:ring-accent/20 outline-none text-sm font-bold text-stone-800 shadow-sm transition-all"
                                        >
                                            <option value="">-- Select Client --</option>
                                            {availableClients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                        </select>
                                        
                                        {clientId && (
                                            <div className="mt-3 flex items-center text-xs font-bold text-indigo-700 bg-indigo-50 px-3 py-1.5 rounded-lg border-2 border-indigo-200 animate-in fade-in w-fit shadow-sm">
                                                <Globe size={14} className="mr-2" strokeWidth={2.5} />
                                                Timezone: {detectedTimezone}
                                            </div>
                                        )}
                                    </div>
                                    <div>
                                        <label className="block text-xs font-black text-stone-500 uppercase tracking-widest mb-2">Staff</label>
                                        <select 
                                            value={staffId} 
                                            onChange={(e) => setStaffId(e.target.value)}
                                            className="w-full p-3 bg-white border-2 border-stone-300 rounded-xl focus:border-accent focus:ring-4 focus:ring-accent/20 outline-none text-sm font-bold text-stone-800 shadow-sm transition-all"
                                        >
                                            <option value="">-- Select Staff --</option>
                                            {availableStaff.map(s => <option key={s.id} value={s.id}>{s.name} ({s.role})</option>)}
                                        </select>
                                    </div>
                                </div>

                                {/* Billing Code Selector - Only visible when Client Selected */}
                                {clientId && (
                                    <div className="animate-in fade-in slide-in-from-top-2">
                                        <label className="block text-xs font-black text-stone-500 uppercase tracking-widest mb-3">Billing Code (CPT)</label>
                                        {filteredServiceCodes.length === 0 ? (
                                            <div className="p-6 text-center border-2 border-dashed border-stone-200 rounded-xl bg-stone-50">
                                                <ShieldAlert size={24} className="mx-auto text-stone-400 mb-2" />
                                                <p className="text-stone-500 text-sm font-bold">No active authorizations found for this client.</p>
                                                <p className="text-xs text-stone-400 mt-1">Please add authorization in Client Profile before scheduling.</p>
                                            </div>
                                        ) : (
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-48 overflow-y-auto pr-2 custom-scrollbar">
                                                {filteredServiceCodes.map(s => (
                                                    <button 
                                                        key={s.code}
                                                        onClick={() => setServiceCode(s.code)} 
                                                        className={`p-4 rounded-xl border-2 text-left transition-all relative group
                                                            ${serviceCode === s.code 
                                                                ? 'border-stone-900 bg-white shadow-pop text-stone-900' 
                                                                : 'border-stone-200 bg-white hover:border-stone-400 hover:shadow-sm text-stone-500'}
                                                        `}
                                                    >
                                                        <div className="flex justify-between items-center">
                                                            <div className={`font-heading font-bold text-lg`}>{s.code}</div>
                                                            <div className="flex gap-1">
                                                                {s.allowedRoles.map(r => <span key={r} className="text-[9px] bg-stone-100 border border-stone-200 px-1.5 py-0.5 rounded font-bold text-stone-500 uppercase">{r}</span>)}
                                                            </div>
                                                        </div>
                                                        <div className="text-xs font-medium mt-1 truncate opacity-80">{s.label}</div>
                                                        {serviceCode === s.code && <div className="absolute top-2 right-2 text-accent"><CheckCircle size={20} strokeWidth={3} /></div>}
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* Modifiers - Only visible when Client Selected */}
                                {clientId && filteredServiceCodes.length > 0 && (
                                    <div className="animate-in fade-in slide-in-from-top-2">
                                        <label className="block text-xs font-black text-stone-500 uppercase tracking-widest mb-2">Modifiers</label>
                                        <div className="flex flex-wrap gap-2">
                                            {MODIFIERS.map(mod => (
                                                <button 
                                                    key={mod.code}
                                                    onClick={() => toggleModifier(mod.code)}
                                                    className={`px-4 py-2 rounded-lg border-2 text-xs font-bold transition-all flex items-center shadow-sm active:translate-y-0.5 active:shadow-none
                                                        ${selectedModifiers.includes(mod.code) 
                                                            ? 'bg-secondary text-stone-900 border-stone-900 shadow-pop-sm' 
                                                            : 'bg-white text-stone-500 border-stone-200 hover:border-stone-400'}
                                                    `}
                                                >
                                                    {mod.code} <span className="opacity-70 font-medium ml-1 hidden sm:inline">- {mod.label}</span>
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Live Validations Step 1 */}
                                {(authStatus !== 'OK' || credStatus !== 'OK' || payerStatus !== 'OK' || scopeStatus !== 'OK') && (
                                    <div className="space-y-3 mt-4 animate-in slide-in-from-top-2">
                                        {authStatus !== 'OK' && (
                                            <div className={`p-4 rounded-xl border-2 flex flex-col gap-2 text-xs font-bold shadow-sm ${authStatus === 'ERROR' || authStatus === 'WARNING' ? 'bg-amber-50 border-amber-200 text-amber-800' : ''}`}>
                                                <div className="flex items-center">
                                                    <ShieldAlert size={18} className="mr-3 flex-shrink-0" strokeWidth={2.5} />
                                                    {authMessage}
                                                </div>
                                            </div>
                                        )}
                                        {scopeStatus !== 'OK' && (
                                            <div className="p-4 rounded-xl border-2 bg-amber-50 border-amber-200 text-amber-800 text-xs font-bold flex flex-col gap-2 shadow-sm">
                                                <div className="flex items-center">
                                                    <MapPin size={18} className="mr-3 flex-shrink-0" strokeWidth={2.5} />
                                                    {scopeMessage}
                                                </div>
                                                {onUpdateStaff && (
                                                    <button 
                                                        onClick={handleFixScope}
                                                        className="ml-8 w-fit px-3 py-1.5 bg-white border border-amber-300 text-amber-800 rounded-lg hover:bg-amber-100 flex items-center shadow-sm"
                                                    >
                                                        <Link size={12} className="mr-1"/> Assign to Staff
                                                    </button>
                                                )}
                                            </div>
                                        )}
                                        {credStatus !== 'OK' && (
                                            <div className="p-4 rounded-xl border-2 bg-red-50 border-red-200 text-red-700 text-xs font-bold flex items-center shadow-sm">
                                                <UserCheck size={18} className="mr-3 flex-shrink-0" strokeWidth={2.5} />
                                                {credMessage}
                                            </div>
                                        )}
                                        {payerStatus !== 'OK' && (
                                            <div className="p-4 rounded-xl border-2 bg-red-50 border-red-200 text-red-700 text-xs font-bold flex items-center shadow-sm">
                                                <AlertOctagon size={18} className="mr-3 flex-shrink-0" strokeWidth={2.5} />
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
                                <div className="bg-indigo-50 border-2 border-indigo-200 p-4 rounded-xl flex items-start shadow-sm">
                                    <Globe size={20} className="text-indigo-600 mt-0.5 mr-3 flex-shrink-0" strokeWidth={2.5} />
                                    <div className="text-xs text-indigo-900 font-medium">
                                        <strong className="block text-sm font-bold mb-1">Timezone Aware</strong>
                                        Times entered below are relative to <span className="font-mono bg-indigo-100 px-1 rounded text-indigo-700">{detectedTimezone}</span>. The system handles DST automatically.
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-6">
                                    <div>
                                        <label className="block text-xs font-black text-stone-500 uppercase tracking-widest mb-2">Date</label>
                                        <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full p-3 bg-white border-2 border-stone-300 rounded-xl focus:border-accent focus:ring-4 focus:ring-accent/20 outline-none font-bold text-stone-800 shadow-sm text-sm"/>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-black text-stone-500 uppercase tracking-widest mb-2">Time</label>
                                        <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="w-full p-3 bg-white border-2 border-stone-300 rounded-xl focus:border-accent focus:ring-4 focus:ring-accent/20 outline-none font-bold text-stone-800 shadow-sm text-sm"/>
                                    </div>
                                </div>
                                
                                <div>
                                    <label className="block text-xs font-black text-stone-500 uppercase tracking-widest mb-2">Duration (Mins)</label>
                                    <div className="flex gap-3 mb-4">
                                        {[60, 90, 120, 180].map(mins => (
                                            <button key={mins} onClick={() => setDuration(mins)} className={`flex-1 py-3 text-xs font-bold rounded-xl border-2 transition-all shadow-sm ${duration === mins ? 'bg-stone-900 text-white border-stone-900 shadow-pop-sm' : 'bg-white text-stone-500 border-stone-200 hover:border-stone-400'}`}>
                                                {mins/60} hrs
                                            </button>
                                        ))}
                                    </div>
                                    <input type="range" min="15" max="300" step="15" value={duration} onChange={(e) => setDuration(Number(e.target.value))} className="w-full h-3 bg-stone-200 rounded-full appearance-none cursor-pointer accent-accent"/>
                                    <div className="text-center text-sm font-extrabold text-stone-500 mt-2">{duration} minutes</div>
                                </div>

                                {/* Live Validations Step 2 */}
                                {(conflictStatus !== 'OK' || clientConflictStatus !== 'OK' || fatigueScore > 50) && (
                                    <div className="space-y-3 mt-4 animate-in slide-in-from-top-2">
                                        {conflictStatus !== 'OK' && (
                                            <div className="p-4 rounded-xl border-2 bg-red-50 border-red-200 text-red-800 text-xs font-bold flex items-center shadow-sm">
                                                <AlertOctagon size={18} className="mr-3 flex-shrink-0" strokeWidth={2.5} /> {conflictMessage}
                                            </div>
                                        )}
                                        {clientConflictStatus !== 'OK' && (
                                            <div className="p-4 rounded-xl border-2 bg-red-50 border-red-200 text-red-800 text-xs font-bold flex items-center shadow-sm">
                                                <UserCheck size={18} className="mr-3 flex-shrink-0" strokeWidth={2.5} /> {clientConflictMessage}
                                            </div>
                                        )}
                                        <div className={`p-4 rounded-xl border-2 flex items-center text-xs font-bold shadow-sm ${fatigueScore > 70 ? 'bg-amber-50 border-amber-200 text-amber-800' : 'bg-white border-stone-200 text-stone-600'}`}>
                                            <BatteryWarning size={18} className="mr-3 flex-shrink-0" strokeWidth={2.5} />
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
                                    <div className="p-5 bg-indigo-50 border-2 border-indigo-100 rounded-2xl mb-4 shadow-sm">
                                        <h4 className="text-xs font-black text-indigo-900 uppercase tracking-widest mb-3">Modification Scope</h4>
                                        <div className="flex space-x-6">
                                            <label className="flex items-center space-x-3 text-sm font-bold text-stone-700 cursor-pointer">
                                                <input type="radio" checked={editScope === 'SINGLE'} onChange={() => setEditScope('SINGLE')} className="w-5 h-5 text-accent border-2 border-stone-400 focus:ring-accent"/>
                                                <span>Single Session</span>
                                            </label>
                                            <label className="flex items-center space-x-3 text-sm font-bold text-stone-700 cursor-pointer">
                                                <input type="radio" checked={editScope === 'SERIES'} onChange={() => setEditScope('SERIES')} className="w-5 h-5 text-accent border-2 border-stone-400 focus:ring-accent"/>
                                                <span>Future Series</span>
                                            </label>
                                        </div>
                                    </div>
                                )}

                                <div>
                                    <label className="block text-xs font-black text-stone-500 uppercase tracking-widest mb-3">Recurrence Pattern</label>
                                    <div className="grid grid-cols-3 gap-4">
                                        {['NONE', 'DAILY', 'WEEKLY'].map(opt => (
                                            <button 
                                                key={opt}
                                                onClick={() => setRecurrence(opt as any)}
                                                className={`py-4 rounded-xl border-2 text-xs font-bold transition-all shadow-sm active:translate-y-0.5 active:shadow-none
                                                    ${recurrence === opt 
                                                        ? 'border-stone-900 bg-accent text-white shadow-pop-sm' 
                                                        : 'border-stone-200 bg-white text-stone-600 hover:border-stone-400'}
                                                `}
                                            >
                                                {opt}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {recurrence !== 'NONE' && (
                                    <div className="p-6 bg-white rounded-2xl border-2 border-stone-200 shadow-pop-sm space-y-6">
                                        {recurrence === 'WEEKLY' && (
                                            <div>
                                                <label className="block text-[10px] font-bold text-stone-400 uppercase tracking-widest mb-3">Repeat On</label>
                                                <div className="flex justify-between">
                                                    {['S','M','T','W','T','F','S'].map((d, i) => (
                                                        <button key={i} onClick={() => toggleDay(i)} className={`w-10 h-10 rounded-xl text-xs font-bold flex items-center justify-center transition-all border-2 ${selectedDays.includes(i) ? 'bg-secondary text-stone-900 border-stone-900 shadow-pop-sm' : 'bg-white border-stone-200 text-stone-400 hover:border-stone-400'}`}>
                                                            {d}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                        <div className="flex items-center space-x-3 bg-stone-50 p-3 rounded-xl border border-stone-200 w-fit">
                                            <span className="text-xs font-bold text-stone-500">End after</span>
                                            <input type="number" value={recurrenceCount} onChange={(e) => setRecurrenceCount(Number(e.target.value))} className="w-16 p-2 rounded-lg border-2 border-stone-300 text-center font-bold text-sm outline-none focus:border-accent" min={2} max={52}/>
                                            <span className="text-xs font-bold text-stone-500">occurrences</span>
                                        </div>
                                        <p className="text-[10px] text-stone-400 font-medium italic">
                                            Note: Recurrence generates instances in {detectedTimezone}. DST shifts will be handled automatically.
                                        </p>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* STEP 4: REVIEW */}
                        {currentStep === 4 && (
                            <div className="space-y-6 animate-in slide-in-from-right-4">
                                {/* Summary Card */}
                                <div className="card-sticker p-6 rounded-2xl relative overflow-hidden">
                                    <div className="absolute top-0 right-0 w-24 h-24 bg-tertiary rounded-bl-full opacity-20 -z-0"></div>
                                    <div className="flex justify-between items-start mb-6 relative z-10">
                                        <div>
                                            <h4 className="text-2xl font-heading font-extrabold text-stone-900">{clients.find(c => c.id === clientId)?.name}</h4>
                                            <div className="flex items-center text-sm font-bold text-stone-600 mt-2">
                                                <Calendar size={16} className="mr-2 text-stone-400"/> 
                                                {new Date(startDate).toLocaleDateString()}
                                                <span className="mx-3 text-stone-300">|</span>
                                                <Clock size={16} className="mr-2 text-stone-400"/>
                                                {startTime} ({duration}m)
                                            </div>
                                            <div className="flex items-center text-xs font-bold text-indigo-600 mt-3 bg-indigo-50 w-fit px-2 py-1 rounded border border-indigo-100">
                                                <Globe size={12} className="mr-1"/> {detectedTimezone}
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <div className="text-xl font-black text-accent">{serviceCode}</div>
                                            <div className="text-xs font-bold text-stone-400 mt-1 uppercase tracking-wide">{staffList.find(s => s.id === staffId)?.name}</div>
                                        </div>
                                    </div>
                                    
                                    <div className="flex flex-wrap gap-2 relative z-10">
                                        {selectedModifiers.length > 0 ? selectedModifiers.map(mod => (
                                            <span key={mod} className="text-[10px] font-bold bg-white border-2 border-stone-200 text-stone-600 px-3 py-1 rounded-full flex items-center shadow-sm">
                                                <Tag size={10} className="mr-1 text-stone-400" /> {mod}
                                            </span>
                                        )) : <span className="text-[10px] text-stone-400 italic font-medium">No modifiers selected</span>}
                                    </div>
                                </div>

                                {/* Final Status */}
                                <div className="p-6 bg-stone-50 rounded-2xl border-2 border-stone-200 text-center">
                                    <p className="text-xs font-black text-stone-400 uppercase tracking-widest mb-4">System Readiness Check</p>
                                    <div className="flex justify-center gap-6 text-xs font-bold">
                                        <span className={`flex items-center ${authStatus === 'OK' ? 'text-emerald-600' : 'text-red-600'}`}>
                                            <ShieldCheck size={16} className="mr-1.5" strokeWidth={2.5}/> Auth
                                        </span>
                                        <span className={`flex items-center ${payerStatus === 'OK' ? 'text-emerald-600' : 'text-red-600'}`}>
                                            <Briefcase size={16} className="mr-1.5" strokeWidth={2.5}/> Payer
                                        </span>
                                        <span className={`flex items-center ${conflictStatus === 'OK' ? 'text-emerald-600' : 'text-red-600'}`}>
                                            <AlertOctagon size={16} className="mr-1.5" strokeWidth={2.5}/> Schedule
                                        </span>
                                        <span className={`flex items-center ${credStatus === 'OK' ? 'text-emerald-600' : 'text-red-600'}`}>
                                            <UserCheck size={16} className="mr-1.5" strokeWidth={2.5}/> Creds
                                        </span>
                                    </div>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>

        {/* Footer Navigation */}
        <div className="px-8 py-5 bg-white border-t-3 border-stone-900 flex justify-between items-center relative z-20">
            {conflictMode ? (
                <>
                    <button onClick={() => setConflictMode(false)} className="px-6 py-3 text-stone-600 font-bold hover:bg-stone-100 rounded-xl transition-colors">Back to Editing</button>
                    <button onClick={() => finalizeSave(potentialSessions.filter((_, i) => !skippedIndices.has(i)))} className="px-8 py-3 bg-stone-900 text-white font-bold rounded-xl shadow-pop hover:shadow-pop-hover hover:-translate-y-0.5 active:translate-y-0 active:shadow-none transition-all border-2 border-stone-900">Confirm Schedule</button>
                </>
            ) : (
                <>
                    {currentStep === 1 ? (
                        <div className="flex gap-3">
                            {initialData && onDelete && (
                                <button onClick={() => { 
                                    showConfirm('Delete?', () => {
                                        onDelete(initialData.id, editScope); 
                                        onClose();
                                    });
                                }} className="p-3 text-red-500 hover:bg-red-50 rounded-xl border-2 border-transparent hover:border-red-100 transition-colors"><Trash2 size={20}/></button>
                            )}
                            <button onClick={onClose} className="px-6 py-3 text-stone-500 font-bold hover:text-stone-800 transition-colors">Cancel</button>
                        </div>
                    ) : (
                        <button onClick={() => setCurrentStep(prev => Math.max(1, prev - 1) as WizardStep)} className="px-6 py-3 text-stone-600 font-bold hover:bg-stone-100 rounded-xl flex items-center transition-colors">
                            <ChevronLeft size={18} className="mr-1" strokeWidth={3}/> Back
                        </button>
                    )}

                    <button 
                        onClick={() => {
                            if (currentStep < 4) setCurrentStep(prev => Math.min(4, prev + 1) as WizardStep);
                            else handleFinalSubmit();
                        }}
                        disabled={currentStep === 1 && (!clientId || !staffId || !serviceCode)}
                        className={`btn-candy px-8 py-3 text-white font-bold rounded-full flex items-center transition-all disabled:opacity-50 disabled:shadow-none disabled:translate-y-0
                            ${authStatus === 'ERROR' || credStatus === 'ERROR' || payerStatus === 'ERROR' ? 'bg-red-600 hover:bg-red-700' : 'bg-accent hover:bg-violet-600'}
                        `}
                    >
                        {currentStep === 4 
                            ? (authStatus === 'ERROR' || payerStatus === 'ERROR' ? 'Force Schedule' : 'Confirm & Schedule') 
                            : <>Next <ChevronRight size={18} className="ml-2" strokeWidth={3}/></>
                        }
                    </button>
                </>
            )}
        </div>
      </div>
      
      <CustomConfirm 
          isOpen={confirmConfig !== null} 
          message={confirmConfig?.message || ''} 
          onConfirm={() => {
              if (confirmConfig) confirmConfig.onConfirm();
              setConfirmConfig(null);
          }} 
          onCancel={() => setConfirmConfig(null)} 
      />
    </div>
  );
};
