
import React, { useState, useMemo } from 'react';
import { Session, SessionStatus } from '../types';
import { BookOpen, Search, CheckCircle2, AlertOctagon, Calendar, User, Clock, FileText, ChevronRight, PenTool, CheckSquare, Square, MoreHorizontal, ShieldCheck, FileDown, Lock, Printer, AlertTriangle } from 'lucide-react';
import SessionNoteBuilder from '../components/SessionNoteBuilder';
import { generateSessionNote } from '../services/geminiService';
import { marked } from 'marked';

const CustomConfirm = ({ isOpen, message, onConfirm, onCancel }: { isOpen: boolean, message: string, onConfirm: () => void, onCancel: () => void }) => {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 bg-stone-900/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden animate-in fade-in zoom-in-95 p-6 text-center">
                <div className="mx-auto w-12 h-12 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mb-4">
                    <AlertTriangle size={24} />
                </div>
                <p className="text-stone-800 font-medium mb-6 whitespace-pre-wrap">{message}</p>
                <div className="flex gap-3">
                    <button onClick={onCancel} className="flex-1 py-2 bg-stone-100 text-stone-700 rounded-xl font-bold hover:bg-stone-200">Cancel</button>
                    <button onClick={() => { onConfirm(); onCancel(); }} className="flex-1 py-2 bg-rose-600 text-white rounded-xl font-bold hover:bg-rose-700">Confirm</button>
                </div>
            </div>
        </div>
    );
};

interface SessionNotesProps {
  sessions: Session[];
  onUpdateSession: (session: Session, scope?: 'SINGLE' | 'SERIES') => void;
}

const SessionNotes: React.FC<SessionNotesProps> = ({ sessions, onUpdateSession }) => {
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'DRAFT' | 'SIGNED'>('ALL');
  const [isGenerating, setIsGenerating] = useState(false);
  const [confirmConfig, setConfirmConfig] = useState<{ isOpen: boolean, message: string, onConfirm: () => void } | null>(null);

  const showConfirm = (message: string, onConfirm: () => void) => {
      setConfirmConfig({ isOpen: true, message, onConfirm });
  };
  
  // Bulk Action State
  const [selectedForBulk, setSelectedForBulk] = useState<Set<string>>(new Set());

  // Filter Logic
  const filteredSessions = useMemo(() => {
    return sessions
      .filter(s => {
        const matchesSearch = s.clientName.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesStatus = filterStatus === 'ALL' 
          ? true 
          : filterStatus === 'SIGNED' ? s.signedByBCBA : !s.signedByBCBA;
        
        // Show all sessions that are completed or explicitly have notes started
        const hasRelevance = s.status === SessionStatus.COMPLETED || (s.notes && s.notes.length > 0);
        
        return matchesSearch && matchesStatus && hasRelevance;
      })
      .sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime());
  }, [sessions, searchTerm, filterStatus]);

  // Derived state: Get only the unsigned sessions visible in the current list
  const actionableDraftsInView = useMemo(() => {
      return filteredSessions.filter(s => !s.signedByBCBA);
  }, [filteredSessions]);

  const selectedSession = sessions.find(s => s.id === selectedSessionId);

  // --- Handlers ---

  const handleNoteChange = (text: string) => {
    if (selectedSession) {
      onUpdateSession({ ...selectedSession, notes: text }, 'SINGLE');
    }
  };

  const handleAIRequest = async () => {
    if (!selectedSession) return;
    setIsGenerating(true);
    const note = await generateSessionNote(selectedSession);
    onUpdateSession({ ...selectedSession, notes: note }, 'SINGLE');
    setIsGenerating(false);
  };

  const handleSignNote = (e?: React.MouseEvent) => {
      e?.stopPropagation();
      if(selectedSession) {
          // Toggle signature (Approve or Revoke)
          const newStatus = !selectedSession.signedByBCBA;
          onUpdateSession({ ...selectedSession, signedByBCBA: newStatus }, 'SINGLE');
      }
  }

  // Bulk Handlers
  const toggleBulkId = (e: React.MouseEvent, id: string) => {
      e.stopPropagation();
      const newSet = new Set(selectedForBulk);
      if (newSet.has(id)) newSet.delete(id);
      else newSet.add(id);
      setSelectedForBulk(newSet);
  };

  const toggleSelectAll = () => {
      // Logic: If all *actionable* drafts are selected, clear all. 
      // Otherwise, select all *actionable* drafts.
      // We ignore signed notes completely.
      
      const allDraftsSelected = actionableDraftsInView.length > 0 && 
                                actionableDraftsInView.every(s => selectedForBulk.has(s.id));

      if (allDraftsSelected) {
          setSelectedForBulk(new Set());
      } else {
          const newSet = new Set<string>();
          actionableDraftsInView.forEach(s => newSet.add(s.id));
          setSelectedForBulk(newSet);
      }
  };

  const handleBulkSign = () => {
      const count = selectedForBulk.size;
      if (count === 0) return;

      showConfirm(`Approve and sign ${count} selected notes as Supervisor?`, () => {
          // Iterate and update.
          // In a real architecture, we would dispatch a single bulk_update API call here.
          const updatesToProcess: Session[] = [];
          
          sessions.forEach(s => {
              if (selectedForBulk.has(s.id) && !s.signedByBCBA) {
                  updatesToProcess.push({ ...s, signedByBCBA: true });
              }
          });

          // Process updates
          updatesToProcess.forEach(s => onUpdateSession(s, 'SINGLE'));
          
          // Clear selection after action
          setSelectedForBulk(new Set());
      });
  };

  const handleExportPDF = async () => {
      if (!selectedSession) return;

      const htmlContent = await marked.parse(selectedSession.notes || 'No content.');
      const printWindow = window.open('', '_blank');
      
      if (printWindow) {
          const content = `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Session Note - ${selectedSession.clientName}</title>
                <script src="https://cdn.tailwindcss.com"><\/script>
                <style>
                    body { padding: 40px; font-family: 'Times New Roman', serif; color: #1f2937; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                    h1 { font-size: 24px; font-weight: bold; margin-bottom: 8px; }
                    .header { margin-bottom: 30px; border-bottom: 2px solid #e5e7eb; padding-bottom: 20px; }
                    .meta-row { display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 14px; }
                    .content { line-height: 1.6; font-size: 14px; }
                    h2, h3 { margin-top: 20px; margin-bottom: 10px; font-weight: bold; font-size: 16px; }
                    ul { list-style-type: disc; margin-left: 20px; margin-bottom: 15px; }
                    .signature { margin-top: 50px; border-top: 1px solid #e5e7eb; padding-top: 10px; }
                    .sig-block { margin-top: 40px; }
                    .stamp { border: 2px solid #059669; color: #059669; padding: 5px 10px; display: inline-block; font-weight: bold; border-radius: 4px; transform: rotate(-3deg); margin-top: 10px;}
                </style>
            </head>
            <body>
                <div class="header">
                    <h1>Clinical Session Note</h1>
                    <div class="meta-row">
                        <span><strong>Client:</strong> ${selectedSession.clientName}</span>
                        <span><strong>Date:</strong> ${new Date(selectedSession.startTime).toLocaleDateString()}</span>
                    </div>
                    <div class="meta-row">
                        <span><strong>Provider:</strong> Sarah L. (RBT)</span>
                        <span><strong>Time:</strong> ${new Date(selectedSession.startTime).toLocaleTimeString()} - ${new Date(new Date(selectedSession.startTime).getTime() + selectedSession.durationMinutes*60000).toLocaleTimeString()} (${selectedSession.durationMinutes} min)</span>
                    </div>
                    <div class="meta-row">
                        <span><strong>Location:</strong> Home</span>
                        <span><strong>Service Code:</strong> ${selectedSession.serviceCode || '97153'}</span>
                    </div>
                </div>
                
                <div class="content prose prose-sm max-w-none">
                    ${htmlContent}
                </div>
                
                <div class="signature">
                    <p style="font-size: 10px; color: #6b7280; margin-bottom: 20px;">I certify that I have provided the services as documented above.</p>
                    
                    <div class="sig-block">
                        <p><strong>Provider Signature:</strong> __________________________</p>
                        <p style="margin-top: 5px;">Sarah L., RBT</p>
                    </div>

                    ${selectedSession.signedByBCBA ? `
                        <div class="sig-block" style="position: relative;">
                            <p><strong>Supervisor Signature:</strong> Dr. Smith, BCBA-D</p>
                            <p style="margin-top: 5px; font-size: 12px; color: #6b7280;">Electronically Signed: ${new Date().toLocaleString()}</p>
                            <div style="position: absolute; top: -10px; left: 200px;">
                                <div class="stamp">SUPERVISOR APPROVED</div>
                            </div>
                        </div>
                    ` : ''}
                </div>
                
                <script>
                    window.onload = function() { setTimeout(function() { window.print(); }, 500); }
                <\/script>
            </body>
            </html>
          `;
          printWindow.document.write(content);
          printWindow.document.close();
      }
  };

  // Calculate Stats
  const totalNotes = sessions.filter(s => s.status === SessionStatus.COMPLETED).length;
  const pendingSignatures = sessions.filter(s => s.status === SessionStatus.COMPLETED && !s.signedByBCBA).length;
  const signedRate = totalNotes > 0 ? Math.round(((totalNotes - pendingSignatures) / totalNotes) * 100) : 100;

  // Determine State of Select All Checkbox
  const isSelectAllChecked = actionableDraftsInView.length > 0 && 
                             actionableDraftsInView.every(s => selectedForBulk.has(s.id));

  return (
    <div className="h-full flex flex-col w-full max-w-full overflow-hidden">
      {/* Header */}
      <div className="p-6 pb-0 flex-shrink-0">
        <header className="flex justify-between items-center mb-6">
            <div>
            <h1 className="text-3xl font-bold text-stone-900 flex items-center">
                <BookOpen className="mr-3 text-indigo-600" size={32} />
                Clinical Documentation Hub
            </h1>
            <p className="text-stone-500 mt-2">Centralized workspace for session notes, reviews, and compliance checks.</p>
            </div>
            
            {/* Quick Stats */}
            <div className="flex space-x-4">
                <div className="bg-white px-4 py-2 rounded-xl border border-stone-200 shadow-sm flex items-center">
                    <div className="p-2 bg-amber-50 rounded-lg text-amber-600 mr-3">
                        <AlertOctagon size={18} />
                    </div>
                    <div>
                        <span className="block text-xs font-bold text-stone-400 uppercase">Pending</span>
                        <span className="text-lg font-bold text-stone-800">{pendingSignatures}</span>
                    </div>
                </div>
                <div className="bg-white px-4 py-2 rounded-xl border border-stone-200 shadow-sm flex items-center">
                    <div className="p-2 bg-emerald-50 rounded-lg text-emerald-600 mr-3">
                        <CheckCircle2 size={18} />
                    </div>
                    <div>
                        <span className="block text-xs font-bold text-stone-400 uppercase">Signed Rate</span>
                        <span className="text-lg font-bold text-stone-800">{signedRate}%</span>
                    </div>
                </div>
            </div>
        </header>
      </div>

      <div className="flex flex-1 overflow-hidden p-6 pt-2">
          {/* LEFT RAIL: The Docket */}
          <div className="w-96 flex flex-col bg-white border border-stone-200 rounded-l-2xl shadow-sm z-10 overflow-hidden">
              <div className="p-4 border-b border-stone-100 bg-white z-10">
                  <div className="relative mb-4">
                      <Search size={16} className="absolute left-3 top-3 text-stone-400" />
                      <input 
                        type="text" 
                        placeholder="Search client notes..." 
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-10 p-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm outline-none focus:border-indigo-300 transition-colors"
                      />
                  </div>
                  
                  {selectedForBulk.size > 0 ? (
                      <div className="flex items-center justify-between bg-indigo-50 p-2 rounded-lg border border-indigo-100 animate-in fade-in slide-in-from-top-2">
                          <span className="text-xs font-bold text-indigo-800 ml-2">{selectedForBulk.size} Selected</span>
                          <button 
                              onClick={handleBulkSign}
                              className="bg-indigo-600 text-white text-xs font-bold px-3 py-1.5 rounded-lg shadow-sm hover:bg-indigo-700 transition-colors flex items-center"
                          >
                              <PenTool size={12} className="mr-1" /> Sign All
                          </button>
                      </div>
                  ) : (
                      <div className="flex bg-stone-100 p-1 rounded-lg">
                          {['ALL', 'DRAFT', 'SIGNED'].map(status => (
                              <button 
                                key={status}
                                onClick={() => setFilterStatus(status as any)}
                                className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-all ${filterStatus === status ? 'bg-white shadow text-stone-800' : 'text-stone-500 hover:text-stone-700'}`}
                              >
                                  {status === 'ALL' ? 'All' : status === 'DRAFT' ? 'Pending' : 'Signed'}
                              </button>
                          ))}
                      </div>
                  )}
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-stone-50 relative">
                  {/* Select All Bar */}
                  {actionableDraftsInView.length > 0 && (
                      <div className="px-4 py-2 bg-stone-50 border-b border-stone-100 flex items-center">
                          <button 
                              onClick={toggleSelectAll}
                              className="text-stone-400 hover:text-indigo-600 transition-colors mr-3"
                              title="Select all draft notes"
                          >
                              {isSelectAllChecked ? <CheckSquare size={16} className="text-indigo-600" /> : <Square size={16} />}
                          </button>
                          <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">
                              Select Drafts ({actionableDraftsInView.length})
                          </span>
                      </div>
                  )}

                  {filteredSessions.length === 0 ? (
                      <div className="p-8 text-center text-stone-400 italic text-sm">
                          No matching notes found.
                      </div>
                  ) : (
                      filteredSessions.map(session => {
                          const isSelected = selectedSessionId === session.id;
                          const isChecked = selectedForBulk.has(session.id);
                          const isSigned = session.signedByBCBA;
                          
                          return (
                              <div 
                                key={session.id}
                                onClick={() => setSelectedSessionId(session.id)}
                                className={`p-4 cursor-pointer transition-colors hover:bg-stone-50 group border-l-4 relative
                                    ${isSelected ? 'bg-indigo-50/50 border-indigo-500' : 'border-transparent'}
                                    ${isSigned ? 'opacity-80' : ''}
                                `}
                              >
                                  <div className="flex items-start">
                                      {/* Selection Checkbox */}
                                      <div className="mt-0.5 mr-3">
                                          {isSigned ? (
                                              <Lock size={16} className="text-stone-300" title="Already Signed" />
                                          ) : (
                                              <button 
                                                  onClick={(e) => toggleBulkId(e, session.id)}
                                                  className="text-stone-300 hover:text-indigo-600 transition-colors"
                                              >
                                                  {isChecked ? <CheckSquare size={16} className="text-indigo-600" /> : <Square size={16} />}
                                              </button>
                                          )}
                                      </div>
                                      
                                      <div className="flex-1 min-w-0">
                                          <div className="flex justify-between items-start mb-1">
                                              <h4 className={`text-sm font-bold truncate ${isSelected ? 'text-indigo-900' : 'text-stone-800'}`}>{session.clientName}</h4>
                                              {isSigned ? (
                                                  <div className="flex items-center text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded text-[10px] font-bold">
                                                      <ShieldCheck size={10} className="mr-1" /> Signed
                                                  </div>
                                              ) : (
                                                  <div className="w-2 h-2 rounded-full bg-amber-400 mt-1" title="Draft"></div>
                                              )}
                                          </div>
                                          <p className="text-xs text-stone-500 mb-2 flex items-center">
                                              <Calendar size={12} className="mr-1"/> {new Date(session.startTime).toLocaleDateString()}
                                          </p>
                                          <p className="text-xs text-stone-400 line-clamp-2 font-serif leading-relaxed">
                                              {session.notes || "No content..."}
                                          </p>
                                      </div>
                                  </div>
                              </div>
                          );
                      })
                  )}
              </div>
          </div>

          {/* MAIN STAGE: The Editor */}
          <div className="flex-1 bg-stone-50 border-y border-r border-stone-200 rounded-r-2xl shadow-inner relative overflow-hidden flex flex-col">
              {selectedSession ? (
                  <>
                    <div className="bg-white border-b border-stone-200 px-6 py-3 flex justify-between items-center flex-shrink-0">
                        <div className="flex items-center space-x-4">
                            <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600 font-bold">
                                {selectedSession.clientName.charAt(0)}
                            </div>
                            <div>
                                <h3 className="font-bold text-stone-800">{selectedSession.clientName}</h3>
                                <div className="flex items-center text-xs text-stone-500 space-x-3">
                                    <span className="flex items-center"><Clock size={12} className="mr-1"/> {selectedSession.durationMinutes} min</span>
                                    <span className="flex items-center"><User size={12} className="mr-1"/> Provider: {selectedSession.staffId}</span>
                                </div>
                            </div>
                        </div>
                        
                        <div className="flex items-center space-x-3">
                            {selectedSession.signedByBCBA && (
                                <button 
                                    onClick={handleExportPDF}
                                    className="flex items-center px-3 py-1.5 rounded-lg border border-stone-200 text-stone-600 text-xs font-bold hover:bg-stone-50 transition-colors shadow-sm"
                                >
                                    <Printer size={14} className="mr-2" /> Export PDF
                                </button>
                            )}

                            <span className={`px-3 py-1.5 rounded-full text-xs font-bold border uppercase transition-colors flex items-center ${selectedSession.signedByBCBA ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-amber-50 text-amber-700 border-amber-100'}`}>
                                {selectedSession.signedByBCBA ? <><Lock size={12} className="mr-1"/> Locked</> : 'Draft Mode'}
                            </span>
                            
                            <button 
                                onClick={handleSignNote}
                                className={`flex items-center px-4 py-2 rounded-lg text-xs font-bold transition-all shadow-sm
                                    ${selectedSession.signedByBCBA 
                                        ? 'bg-white border-2 border-red-100 text-red-600 hover:bg-red-50 hover:border-red-200' 
                                        : 'bg-stone-900 text-white hover:bg-stone-800'}
                                `}
                            >
                                {selectedSession.signedByBCBA ? (
                                    <>Revoke Signature</>
                                ) : (
                                    <><PenTool size={14} className="mr-2"/> Approve & Sign</>
                                )}
                            </button>
                        </div>
                    </div>

                    <div className="flex-1 overflow-hidden relative">
                        <SessionNoteBuilder 
                            session={selectedSession}
                            noteValue={selectedSession.notes}
                            onChange={handleNoteChange}
                            onGenerateAI={handleAIRequest}
                            isGenerating={isGenerating}
                            readOnly={selectedSession.signedByBCBA}
                        />
                        
                        {/* Signature Stamp Overlay */}
                        {selectedSession.signedByBCBA && (
                            <div className="absolute bottom-8 right-8 pointer-events-none animate-in zoom-in-90 duration-300 z-10">
                                <div className="border-4 border-emerald-600/30 rounded-xl p-4 transform -rotate-6 bg-emerald-50/90 backdrop-blur-sm shadow-lg">
                                    <div className="flex items-center text-emerald-800 font-bold uppercase tracking-widest text-xs mb-1">
                                        <ShieldCheck size={16} className="mr-2" />
                                        Approver Signature
                                    </div>
                                    <div className="text-emerald-900 font-handwriting text-xl font-bold">
                                        Dr. Smith, BCBA-D
                                    </div>
                                    <div className="text-[10px] text-emerald-700 mt-1 font-mono">
                                        {new Date().toLocaleDateString()} • Verified
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                  </>
              ) : (
                  <div className="flex flex-col items-center justify-center h-full text-stone-400">
                      <div className="w-24 h-24 bg-stone-200 rounded-full flex items-center justify-center mb-6 opacity-50">
                          <FileText size={48} />
                      </div>
                      <h3 className="text-xl font-bold text-stone-500">Select a Session</h3>
                      <p className="max-w-sm text-center mt-2 text-sm">Choose a session from the list to view, edit, or sign clinical documentation.</p>
                  </div>
              )}
          </div>
      </div>
    </div>
  );
};

export default SessionNotes;
