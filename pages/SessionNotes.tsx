
import React, { useState, useMemo } from 'react';
import { Session, SessionStatus } from '../types';
import { BookOpen, Search, CheckCircle2, AlertOctagon, Calendar, User, Clock, FileText, ChevronRight, PenTool } from 'lucide-react';
import SessionNoteBuilder from '../components/SessionNoteBuilder';
import { generateSessionNote } from '../services/geminiService';

interface SessionNotesProps {
  sessions: Session[];
  onUpdateSession: (session: Session, scope?: 'SINGLE' | 'SERIES') => void;
}

const SessionNotes: React.FC<SessionNotesProps> = ({ sessions, onUpdateSession }) => {
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'DRAFT' | 'SIGNED'>('ALL');
  const [isGenerating, setIsGenerating] = useState(false);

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

  const selectedSession = sessions.find(s => s.id === selectedSessionId);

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

  const handleSignNote = () => {
      if(selectedSession) {
          if(confirm("Sign this note? This will mark it as reviewed.")) {
              onUpdateSession({ ...selectedSession, signedByBCBA: true }, 'SINGLE');
          }
      }
  }

  // Calculate Stats
  const totalNotes = sessions.filter(s => s.status === SessionStatus.COMPLETED).length;
  const pendingSignatures = sessions.filter(s => s.status === SessionStatus.COMPLETED && !s.signedByBCBA).length;
  const signedRate = totalNotes > 0 ? Math.round(((totalNotes - pendingSignatures) / totalNotes) * 100) : 100;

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
          <div className="w-96 flex flex-col bg-white border border-stone-200 rounded-l-2xl shadow-sm z-10">
              <div className="p-4 border-b border-stone-100">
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
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-stone-50">
                  {filteredSessions.length === 0 ? (
                      <div className="p-8 text-center text-stone-400 italic text-sm">
                          No matching notes found.
                      </div>
                  ) : (
                      filteredSessions.map(session => (
                          <div 
                            key={session.id}
                            onClick={() => setSelectedSessionId(session.id)}
                            className={`p-4 cursor-pointer transition-colors hover:bg-stone-50 group border-l-4 ${selectedSessionId === session.id ? 'bg-indigo-50/50 border-indigo-500' : 'border-transparent'}`}
                          >
                              <div className="flex justify-between items-start mb-1">
                                  <h4 className={`text-sm font-bold ${selectedSessionId === session.id ? 'text-indigo-900' : 'text-stone-800'}`}>{session.clientName}</h4>
                                  {session.signedByBCBA ? (
                                      <CheckCircle2 size={14} className="text-emerald-500" />
                                  ) : (
                                      <span className="w-2 h-2 rounded-full bg-amber-400 mt-1"></span>
                                  )}
                              </div>
                              <p className="text-xs text-stone-500 mb-2 flex items-center">
                                  <Calendar size={12} className="mr-1"/> {new Date(session.startTime).toLocaleDateString()}
                              </p>
                              <p className="text-xs text-stone-400 line-clamp-2 font-serif leading-relaxed">
                                  {session.notes || "No content..."}
                              </p>
                          </div>
                      ))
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
                            <span className={`px-3 py-1 rounded-full text-xs font-bold border uppercase ${selectedSession.signedByBCBA ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-amber-50 text-amber-700 border-amber-100'}`}>
                                {selectedSession.signedByBCBA ? 'Signed & Locked' : 'Draft Mode'}
                            </span>
                            {!selectedSession.signedByBCBA && (
                                <button 
                                    onClick={handleSignNote}
                                    className="bg-stone-900 text-white px-4 py-2 rounded-lg text-xs font-bold hover:bg-stone-700 transition-colors shadow-sm flex items-center"
                                >
                                    <PenTool size={14} className="mr-2"/> Sign Note
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="flex-1 overflow-hidden">
                        <SessionNoteBuilder 
                            session={selectedSession}
                            noteValue={selectedSession.notes}
                            onChange={handleNoteChange}
                            onGenerateAI={handleAIRequest}
                            isGenerating={isGenerating}
                        />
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
