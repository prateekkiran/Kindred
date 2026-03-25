
import React, { useState, useEffect } from 'react';
import { Payer, PayerRate, Office, RateOverride } from '../types';
import { X, Save, Plus, Trash2, DollarSign, Tag, Clock, MapPin, ChevronDown, ChevronRight, Building2, AlertTriangle } from 'lucide-react';
import { MOCK_OFFICES } from '../mockData'; // In real app, pass offices as prop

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

interface PayerModalProps {
  isOpen: boolean;
  onClose: () => void;
  payer?: Payer | null;
  onSave: (payer: Payer) => void;
  offices?: Office[]; // Pass offices to select for overrides
}

const DEFAULT_RATES: PayerRate[] = [
    { code: '97153', contractRate: 70.00, billRate: 120.00, unitSize: 15, description: 'Adaptive Behavior Treatment', allowedModifiers: [], overrides: [] },
    { code: '97155', contractRate: 100.00, billRate: 150.00, unitSize: 15, description: 'Protocol Modification', allowedModifiers: [], overrides: [] },
];

const PayerModal: React.FC<PayerModalProps> = ({ isOpen, onClose, payer, onSave, offices = MOCK_OFFICES }) => {
  const [formData, setFormData] = useState<Partial<Payer>>({
      name: '',
      type: 'COMMERCIAL',
      filingLimitDays: 90,
      rates: DEFAULT_RATES
  });

  const [expandedRateIndex, setExpandedRateIndex] = useState<number | null>(null);
  const [alertMessage, setAlertMessage] = useState<string | null>(null);

  const showAlert = (msg: string) => setAlertMessage(msg);

  useEffect(() => {
      if (payer) setFormData(payer);
      else setFormData({
          name: '',
          type: 'COMMERCIAL',
          filingLimitDays: 90,
          rates: DEFAULT_RATES
      });
  }, [payer, isOpen]);

  if (!isOpen) return null;

  const handleRateChange = (idx: number, field: keyof PayerRate, value: any) => {
      const newRates = [...(formData.rates || [])];
      
      if (field === 'allowedModifiers') {
          const arr = typeof value === 'string' ? value.split(',').map(s => s.trim()).filter(s => s) : value;
          newRates[idx] = { ...newRates[idx], allowedModifiers: arr };
      } else {
          newRates[idx] = { ...newRates[idx], [field]: value };
      }
      
      setFormData({ ...formData, rates: newRates });
  };

  const addRate = () => {
      setFormData({ ...formData, rates: [...(formData.rates || []), { code: '', contractRate: 0, billRate: 0, unitSize: 15, allowedModifiers: [], overrides: [] }] });
      setExpandedRateIndex((formData.rates?.length || 0));
  };

  const removeRate = (idx: number) => {
      setFormData({ ...formData, rates: (formData.rates || []).filter((_, i) => i !== idx) });
  };

  // --- OVERRIDE LOGIC ---
  const addOverride = (rateIndex: number) => {
      const newRates = [...(formData.rates || [])];
      const overrides = newRates[rateIndex].overrides || [];
      // Default to first office not already used
      const unusedOffice = offices.find(o => !overrides.some(ov => ov.officeId === o.id));
      
      if (unusedOffice) {
          overrides.push({
              officeId: unusedOffice.id,
              contractRate: newRates[rateIndex].contractRate, // Default to base
              billRate: newRates[rateIndex].billRate // Default to base
          });
          newRates[rateIndex] = { ...newRates[rateIndex], overrides };
          setFormData({ ...formData, rates: newRates });
      } else {
          showAlert("All offices already have overrides for this code.");
      }
  };

  const updateOverride = (rateIndex: number, overrideIndex: number, field: keyof RateOverride, value: any) => {
      const newRates = [...(formData.rates || [])];
      if (newRates[rateIndex].overrides) {
          newRates[rateIndex].overrides![overrideIndex] = {
              ...newRates[rateIndex].overrides![overrideIndex],
              [field]: value
          };
          setFormData({ ...formData, rates: newRates });
      }
  };

  const removeOverride = (rateIndex: number, overrideIndex: number) => {
      const newRates = [...(formData.rates || [])];
      if (newRates[rateIndex].overrides) {
          newRates[rateIndex].overrides = newRates[rateIndex].overrides!.filter((_, i) => i !== overrideIndex);
          setFormData({ ...formData, rates: newRates });
      }
  };

  const handleSubmit = () => {
      if (!formData.name) return;
      onSave({
          id: payer?.id || Math.random().toString(36).substr(2, 9),
          ...formData
      } as Payer);
      onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
        
        <div className="px-6 py-4 border-b border-stone-100 flex justify-between items-center bg-stone-50">
          <div>
              <h3 className="font-bold text-lg text-stone-800">{payer ? 'Edit Payer Configuration' : 'Add New Payer'}</h3>
              <p className="text-xs text-stone-500">Define global contracts and regional fee matrices</p>
          </div>
          <button onClick={onClose} className="text-stone-400 hover:text-stone-600 transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-8 bg-stone-50/50">
            
            {/* Basic Info */}
            <section className="bg-white p-6 rounded-xl border border-stone-200 shadow-sm space-y-4">
                <h4 className="text-xs font-bold text-stone-400 uppercase tracking-wide flex items-center">
                    <Building2 size={14} className="mr-2"/> Payer Details
                </h4>
                <div className="grid grid-cols-4 gap-4">
                    <div className="col-span-2">
                        <label className="block text-[10px] font-bold text-stone-500 uppercase mb-1">Payer Name</label>
                        <input 
                            type="text" 
                            value={formData.name} 
                            onChange={e => setFormData({...formData, name: e.target.value})}
                            className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm font-bold"
                            placeholder="e.g. Aetna Better Health"
                        />
                    </div>
                    <div>
                        <label className="block text-[10px] font-bold text-stone-500 uppercase mb-1">Type</label>
                        <select 
                            value={formData.type}
                            onChange={e => setFormData({...formData, type: e.target.value as any})}
                            className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-lg outline-none text-sm"
                        >
                            <option value="COMMERCIAL">Commercial</option>
                            <option value="MEDICAID">Medicaid</option>
                            <option value="SCHOOL">School District</option>
                            <option value="PRIVATE">Private Pay</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-[10px] font-bold text-stone-500 uppercase mb-1">Filing Limit (Days)</label>
                        <input 
                            type="number" 
                            value={formData.filingLimitDays} 
                            onChange={e => setFormData({...formData, filingLimitDays: Number(e.target.value)})}
                            className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-lg outline-none text-sm"
                        />
                    </div>
                </div>
            </section>

            {/* Rate Sheet */}
            <section className="space-y-4">
                <div className="flex justify-between items-end">
                    <div>
                        <h4 className="text-sm font-bold text-stone-800">Fee Schedule & Coding</h4>
                        <p className="text-xs text-stone-500">Define base rates and add office-specific overrides.</p>
                    </div>
                    <button onClick={addRate} className="text-xs flex items-center bg-indigo-600 text-white font-bold hover:bg-indigo-700 px-4 py-2 rounded-lg transition-colors shadow-sm">
                        <Plus size={14} className="mr-1"/> Add Service Code
                    </button>
                </div>
                
                <div className="space-y-3">
                    {formData.rates?.map((rate, idx) => {
                        const isExpanded = expandedRateIndex === idx;
                        return (
                            <div key={idx} className={`bg-white border rounded-xl transition-all ${isExpanded ? 'border-indigo-300 shadow-md' : 'border-stone-200 shadow-sm'}`}>
                                {/* Header Row (Always Visible) */}
                                <div className="p-3 flex items-center justify-between">
                                    <div className="flex items-center space-x-3 flex-1">
                                        <button 
                                            onClick={() => setExpandedRateIndex(isExpanded ? null : idx)}
                                            className="p-1 rounded hover:bg-stone-100 text-stone-400"
                                        >
                                            {isExpanded ? <ChevronDown size={18}/> : <ChevronRight size={18}/>}
                                        </button>
                                        <div className="w-24">
                                            <input 
                                                type="text" 
                                                value={rate.code}
                                                onChange={e => handleRateChange(idx, 'code', e.target.value)}
                                                className="w-full p-2 bg-stone-50 border border-stone-200 rounded-lg font-mono font-bold text-sm"
                                                placeholder="Code"
                                            />
                                        </div>
                                        <div className="flex-1">
                                            <input 
                                                type="text" 
                                                value={rate.description || ''}
                                                onChange={e => handleRateChange(idx, 'description', e.target.value)}
                                                className="w-full p-2 bg-transparent border-b border-transparent hover:border-stone-200 focus:border-indigo-300 outline-none text-sm transition-colors"
                                                placeholder="Description"
                                            />
                                        </div>
                                    </div>

                                    <div className="flex items-center space-x-4">
                                        <div className="text-right">
                                            <label className="text-[9px] font-bold text-stone-400 uppercase block">Base Contract</label>
                                            <div className="relative w-24">
                                                <span className="absolute left-2 top-1.5 text-stone-400 text-xs">$</span>
                                                <input 
                                                    type="number" 
                                                    value={rate.contractRate}
                                                    onChange={e => handleRateChange(idx, 'contractRate', Number(e.target.value))}
                                                    className="w-full pl-5 p-1.5 bg-stone-50 border border-stone-200 rounded text-sm font-bold text-emerald-600 text-right"
                                                />
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <label className="text-[9px] font-bold text-stone-400 uppercase block">Base Bill</label>
                                            <div className="relative w-24">
                                                <span className="absolute left-2 top-1.5 text-stone-400 text-xs">$</span>
                                                <input 
                                                    type="number" 
                                                    value={rate.billRate}
                                                    onChange={e => handleRateChange(idx, 'billRate', Number(e.target.value))}
                                                    className="w-full pl-5 p-1.5 bg-stone-50 border border-stone-200 rounded text-sm font-bold text-stone-700 text-right"
                                                />
                                            </div>
                                        </div>
                                        <div className="w-px h-8 bg-stone-200 mx-2"></div>
                                        <button onClick={() => removeRate(idx)} className="text-stone-300 hover:text-red-500 transition-colors">
                                            <Trash2 size={18} />
                                        </button>
                                    </div>
                                </div>

                                {/* Expanded Details & Overrides */}
                                {isExpanded && (
                                    <div className="border-t border-stone-100 bg-stone-50/50 p-4 rounded-b-xl animate-in slide-in-from-top-2">
                                        
                                        <div className="grid grid-cols-2 gap-4 mb-6">
                                            <div>
                                                <label className="block text-[10px] font-bold text-stone-400 uppercase mb-1">Unit Size (Mins)</label>
                                                <input 
                                                    type="number" 
                                                    value={rate.unitSize}
                                                    onChange={e => handleRateChange(idx, 'unitSize', Number(e.target.value))}
                                                    className="w-full p-2 bg-white border border-stone-200 rounded-lg text-xs"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-[10px] font-bold text-stone-400 uppercase mb-1">Allowed Modifiers (CSV)</label>
                                                <input 
                                                    type="text" 
                                                    value={rate.allowedModifiers?.join(', ') || ''}
                                                    onChange={e => handleRateChange(idx, 'allowedModifiers', e.target.value)}
                                                    className="w-full p-2 bg-white border border-stone-200 rounded-lg text-xs"
                                                    placeholder="HM, 95, XP"
                                                />
                                            </div>
                                        </div>

                                        {/* Overrides Table */}
                                        <div className="bg-white border border-stone-200 rounded-xl overflow-hidden">
                                            <div className="px-4 py-2 bg-stone-100 border-b border-stone-200 flex justify-between items-center">
                                                <h5 className="text-xs font-bold text-stone-500 uppercase flex items-center">
                                                    <MapPin size={12} className="mr-1"/> Regional Rate Overrides
                                                </h5>
                                                <button onClick={() => addOverride(idx)} className="text-[10px] font-bold text-indigo-600 hover:underline">
                                                    + Add Region
                                                </button>
                                            </div>
                                            
                                            {rate.overrides && rate.overrides.length > 0 ? (
                                                <div className="divide-y divide-stone-100">
                                                    {rate.overrides.map((ov, ovIdx) => (
                                                        <div key={ovIdx} className="p-3 flex items-center space-x-3">
                                                            <div className="flex-1">
                                                                <select 
                                                                    value={ov.officeId}
                                                                    onChange={e => updateOverride(idx, ovIdx, 'officeId', e.target.value)}
                                                                    className="w-full p-1.5 bg-stone-50 border border-stone-200 rounded text-xs font-bold"
                                                                >
                                                                    {offices.map(off => (
                                                                        <option key={off.id} value={off.id}>{off.name}</option>
                                                                    ))}
                                                                </select>
                                                            </div>
                                                            <div className="w-24">
                                                                <input 
                                                                    type="number"
                                                                    value={ov.contractRate}
                                                                    onChange={e => updateOverride(idx, ovIdx, 'contractRate', Number(e.target.value))}
                                                                    className="w-full p-1.5 bg-white border border-stone-200 rounded text-xs text-right font-mono"
                                                                    placeholder="Contract"
                                                                />
                                                            </div>
                                                            <div className="w-24">
                                                                <input 
                                                                    type="number"
                                                                    value={ov.billRate}
                                                                    onChange={e => updateOverride(idx, ovIdx, 'billRate', Number(e.target.value))}
                                                                    className="w-full p-1.5 bg-white border border-stone-200 rounded text-xs text-right font-mono"
                                                                    placeholder="Bill"
                                                                />
                                                            </div>
                                                            <button onClick={() => removeOverride(idx, ovIdx)} className="text-stone-300 hover:text-red-500">
                                                                <X size={14}/>
                                                            </button>
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : (
                                                <div className="p-4 text-center text-xs text-stone-400 italic">
                                                    No regional overrides. Base rates apply everywhere.
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </section>

        </div>

        <div className="px-6 py-4 border-t border-stone-100 bg-stone-50 flex justify-end gap-3">
            <button onClick={onClose} className="px-4 py-2 text-stone-500 font-bold hover:text-stone-700">Cancel</button>
            <button onClick={handleSubmit} className="px-6 py-2 bg-stone-900 text-white font-bold rounded-xl hover:bg-stone-800 shadow-lg flex items-center">
                <Save size={16} className="mr-2" /> Save Configuration
            </button>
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

export default PayerModal;
