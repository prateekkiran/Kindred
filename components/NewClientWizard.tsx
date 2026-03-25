
import React, { useState } from 'react';
import { X, ChevronRight, ChevronLeft, Check, User, Shield, Calendar, Activity, Building2, Users, MapPin, Mail, Phone, Plus, AlertTriangle } from 'lucide-react';
import { Client, Authorization, Payer, Office } from '../types';
import { AvatarSelector } from './AvatarSelector';
import PayerModal from './PayerModal';
import { logAuditAction } from '../services/securityService';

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

interface NewClientWizardProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (client: Client, auth: Authorization) => void;
  offices?: Office[];
  payers?: Payer[];
  onPayerCreate?: (payer: Payer) => void;
}

type Step = 'DEMOGRAPHICS' | 'FUNDING' | 'REVIEW';

const NewClientWizard: React.FC<NewClientWizardProps> = ({ 
    isOpen, 
    onClose, 
    onSave, 
    offices = [], 
    payers = [],
    onPayerCreate 
}) => {
  const [step, setStep] = useState<Step>('DEMOGRAPHICS');
  const [isPayerModalOpen, setIsPayerModalOpen] = useState(false);
  const [alertMessage, setAlertMessage] = useState<string | null>(null);

  const showAlert = (msg: string) => setAlertMessage(msg);
  
  const [formData, setFormData] = useState<Partial<Client>>({
    name: '',
    dob: '',
    guardianName: '',
    guardianRelationship: '',
    email: '',
    phone: '',
    address: '',
    payerName: '',
    authorizedHours: 20,
    diagnosis: '',
    icd10: '',
    status: 'ONBOARDING',
    intakeDate: new Date().toISOString().split('T')[0],
    avatarUrl: undefined, // Default to initials
    officeIds: [] // Init empty
  });

  const [authDetails, setAuthDetails] = useState({
      memberId: '',
      serviceCode: '',
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString().split('T')[0]
  });

  const selectedPayer = payers.find(p => p.name === formData.payerName);
  const availableCodes = selectedPayer ? selectedPayer.rates.map(r => r.code) : ['97153', '97155', '97151'];

  if (!isOpen) return null;

  const handleNext = () => {
    if (step === 'DEMOGRAPHICS') setStep('FUNDING');
    else if (step === 'FUNDING') setStep('REVIEW');
  };

  const handleBack = () => {
    if (step === 'FUNDING') setStep('DEMOGRAPHICS');
    else if (step === 'REVIEW') setStep('FUNDING');
  };

    const generateUUID = () => {
        if (typeof crypto !== 'undefined' && crypto.randomUUID) {
            return crypto.randomUUID();
        }
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
            const r = Math.random() * 16 | 0, v = c == 'x' ? r : (r & 0x3 | 0x8);
            return v.toString(16);
        });
    };

    const handleSubmit = async () => {
    if (!formData.name || !formData.payerName) {
        showAlert("Please complete all required fields (Name, Payer).");
        return;
    }

    const newClientId = generateUUID();
    const newPolicyId = generateUUID();
    const newAuthId = generateUUID();
    
    // 1. Create Policy Object
    const selectedPayerObj = payers.find(p => p.name === formData.payerName);
    const newPolicy = {
        id: newPolicyId,
        payerId: selectedPayerObj?.id || 'manual-payer',
        payerName: formData.payerName,
        memberId: authDetails.memberId || 'PENDING',
        relationship: 'PRIMARY',
        startDate: authDetails.startDate,
        status: 'ACTIVE'
    };

    // 2. Create Client Object
    const newClient = {
      ...formData,
      id: newClientId,
      usedHours: 0,
      policies: [newPolicy]
    } as Client;

    // 3. Create Linked Authorization Object
    const newAuth: Authorization = {
        id: newAuthId,
        clientId: newClientId,
        clientName: formData.name || 'Unknown',
        payer: formData.payerName || 'Private',
        serviceCode: authDetails.serviceCode || '97153',
        totalHours: (formData.authorizedHours || 10) * 26,
        usedHours: 0,
        startDate: authDetails.startDate,
        endDate: authDetails.endDate,
        status: 'ACTIVE'
    };

    onSave(newClient, newAuth);
    
    // Audit Log
    await logAuditAction(
        'CREATE',
        'CLIENT',
        newClient.id,
        `Onboarded new client: ${newClient.name}`,
        { assignedOffices: newClient.officeIds }
    );

    onClose();
  };

  const updateField = (field: keyof Client, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (field === 'payerName') {
        setAuthDetails(prev => ({ ...prev, serviceCode: '' })); 
    }
  };

  const toggleOffice = (id: string) => {
      const current = formData.officeIds || [];
      const updated = current.includes(id) ? current.filter(x => x !== id) : [...current, id];
      updateField('officeIds', updated);
  };

  const handleNewPayer = (newPayer: Payer) => {
      if (onPayerCreate) {
          onPayerCreate(newPayer);
          updateField('payerName', newPayer.name);
      }
      setIsPayerModalOpen(false);
  };

  const steps = [
    { id: 'DEMOGRAPHICS', label: 'Demographics', icon: User },
    { id: 'FUNDING', label: 'Funding', icon: Shield },
    { id: 'REVIEW', label: 'Review', icon: Check },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/60 backdrop-blur-sm p-4">
      {/* Increased Width & Height for better desktop experience */}
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl overflow-hidden flex flex-col h-[90vh] animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="px-8 py-5 border-b border-stone-100 flex justify-between items-center bg-stone-50">
          <div>
            <h3 className="font-bold text-xl text-stone-900">New Client Onboarding</h3>
            <p className="text-xs text-stone-500 mt-1">Intake Wizard • Step {steps.findIndex(s => s.id === step) + 1} of 3</p>
          </div>
          <button onClick={onClose} className="text-stone-400 hover:text-stone-600 transition-colors p-2 rounded-lg hover:bg-stone-200">
            <X size={20} />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="flex border-b border-stone-100">
           {steps.map((s, idx) => {
             const isActive = s.id === step;
             const isCompleted = steps.findIndex(x => x.id === step) > idx;
             return (
               <div key={s.id} className={`flex-1 py-3 text-center flex items-center justify-center space-x-2 text-sm font-medium
                 ${isActive ? 'text-indigo-600 border-b-2 border-indigo-600 bg-indigo-50/50' : isCompleted ? 'text-emerald-600' : 'text-stone-400'}
               `}>
                 <s.icon size={16} />
                 <span className="hidden sm:inline">{s.label}</span>
               </div>
             );
           })}
        </div>

        {/* Form Body */}
        <div className="flex-1 overflow-y-auto p-8 bg-warm-gray-10">
          
          {step === 'DEMOGRAPHICS' && (
            <div className="space-y-8 animate-in slide-in-from-right-4 duration-300 max-w-4xl mx-auto">
               
               {/* SECTION 1: PATIENT PROFILE */}
               <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm">
                   <h4 className="text-sm font-bold text-stone-800 uppercase tracking-wide border-b border-stone-100 pb-3 mb-4 flex items-center">
                       <User size={16} className="mr-2 text-indigo-500" /> Patient Profile
                   </h4>
                   
                   <div className="flex gap-6">
                       <div className="flex-shrink-0">
                           <AvatarSelector 
                                currentAvatar={formData.avatarUrl} 
                                onSelect={(url) => updateField('avatarUrl', url)} 
                                allowUpload={false} 
                           />
                       </div>
                       <div className="flex-1 grid grid-cols-2 gap-4">
                           <div className="col-span-2">
                               <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Full Name</label>
                               <input type="text" value={formData.name} onChange={e => updateField('name', e.target.value)} className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm font-bold text-stone-800" placeholder="e.g. John Doe" />
                           </div>
                           <div>
                               <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Date of Birth</label>
                               <input type="date" value={formData.dob} onChange={e => updateField('dob', e.target.value)} className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm" />
                           </div>
                           <div>
                               <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Intake Date</label>
                               <input type="date" value={formData.intakeDate} onChange={e => updateField('intakeDate', e.target.value)} className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm" />
                           </div>
                       </div>
                   </div>
               </div>

               {/* SECTION 2: GUARDIAN CONTACT */}
               <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm">
                   <h4 className="text-sm font-bold text-stone-800 uppercase tracking-wide border-b border-stone-100 pb-3 mb-4 flex items-center">
                       <Users size={16} className="mr-2 text-emerald-500" /> Guardian & Household
                   </h4>
                   <div className="grid grid-cols-2 gap-4">
                       <div className="col-span-2 lg:col-span-1">
                           <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Primary Guardian Name</label>
                           <input 
                                type="text" 
                                value={formData.guardianName || ''} 
                                onChange={e => updateField('guardianName', e.target.value)} 
                                className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none" 
                                placeholder="First Last"
                           />
                       </div>
                       <div>
                           <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Relationship</label>
                           <select 
                                value={formData.guardianRelationship || ''} 
                                onChange={e => updateField('guardianRelationship', e.target.value)} 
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
                                    onChange={e => updateField('phone', e.target.value)} 
                                    className="w-full pl-10 p-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none" 
                                    placeholder="(555) 555-5555"
                               />
                           </div>
                       </div>
                       <div>
                           <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Email</label>
                           <div className="relative">
                               <Mail size={16} className="absolute left-3 top-3.5 text-stone-400" />
                               <input 
                                    type="email" 
                                    value={formData.email || ''} 
                                    onChange={e => updateField('email', e.target.value)} 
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
                                    onChange={e => updateField('address', e.target.value)} 
                                    className="w-full pl-10 p-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none" 
                                    placeholder="123 Main St, City, State, Zip"
                               />
                           </div>
                       </div>
                   </div>
               </div>

               {/* SECTION 3: OPERATIONS */}
               <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm">
                   <label className="block text-xs font-bold text-stone-500 uppercase mb-3 flex items-center">
                       <Building2 size={16} className="mr-2 text-amber-500"/> Assign Office Unit(s)
                   </label>
                   {offices.length > 0 ? (
                       <div className="flex flex-wrap gap-2">
                           {offices.map(off => (
                               <button 
                                   key={off.id}
                                   onClick={() => toggleOffice(off.id)}
                                   className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all ${formData.officeIds?.includes(off.id) ? 'bg-indigo-600 text-white border-indigo-600 shadow-md' : 'bg-stone-50 text-stone-600 border-stone-200 hover:border-indigo-300'}`}
                               >
                                   {off.name}
                               </button>
                           ))}
                       </div>
                   ) : (
                       <div className="text-stone-400 text-sm italic">No offices available. Please create an office first.</div>
                   )}
               </div>
            </div>
          )}

          {step === 'FUNDING' && (
              <div className="max-w-4xl mx-auto space-y-6 animate-in slide-in-from-right-4">
                  <h4 className="text-lg font-bold">Funding Source</h4>
                  <div className="flex gap-2">
                      <select value={formData.payerName} onChange={e => updateField('payerName', e.target.value)} className="w-full p-3 bg-white border border-stone-200 rounded-xl">
                          <option value="">Select Payer</option>
                          {payers.map(p => <option key={p.id} value={p.name}>{p.name}</option>)}
                      </select>
                      <button onClick={() => setIsPayerModalOpen(true)} className="px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl font-bold flex items-center whitespace-nowrap transition-colors">
                          <Plus size={18} className="mr-2"/> Add Payer
                      </button>
                  </div>
              </div>
          )}
          
          {step === 'REVIEW' && (
              <div className="max-w-4xl mx-auto text-center space-y-4 animate-in zoom-in-95">
                  <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4 text-emerald-600">
                      <Check size={40} />
                  </div>
                  <h4 className="text-2xl font-bold text-stone-800">Ready to Onboard {formData.name}</h4>
                  <p className="text-stone-500">
                      Assigned to: {offices.filter(o => formData.officeIds?.includes(o.id)).map(o => o.name).join(', ') || 'No Office'}
                  </p>
                  <button onClick={handleSubmit} className="bg-emerald-600 text-white px-8 py-3 rounded-xl font-bold shadow-lg hover:bg-emerald-700 transition-colors">
                      Complete Onboarding
                  </button>
              </div>
          )}

        </div>

        {/* Footer Actions */}
        <div className="px-8 py-5 border-t border-stone-100 bg-stone-50 flex justify-between">
           {step === 'DEMOGRAPHICS' ? (
             <button onClick={onClose} className="text-stone-500 font-bold px-6 py-3 hover:bg-stone-200 rounded-xl transition-colors">Cancel</button>
           ) : (
             <button onClick={handleBack} className="text-stone-600 font-bold px-6 py-3 hover:bg-stone-200 rounded-xl flex items-center transition-colors">
               <ChevronLeft size={18} className="mr-1" /> Back
             </button>
           )}

           {step !== 'REVIEW' && (
             <button onClick={handleNext} className="bg-stone-900 text-white font-bold px-8 py-3 rounded-xl hover:bg-stone-800 transition-colors shadow-lg flex items-center">
               Next Step <ChevronRight size={18} className="ml-2" />
             </button>
           )}
        </div>

      </div>

      <PayerModal 
          isOpen={isPayerModalOpen}
          onClose={() => setIsPayerModalOpen(false)}
          onSave={handleNewPayer}
          offices={offices}
      />

      <CustomAlert 
          isOpen={alertMessage !== null} 
          message={alertMessage || ''} 
          onClose={() => setAlertMessage(null)} 
      />
    </div>
  );
};

export default NewClientWizard;
