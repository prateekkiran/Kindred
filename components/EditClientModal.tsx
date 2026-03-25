
import React, { useState, useEffect } from 'react';
import { Client, Payer, InsurancePolicy, Office } from '../types';
import { X, Save, User, Phone, MapPin, Activity, Mail, Shield, Plus, Trash2, Building2, Users } from 'lucide-react';
import { AvatarSelector } from './AvatarSelector';

interface EditClientModalProps {
  isOpen: boolean;
  onClose: () => void;
  client: Client;
  payers: Payer[];
  offices?: Office[]; // Added optional
  onSave: (updatedClient: Client) => void;
}

const EditClientModal: React.FC<EditClientModalProps> = ({ isOpen, onClose, client, payers, offices = [], onSave }) => {
  const [formData, setFormData] = useState<Client>({
    ...client,
    policies: client.policies || []
  });

  useEffect(() => {
    setFormData({
      ...client,
      policies: client.policies || []
    });
  }, [client, isOpen]);

  if (!isOpen) return null;

  const handleChange = (field: keyof Client, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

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
      setFormData(prev => {
          const updatedPolicies = prev.policies.map(p => {
              if (p.id === id) {
                  const updates: Partial<InsurancePolicy> = { [field]: value };
                  if (field === 'payerId') {
                      const selectedPayer = payers.find(x => x.id === value);
                      if (selectedPayer) updates.payerName = selectedPayer.name;
                  }
                  return { ...p, ...updates };
              }
              return p;
          });

          // Auto-update primary payer name and ID
          const primaryPolicy = updatedPolicies.find(p => p.relationship === 'PRIMARY');
          const payerName = primaryPolicy ? primaryPolicy.payerName : (updatedPolicies[0]?.payerName || prev.payerName);
          const payerId = primaryPolicy ? primaryPolicy.payerId : (updatedPolicies[0]?.payerId || prev.payerId);

          return { 
              ...prev, 
              policies: updatedPolicies,
              payerName: payerName,
              payerId: payerId
          };
      });
  };

  const handleRemovePolicy = (id: string) => {
      setFormData(prev => {
          const updatedPolicies = prev.policies?.filter(p => p.id !== id) || [];
          const primaryPolicy = updatedPolicies.find(p => p.relationship === 'PRIMARY');
          const payerName = primaryPolicy ? primaryPolicy.payerName : (updatedPolicies[0]?.payerName || prev.payerName);
          const payerId = primaryPolicy ? primaryPolicy.payerId : (updatedPolicies[0]?.payerId || prev.payerId);
          
          return {
              ...prev,
              policies: updatedPolicies,
              payerName: payerName,
              payerId: payerId
          };
      });
  };

  // Office Logic
  const toggleOffice = (officeId: string) => {
      const current = formData.officeIds || [];
      const updated = current.includes(officeId) 
          ? current.filter(id => id !== officeId)
          : [...current, officeId];
      handleChange('officeIds', updated);
  };

  const handleSubmit = () => {
    onSave(formData);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
        
        <div className="px-6 py-4 border-b border-stone-100 flex justify-between items-center bg-stone-50">
          <div>
             <h3 className="font-bold text-lg text-stone-900">Edit Client Profile</h3>
             <p className="text-xs text-stone-500">Update demographics and clinical info for {client.name}</p>
          </div>
          <button onClick={onClose} className="text-stone-400 hover:text-stone-600 transition-colors p-1 hover:bg-stone-200 rounded-full">
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 bg-warm-gray-10 space-y-8">
            
            <div className="space-y-4">
                <h4 className="text-xs font-bold text-stone-400 uppercase tracking-wide flex items-center">
                    <User size={14} className="mr-1.5"/> Demographics
                </h4>
                
                <div className="bg-white p-4 rounded-xl border border-stone-200">
                    <AvatarSelector 
                        currentAvatar={formData.avatarUrl} 
                        onSelect={(url) => handleChange('avatarUrl', url)} 
                        allowUpload={false} 
                    />
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2">
                        <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Full Name</label>
                        <input type="text" value={formData.name} onChange={e => handleChange('name', e.target.value)} className="w-full p-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm" />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-stone-500 uppercase mb-2">DOB</label>
                        <input type="date" value={formData.dob || ''} onChange={e => handleChange('dob', e.target.value)} className="w-full p-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm" />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Intake Date</label>
                        <input type="date" value={formData.intakeDate || ''} onChange={e => handleChange('intakeDate', e.target.value)} className="w-full p-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm" />
                    </div>
                    <div className="col-span-2">
                        <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Primary Payer (Auto-derived)</label>
                        <div className="flex items-center p-3 bg-stone-50 border border-stone-200 rounded-xl text-stone-600 shadow-sm">
                            <Shield size={16} className="mr-2 text-emerald-500" />
                            <span className="font-bold">{formData.payerName || 'No Primary Policy Set'}</span>
                        </div>
                    </div>
                </div>
            </div>

            <div className="space-y-4">
                <h4 className="text-xs font-bold text-stone-400 uppercase tracking-wide flex items-center"><Users size={14} className="mr-1.5"/> Guardian & Household</h4>
                <div className="grid grid-cols-2 gap-4 bg-white p-4 rounded-xl border border-stone-200">
                    <div className="col-span-2">
                        <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Primary Guardian Name</label>
                        <input type="text" value={formData.guardianName || ''} onChange={e => handleChange('guardianName', e.target.value)} className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="First Last" />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Relationship</label>
                        <select 
                            value={formData.guardianRelationship || ''} 
                            onChange={e => handleChange('guardianRelationship', e.target.value)}
                            className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                        >
                            <option value="">Select...</option>
                            <option value="Mother">Mother</option>
                            <option value="Father">Father</option>
                            <option value="Legal Guardian">Legal Guardian</option>
                            <option value="Foster Parent">Foster Parent</option>
                            <option value="Other">Other</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Phone</label>
                        <div className="relative">
                            <Phone size={16} className="absolute left-3 top-3.5 text-stone-400" />
                            <input 
                                type="tel" 
                                value={formData.phone || ''} 
                                onChange={e => handleChange('phone', e.target.value)} 
                                className="w-full pl-10 p-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none" 
                                placeholder="(555) 555-5555"
                            />
                        </div>
                    </div>
                    <div className="col-span-2">
                        <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Email</label>
                        <div className="relative">
                            <Mail size={16} className="absolute left-3 top-3.5 text-stone-400" />
                            <input 
                                type="email" 
                                value={formData.email || ''} 
                                onChange={e => handleChange('email', e.target.value)} 
                                className="w-full pl-10 p-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none" 
                                placeholder="parent@example.com"
                            />
                        </div>
                    </div>
                    <div className="col-span-2">
                        <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Home Address</label>
                        <div className="relative">
                            <MapPin size={16} className="absolute left-3 top-3.5 text-stone-400" />
                            <input 
                                type="text" 
                                value={formData.address || ''} 
                                onChange={e => handleChange('address', e.target.value)} 
                                className="w-full pl-10 p-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none" 
                                placeholder="123 Main St, City, State"
                            />
                        </div>
                    </div>
                </div>
            </div>

            <div className="space-y-4">
                <h4 className="text-xs font-bold text-stone-400 uppercase tracking-wide flex items-center">
                    <Shield size={14} className="mr-1.5"/> Insurance & Policies
                </h4>
                
                <div className="space-y-3">
                    {formData.policies?.map((policy) => (
                        <div key={policy.id} className="bg-white p-4 rounded-xl border border-stone-200 relative group">
                            <button 
                                onClick={() => handleRemovePolicy(policy.id)}
                                className="absolute top-2 right-2 text-stone-300 hover:text-red-500 transition-colors p-1"
                                title="Remove Policy"
                            >
                                <Trash2 size={16} />
                            </button>
                            
                            <div className="grid grid-cols-2 gap-4">
                                <div className="col-span-2">
                                    <label className="block text-xs font-bold text-stone-500 uppercase mb-1">Payer</label>
                                    <select 
                                        value={policy.payerId}
                                        onChange={(e) => handleUpdatePolicy(policy.id, 'payerId', e.target.value)}
                                        className="w-full p-2 bg-stone-50 border border-stone-200 rounded-lg text-sm font-bold text-stone-700 outline-none focus:border-indigo-500"
                                    >
                                        <option value="">Select Payer...</option>
                                        {payers.map(p => (
                                            <option key={p.id} value={p.id}>{p.name}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-stone-500 uppercase mb-1">Member ID</label>
                                    <input 
                                        type="text" 
                                        value={policy.memberId}
                                        onChange={(e) => handleUpdatePolicy(policy.id, 'memberId', e.target.value)}
                                        className="w-full p-2 bg-stone-50 border border-stone-200 rounded-lg text-sm outline-none focus:border-indigo-500"
                                        placeholder="Member ID"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-stone-500 uppercase mb-1">Relationship</label>
                                    <select 
                                        value={policy.relationship}
                                        onChange={(e) => handleUpdatePolicy(policy.id, 'relationship', e.target.value)}
                                        className="w-full p-2 bg-stone-50 border border-stone-200 rounded-lg text-sm outline-none focus:border-indigo-500"
                                    >
                                        <option value="PRIMARY">Primary</option>
                                        <option value="SECONDARY">Secondary</option>
                                        <option value="TERTIARY">Tertiary</option>
                                    </select>
                                </div>
                            </div>
                        </div>
                    ))}
                    
                    <button 
                        onClick={handleAddPolicy}
                        className="w-full py-3 border-2 border-dashed border-stone-200 rounded-xl text-stone-400 font-bold text-sm hover:border-indigo-400 hover:text-indigo-600 hover:bg-indigo-50 transition-all flex items-center justify-center"
                    >
                        <Plus size={16} className="mr-2" /> Add Insurance Policy
                    </button>
                </div>
            </div>

            <div className="space-y-4">
                <h4 className="text-xs font-bold text-stone-400 uppercase tracking-wide flex items-center"><Building2 size={14} className="mr-1.5"/> Operations</h4>
                <div className="bg-white p-4 rounded-xl border border-stone-200">
                    <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Assigned Office Units</label>
                    <div className="flex flex-wrap gap-2">
                        {offices.map(off => {
                            const isSelected = formData.officeIds?.includes(off.id);
                            return (
                                <button 
                                    key={off.id}
                                    onClick={() => toggleOffice(off.id)}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${isSelected ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-stone-50 text-stone-600 border-stone-200 hover:border-indigo-300'}`}
                                >
                                    {off.name}
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>

        <div className="px-6 py-4 border-t border-stone-100 bg-stone-50 flex justify-end space-x-3">
            <button onClick={onClose} className="px-4 py-2 text-stone-500 font-bold hover:text-stone-700 hover:bg-stone-200 rounded-lg transition-colors">Cancel</button>
            <button onClick={handleSubmit} className="px-6 py-2 bg-stone-900 text-white font-bold rounded-xl hover:bg-stone-800 transition-colors shadow-lg flex items-center"><Save size={16} className="mr-2" /> Save Changes</button>
        </div>

      </div>
    </div>
  );
};

export default EditClientModal;
