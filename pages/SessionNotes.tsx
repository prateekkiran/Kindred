import React, { useMemo, useState, useEffect, useRef } from 'react';
import { Session, SessionStatus } from '../types';
import { BookOpen, Search, CheckCircle2, AlertOctagon, Calendar, User, Clock, FileText, ChevronRight, PenTool, CheckSquare, Square, MoreHorizontal, ShieldCheck, FileDown, Lock, Printer, RefreshCw } from 'lucide-react';
import SessionNoteBuilder from '../components/SessionNoteBuilder';
import { generateSessionNote } from '../services/geminiService';
import { marked } from 'marked';
import { useUIStore } from '../services/stateManager';

// -- LOCAL AUTOSIZER IMPLEMENTATION --
interface AutoSizerProps {
  children: (size: { height: number; width: number }) => React.ReactNode;
}

const AutoSizer = ({ children }: AutoSizerProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ height: 0, width: 0 });

  useEffect(() => {
    if (!ref.current) return;
    
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.target) {
             setSize({ 
                height: entry.target.clientHeight, 
                width: entry.target.clientWidth 
            });
        }
      }
    });
    
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} style={{ width: '100%', height: '100%', overflow: 'hidden' }}>
      {size.height > 0 && size.width > 0 && children(size)}
    </div>
  );
};

// -- LOCAL VIRTUAL LIST IMPLEMENTATION --
// Replaces react-window to avoid React instance conflicts
interface VirtualListProps {
  itemCount: number;
  itemSize: number;
  height: number;
  width: number;
  // Change: Expect a Component Type, not just a render function
  children: React.ComponentType<{ index: number; style: React.CSSProperties }>;
}

const VirtualList = ({ 
  itemCount, 
  itemSize, 
  height, 
  width, 
  children: RowComponent // Rename for JSX usage
}: VirtualListProps) => {
  const [scrollTop, setScrollTop] = useState(0);

  const totalHeight = itemCount * itemSize;
  const startIndex = Math.floor(scrollTop / itemSize);
  const endIndex = Math.min(
    itemCount - 1,
    Math.floor((scrollTop + height) / itemSize) + 5 // Render buffer
  );
  
  const safeStartIndex = Math.max(0, startIndex - 5);

  const items = [];
  for (let i = safeStartIndex; i <= endIndex; i++) {
    items.push(
      <RowComponent
        key={i}
        index={i}
        style={{
          position: 'absolute',
          top: i * itemSize,
          left: 0,
          width: '100%',
          height: itemSize,
        }}
      />
    );
  }

  return (
    <div
      style={{ height, width, overflowY: 'auto', position: 'relative', willChange: 'transform' }}
      onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
    >
      <div style={{ height: totalHeight, position: 'relative' }}>
        {items}
      </div>
    </div>
  );
};

interface SessionNotesProps {
  sessions: Session[];
  onUpdateSession: (session: Session, scope?: 'SINGLE' | 'SERIES') => void;
  onBulkUpdate?: (sessions: Session[]) => void;
  initialSessionId?: string | null;
}

const SessionNotes: React.FC<SessionNotesProps> = ({ sessions, onUpdateSession, onBulkUpdate, initialSessionId }) => {
  // Use Global Store for selections to prevent race conditions
  const { 
      selectedSessionId, 
      setSelectedSessionId, 
      selectedForBulk, 
      toggleBulkSelection, 
      selectAll,
      clearSelection
  } = useUIStore();

  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'DRAFT' | 'SIGNED'>('ALL');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSigning, setIsSigning] = useState(false);

  // Handle Deep Linking (Only on mount or prop change)
  useEffect(() => {
      if (initialSessionId && initialSessionId !== selectedSessionId) {
          setSelectedSessionId(initialSessionId);
      }
  }, [initialSessionId]);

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
          const newStatus = !selectedSession.signedByBCBA;
          onUpdateSession({ ...selectedSession, signedByBCBA: newStatus }, 'SINGLE');
      }
  }

  const toggleSelectAllFn = () => {
      const allDraftsSelected = actionableDraftsInView.length > 0 && 
                                actionableDraftsInView.every(s => selectedForBulk.has(s.id));

      if (allDraftsSelected) {
          clearSelection();
      } else {
          const ids = actionableDraftsInView.map(s => s.id);
          selectAll(ids);
      }
  };

  const handleBulkSign = async () => {
      if (isSigning) return;
      const count = selectedForBulk.size;
      if (count === 0) return;

      // Identify sessions to update from the FULL sessions list, filtered by selection
      const updatesToProcess = sessions.filter(s => 
          selectedForBulk.has(s.id) && !s.signedByBCBA
      ).map(s => ({
          ...s,
          signedByBCBA: true
      }));

      if (updatesToProcess.length === 0) {
          alert("No unsigned drafts selected. Please check your selection.");
          clearSelection();
          return;
      }

      if (confirm(`Approve and sign ${updatesToProcess.length} selected notes as Supervisor?`)) {
          setIsSigning(true);
          
          await new Promise(resolve => setTimeout(resolve, 300)); // UI Feedback delay

          if (onBulkUpdate) {
              onBulkUpdate(updatesToProcess);
          } else {
              updatesToProcess.forEach(s => onUpdateSession(s, 'SINGLE'));
          }
          
          clearSelection();
          setIsSigning(false);
      }
  };

  // Virtualized Row Component
  const SessionRow = ({ index, style }: { index: number, style: React.CSSProperties }) => {
      const session = filteredSessions[index];
      // Safety check for empty data during filter transitions
      if (!session) return null;

      const isSelected = selectedSessionId === session.id;
      const isChecked = selectedForBulk.has(session.id);
      const isSigned = session.signedByBCBA;

      return (
          <div style={style} className="px-2 py-1">
              <div 
                onClick={() => setSelectedSessionId(session.id)}
                className={`p-3 rounded-xl cursor-pointer transition-all border-l-4 relative h-full flex flex-col justify-center
                    ${isSelected ? 'bg-indigo-50 border-indigo-500 shadow-sm' : 'bg-white border-transparent hover:bg-stone-50'}
                    ${isSigned ? 'opacity-80' : ''}
                `}
              >
                  <div className="flex items-start">
                      <div className="mt-0.5 mr-3" onClick={(e) => e.stopPropagation()}>
                          {isSigned ? (
                              <Lock size={16} className="text-stone-300" title="Already Signed" />
                          ) : (
                              <button 
                                  onClick={() => toggleBulkSelection(session.id)}
                                  className="text-stone-300 hover:text-indigo-600 transition-colors"
                              >
                                  {isChecked ? <CheckSquare size={16} className="text-indigo-600" /> : <Square size={16} />}
                              </button>
                          )}
                      </div>
                      
                      <div className="flex-1 min-w-0">
                          <div className="flex justify-between items-start mb-1">
                              <h4 className={`text-sm font-bold truncate ${isSelected ? 'text-indigo-900' : 'text-stone-800'}`}>{session.clientName}</h4>
                              {isSigned && (
                                  <div className="flex items-center text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded text-[10px] font-bold">
                                      <ShieldCheck size={10} className="mr-1" /> Signed
                                  </div>
                              )}
                          </div>
                          <p className="text-xs text-stone-500 flex items-center">
                              <Calendar size={10} className="mr-1"/> {new Date(session.startTime).toLocaleDateString()}
                          </p>
                      </div>
                  </div>
              </div>
          </div>
      );
  };

  const handleExportPDF = async () => {
      if (!selectedSession) return;
      const htmlContent = await marked.parse(selectedSession.notes || 'No content.');
      const printWindow = window.open('', '_blank');
      if (printWindow) {
          const content = `<html><body>${htmlContent}</body></html>`; // Simplified for brevity
          printWindow.document.write(content);
          printWindow.document.close();
          setTimeout(() => printWindow.print(), 500);
      }
  };

  const totalNotes = sessions.filter(s => s.status === SessionStatus.COMPLETED).length;
  const pendingSignatures = sessions.filter(s => s.status === SessionStatus.COMPLETED && !s.signedByBCBA).length;
  const signedRate = totalNotes > 0 ? Math.round(((totalNotes - pendingSignatures) / totalNotes) * 100) : 100;
  const isSelectAllChecked = actionableDraftsInView.length > 0 && actionableDraftsInView.every(s => selectedForBulk.has(s.id));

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
            <div className="flex space-x-4">
                <div className="bg-white px-4 py-2 rounded-xl border border-stone-200 shadow-sm flex items-center">
                    <div className="p-2 bg-amber-50 rounded-lg text-amber-600 mr-3"><AlertOctagon size={18} /></div>
                    <div><span className="block text-xs font-bold text-stone-400 uppercase">Pending</span><span className="text-lg font-bold text-stone-800">{pendingSignatures}</span></div>
                </div>
                <div className="bg-white px-4 py-2 rounded-xl border border-stone-200 shadow-sm flex items-center">
                    <div className="p-2 bg-emerald-50 rounded-lg text-emerald-600 mr-3"><CheckCircle2 size={18} /></div>
                    <div><span className="block text-xs font-bold text-stone-400 uppercase">Signed Rate</span><span className="text-lg font-bold text-stone-800">{signedRate}%</span></div>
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
                              disabled={isSigning}
                              className="bg-indigo-600 text-white text-xs font-bold px-3 py-1.5 rounded-lg shadow-sm hover:bg-indigo-700 transition-colors flex items-center disabled:opacity-70 disabled:cursor-not-allowed"
                          >
                              {isSigning ? <><RefreshCw size={12} className="mr-1 animate-spin" /> Signing...</> : <><PenTool size={12} className="mr-1" /> Sign All</>}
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

              <div className="flex-1 bg-stone-50 relative">
                  {actionableDraftsInView.length > 0 && (
                      <div className="px-4 py-2 bg-stone-50 border-b border-stone-100 flex items-center sticky top-0 z-10">
                          <button onClick={toggleSelectAllFn} className="text-stone-400 hover:text-indigo-600 transition-colors mr-3">
                              {isSelectAllChecked ? <CheckSquare size={16} className="text-indigo-600" /> : <Square size={16} />}
                          </button>
                          <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">Select Drafts ({actionableDraftsInView.length})</span>
                      </div>
                  )}

                  {/* Virtualized List using local VirtualList and AutoSizer */}
                  <AutoSizer children={({ height, width }) => (
                      <VirtualList
                        height={height - (actionableDraftsInView.length > 0 ? 40 : 0)}
                        itemCount={filteredSessions.length}
                        itemSize={88} 
                        width={width}
                        children={SessionRow}
                      />
                    )}
                  />
                  
                  {filteredSessions.length === 0 && (
                      <div className="absolute inset-0 flex items-center justify-center p-8 text-center text-stone-400 italic text-sm">
                          No matching notes found.
                      </div>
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
                            <span className={`px-3 py-1.5 rounded-full text-xs font-bold border uppercase transition-colors flex items-center ${selectedSession.signedByBCBA ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-amber-50 text-amber-700 border-amber-100'}`}>
                                {selectedSession.signedByBCBA ? <><Lock size={12} className="mr-1"/> Locked</> : 'Draft Mode'}
                            </span>
                            <button onClick={handleSignNote} className={`flex items-center px-4 py-2 rounded-lg text-xs font-bold transition-all shadow-sm ${selectedSession.signedByBCBA ? 'bg-white border-2 border-red-100 text-red-600 hover:bg-red-50' : 'bg-stone-900 text-white hover:bg-stone-800'}`}>
                                {selectedSession.signedByBCBA ? <>Revoke Signature</> : <><PenTool size={14} className="mr-2"/> Approve & Sign</>}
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
                    </div>
                  </>
              ) : (
                  <div className="flex flex-col items-center justify-center h-full text-stone-400">
                      <div className="w-24 h-24 bg-stone-200 rounded-full flex items-center justify-center mb-6 opacity-50"><FileText size={48} /></div>
                      <h3 className="text-xl font-bold text-stone-500">Select a Session</h3>
                      <p className="max-w-sm text-center mt-2 text-sm">Choose a session to view, edit, or sign.</p>
                  </div>
              )}
          </div>
      </div>
    </div>
  );
};

export default SessionNotes;