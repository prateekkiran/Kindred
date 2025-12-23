import React, { useState } from 'react';
import { Authorization } from '../types';
import { X, Calendar, Clock, CheckCircle2 } from 'lucide-react';

interface AuthRenewalModalProps {
  isOpen: boolean;
  onClose: () => void;
  auth: Authorization;
  onRenew: (id: string, newTotal: number, newEndDate: string) => void;
}

const AuthRenewalModal: React.FC<AuthRenewalModalProps> = ({ isOpen, onClose, auth, onRenew }) => {
  const [newTotal, setNewTotal] = useState(auth.totalHours);
  const [newEndDate, setNewEndDate] = useState('');

  if (!isOpen) return null;

  const handleSubmit = () => {
    if (!newEndDate) return;
    onRenew(auth.id, newTotal, newEndDate);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="px-6 py-4 border-b border-stone-100 flex justify-between items-center bg-stone-50">
          <div>
             <h3 className="font-bold text-lg text-stone-800">Renew Authorization</h3>
             <p className="text-xs text-stone-500">{auth.clientName} • {auth.serviceCode}</p>
          </div>
          <button onClick={onClose} className="text-stone-400 hover:text-stone-600 transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="p-6 space-y-6">
           <div className="flex items-center p-3 bg-indigo-50 text-indigo-700 rounded-lg text-sm border border-indigo-100">
              <span className="font-bold mr-2">Current:</span> 
              <span>{auth.usedHours.toFixed(1)} / {auth.totalHours} hours used. Expires {new Date(auth.endDate).toLocaleDateString()}.</span>
           </div>

           <div>
              <label className="block text-xs font-bold text-stone-500 uppercase mb-2">New Total Authorized Hours</label>
              <div className="relative">
                 <Clock className="absolute left-3 top-3 text-stone-400" size={18} />
                 <input 
                   type="number" 
                   value={newTotal}
                   onChange={(e) => setNewTotal(Number(e.target.value))}
                   className="w-full pl-10 p-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-bold text-lg"
                 />
              </div>
           </div>

           <div>
              <label className="block text-xs font-bold text-stone-500 uppercase mb-2">New Expiration Date</label>
              <div className="relative">
                 <Calendar className="absolute left-3 top-3 text-stone-400" size={18} />
                 <input 
                   type="date" 
                   value={newEndDate}
                   onChange={(e) => setNewEndDate(e.target.value)}
                   className="w-full pl-10 p-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
                 />
              </div>
           </div>
        </div>

        <div className="px-6 py-4 bg-stone-50 border-t border-stone-100 flex justify-end">
           <button onClick={onClose} className="px-4 py-2 text-stone-500 font-bold hover:text-stone-700 mr-2">Cancel</button>
           <button 
             onClick={handleSubmit}
             className="bg-indigo-600 text-white px-6 py-2 rounded-xl font-bold hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200 flex items-center"
           >
             <CheckCircle2 size={18} className="mr-2" /> Confirm Renewal
           </button>
        </div>
      </div>
    </div>
  );
};

export default AuthRenewalModal;