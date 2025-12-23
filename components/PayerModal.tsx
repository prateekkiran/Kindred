
import React, { useState, useEffect } from 'react';
import { Payer, PayerRate } from '../types';
import { X, Save, Plus, Trash2, DollarSign, Tag, Clock } from 'lucide-react';

interface PayerModalProps {
  isOpen: boolean;
  onClose: () => void;
  payer?: Payer | null;
  onSave: (payer: Payer) => void;
}

const DEFAULT_RATES: PayerRate[] = [
    { code: '97153', contractRate: 70.00, billRate: 120.00, unitSize: 15, description: 'Adaptive Behavior Treatment', allowedModifiers: [] },
    { code: '97155', contractRate: 100.00, billRate: 150.00, unitSize: 15, description: 'Protocol Modification', allowedModifiers: [] },
];

const PayerModal: React.FC<PayerModalProps> = ({ isOpen, onClose, payer, onSave }) => {
  const [formData, setFormData] = useState<Partial<Payer>>({
      name: '',
      type: 'COMMERCIAL',
      filingLimitDays: 90,
      rates: DEFAULT_RATES
  });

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
          // Expecting comma separated string input for simplicity in this modal, converting to array
          const arr = typeof value === 'string' ? value.split(',').map(s => s.trim()).filter(s => s) : value;
          newRates[idx] = { ...newRates[idx], allowedModifiers: arr };
      } else {
          newRates[idx] = { ...newRates[idx], [field]: value };
      }
      
      setFormData({ ...formData, rates: newRates });
  };

  const addRate = () => {
      setFormData({ ...formData, rates: [...(formData.rates || []), { code: '', contractRate: 0, billRate: 0, unitSize: 15, allowedModifiers: [] }] });
  };

  const removeRate = (idx: number) => {
      setFormData({ ...formData, rates: (formData.rates || []).filter((_, i) => i !== idx) });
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
          <h3 className="font-bold text-lg text-stone-800">{payer ? 'Edit Payer Configuration' : 'Add New Payer'}</h3>
          <button onClick={onClose} className="text-stone-400 hover:text-stone-600 transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-8">
            
            {/* Basic Info */}
            <section className="space-y-4">
                <h4 className="text-sm font-bold text-stone-400 uppercase tracking-wide">Payer Details</h4>
                <div className="grid grid-cols-4 gap-4">
                    <div className="col-span-2">
                        <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Payer Name</label>
                        <input 
                            type="text" 
                            value={formData.name} 
                            onChange={e => setFormData({...formData, name: e.target.value})}
                            className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm font-bold"
                            placeholder="e.g. Aetna Better Health"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Type</label>
                        <select 
                            value={formData.type}
                            onChange={e => setFormData({...formData, type: e.target.value as any})}
                            className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl outline-none text-sm"
                        >
                            <option value="COMMERCIAL">Commercial</option>
                            <option value="MEDICAID">Medicaid</option>
                            <option value="SCHOOL">School District</option>
                            <option value="PRIVATE">Private Pay</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Filing Limit (Days)</label>
                        <input 
                            type="number" 
                            value={formData.filingLimitDays} 
                            onChange={e => setFormData({...formData, filingLimitDays: Number(e.target.value)})}
                            className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl outline-none text-sm"
                        />
                    </div>
                    <div className="col-span-2">
                        <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Payer Electronic ID</label>
                        <input 
                            type="text" 
                            value={formData.payerId || ''} 
                            onChange={e => setFormData({...formData, payerId: e.target.value})}
                            className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl outline-none text-sm"
                            placeholder="e.g. 87726"
                        />
                    </div>
                    <div className="col-span-2">
                        <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Claims Address</label>
                        <input 
                            type="text" 
                            value={formData.claimsAddress || ''} 
                            onChange={e => setFormData({...formData, claimsAddress: e.target.value})}
                            className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl outline-none text-sm"
                            placeholder="Street, City, State, Zip"
                        />
                    </div>
                </div>
            </section>

            {/* Rate Sheet */}
            <section className="space-y-4">
                <div className="flex justify-between items-end">
                    <h4 className="text-sm font-bold text-stone-400 uppercase tracking-wide">Fee Schedule & Coding</h4>
                    <button onClick={addRate} className="text-xs flex items-center bg-stone-100 text-stone-600 font-bold hover:bg-stone-200 px-3 py-1.5 rounded-lg transition-colors">
                        <Plus size={14} className="mr-1"/> Add Service Code
                    </button>
                </div>
                
                <div className="border border-stone-200 rounded-xl overflow-hidden">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-stone-50 text-stone-500 text-xs font-bold uppercase">
                            <tr>
                                <th className="p-3 w-24">CPT Code</th>
                                <th className="p-3">Description</th>
                                <th className="p-3 w-24">Unit (Min)</th>
                                <th className="p-3 w-32">Modifiers</th>
                                <th className="p-3 w-28">Bill Rate</th>
                                <th className="p-3 w-28">Contract Rate</th>
                                <th className="p-3 w-10"></th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-stone-100">
                            {formData.rates?.map((rate, idx) => (
                                <tr key={idx} className="hover:bg-stone-50 transition-colors">
                                    <td className="p-2">
                                        <input 
                                            type="text" 
                                            value={rate.code}
                                            onChange={e => handleRateChange(idx, 'code', e.target.value)}
                                            className="w-full p-2 bg-white border border-stone-200 rounded-lg font-mono font-bold text-xs"
                                            placeholder="97153"
                                        />
                                    </td>
                                    <td className="p-2">
                                        <input 
                                            type="text" 
                                            value={rate.description || ''}
                                            onChange={e => handleRateChange(idx, 'description', e.target.value)}
                                            className="w-full p-2 bg-white border border-stone-200 rounded-lg text-xs"
                                            placeholder="Service Description"
                                        />
                                    </td>
                                    <td className="p-2">
                                        <div className="relative">
                                            <Clock size={12} className="absolute left-2 top-2.5 text-stone-400"/>
                                            <input 
                                                type="number" 
                                                value={rate.unitSize}
                                                onChange={e => handleRateChange(idx, 'unitSize', Number(e.target.value))}
                                                className="w-full pl-6 p-2 bg-white border border-stone-200 rounded-lg text-xs"
                                            />
                                        </div>
                                    </td>
                                    <td className="p-2">
                                        <div className="relative">
                                            <Tag size={12} className="absolute left-2 top-2.5 text-stone-400"/>
                                            <input 
                                                type="text" 
                                                value={rate.allowedModifiers?.join(', ') || ''}
                                                onChange={e => handleRateChange(idx, 'allowedModifiers', e.target.value)}
                                                className="w-full pl-6 p-2 bg-white border border-stone-200 rounded-lg text-xs"
                                                placeholder="HM, 95"
                                            />
                                        </div>
                                    </td>
                                    <td className="p-2">
                                        <div className="relative">
                                            <span className="absolute left-2 top-2 text-stone-400 text-xs">$</span>
                                            <input 
                                                type="number" 
                                                value={rate.billRate}
                                                onChange={e => handleRateChange(idx, 'billRate', Number(e.target.value))}
                                                className="w-full pl-5 p-2 bg-white border border-stone-200 rounded-lg text-xs font-bold"
                                            />
                                        </div>
                                    </td>
                                    <td className="p-2">
                                        <div className="relative">
                                            <span className="absolute left-2 top-2 text-stone-400 text-xs">$</span>
                                            <input 
                                                type="number" 
                                                value={rate.contractRate}
                                                onChange={e => handleRateChange(idx, 'contractRate', Number(e.target.value))}
                                                className="w-full pl-5 p-2 bg-white border border-stone-200 rounded-lg text-xs font-bold text-emerald-600"
                                            />
                                        </div>
                                    </td>
                                    <td className="p-2 text-center">
                                        <button onClick={() => removeRate(idx)} className="p-1.5 text-stone-400 hover:text-red-500 hover:bg-red-50 rounded transition-colors">
                                            <Trash2 size={16} />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>

        </div>

        <div className="px-6 py-4 border-t border-stone-100 bg-stone-50 flex justify-end gap-3">
            <button onClick={onClose} className="px-4 py-2 text-stone-500 font-bold hover:text-stone-700">Cancel</button>
            <button onClick={handleSubmit} className="px-6 py-2 bg-stone-900 text-white font-bold rounded-xl hover:bg-stone-800 shadow-lg flex items-center">
                <Save size={16} className="mr-2" /> Save Payer
            </button>
        </div>

      </div>
    </div>
  );
};

export default PayerModal;
