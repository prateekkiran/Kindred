
import React, { useState } from 'react';
import { Session } from '../types';
import { X, FileText, CheckCircle, AlertOctagon, MessageSquare, Edit } from 'lucide-react';

interface NoteReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: Session;
  onApprove: (sessionId: string) => void;
  onRequestChanges: (sessionId: string, comment: string) => void;
}

const NoteReviewModal: React.FC<NoteReviewModalProps> = ({ isOpen, onClose, session, onApprove, onRequestChanges }) => {
  const [comment, setComment] = useState('');
  const [mode, setMode] = useState<'VIEW' | 'REQUEST_CHANGES'>('VIEW');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 border-b border-stone-100 flex justify-between items-center bg-stone-50">
          <div className="flex items-center space-x-3">
             <div className="p-2 bg-indigo-100 rounded-lg text-indigo-600">
                <FileText size={20} />
             </div>
             <div>
                <h3 className="font-bold text-lg text-stone-800">Session Note Review</h3>
                <p className="text-xs text-stone-500">{session.clientName} • {new Date(session.startTime).toLocaleDateString()}</p>
             </div>
          </div>
          <button onClick={onClose} className="text-stone-400 hover:text-stone-600 transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1 space-y-6">
           {/* Session Details */}
           <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="p-3 bg-stone-50 rounded-lg">
                 <span className="text-stone-400 text-xs font-bold uppercase block mb-1">Provider</span>
                 <span className="font-bold text-stone-700">Sarah L. (RBT)</span>
              </div>
              <div className="p-3 bg-stone-50 rounded-lg">
                 <span className="text-stone-400 text-xs font-bold uppercase block mb-1">Duration</span>
                 <span className="font-bold text-stone-700">{session.durationMinutes} minutes</span>
              </div>
           </div>

           {/* The Note */}
           <div className="space-y-2">
              <h4 className="font-bold text-stone-700 text-sm uppercase tracking-wide">Clinical Narrative</h4>
              <div className="p-5 bg-stone-50 border border-stone-200 rounded-xl text-stone-800 leading-relaxed font-serif text-sm whitespace-pre-wrap">
                 {session.notes || "No notes recorded for this session."}
              </div>
           </div>

           {/* Request Changes Interface */}
           {mode === 'REQUEST_CHANGES' && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-300">
                 <label className="block text-sm font-bold text-amber-600 mb-2">Correction Required</label>
                 <textarea 
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    className="w-full p-3 border-2 border-amber-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none bg-amber-50/50"
                    placeholder="Describe what needs to be fixed..."
                    rows={3}
                    autoFocus
                 />
              </div>
           )}
        </div>

        <div className="p-6 border-t border-stone-100 bg-stone-50 flex justify-between items-center">
           {mode === 'VIEW' ? (
              <>
                 <button 
                   onClick={() => setMode('REQUEST_CHANGES')}
                   className="flex items-center px-4 py-2.5 text-stone-600 font-bold hover:bg-stone-200 rounded-xl transition-colors"
                 >
                    <Edit size={16} className="mr-2" /> Request Changes
                 </button>
                 <button 
                   onClick={() => onApprove(session.id)}
                   className="flex items-center px-6 py-2.5 bg-emerald-600 text-white font-bold rounded-xl hover:bg-emerald-700 transition-colors shadow-lg shadow-emerald-200"
                 >
                    <CheckCircle size={18} className="mr-2" /> Approve & Sign
                 </button>
              </>
           ) : (
              <>
                 <button 
                   onClick={() => setMode('VIEW')}
                   className="text-stone-500 font-bold hover:text-stone-800"
                 >
                    Cancel
                 </button>
                 <button 
                   onClick={() => onRequestChanges(session.id, comment)}
                   disabled={!comment.trim()}
                   className="flex items-center px-6 py-2.5 bg-amber-600 text-white font-bold rounded-xl hover:bg-amber-700 transition-colors shadow-lg shadow-amber-200 disabled:opacity-50 disabled:shadow-none"
                 >
                    <MessageSquare size={18} className="mr-2" /> Send Feedback
                 </button>
              </>
           )}
        </div>
      </div>
    </div>
  );
};

export default NoteReviewModal;
