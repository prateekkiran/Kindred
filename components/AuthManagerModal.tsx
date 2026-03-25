
import React, { useState, useEffect } from 'react';
import { Authorization, Payer, Client } from '../types';
import { X, Plus, Calendar, Clock, AlertTriangle, ShieldCheck, CheckCircle2, Trash2 } from 'lucide-react';

const CustomAlert = ({ isOpen, message, onClose }: { isOpen: boolean, message: string, onClose: () => void }) => {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 bg-stone-900/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden animate-in fade-in zoom-in-95 p-6 text-center">
                <div className="mx-auto w-12 h-12 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center mb-4">
                    <AlertTriangle size={24} />
                </div>
                <p className="text-stone-800 font-medium mb-6 whitespace-pre-wrap">{message}</p>
                <button onClick={onClose} className="w-full py-2 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700">OK</button>
            </div>
        </div>
    );
};

interface AuthManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  client: Client;
  authorizations: Authorization[];
  payers: Payer[];
  onSaveAuth: (auth: Authorization) => void;
  onDeleteAuth: (id: string) => void;
  prefillAuth?: Partial<Authorization>;
  startInCreateMode?: boolean;
}

const AuthManagerModal: React.FC<AuthManagerModalProps> = ({ 
    isOpen, 
    onClose, 
    client, 
    authorizations, 
    payers, 
    onSaveAuth, 
    onDeleteAuth,
    prefillAuth,
    startInCreateMode = false
}) => {
  const [view, setView] = useState<'LIST' | 'FORM'>(startInCreateMode ? 'FORM' : 'LIST');
  const [editingAuth, setEditingAuth] = useState<Authorization | null>(null);
  const [alertMessage, setAlertMessage] = useState<string | null>(null);

  const showAlert = (msg: string) => setAlertMessage(msg);

  // Form State
  const [payerName, setPayerName] = useState('');
  const [authNumber, setAuthNumber] = useState('');
  const [serviceCode, setServiceCode] = useState('97153');
  const [totalHours, setTotalHours] = useState(0);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [notes, setNotes] = useState('');

  // Group auths by Number for cleaner display
  const groupedAuths = React.useMemo<Record<string, Authorization[]>>(() => {
      const groups: Record<string, Authorization[]> = {};
      authorizations.filter(a => a.clientId === client.id).forEach(auth => {
          const key = auth.authNumber || 'Ungrouped';
          if (!groups[key]) groups[key] = [];
          groups[key].push(auth);
      });
      return groups;
  }, [authorizations, client.id]);

  useEffect(() => {
      if (isOpen && startInCreateMode) {
          setView('FORM');
          setEditingAuth(null);
      } else if (isOpen && !startInCreateMode) {
          setView('LIST');
      }
  }, [isOpen, startInCreateMode]);

  useEffect(() => {
      if (editingAuth) {
          setPayerName(editingAuth.payer);
          setAuthNumber(editingAuth.authNumber || '');
          setServiceCode(editingAuth.serviceCode);
          setTotalHours(editingAuth.totalHours);
          setStartDate(editingAuth.startDate);
          setEndDate(editingAuth.endDate);
          setNotes(editingAuth.notes || '');
      } else {
          // Reset form for new or prefill
          // Prioritize prefill > client policy > client root payer
          const defaultPayer = prefillAuth?.payer || client.policies?.[0]?.payerName || client.payerName || '';
          
          setPayerName(defaultPayer);
          setAuthNumber(prefillAuth?.authNumber || '');
          setServiceCode(prefillAuth?.serviceCode || '97153');
          setTotalHours(prefillAuth?.totalHours || 0);
          
          const defaultStart = prefillAuth?.startDate || new Date().toISOString().split('T')[0];
          setStartDate(defaultStart);
          
          // Default end date to 6 months out if not provided, for convenience
          if (prefillAuth?.endDate) {
              setEndDate(prefillAuth.endDate);
          } else {
              const d = new Date(defaultStart);
              d.setMonth(d.getMonth() + 6);
              setEndDate(d.toISOString().split('T')[0]);
          }
          
          setNotes(prefillAuth?.notes || '');
      }
  }, [editingAuth, client, isOpen, prefillAuth]);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const generateUUID = () => {
      if (typeof crypto !== 'undefined' && crypto.randomUUID) {
          return crypto.randomUUID();
      }
      return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
          const r = Math.random() * 16 | 0, v = c == 'x' ? r : (r & 0x3 | 0x8);
          return v.toString(16);
      });
  };

  const handleSubmit = () => {
      if (!payerName || !serviceCode || !startDate || !endDate) return;

      const newAuth: Authorization = {
          id: editingAuth ? editingAuth.id : generateUUID(),
          authNumber: authNumber,
          clientId: client.id,
          clientName: client.name,
          payer: payerName,
          serviceCode,
          totalHours,
          usedHours: editingAuth ? editingAuth.usedHours : 0,
          startDate,
          endDate,
          status: 'ACTIVE', // Simple logic
          notes
      };
      
      onSaveAuth(newAuth);
      
      // If we were in "Quick Create" mode, we likely want to close the whole modal or go back to list
      // The parent handles closing if desired, but we reset view here
      setView('LIST');
      setEditingAuth(null);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-stone-900/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 flex flex-col h-[80vh]">
        
        <div className="px-6 py-4 border-b border-stone-100 flex justify-between items-center bg-stone-50">
          <div>
             <h3 className="font-bold text-lg text-stone-900">Authorization Management</h3>
             <p className="text-xs text-stone-500">Manage approved units for {client.name}</p>
          </div>
          <button onClick={onClose} className="text-stone-400 hover:text-stone-600 transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 bg-warm-gray-10">
            {view === 'LIST' ? (
                <div className="space-y-6">
                    <div className="flex justify-between items-center">
                        <h4 className="font-bold text-stone-700 text-sm uppercase tracking-wide">Active Authorizations</h4>
                        <button 
                            onClick={() => { setEditingAuth(null); setView('FORM'); }}
                            className="bg-indigo-600 text-white text-xs font-bold px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors flex items-center"
                        >
                            <Plus size={14} className="mr-1" /> Add New Auth
                        </button>
                    </div>

                    {Object.keys(groupedAuths).length === 0 ? (
                        <div className="text-center py-12 border-2 border-dashed border-stone-200 rounded-xl bg-stone-50/50">
                            <ShieldCheck size={32} className="mx-auto text-stone-300 mb-2" />
                            <p className="text-stone-400 text-sm font-bold">No authorizations on file.</p>
                        </div>
                    ) : (
                        Object.entries(groupedAuths).map(([authNum, auths]: [string, Authorization[]]) => (
                            <div key={authNum} className="bg-white border border-stone-200 rounded-xl shadow-sm overflow-hidden">
                                <div className="bg-stone-50 px-4 py-3 border-b border-stone-100 flex justify-between items-center">
                                    <div className="flex items-center space-x-3">
                                        <div className="bg-white border border-stone-200 p-1.5 rounded-lg">
                                            <ShieldCheck size={16} className="text-indigo-600" />
                                        </div>
                                        <div>
                                            <h5 className="text-sm font-bold text-stone-800">{authNum === 'Ungrouped' ? 'Individual Auth' : `Auth #${authNum}`}</h5>
                                            <p className="text-[10px] text-stone-500 font-bold uppercase">{auths[0].payer}</p>
                                        </div>
                                    </div>
                                    <div className="text-xs text-stone-500">
                                        {new Date(auths[0].startDate).toLocaleDateString()} - {new Date(auths[0].endDate).toLocaleDateString()}
                                    </div>
                                </div>
                                <div className="divide-y divide-stone-100">
                                    {auths.map(auth => {
                                        const percent = auth.totalHours > 0 ? Math.round((auth.usedHours / auth.totalHours) * 100) : 0;
                                        return (
                                            <div key={auth.id} className="p-4 flex items-center justify-between hover:bg-stone-50 transition-colors group">
                                                <div className="flex items-center space-x-4 flex-1">
                                                    <div className="w-16">
                                                        <span className="bg-indigo-50 text-indigo-700 px-2 py-1 rounded text-xs font-mono font-bold border border-indigo-100 block text-center">
                                                            {auth.serviceCode}
                                                        </span>
                                                    </div>
                                                    <div className="flex-1">
                                                        <div className="flex items-center justify-between mb-1">
                                                            <span className="text-xs font-bold text-stone-700">{auth.usedHours.toFixed(1)} / {auth.totalHours} hrs</span>
                                                            <span className={`text-[10px] font-bold ${percent > 90 ? 'text-red-500' : 'text-emerald-500'}`}>{percent}%</span>
                                                        </div>
                                                        <div className="w-full h-1.5 bg-stone-100 rounded-full overflow-hidden">
                                                            <div className={`h-full rounded-full ${percent > 90 ? 'bg-red-500' : 'bg-emerald-500'}`} style={{width: `${percent}%`}}></div>
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="flex space-x-2 ml-4">
                                                    {confirmDeleteId === auth.id ? (
                                                        <div className="flex items-center space-x-2 animate-in fade-in slide-in-from-right-2">
                                                            <span className="text-[10px] font-bold text-red-500 uppercase">Confirm?</span>
                                                            <button 
                                                                onClick={() => { onDeleteAuth(auth.id); setConfirmDeleteId(null); }}
                                                                className="bg-red-500 text-white text-[10px] px-2 py-1 rounded font-bold hover:bg-red-600"
                                                            >
                                                                Yes
                                                            </button>
                                                            <button 
                                                                onClick={() => setConfirmDeleteId(null)}
                                                                className="bg-stone-200 text-stone-600 text-[10px] px-2 py-1 rounded font-bold hover:bg-stone-300"
                                                            >
                                                                No
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <>
                                                            <button onClick={() => { setEditingAuth(auth); setView('FORM'); }} className="text-xs text-stone-500 hover:text-indigo-600 font-bold underline">Edit</button>
                                                            <button 
                                                                onClick={() => setConfirmDeleteId(auth.id)} 
                                                                className="text-xs text-stone-400 hover:text-red-600 p-1 rounded-md hover:bg-stone-100 transition-colors"
                                                                title="Delete Authorization"
                                                            >
                                                                <Trash2 size={16} />
                                                            </button>
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        ))
                    )}
                </div>
            ) : (
                <div className="max-w-2xl mx-auto space-y-6 animate-in slide-in-from-right-4">
                    <h4 className="text-lg font-bold text-stone-800 border-b border-stone-200 pb-2">
                        {editingAuth ? 'Edit Authorization Line Item' : 'New Authorization Entry'}
                    </h4>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="col-span-2">
                            <div className="flex justify-between items-center mb-2">
                                <label className="block text-xs font-bold text-stone-500 uppercase">Payer / Policy</label>
                                {(!client.policies || client.policies.length === 0) && (
                                    <button 
                                        onClick={() => {
                                            // This is a bit tricky since we need to open the other modal
                                            // For now, we'll just show a message, but we could trigger a callback
                                            showAlert("Please go to the 'Edit Client' modal to add an insurance policy first.");
                                        }}
                                        className="text-[10px] font-bold text-indigo-600 hover:underline"
                                    >
                                        + Add Policy in Master Profile
                                    </button>
                                )}
                            </div>
                            {(!client.policies || client.policies.length === 0) ? (
                                <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-amber-700 text-sm flex flex-col items-center text-center">
                                    <AlertTriangle size={24} className="mb-2 text-amber-500" />
                                    <p className="font-bold mb-1">No insurance policies found</p>
                                    <p className="text-xs opacity-80">Authorizations must be linked to a valid insurance policy on the client's master profile.</p>
                                </div>
                            ) : (
                                <select 
                                    value={payerName}
                                    onChange={(e) => setPayerName(e.target.value)}
                                    className="w-full p-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm"
                                >
                                    <option value="">-- Select Policy --</option>
                                    {client.policies.map(pol => (
                                        <option key={pol.id} value={pol.payerName}>{pol.payerName} ({pol.relationship}) - ID: {pol.memberId}</option>
                                    ))}
                                </select>
                            )}
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Authorization Number</label>
                            <input 
                                type="text" 
                                value={authNumber}
                                onChange={(e) => setAuthNumber(e.target.value)}
                                className="w-full p-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm"
                                placeholder="e.g. AUTH-12345"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Service Code</label>
                            <select 
                                value={serviceCode}
                                onChange={(e) => setServiceCode(e.target.value)}
                                className="w-full p-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm"
                            >
                                <option value="97153">97153 - Adaptive Behavior</option>
                                <option value="97155">97155 - Protocol Mod</option>
                                <option value="97151">97151 - Assessment</option>
                                <option value="97156">97156 - Family Guidance</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Total Authorized Hours</label>
                            <div className="relative">
                                <Clock size={16} className="absolute left-3 top-3.5 text-stone-400" />
                                <input 
                                    type="number" 
                                    value={totalHours}
                                    onChange={(e) => setTotalHours(Number(e.target.value))}
                                    className="w-full pl-10 p-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Effective Dates</label>
                            <div className="flex space-x-2">
                                <input 
                                    type="date" 
                                    value={startDate}
                                    onChange={(e) => setStartDate(e.target.value)}
                                    className="w-full p-3 bg-white border border-stone-200 rounded-xl outline-none text-xs"
                                />
                                <input 
                                    type="date" 
                                    value={endDate}
                                    onChange={(e) => setEndDate(e.target.value)}
                                    className="w-full p-3 bg-white border border-stone-200 rounded-xl outline-none text-xs"
                                />
                            </div>
                        </div>

                        <div className="col-span-2">
                            <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Notes / Limitations</label>
                            <textarea 
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                className="w-full p-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm h-24 resize-none"
                                placeholder="e.g. Max 10 hours per week..."
                            />
                        </div>
                    </div>

                    <div className="flex justify-end space-x-3 pt-4 border-t border-stone-100">
                        <button onClick={() => setView('LIST')} className="px-4 py-2 text-stone-500 font-bold hover:text-stone-700">Cancel</button>
                        <button 
                            onClick={handleSubmit} 
                            disabled={!client.policies || client.policies.length === 0}
                            className={`px-6 py-2 font-bold rounded-xl transition-colors shadow-lg ${
                                (!client.policies || client.policies.length === 0) 
                                ? 'bg-stone-300 text-stone-500 cursor-not-allowed' 
                                : 'bg-stone-900 text-white hover:bg-stone-800'
                            }`}
                        >
                            {editingAuth ? 'Update Line Item' : 'Add Line Item'}
                        </button>
                    </div>
                </div>
            )}
        </div>

      </div>
      
      <CustomAlert 
          isOpen={alertMessage !== null} 
          message={alertMessage || ''} 
          onClose={() => setAlertMessage(null)} 
      />
    </div>
  );
};

export default AuthManagerModal;
