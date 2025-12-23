
import React, { useState, useEffect } from 'react';
import { Client, Payer, InsurancePolicy } from '../types';
import { X, Save, User, Phone, MapPin, Activity, Mail, Shield, Plus, Trash2 } from 'lucide-react';

interface EditClientModalProps {
  isOpen: boolean;
  onClose: () => void;
  client: Client;
  payers: Payer[];
  onSave: (updatedClient: Client) => void;
}

const EditClientModal: React.FC<EditClientModalProps> = ({ isOpen, onClose, client, payers, onSave }) => {
  const [formData, setFormData] = useState<Client>(client);

  useEffect(() => {
    setFormData(client);
  }, [client, isOpen]);

  if (!isOpen) return null;

  const handleChange = (field: keyof Client, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  // --- Policy Management ---
  const handleAddPolicy = () => {
      const newPolicy: InsurancePolicy = {
          id: Math.random().toString(36).substr(2, 9),
          payerId: '',
          payerName: '',
          memberId: '',
          relationship: formData.policies?.length > 0 ? 'SECONDARY' : 'PRIMARY',
          startDate: new Date().toISOString().split('T')[0],
          status: 'ACTIVE'
      };
      setFormData(prev => ({
          ...prev,
          policies: [...(prev.policies || []), newPolicy]
      }));
  };

  const handleUpdatePolicy = (id: string, field: keyof InsurancePolicy, value: any) => {
      setFormData(prev => ({
          ...prev,
          policies: prev.policies.map(p => {
              if (p.id === id) {
                  const updates: Partial<InsurancePolicy> = { [field]: value };
                  // Auto-fill payer name if ID changes
                  if (field === 'payerId') {
                      const selectedPayer = payers.find(x => x.id === value);
                      if (selectedPayer) updates.payerName = selectedPayer.name;
                  }
                  return { ...p, ...updates };
              }
              return p;
          })
      }));
  };

  const handleRemovePolicy = (id: string) => {
      setFormData(prev => ({
          ...prev,
          policies: prev.policies.filter(p => p.id !== id)
      }));
  };

  const handleSubmit = () => {
    onSave(formData);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-stone-100 flex justify-between items-center bg-stone-50">
          <div>
             <h3 className="font-bold text-lg text-stone-900">Edit Client Profile</h3>
             <p className="text-xs text-stone-500">Update demographics and clinical info for {client.name}</p>
          </div>
          <button onClick={onClose} className="text-stone-400 hover:text-stone-600 transition-colors p-1 hover:bg-stone-200 rounded-full">
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 bg-warm-gray-10 space-y-8">
            
            {/* Demographics Section */}
            <div className="space-y-4">
                <h4 className="text-xs font-bold text-stone-400 uppercase tracking-wide flex items-center">
                    <User size={14} className="mr-1.5"/> Demographics
                </h4>
                <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2">
                        <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Full Name</label>
                        <input 
                            type="text" 
                            value={formData.name}
                            onChange={e => handleChange('name', e.target.value)}
                            className="w-full p-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Guardian Name</label>
                        <input 
                            type="text" 
                            value={formData.guardianName || ''}
                            onChange={e => handleChange('guardianName', e.target.value)}
                            className="w-full p-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-stone-500 uppercase mb-2">DOB</label>
                        <input 
                            type="date" 
                            value={formData.dob || ''}
                            onChange={e => handleChange('dob', e.target.value)}
                            className="w-full p-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm"
                        />
                    </div>
                </div>
            </div>

            {/* Contact Section */}
            <div className="space-y-4">
                <h4 className="text-xs font-bold text-stone-400 uppercase tracking-wide flex items-center">
                    <Phone size={14} className="mr-1.5"/> Contact & Location
                </h4>
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Email</label>
                        <div className="relative">
                            <Mail size={16} className="absolute left-3 top-3.5 text-stone-400" />
                            <input 
                                type="email" 
                                value={formData.email || ''}
                                onChange={e => handleChange('email', e.target.value)}
                                className="w-full pl-10 p-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm"
                            />
                        </div>
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Phone</label>
                        <div className="relative">
                            <Phone size={16} className="absolute left-3 top-3.5 text-stone-400" />
                            <input 
                                type="tel" 
                                value={formData.phone || ''}
                                onChange={e => handleChange('phone', e.target.value)}
                                className="w-full pl-10 p-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm"
                            />
                        </div>
                    </div>
                    <div className="col-span-2">
                        <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Address</label>
                        <div className="relative">
                            <MapPin size={16} className="absolute left-3 top-3.5 text-stone-400" />
                            <input 
                                type="text" 
                                value={formData.address || ''}
                                onChange={e => handleChange('address', e.target.value)}
                                className="w-full pl-10 p-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm"
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* Insurance & Funding Section (New Multi-Payer Logic) */}
            <div className="space-y-4">
                <div className="flex justify-between items-center">
                    <h4 className="text-xs font-bold text-stone-400 uppercase tracking-wide flex items-center">
                        <Shield size={14} className="mr-1.5"/> Insurance Policies
                    </h4>
                    <button onClick={handleAddPolicy} className="text-xs font-bold text-indigo-600 flex items-center hover:bg-indigo-50 px-2 py-1 rounded transition-colors">
                        <Plus size={12} className="mr-1" /> Add Policy
                    </button>
                </div>
                
                <div className="space-y-3">
                    {formData.policies && formData.policies.length > 0 ? (
                        formData.policies.map((policy, idx) => (
                            <div key={policy.id} className="p-4 bg-white border border-stone-200 rounded-xl shadow-sm relative group">
                                <button 
                                    onClick={() => handleRemovePolicy(policy.id)}
                                    className="absolute top-2 right-2 text-stone-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                    <Trash2 size={16} />
                                </button>
                                
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="col-span-2">
                                        <label className="block text-[10px] font-bold text-stone-400 uppercase mb-1">Payer</label>
                                        <select 
                                            value={policy.payerId}
                                            onChange={e => handleUpdatePolicy(policy.id, 'payerId', e.target.value)}
                                            className="w-full p-2 bg-stone-50 border border-stone-200 rounded-lg text-sm font-bold"
                                        >
                                            <option value="">-- Select Payer --</option>
                                            {payers.map(p => (
                                                <option key={p.id} value={p.id}>{p.name}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-bold text-stone-400 uppercase mb-1">Member ID</label>
                                        <input 
                                            type="text" 
                                            value={policy.memberId}
                                            onChange={e => handleUpdatePolicy(policy.id, 'memberId', e.target.value)}
                                            className="w-full p-2 bg-stone-50 border border-stone-200 rounded-lg text-sm font-mono"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-bold text-stone-400 uppercase mb-1">Coverage</label>
                                        <select 
                                            value={policy.relationship}
                                            onChange={e => handleUpdatePolicy(policy.id, 'relationship', e.target.value)}
                                            className="w-full p-2 bg-stone-50 border border-stone-200 rounded-lg text-sm font-bold"
                                        >
                                            <option value="PRIMARY">Primary</option>
                                            <option value="SECONDARY">Secondary</option>
                                            <option value="TERTIARY">Tertiary</option>
                                        </select>
                                    </div>
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="text-center py-4 bg-stone-50 rounded-xl border border-dashed border-stone-200 text-stone-400 text-sm">
                            No insurance policies on file.
                        </div>
                    )}
                </div>
            </div>

            {/* Clinical Section */}
            <div className="space-y-4">
                <h4 className="text-xs font-bold text-stone-400 uppercase tracking-wide flex items-center">
                    <Activity size={14} className="mr-1.5"/> Clinical Data
                </h4>
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Diagnosis</label>
                        <input 
                            type="text" 
                            value={formData.diagnosis}
                            onChange={e => handleChange('diagnosis', e.target.value)}
                            className="w-full p-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-stone-500 uppercase mb-2">ICD-10 Code</label>
                        <input 
                            type="text" 
                            value={formData.icd10 || ''}
                            onChange={e => handleChange('icd10', e.target.value)}
                            className="w-full p-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Status</label>
                        <select 
                            value={formData.status}
                            onChange={e => handleChange('status', e.target.value)}
                            className="w-full p-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm"
                        >
                            <option value="ACTIVE">Active</option>
                            <option value="WAITLIST">Waitlist</option>
                            <option value="ONBOARDING">Onboarding</option>
                            <option value="INACTIVE">Inactive</option>
                        </select>
                    </div>
                </div>
            </div>

        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-stone-100 bg-stone-50 flex justify-end space-x-3">
            <button onClick={onClose} className="px-4 py-2 text-stone-500 font-bold hover:text-stone-700 hover:bg-stone-200 rounded-lg transition-colors">
                Cancel
            </button>
            <button onClick={handleSubmit} className="px-6 py-2 bg-stone-900 text-white font-bold rounded-xl hover:bg-stone-800 transition-colors shadow-lg flex items-center">
                <Save size={16} className="mr-2" /> Save Changes
            </button>
        </div>

      </div>
    </div>
  );
};

export default EditClientModal;
