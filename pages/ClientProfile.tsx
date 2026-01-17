
import React, { useState, useEffect } from 'react';
import { Client, Authorization, Session, Program, SessionStatus, ClientDocument, BehaviorType, BehaviorLog, Payer } from '../types';
import { 
  User, Calendar, Shield, Activity, MapPin, Phone, Mail, 
  Clock, FileText, ChevronRight, Edit3, ArrowLeft, BrainCircuit, Upload, FileCheck, FileWarning, Zap, PlusCircle, AlertCircle, BarChart2, CheckCircle2, Circle, Eye, Archive, Trash2, Settings
} from 'lucide-react';
import { MOCK_DOCUMENTS, MOCK_BEHAVIOR_LOGS } from '../mockData';
import BehaviorGraph from '../components/BehaviorGraph';
import SessionDetailModal from '../components/SessionDetailModal';
import EditClientModal from '../components/EditClientModal';
import DocumentViewerModal from '../components/DocumentViewerModal';
import AuthManagerModal from '../components/AuthManagerModal';
import { Cat, Dog, Rabbit, Bird, Fish, Turtle, Bug, Snail } from 'lucide-react';

const ANIMALS = [
  { id: 'cat', icon: Cat, color: 'bg-orange-100 text-orange-600' },
  { id: 'dog', icon: Dog, color: 'bg-amber-100 text-amber-600' },
  { id: 'rabbit', icon: Rabbit, color: 'bg-emerald-100 text-emerald-600' },
  { id: 'bird', icon: Bird, color: 'bg-sky-100 text-sky-600' },
  { id: 'fish', icon: Fish, color: 'bg-blue-100 text-blue-600' },
  { id: 'turtle', icon: Turtle, color: 'bg-lime-100 text-lime-600' },
  { id: 'bug', icon: Bug, color: 'bg-rose-100 text-rose-600' },
  { id: 'snail', icon: Snail, color: 'bg-violet-100 text-violet-600' },
];

interface ClientProfileProps {
  client: Client;
  authorizations: Authorization[];
  sessions: Session[];
  programs: Program[];
  behaviorLogs?: BehaviorLog[]; // Dynamic logs
  payers: Payer[];
  onBack: () => void;
  onEditProgram: () => void;
  onScheduleSession: () => void;
  onUpdateClient: (updatedClient: Client) => void;
}

const ClientProfile: React.FC<ClientProfileProps> = ({ 
  client, 
  authorizations, 
  sessions,
  programs,
  behaviorLogs = [],
  payers,
  onBack, 
  onEditProgram,
  onScheduleSession,
  onUpdateClient
}) => {
  const [activeTab, setActiveTab] = useState<'OVERVIEW' | 'DOCUMENTS' | 'BEHAVIOR'>('OVERVIEW');
  const [selectedSession, setSelectedSession] = useState<Session | null>(null);
  const [isEditClientOpen, setIsEditClientOpen] = useState(false);
  
  // Document Management
  const [clientDocs, setClientDocs] = useState<ClientDocument[]>([]);
  const [selectedDoc, setSelectedDoc] = useState<ClientDocument | null>(null);

  // Auth Management
  const [isAuthManagerOpen, setIsAuthManagerOpen] = useState(false);
  const [localAuths, setLocalAuths] = useState<Authorization[]>(authorizations);

  useEffect(() => {
      setClientDocs(MOCK_DOCUMENTS.filter(d => d.clientId === client.id));
  }, [client.id]);

  useEffect(() => {
      setLocalAuths(authorizations.filter(a => a.clientId === client.id));
  }, [authorizations, client.id]);

  // Sort sessions descending for timeline
  const clientSessions = sessions
    .filter(s => s.clientId === client.id)
    .sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime());
  
  const clientPrograms = programs.filter(p => p.clientId === client.id);
  
  // Combine MOCK logs with DYNAMIC logs if available
  const baseLogs = client.id === '1' ? MOCK_BEHAVIOR_LOGS : [];
  const clientBehaviorLogs = [...baseLogs, ...behaviorLogs];

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'ACTIVE': return 'bg-emerald-100 text-emerald-700';
      case 'WAITLIST': return 'bg-amber-100 text-amber-700';
      case 'ONBOARDING': return 'bg-blue-100 text-blue-700';
      default: return 'bg-stone-100 text-stone-600';
    }
  };

  const handleDocumentAction = (action: 'VIEW' | 'DELETE', doc: ClientDocument) => {
      if (action === 'VIEW') {
          setSelectedDoc(doc);
      } else if (action === 'DELETE') {
          if (confirm(`Are you sure you want to archive "${doc.name}"?`)) {
              setClientDocs(prev => prev.filter(d => d.id !== doc.id));
          }
      }
  };

  const handleSaveAuth = (newAuth: Authorization) => {
      // In a real app this would sync up to App.tsx, local update for now
      if (localAuths.some(a => a.id === newAuth.id)) {
          setLocalAuths(prev => prev.map(a => a.id === newAuth.id ? newAuth : a));
      } else {
          setLocalAuths(prev => [...prev, newAuth]);
      }
  };

  const handleDeleteAuth = (id: string) => {
      setLocalAuths(prev => prev.filter(a => a.id !== id));
  };

  const getInternalIcon = (id: string) => {
      const animal = ANIMALS.find(a => a.id === id);
      if (!animal) return null;
      const Icon = animal.icon;
      return <Icon size={40} />;
  };

  return (
    <div className="h-full flex flex-col bg-stone-50 overflow-hidden">
      {/* Header / Face Sheet */}
      <div className="bg-white border-b border-stone-200 p-6 lg:p-8 shadow-sm z-10">
        <button 
          onClick={onBack} 
          className="flex items-center text-sm text-stone-500 hover:text-stone-800 mb-6 transition-colors group"
        >
          <ArrowLeft size={16} className="mr-1 group-hover:-translate-x-1 transition-transform" /> 
          Back to Directory
        </button>

        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
          <div className="flex items-center">
             <div className={`w-24 h-24 rounded-full flex items-center justify-center border-4 border-stone-50 shadow-inner overflow-hidden ${!client.avatarUrl?.startsWith('data:') ? 'bg-stone-100' : ''}`}>
                {client.avatarUrl?.startsWith('data:') ? (
                    <img src={client.avatarUrl} alt={client.name} className="w-full h-full object-cover" />
                ) : client.avatarUrl?.startsWith('internal:') ? (
                    <div className={`w-full h-full flex items-center justify-center ${ANIMALS.find(a => a.id === client.avatarUrl?.split(':')[1])?.color}`}>
                        {getInternalIcon(client.avatarUrl?.split(':')[1] || '')}
                    </div>
                ) : (
                    <span className="text-3xl font-bold text-stone-300">{client.name.charAt(0)}</span>
                )}
             </div>
             <div className="ml-6">
                <div className="flex items-center gap-3 mb-1">
                   <h1 className="text-3xl font-bold text-stone-900">{client.name}</h1>
                   <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide ${getStatusColor(client.status)}`}>
                     {client.status}
                   </span>
                </div>
                <div className="flex flex-wrap items-center gap-4 text-sm text-stone-500">
                   <span className="flex items-center"><Activity size={14} className="mr-1.5 text-indigo-500" /> {client.diagnosis || 'No Diagnosis'} ({client.icd10 || 'N/A'})</span>
                   <span className="flex items-center"><Calendar size={14} className="mr-1.5" /> DOB: {client.dob || 'N/A'}</span>
                   <span className="flex items-center"><MapPin size={14} className="mr-1.5" /> {client.address || 'No Address'}</span>
                </div>
             </div>
          </div>

          <div className="flex gap-3">
             <button 
               onClick={onScheduleSession}
               className="flex items-center px-4 py-2.5 bg-stone-900 text-white rounded-xl font-bold hover:bg-stone-800 transition-colors shadow-lg shadow-stone-200"
             >
                <PlusCircle size={18} className="mr-2" /> Schedule Session
             </button>
             <button 
               onClick={onEditProgram}
               className="flex items-center px-4 py-2.5 bg-white border border-indigo-100 text-indigo-600 rounded-xl font-bold hover:bg-indigo-50 transition-colors"
             >
               <BrainCircuit size={18} className="mr-2" /> Program
             </button>
             <button 
                onClick={() => setIsEditClientOpen(true)}
                className="p-2.5 border border-stone-200 rounded-xl text-stone-500 hover:bg-stone-50 hover:text-stone-800 transition-colors"
                title="Edit Client Profile"
             >
               <Edit3 size={18} />
             </button>
          </div>
        </div>

        {/* Tab Nav */}
        <div className="flex space-x-6 mt-8 border-b border-transparent">
            <button 
                onClick={() => setActiveTab('OVERVIEW')}
                className={`pb-3 text-sm font-bold border-b-2 transition-colors ${activeTab === 'OVERVIEW' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-stone-500 hover:text-stone-700'}`}
            >
                Overview
            </button>
            <button 
                onClick={() => setActiveTab('BEHAVIOR')}
                className={`pb-3 text-sm font-bold border-b-2 transition-colors ${activeTab === 'BEHAVIOR' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-stone-500 hover:text-stone-700'}`}
            >
                Behavior Analytics
            </button>
            <button 
                onClick={() => setActiveTab('DOCUMENTS')}
                className={`pb-3 text-sm font-bold border-b-2 transition-colors ${activeTab === 'DOCUMENTS' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-stone-500 hover:text-stone-700'}`}
            >
                Documents & Forms
            </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6 lg:p-8">
        
        {activeTab === 'OVERVIEW' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Column: Stats & Auth */}
            <div className="space-y-6">
                {/* Contact Card */}
                <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm">
                    <h3 className="text-sm font-bold text-stone-800 mb-4 uppercase tracking-wide">Guardian Contact</h3>
                    <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 bg-stone-50 rounded-xl">
                        <div className="flex items-center">
                            <User size={16} className="text-stone-400 mr-3" />
                            <div>
                                <p className="text-xs text-stone-400 font-bold uppercase">Guardian</p>
                                <p className="text-sm font-bold text-stone-700">{client.guardianName || 'Unknown'}</p>
                            </div>
                        </div>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-stone-50 rounded-xl">
                        <div className="flex items-center">
                            <Phone size={16} className="text-stone-400 mr-3" />
                            <div>
                                <p className="text-xs text-stone-400 font-bold uppercase">Phone</p>
                                <p className="text-sm font-bold text-stone-700">{client.phone || '--'}</p>
                            </div>
                        </div>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-stone-50 rounded-xl">
                        <div className="flex items-center">
                            <Mail size={16} className="text-stone-400 mr-3" />
                            <div>
                                <p className="text-xs text-stone-400 font-bold uppercase">Email</p>
                                <p className="text-sm font-bold text-stone-700">{client.email || '--'}</p>
                            </div>
                        </div>
                    </div>
                    </div>
                </div>

                {/* Authorizations Widget */}
                <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm">
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="text-sm font-bold text-stone-800 uppercase tracking-wide flex items-center">
                            <Shield size={16} className="mr-2 text-indigo-500" /> Active Authorizations
                        </h3>
                        <button 
                            onClick={() => setIsAuthManagerOpen(true)}
                            className="text-stone-400 hover:text-indigo-600 transition-colors"
                            title="Manage Authorizations"
                        >
                            <Settings size={16} />
                        </button>
                    </div>
                    
                    <div className="space-y-4">
                    {localAuths.length > 0 ? localAuths.map(auth => {
                        const percent = auth.totalHours > 0 ? Math.min(100, Math.round((auth.usedHours / auth.totalHours) * 100)) : 0;
                        const isCritical = percent > 90;
                        return (
                            <div key={auth.id} className="border border-stone-100 rounded-xl p-3 hover:border-indigo-200 transition-colors">
                            <div className="flex justify-between text-sm mb-2">
                                <span className="font-bold text-stone-700">{auth.serviceCode}</span>
                                <span className={`font-mono font-bold ${isCritical ? 'text-red-600' : 'text-stone-600'}`}>
                                    {auth.usedHours.toFixed(1)} / {auth.totalHours}
                                </span>
                            </div>
                            <div className="w-full h-2 bg-stone-100 rounded-full overflow-hidden mb-2">
                                <div 
                                    className={`h-full rounded-full ${isCritical ? 'bg-red-500' : 'bg-emerald-500'}`} 
                                    style={{ width: `${percent}%` }}
                                />
                            </div>
                            <div className="flex justify-between text-[10px] text-stone-400">
                                <span>Exp: {new Date(auth.endDate).toLocaleDateString()}</span>
                                <span>{percent}% Used</span>
                            </div>
                            </div>
                        );
                    }) : (
                        <div className="text-center py-6 bg-stone-50 rounded-xl border border-dashed border-stone-200">
                            <Shield size={24} className="mx-auto text-stone-300 mb-2" />
                            <p className="text-stone-400 text-sm mb-2">No active authorizations.</p>
                            <button onClick={() => setIsAuthManagerOpen(true)} className="text-indigo-600 text-xs font-bold hover:underline">
                                Add Authorization
                            </button>
                        </div>
                    )}
                    </div>
                </div>
            </div>

            {/* Center/Right: Clinical Timeline & Programs */}
            <div className="lg:col-span-2 space-y-6">
                
                {/* Active Programs Summary */}
                <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm">
                    <div className="flex justify-between items-center mb-6">
                    <h3 className="font-bold text-stone-800">Clinical Focus Areas</h3>
                    <button onClick={onEditProgram} className="text-indigo-600 text-sm font-bold hover:underline">
                        Manage Targets →
                    </button>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {clientPrograms.length > 0 ? clientPrograms.map(prog => (
                        <div key={prog.id} className="p-4 bg-stone-50 rounded-xl border border-stone-100 flex justify-between items-center">
                            <div>
                                <span className="text-xs font-bold text-stone-400 uppercase">{prog.domain}</span>
                                <h4 className="font-bold text-stone-800">{prog.name}</h4>
                                <span className="text-xs text-stone-500">{prog.targets.length} Active Targets</span>
                            </div>
                            <div className="h-10 w-10 rounded-full bg-white flex items-center justify-center text-stone-300 border border-stone-100">
                                <Activity size={20} />
                            </div>
                        </div>
                    )) : (
                        <div className="col-span-2 text-center py-8 text-stone-400 bg-stone-50 rounded-xl">
                            No programs configured yet.
                        </div>
                    )}
                    </div>
                </div>

                {/* Clinical Timeline (Visual History) */}
                <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
                    <div className="p-6 border-b border-stone-100 bg-stone-50/50 flex justify-between items-center">
                        <h3 className="font-bold text-stone-800 flex items-center">
                            <Activity size={20} className="mr-2 text-indigo-500"/> Clinical Timeline
                        </h3>
                    </div>
                    
                    <div className="p-6">
                        {clientSessions.length === 0 ? (
                            <div className="text-center py-12 text-stone-400 italic">
                                No history found. Schedule a session to begin.
                            </div>
                        ) : (
                            <div className="relative border-l-2 border-stone-100 ml-3 space-y-8">
                                {clientSessions.slice(0, 5).map((session, index) => {
                                    const isComplete = session.status === SessionStatus.COMPLETED;
                                    return (
                                        <div key={session.id} className="relative pl-8 group">
                                            {/* Connector Dot */}
                                            <div className={`absolute -left-[9px] top-0 w-4 h-4 rounded-full border-2 bg-white transition-colors ${isComplete ? 'border-emerald-500 group-hover:bg-emerald-50' : 'border-stone-300'}`}>
                                                {isComplete && <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"></div>}
                                            </div>

                                            {/* Card */}
                                            <div 
                                                onClick={() => setSelectedSession(session)}
                                                className="bg-white border border-stone-200 rounded-xl p-4 shadow-sm hover:shadow-md hover:border-indigo-200 transition-all cursor-pointer"
                                            >
                                                <div className="flex justify-between items-start mb-2">
                                                    <div>
                                                        <span className="text-xs font-bold text-stone-400 uppercase">
                                                            {new Date(session.startTime).toLocaleDateString(undefined, {weekday: 'long', month: 'short', day: 'numeric'})}
                                                        </span>
                                                        <h4 className="font-bold text-stone-800 text-sm mt-0.5">Session: {session.durationMinutes} minutes</h4>
                                                    </div>
                                                    <span className={`px-2 py-0.5 text-[10px] font-bold rounded uppercase ${isComplete ? 'bg-emerald-50 text-emerald-700' : 'bg-stone-100 text-stone-500'}`}>
                                                        {session.status}
                                                    </span>
                                                </div>
                                                
                                                {/* Mini Content Preview */}
                                                {session.notes && (
                                                    <p className="text-xs text-stone-600 line-clamp-2 bg-stone-50 p-2 rounded-lg mb-2 font-serif">
                                                        "{session.notes}"
                                                    </p>
                                                )}

                                                <div className="flex items-center justify-between text-xs text-stone-400">
                                                    <div className="flex space-x-3">
                                                        <span className="flex items-center"><CheckCircle2 size={12} className="mr-1"/> {session.targets.length} Targets</span>
                                                        <span className="flex items-center"><AlertCircle size={12} className="mr-1"/> {session.behaviorLogs.length} Behaviors</span>
                                                    </div>
                                                    <span className="text-indigo-600 font-bold opacity-0 group-hover:opacity-100 transition-opacity flex items-center">
                                                        View Detail <ChevronRight size={12}/>
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>

            </div>
            </div>
        )}

        {activeTab === 'BEHAVIOR' && (
            <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in slide-in-from-right-2 duration-300">
                <div className="flex justify-between items-center">
                    <h2 className="text-lg font-bold text-stone-900 flex items-center">
                        <Zap size={20} className="mr-2 text-amber-500" /> Behavior Reduction Analysis
                    </h2>
                    <div className="flex bg-white border border-stone-200 rounded-lg p-1 text-xs font-bold text-stone-500">
                        <button className="px-3 py-1 bg-stone-100 text-stone-800 rounded">14 Days</button>
                        <button className="px-3 py-1 hover:text-stone-800">30 Days</button>
                        <button className="px-3 py-1 hover:text-stone-800">6 Months</button>
                    </div>
                </div>

                {clientBehaviorLogs.length > 0 ? (
                    <>
                        <div className="grid grid-cols-3 gap-4">
                            <div className="bg-white p-4 rounded-xl border border-stone-200 text-center">
                                <div className="text-2xl font-bold text-stone-800 mb-1">{clientBehaviorLogs.length}</div>
                                <div className="text-xs font-bold text-stone-400 uppercase">Total Incidents</div>
                            </div>
                            <div className="bg-white p-4 rounded-xl border border-stone-200 text-center">
                                <div className="text-2xl font-bold text-stone-800 mb-1">
                                    {Math.round(clientBehaviorLogs.reduce((acc, l) => acc + l.value, 0) / clientBehaviorLogs.length)}
                                </div>
                                <div className="text-xs font-bold text-stone-400 uppercase">Avg Intensity/Dur</div>
                            </div>
                            <div className="bg-white p-4 rounded-xl border border-stone-200 text-center">
                                <div className="text-2xl font-bold text-emerald-600 mb-1">-12%</div>
                                <div className="text-xs font-bold text-stone-400 uppercase">Trend (14d)</div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-6">
                            <BehaviorGraph 
                                logs={clientBehaviorLogs.filter(l => l.behaviorId === 'b1')} 
                                behaviorName="Tantrum (Duration)" 
                                type={BehaviorType.DURATION} 
                            />
                            <BehaviorGraph 
                                logs={clientBehaviorLogs.filter(l => l.behaviorId === 'b2')} 
                                behaviorName="Aggression (Frequency)" 
                                type={BehaviorType.FREQUENCY} 
                            />
                        </div>
                    </>
                ) : (
                    <div className="flex flex-col items-center justify-center p-12 bg-white rounded-2xl border border-dashed border-stone-300">
                        <BarChart2 size={48} className="text-stone-300 mb-4" />
                        <h4 className="text-lg font-bold text-stone-500">No Data Collected</h4>
                        <p className="text-stone-400 text-sm mb-4">Behavior data will appear here once sessions are logged.</p>
                        <button onClick={onScheduleSession} className="text-indigo-600 font-bold text-sm hover:underline">
                            Schedule a Session
                        </button>
                    </div>
                )}
            </div>
        )}

        {activeTab === 'DOCUMENTS' && (
            <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in slide-in-from-right-2 duration-300">
                <div className="flex justify-between items-center">
                    <h2 className="text-lg font-bold text-stone-900">Client Document Hub</h2>
                    <button className="flex items-center px-4 py-2 bg-stone-900 text-white rounded-xl text-sm font-bold hover:bg-stone-800">
                        <Upload size={16} className="mr-2" /> Upload Document
                    </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {clientDocs.length > 0 ? clientDocs.map(doc => (
                        <div key={doc.id} className="bg-white p-5 rounded-xl border border-stone-200 shadow-sm flex items-start justify-between group hover:border-indigo-300 transition-colors">
                            <div className="flex items-start flex-1 min-w-0">
                                <div className={`w-12 h-12 rounded-lg flex items-center justify-center mr-4 flex-shrink-0
                                    ${doc.type === 'CLINICAL' ? 'bg-indigo-50 text-indigo-600' : doc.type === 'INSURANCE' ? 'bg-emerald-50 text-emerald-600' : 'bg-stone-100 text-stone-500'}
                                `}>
                                    <FileText size={24} />
                                </div>
                                <div className="min-w-0">
                                    <h4 className="font-bold text-stone-800 text-sm truncate pr-2">{doc.name}</h4>
                                    <span className="text-xs text-stone-500 uppercase font-medium">{doc.type}</span>
                                    <p className="text-xs text-stone-400 mt-1">Uploaded {new Date(doc.uploadDate).toLocaleDateString()}</p>
                                </div>
                            </div>
                            <div className="flex flex-col items-end space-y-2">
                                {doc.status === 'VALID' ? (
                                    <span className="flex items-center text-[10px] font-bold bg-emerald-50 text-emerald-700 px-2 py-1 rounded-full uppercase">
                                        <FileCheck size={12} className="mr-1" /> Valid
                                    </span>
                                ) : (
                                    <span className="flex items-center text-[10px] font-bold bg-red-50 text-red-700 px-2 py-1 rounded-full uppercase">
                                        <FileWarning size={12} className="mr-1" /> {doc.status}
                                    </span>
                                )}
                                <div className="flex space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button 
                                        onClick={() => handleDocumentAction('VIEW', doc)}
                                        className="p-1.5 text-stone-400 hover:text-indigo-600 hover:bg-stone-100 rounded"
                                        title="View Document"
                                    >
                                        <Eye size={16} />
                                    </button>
                                    <button 
                                        onClick={() => handleDocumentAction('DELETE', doc)}
                                        className="p-1.5 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded"
                                        title="Archive/Delete Document"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            </div>
                        </div>
                    )) : (
                        <div className="col-span-2 text-center py-10 text-stone-400 italic bg-stone-50 rounded-xl border border-stone-200">
                            No documents found.
                        </div>
                    )}
                    
                    <div className="border-2 border-dashed border-stone-200 rounded-xl flex flex-col items-center justify-center p-8 text-stone-400 hover:border-indigo-400 hover:bg-indigo-50 transition-colors cursor-pointer">
                        <Upload size={32} className="mb-2 opacity-50" />
                        <p className="text-sm font-bold">Drag & Drop to Upload</p>
                        <p className="text-xs">PDF, PNG, JPG (Max 10MB)</p>
                    </div>
                </div>
            </div>
        )}

      </div>

      {selectedSession && (
          <SessionDetailModal 
            isOpen={!!selectedSession}
            onClose={() => setSelectedSession(null)}
            session={selectedSession}
          />
      )}

      {selectedDoc && (
          <DocumentViewerModal 
            isOpen={!!selectedDoc}
            onClose={() => setSelectedDoc(null)}
            document={selectedDoc}
          />
      )}

      <AuthManagerModal 
        isOpen={isAuthManagerOpen}
        onClose={() => setIsAuthManagerOpen(false)}
        client={client}
        authorizations={localAuths}
        payers={payers}
        onSaveAuth={handleSaveAuth}
        onDeleteAuth={handleDeleteAuth}
      />

      <EditClientModal 
        isOpen={isEditClientOpen}
        onClose={() => setIsEditClientOpen(false)}
        client={client}
        payers={payers}
        onSave={onUpdateClient}
      />
    </div>
  );
};

export default ClientProfile;
