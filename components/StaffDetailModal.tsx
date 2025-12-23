
import React, { useState, useEffect } from 'react';
import { Staff, Credential } from '../types';
import { X, User, Briefcase, Clock, Award, Save, Trash2, Plus, ChevronRight, ChevronLeft, Check, Upload, Calendar, AlertTriangle, ShieldCheck } from 'lucide-react';

interface StaffDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  staff: Staff;
  onSave: (updatedStaff: Staff) => void;
}

const StaffDetailModal: React.FC<StaffDetailModalProps> = ({ isOpen, onClose, staff, onSave }) => {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [formData, setFormData] = useState<Staff>(staff);
  
  // Credential Form State
  const [newCredType, setNewCredType] = useState('RBT');
  const [newCredNumber, setNewCredNumber] = useState('');
  const [newCredExpiry, setNewCredExpiry] = useState('');

  const [mockClients] = useState([
      { id: '1', name: 'Liam J.' },
      { id: '2', name: 'Emma S.' },
      { id: '3', name: 'Noah B.' }
  ]);

  useEffect(() => {
    setFormData(staff);
    setStep(1);
  }, [staff, isOpen]);

  if (!isOpen) return null;

  const handleChange = (field: keyof Staff, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (file) {
          const reader = new FileReader();
          reader.onloadend = () => {
              setFormData(prev => ({ ...prev, avatarUrl: reader.result as string }));
          };
          reader.readAsDataURL(file);
      }
  };

  const addCredential = () => {
    if (newCredType && newCredNumber && newCredExpiry) {
      const newCred: Credential = {
          id: Math.random().toString(),
          type: newCredType,
          number: newCredNumber,
          expiryDate: newCredExpiry,
          status: 'ACTIVE' // Logic could check date here
      };
      setFormData(prev => ({
        ...prev,
        credentials: [...(prev.credentials || []), newCred]
      }));
      // Reset
      setNewCredNumber('');
      setNewCredExpiry('');
    }
  };

  const removeCredential = (id: string) => {
    setFormData(prev => ({
      ...prev,
      credentials: (prev.credentials || []).filter(c => c.id !== id)
    }));
  };

  const toggleClientAssignment = (clientId: string) => {
      const current = formData.assignedClientIds || [];
      if (current.includes(clientId)) {
          setFormData(prev => ({ ...prev, assignedClientIds: current.filter(id => id !== clientId) }));
      } else {
          setFormData(prev => ({ ...prev, assignedClientIds: [...current, clientId] }));
      }
  };

  const handleSubmit = () => {
      const finalData = { ...formData };
      if (!finalData.avatarUrl && finalData.name) {
          finalData.avatarUrl = `https://i.pravatar.cc/150?u=${finalData.id}`;
      }
      onSave(finalData);
      onClose();
  };

  const isNew = !staff.name;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/60 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 flex flex-col h-[80vh]">
        
        {/* Header */}
        <div className="px-8 py-5 border-b border-stone-100 flex justify-between items-center bg-stone-50">
          <div>
             <h3 className="font-bold text-xl text-stone-900">{isNew ? 'New Team Member Onboarding' : 'Edit Staff Profile'}</h3>
             <p className="text-xs text-stone-500 mt-1">Step {step} of 4</p>
          </div>
          <button onClick={onClose} className="text-stone-400 hover:text-stone-600 transition-colors p-2 rounded-lg hover:bg-stone-200">
            <X size={20} />
          </button>
        </div>

        {/* Progress */}
        <div className="flex border-b border-stone-100">
            {[
                { s: 1, label: 'Profile', icon: User },
                { s: 2, label: 'Credentials', icon: Award },
                { s: 3, label: 'Operations', icon: Clock },
                { s: 4, label: 'Assignments', icon: Briefcase }
            ].map((item) => (
                <div key={item.s} className={`flex-1 py-3 text-center flex items-center justify-center space-x-2 text-sm font-medium ${step === item.s ? 'text-indigo-600 border-b-2 border-indigo-600 bg-indigo-50/50' : step > item.s ? 'text-emerald-600' : 'text-stone-400'}`}>
                    {step > item.s ? <Check size={16} /> : <item.icon size={16} />}
                    <span className="hidden sm:inline">{item.label}</span>
                </div>
            ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-8 bg-warm-gray-10">
            
            {/* STEP 1: PROFILE */}
            {step === 1 && (
                <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
                    <div className="flex items-center space-x-6">
                        <div className="relative group cursor-pointer">
                            <label htmlFor="avatar-upload" className="cursor-pointer">
                                <div className="w-24 h-24 rounded-full bg-white border-4 border-stone-100 shadow-sm overflow-hidden flex items-center justify-center relative">
                                    {formData.avatarUrl ? (
                                        <img src={formData.avatarUrl} alt={formData.name} className="w-full h-full object-cover" />
                                    ) : (
                                        <User size={40} className="text-stone-300" />
                                    )}
                                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                        <Upload size={24} className="text-white" />
                                    </div>
                                </div>
                            </label>
                            <input id="avatar-upload" type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                        </div>
                        <div>
                            <h4 className="font-bold text-stone-800">Profile Photo</h4>
                            <p className="text-xs text-stone-500 max-w-xs mt-1">Upload a professional headshot. Visible to clients.</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="col-span-2">
                            <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Full Legal Name</label>
                            <input 
                                type="text" 
                                value={formData.name}
                                onChange={e => handleChange('name', e.target.value)}
                                placeholder="e.g. Jane Doe"
                                className="w-full p-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Email Address</label>
                            <input 
                                type="email" 
                                value={formData.email || ''}
                                onChange={e => handleChange('email', e.target.value)}
                                placeholder="jane@clinic.com" 
                                className="w-full p-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm" 
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Phone</label>
                            <input 
                                type="tel" 
                                value={formData.phone || ''}
                                onChange={e => handleChange('phone', e.target.value)}
                                placeholder="(555) 123-4567" 
                                className="w-full p-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm" 
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Role</label>
                            <select 
                                value={formData.role}
                                onChange={e => handleChange('role', e.target.value)}
                                className="w-full p-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm"
                            >
                                <option value="RBT">Registered Behavior Technician</option>
                                <option value="BCBA">Board Certified Behavior Analyst</option>
                                <option value="ADMIN">Operations / Admin</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Start Date</label>
                            <input 
                                type="date" 
                                value={formData.hireDate || ''}
                                onChange={e => handleChange('hireDate', e.target.value)}
                                className="w-full p-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm" 
                            />
                        </div>
                    </div>
                </div>
            )}

            {/* STEP 2: CREDENTIALS & COMPLIANCE */}
            {step === 2 && (
                <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-bold text-stone-500 uppercase mb-2">NPI Number</label>
                            <input 
                                type="text" 
                                value={formData.npi || ''}
                                onChange={e => handleChange('npi', e.target.value)}
                                placeholder="10-digit NPI"
                                className="w-full p-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm font-mono" 
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Taxonomy Code</label>
                            <input 
                                type="text" 
                                value={formData.taxonomyCode || ''}
                                onChange={e => handleChange('taxonomyCode', e.target.value)}
                                placeholder="e.g. 103K00000X"
                                className="w-full p-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm font-mono" 
                            />
                        </div>
                    </div>

                    <div className="bg-white border border-stone-200 rounded-xl p-4 shadow-sm">
                        <h4 className="text-sm font-bold text-stone-800 mb-4 flex items-center">
                            <ShieldCheck size={16} className="mr-2 text-indigo-500" /> Active Credentials
                        </h4>
                        
                        {/* List */}
                        <div className="space-y-2 mb-4">
                            {formData.credentials && formData.credentials.length > 0 ? (
                                formData.credentials.map(cred => {
                                    const isExpired = new Date(cred.expiryDate) < new Date();
                                    return (
                                        <div key={cred.id} className="flex justify-between items-center p-3 bg-stone-50 rounded-lg border border-stone-100">
                                            <div>
                                                <div className="flex items-center">
                                                    <span className="font-bold text-sm text-stone-800 mr-2">{cred.type}</span>
                                                    <span className="text-xs text-stone-500 font-mono">{cred.number}</span>
                                                </div>
                                                <div className={`text-xs font-bold mt-0.5 ${isExpired ? 'text-red-500' : 'text-emerald-600'}`}>
                                                    {isExpired ? 'EXPIRED' : 'Valid until'} {new Date(cred.expiryDate).toLocaleDateString()}
                                                </div>
                                            </div>
                                            <button onClick={() => removeCredential(cred.id)} className="text-stone-400 hover:text-red-500 p-1">
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    );
                                })
                            ) : (
                                <p className="text-stone-400 text-sm italic text-center py-2">No credentials added.</p>
                            )}
                        </div>

                        {/* Add New */}
                        <div className="bg-indigo-50 p-3 rounded-lg border border-indigo-100">
                            <div className="text-[10px] font-bold text-indigo-800 uppercase mb-2">Add New License / Cert</div>
                            <div className="grid grid-cols-3 gap-2 mb-2">
                                <select 
                                    value={newCredType} 
                                    onChange={e => setNewCredType(e.target.value)}
                                    className="p-2 bg-white border border-indigo-200 rounded text-xs font-bold"
                                >
                                    <option value="RBT">RBT</option>
                                    <option value="BCBA">BCBA</option>
                                    <option value="LBA">LBA</option>
                                    <option value="BLS">BLS/CPR</option>
                                    <option value="Safety Care">Safety Care</option>
                                </select>
                                <input 
                                    type="text" 
                                    placeholder="License #" 
                                    value={newCredNumber}
                                    onChange={e => setNewCredNumber(e.target.value)}
                                    className="p-2 bg-white border border-indigo-200 rounded text-xs" 
                                />
                                <input 
                                    type="date" 
                                    value={newCredExpiry}
                                    onChange={e => setNewCredExpiry(e.target.value)}
                                    className="p-2 bg-white border border-indigo-200 rounded text-xs" 
                                />
                            </div>
                            <button 
                                onClick={addCredential}
                                disabled={!newCredNumber || !newCredExpiry}
                                className="w-full bg-indigo-600 text-white text-xs font-bold py-2 rounded shadow-sm hover:bg-indigo-700 disabled:opacity-50"
                            >
                                Add Credential
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* STEP 3: OPERATIONS */}
            {step === 3 && (
                <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
                    <div>
                        <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Max Weekly Billable Hours</label>
                        <div className="relative">
                            <Clock size={16} className="absolute left-3 top-3.5 text-stone-400" />
                            <input 
                                type="number" 
                                value={formData.weeklyHours}
                                onChange={e => handleChange('weeklyHours', Number(e.target.value))}
                                className="w-full pl-10 p-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm"
                            />
                        </div>
                    </div>

                    <div className="p-4 bg-amber-50 border border-amber-100 rounded-xl">
                        <h4 className="font-bold text-amber-800 text-sm mb-2 flex items-center">
                            <AlertTriangle size={16} className="mr-2"/> Burnout Prevention
                        </h4>
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-xs text-amber-700">Max Daily Sessions</span>
                            <select className="bg-white border border-amber-200 rounded p-1 text-xs text-amber-800 font-bold">
                                <option>3 Sessions</option>
                                <option>4 Sessions</option>
                                <option>5 Sessions</option>
                            </select>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-xs text-amber-700">Min Gap Between Drives</span>
                            <select className="bg-white border border-amber-200 rounded p-1 text-xs text-amber-800 font-bold">
                                <option>15 Mins</option>
                                <option>30 Mins</option>
                            </select>
                        </div>
                    </div>
                </div>
            )}

            {/* STEP 4: CLIENT ASSIGNMENTS */}
            {step === 4 && (
                <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
                    <h4 className="font-bold text-stone-800">Assign Clients</h4>
                    <p className="text-xs text-stone-500">Select clients this staff member is authorized to treat.</p>
                    
                    <div className="grid grid-cols-1 gap-3 max-h-[300px] overflow-y-auto">
                        {mockClients.map(client => {
                            const isAssigned = (formData.assignedClientIds || []).includes(client.id);
                            return (
                                <div 
                                    key={client.id}
                                    onClick={() => toggleClientAssignment(client.id)}
                                    className={`p-4 rounded-xl border-2 cursor-pointer transition-all flex items-center justify-between
                                        ${isAssigned ? 'border-emerald-500 bg-emerald-50' : 'border-stone-100 hover:border-stone-300 bg-white'}
                                    `}
                                >
                                    <div className="flex items-center">
                                        <div className={`w-5 h-5 rounded-full border flex items-center justify-center mr-3 ${isAssigned ? 'bg-emerald-500 border-emerald-500' : 'border-stone-300'}`}>
                                            {isAssigned && <Check size={12} className="text-white" />}
                                        </div>
                                        <span className={`font-bold ${isAssigned ? 'text-emerald-900' : 'text-stone-600'}`}>{client.name}</span>
                                    </div>
                                    {isAssigned && <span className="text-xs font-bold text-emerald-600">Assigned</span>}
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

        </div>

        {/* Footer */}
        <div className="px-8 py-5 border-t border-stone-100 bg-stone-50 flex justify-between items-center">
            {step === 1 ? (
                <button onClick={onClose} className="text-stone-500 font-bold px-4 py-2 hover:bg-stone-200 rounded-lg transition-colors">Cancel</button>
            ) : (
                <button onClick={() => setStep(prev => (prev - 1) as any)} className="text-stone-600 font-bold px-4 py-2 hover:bg-stone-200 rounded-lg flex items-center transition-colors">
                    <ChevronLeft size={18} className="mr-1" /> Back
                </button>
            )}

            {step === 4 ? (
                <button onClick={handleSubmit} className="bg-emerald-600 text-white font-bold px-6 py-2 rounded-xl hover:bg-emerald-700 transition-colors shadow-lg shadow-emerald-200 flex items-center">
                    <Check size={18} className="mr-2" /> Complete Profile
                </button>
            ) : (
                <button onClick={() => setStep(prev => (prev + 1) as any)} className="bg-stone-900 text-white font-bold px-6 py-2 rounded-xl hover:bg-stone-800 transition-colors shadow-lg flex items-center">
                    Next Step <ChevronRight size={18} className="ml-2" />
                </button>
            )}
        </div>

      </div>
    </div>
  );
};

export default StaffDetailModal;
