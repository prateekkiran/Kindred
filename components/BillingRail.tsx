
import React, { useMemo } from 'react';
import { ShieldCheck, AlertTriangle, AlertOctagon, CheckCircle2, X } from 'lucide-react';
import { Session } from '../types';

interface BillingRailProps {
  session: Session;
  isOpen: boolean;
  onClose: () => void;
}

const BillingRail: React.FC<BillingRailProps> = ({ session, isOpen, onClose }) => {
  // Mock validation logic
  const validations = useMemo(() => {
    const checks = [];
    
    // Check 1: Note structure (Looking for markdown headers from SessionNoteBuilder)
    const hasInterventions = session.notes.includes('**Interventions');
    const hasNarrative = session.notes.includes('**Narrative**') || session.notes.includes('**S (Subjective)');
    const hasPlan = session.notes.includes('**Plan') || session.notes.includes('**P (Plan)');

    if (!hasInterventions) {
        checks.push({ type: 'warning', message: 'Missing "Interventions" section header.' });
    }
    if (!hasNarrative) {
        checks.push({ type: 'error', message: 'Missing Clinical Narrative/Subjective section.' });
    }
    if (!hasPlan) {
        checks.push({ type: 'warning', message: 'Missing Future Plan.' });
    }

    if (hasInterventions && hasNarrative && hasPlan) {
        checks.push({ type: 'success', message: 'Documentation structure complete.' });
    }

    // Check 2: Auth limits (Mock)
    if (session.clientName === "Emma S.") {
       checks.push({ type: 'warning', message: 'Client at 90% authorization utilization.' });
    } else {
       checks.push({ type: 'success', message: 'Within authorized units.' });
    }

    // Check 3: Targets
    if (session.targets.length === 0) {
        checks.push({ type: 'error', message: 'No targets logged for session.' });
    } else {
        const trialsCount = session.targets.reduce((acc, t) => acc + t.trials.length, 0);
        if (trialsCount < 10) {
            checks.push({ type: 'warning', message: 'Low trial count (<10).' });
        }
    }

    return checks;
  }, [session]);

  const statusColor = validations.some(c => c.type === 'error') 
    ? 'bg-inverse-01 border-inverse-02 text-inverse-02' 
    : validations.some(c => c.type === 'warning')
      ? 'bg-amber-50 border-amber-300 text-amber-800'
      : 'bg-emerald-50 border-emerald-200 text-emerald-800';

  return (
    <>
        {/* Backdrop for auto-hide */}
        {isOpen && (
            <div 
                className="fixed inset-0 z-40 bg-stone-900/10 backdrop-blur-[1px]" 
                onClick={onClose}
            ></div>
        )}
        
        <div className={`fixed top-0 right-0 h-full w-80 bg-white shadow-2xl z-50 transform transition-transform duration-300 ease-in-out border-l border-stone-200 flex flex-col
          ${isOpen ? 'translate-x-0' : 'translate-x-full'}
        `}>
          <div className={`p-4 border-b flex items-center justify-between ${statusColor} transition-colors duration-500`}>
            <div className="flex items-center space-x-2">
              <ShieldCheck size={20} />
              <span className="font-bold text-sm tracking-tight">Billing Integrity</span>
            </div>
            <button onClick={onClose} className="p-1 rounded hover:bg-black/10 transition-colors">
                <X size={18} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {validations.map((check, idx) => (
              <div key={idx} className="flex items-start space-x-3 p-3 rounded-lg border border-stone-100 bg-stone-50 hover:bg-white transition-all hover:shadow-sm">
                <div className="mt-0.5">
                  {check.type === 'error' && <AlertOctagon size={16} className="text-red-600" />}
                  {check.type === 'warning' && <AlertTriangle size={16} className="text-amber-500" />}
                  {check.type === 'success' && <CheckCircle2 size={16} className="text-emerald-500" />}
                </div>
                <p className="text-xs text-stone-600 leading-relaxed">{check.message}</p>
              </div>
            ))}
            
            {/* Contextual Upsell/Education (Support Tokens) */}
            <div className="mt-8 p-4 bg-support-01 rounded-xl border border-blue-200">
               <h4 className="text-support-02 font-bold text-xs mb-1">MENTORSHIP TIP</h4>
               <p className="text-blue-800 text-xs">
                 When selecting interventions, ensure you list specific prompts (e.g., 'Gestural') if data indicates high prompting levels.
               </p>
            </div>
          </div>

          <div className="p-4 border-t border-stone-100 bg-stone-50">
            <div className="flex justify-between items-center mb-2">
               <span className="text-xs text-stone-500 font-medium">Claim Readiness</span>
               <span className="text-xs font-bold text-stone-700">
                 {Math.round((validations.filter(v => v.type === 'success').length / validations.length) * 100)}%
               </span>
            </div>
            <div className="w-full bg-stone-200 rounded-full h-1.5">
              <div 
                className="bg-indigo-600 h-1.5 rounded-full transition-all duration-500" 
                style={{ width: `${(validations.filter(v => v.type === 'success').length / validations.length) * 100}%` }}
              />
            </div>
          </div>
        </div>
    </>
  );
};

export default BillingRail;
