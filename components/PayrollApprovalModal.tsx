
import React from 'react';
import { X, Lock, CheckCircle2, DollarSign, Clock, Users } from 'lucide-react';

interface PayrollApprovalModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApprove: () => void;
  periodStart: string;
  periodEnd: string;
  summary: {
    totalStaff: number;
    totalHours: number;
    overtimeHours: number;
    totalPayout: number;
  };
}

const PayrollApprovalModal: React.FC<PayrollApprovalModalProps> = ({ 
  isOpen, onClose, onApprove, periodStart, periodEnd, summary 
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="px-6 py-4 border-b border-stone-100 flex justify-between items-center bg-stone-50">
          <div>
             <h3 className="font-bold text-lg text-stone-900">Approve Payroll Run</h3>
             <p className="text-xs text-stone-500">Period: {new Date(periodStart).toLocaleDateString()} - {new Date(periodEnd).toLocaleDateString()}</p>
          </div>
          <button onClick={onClose} className="text-stone-400 hover:text-stone-600 transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="p-6 space-y-6">
            <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl flex items-start">
                <Lock size={20} className="text-amber-600 mt-0.5 mr-3 flex-shrink-0" />
                <p className="text-sm text-amber-800 leading-relaxed">
                    <strong>Action Required:</strong> Approving this run will lock all timesheets for the selected period. Edits will require admin override.
                </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-stone-50 rounded-xl border border-stone-100">
                    <span className="text-[10px] font-bold text-stone-400 uppercase flex items-center mb-1">
                        <Users size={12} className="mr-1" /> Staff Count
                    </span>
                    <span className="text-lg font-bold text-stone-800">{summary.totalStaff}</span>
                </div>
                <div className="p-3 bg-stone-50 rounded-xl border border-stone-100">
                    <span className="text-[10px] font-bold text-stone-400 uppercase flex items-center mb-1">
                        <Clock size={12} className="mr-1" /> Total Hours
                    </span>
                    <span className="text-lg font-bold text-stone-800">{summary.totalHours.toFixed(1)} <span className="text-xs font-normal text-stone-500">({summary.overtimeHours.toFixed(1)} OT)</span></span>
                </div>
            </div>

            <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-xl flex justify-between items-center">
                <span className="text-sm font-bold text-emerald-800 uppercase flex items-center">
                    <DollarSign size={16} className="mr-1" /> Total Payout
                </span>
                <span className="text-2xl font-bold text-emerald-700">${summary.totalPayout.toFixed(2)}</span>
            </div>
        </div>

        <div className="px-6 py-4 bg-stone-50 border-t border-stone-100 flex justify-end space-x-3">
            <button onClick={onClose} className="px-4 py-2 text-stone-500 font-bold hover:text-stone-700">Cancel</button>
            <button 
                onClick={() => { onApprove(); onClose(); }}
                className="bg-stone-900 text-white px-6 py-2 rounded-xl font-bold hover:bg-stone-800 transition-colors shadow-lg flex items-center"
            >
                <CheckCircle2 size={18} className="mr-2" /> Lock & Approve
            </button>
        </div>
      </div>
    </div>
  );
};

export default PayrollApprovalModal;
