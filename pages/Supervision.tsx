
import React from 'react';
import { Session, SessionStatus, Staff } from '../types';
import { ClipboardList, CheckCircle, UserCheck, Percent, FileText, ChevronRight } from 'lucide-react';

interface SupervisionProps {
  sessions: Session[];
  staff: Staff[];
  onReviewSession: (session: Session) => void;
  onScheduleObservation: () => void;
}

const Supervision: React.FC<SupervisionProps> = ({ sessions, staff, onReviewSession, onScheduleObservation }) => {
  // 1. Pending Signatures
  const pendingSignatures = sessions.filter(s => 
    s.status === SessionStatus.COMPLETED && !s.signedByBCBA
  );

  // 2. RBT Supervision Tracking (Mock Calc)
  const rbtStats = staff.filter(s => s.role === 'RBT').map(rbt => {
    // Find sessions for this RBT
    const rbtSessions = sessions.filter(s => s.staffId === rbt.id && s.status === SessionStatus.COMPLETED);
    const totalHours = rbtSessions.reduce((acc, s) => acc + (s.durationMinutes / 60), 0);
    const supervisedHours = rbtSessions.filter(s => s.isSupervised).reduce((acc, s) => acc + (s.durationMinutes / 60), 0);
    const percentage = totalHours > 0 ? Math.round((supervisedHours / totalHours) * 100) : 0;
    
    return {
        ...rbt,
        totalHours,
        supervisedHours,
        percentage
    };
  });

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <header>
        <h1 className="text-3xl font-bold text-stone-900 flex items-center">
           <UserCheck className="mr-3 text-indigo-600" size={32} />
           Supervision Hub
        </h1>
        <p className="text-stone-500 mt-2">Manage clinical quality, RBT supervision requirements, and session approvals.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* LEFT COL: Signature Queue */}
        <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
                <div className="p-6 border-b border-stone-100 flex justify-between items-center bg-stone-50">
                    <h3 className="font-bold text-stone-800 flex items-center">
                        <ClipboardList size={20} className="mr-2 text-indigo-500" /> 
                        Pending Note Signatures
                    </h3>
                    <span className="bg-amber-100 text-amber-700 text-xs font-bold px-2 py-1 rounded-full">{pendingSignatures.length} Pending</span>
                </div>
                
                <div className="divide-y divide-stone-100">
                    {pendingSignatures.length === 0 ? (
                        <div className="p-8 text-center text-stone-400">All caught up! No notes pending signature.</div>
                    ) : (
                        pendingSignatures.map(session => (
                            <div key={session.id} className="p-4 hover:bg-stone-50 transition-colors flex justify-between items-center group">
                                <div className="flex items-center">
                                    <div className="w-10 h-10 rounded-xl bg-stone-100 flex items-center justify-center text-stone-400 mr-4">
                                        <FileText size={20} />
                                    </div>
                                    <div>
                                        <p className="font-bold text-stone-800">{session.clientName}</p>
                                        <p className="text-xs text-stone-500">
                                            {new Date(session.startTime).toLocaleDateString()} • {session.durationMinutes} min • RBT: {staff.find(s => s.id === session.staffId)?.name || 'Unknown'}
                                        </p>
                                    </div>
                                </div>
                                <button 
                                    onClick={() => onReviewSession(session)}
                                    className="px-4 py-2 bg-white border border-stone-200 text-stone-600 text-sm font-bold rounded-lg hover:border-indigo-300 hover:text-indigo-600 transition-all shadow-sm"
                                >
                                    Review & Sign
                                </button>
                            </div>
                        ))
                    )}
                </div>
            </div>

            {/* Recent IOA Checks (Placeholder for future expansion) */}
            <div className="bg-white rounded-2xl border border-stone-200 shadow-sm p-6">
                <h3 className="font-bold text-stone-800 mb-4">Recent IOA Checks</h3>
                <div className="grid grid-cols-3 gap-4">
                    <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100 text-center">
                        <div className="text-2xl font-bold text-emerald-700">98%</div>
                        <div className="text-xs font-bold text-emerald-600 uppercase">Avg Agreement</div>
                    </div>
                    <div className="bg-stone-50 p-4 rounded-xl border border-stone-100 text-center">
                        <div className="text-2xl font-bold text-stone-700">12</div>
                        <div className="text-xs font-bold text-stone-400 uppercase">Checks This Month</div>
                    </div>
                     <div className="bg-stone-50 p-4 rounded-xl border border-stone-100 text-center">
                        <div className="text-2xl font-bold text-stone-700">3</div>
                        <div className="text-xs font-bold text-stone-400 uppercase">Below Threshold</div>
                    </div>
                </div>
            </div>
        </div>

        {/* RIGHT COL: 5% Supervision Tracker */}
        <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-stone-200 shadow-sm p-6">
                <h3 className="font-bold text-stone-800 mb-1 flex items-center">
                    <Percent size={20} className="mr-2 text-indigo-500" />
                    RBT 5% Supervision
                </h3>
                <p className="text-xs text-stone-400 mb-6">Monthly requirement status</p>

                <div className="space-y-6">
                    {rbtStats.map(rbt => (
                        <div key={rbt.id}>
                            <div className="flex justify-between items-center mb-1">
                                <span className="font-bold text-sm text-stone-700">{rbt.name}</span>
                                <span className={`text-xs font-bold px-1.5 py-0.5 rounded ${rbt.percentage >= 5 ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                                    {rbt.percentage}% / 5%
                                </span>
                            </div>
                            <div className="w-full h-2 bg-stone-100 rounded-full overflow-hidden mb-1">
                                <div 
                                    className={`h-full rounded-full ${rbt.percentage >= 5 ? 'bg-emerald-500' : 'bg-amber-500'}`}
                                    style={{ width: `${Math.min(100, (rbt.percentage / 5) * 100)}%` }}
                                />
                            </div>
                            <div className="flex justify-between text-[10px] text-stone-400">
                                <span>{rbt.supervisedHours.toFixed(1)} supervised</span>
                                <span>{rbt.totalHours.toFixed(1)} total hrs</span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
            
             <div className="bg-indigo-900 rounded-2xl p-6 text-white shadow-lg shadow-indigo-200">
                <h3 className="font-bold text-lg mb-2">Quality Assurance</h3>
                <p className="text-indigo-200 text-sm mb-4">
                    Schedule your monthly observation overlap to ensure treatment fidelity.
                </p>
                <button 
                    onClick={onScheduleObservation}
                    className="w-full bg-white text-indigo-900 py-2 rounded-xl font-bold text-sm hover:bg-indigo-50 transition-colors"
                >
                    Schedule Observation
                </button>
             </div>
        </div>
      </div>
    </div>
  );
};

export default Supervision;
