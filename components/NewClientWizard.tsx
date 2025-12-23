
import React, { useState } from 'react';
import { X, ChevronRight, ChevronLeft, Check, User, Shield, Calendar, Activity } from 'lucide-react';
import { Client, Authorization, Payer } from '../types';
import { MOCK_PAYERS } from '../mockData'; // Using mock payers for dropdown logic

interface NewClientWizardProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (client: Client, auth: Authorization) => void;
}

type Step = 'DEMOGRAPHICS' | 'FUNDING' | 'CLINICAL' | 'REVIEW';

const NewClientWizard: React.FC<NewClientWizardProps> = ({ isOpen, onClose, onSave }) => {
  const [step, setStep] = useState<Step>('DEMOGRAPHICS');
  
  // Form State
  const [formData, setFormData] = useState<Partial<Client>>({
    name: '',
    dob: '',
    guardianName: '',
    email: '',
    phone: '',
    address: '',
    payerName: '', // Empty to force selection
    authorizedHours: 20,
    diagnosis: '',
    icd10: '',
    status: 'ONBOARDING',
    intakeDate: new Date().toISOString().split('T')[0]
  });

  // Separate state for Auth details that might not map 1:1 to Client
  const [authDetails, setAuthDetails] = useState({
      memberId: '',
      serviceCode: '',
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString().split('T')[0]
  });

  // Derived state for available codes based on selected payer
  const selectedPayer = MOCK_PAYERS.find(p => p.name === formData.payerName);
  const availableCodes = selectedPayer ? selectedPayer.rates.map(r => r.code) : ['97153', '97155', '97151'];

  if (!isOpen) return null;

  const handleNext = () => {
    if (step === 'DEMOGRAPHICS') setStep('FUNDING');
    else if (step === 'FUNDING') setStep('CLINICAL');
    else if (step === 'CLINICAL') setStep('REVIEW');
  };

  const handleBack = () => {
    if (step === 'FUNDING') setStep('DEMOGRAPHICS');
    else if (step === 'CLINICAL') setStep('FUNDING');
    else if (step === 'REVIEW') setStep('CLINICAL');
  };

  const handleSubmit = () => {
    const newClientId = Math.random().toString(36).substr(2, 9);
    
    // 1. Create Client Object
    const newClient = {
      ...formData,
      id: newClientId,
      usedHours: 0,
      avatarUrl: `https://i.pravatar.cc/150?u=${newClientId}` // Auto-generate avatar
    } as Client;

    // 2. Create Linked Authorization Object
    const newAuth: Authorization = {
        id: Math.random().toString(36).substr(2, 9),
        clientId: newClientId,
        clientName: formData.name || 'Unknown',
        payer: formData.payerName || 'Private',
        serviceCode: authDetails.serviceCode || '97153',
        totalHours: (formData.authorizedHours || 10) * 26, // Approx 6 months
        usedHours: 0,
        startDate: authDetails.startDate,
        endDate: authDetails.endDate,
        status: 'ACTIVE'
    };

    onSave(newClient, newAuth);
    onClose();
  };

  const updateField = (field: keyof Client, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Auto-reset auth code if payer changes
    if (field === 'payerName') {
        setAuthDetails(prev => ({ ...prev, serviceCode: '' })); 
    }
  };

  const steps = [
    { id: 'DEMOGRAPHICS', label: 'Demographics', icon: User },
    { id: 'FUNDING', label: 'Funding', icon: Shield },
    { id: 'CLINICAL', label: 'Clinical', icon: Activity },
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
            <p className="text-xs text-stone-500 mt-1">Intake Wizard • Step {steps.findIndex(s => s.id === step) + 1} of 4</p>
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
               <h4 className="text-lg font-bold text-stone-800 border-b border-stone-200 pb-2">Patient Information</h4>
               <div className="grid grid-cols-3 gap-6">
                  <div className="col-span-3 lg:col-span-1">
                    <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Full Name</label>
                    <input type="text" value={formData.name} onChange={e => updateField('name', e.target.value)} className="w-full p-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm" placeholder="e.g. John Doe" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Date of Birth</label>
                    <input type="date" value={formData.dob} onChange={e => updateField('dob', e.target.value)} className="w-full p-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Intake Date</label>
                    <input type="date" value={formData.intakeDate} onChange={e => updateField('intakeDate', e.target.value)} className="w-full p-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm" />
                  </div>
               </div>
               
               <h4 className="text-lg font-bold text-stone-800 border-b border-stone-200 pb-2 pt-4">Guardian Contact</h4>
               <div className="grid grid-cols-2 gap-6">
                  <div className="col-span-2 lg:col-span-1">
                     <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Guardian Name</label>
                     <input type="text" value={formData.guardianName} onChange={e => updateField('guardianName', e.target.value)} className="w-full p-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm" />
                  </div>
                  <div>
                     <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Email</label>
                     <input type="email" value={formData.email} onChange={e => updateField('email', e.target.value)} className="w-full p-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm" />
                  </div>
                  <div>
                     <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Phone</label>
                     <input type="tel" value={formData.phone} onChange={e => updateField('phone', e.target.value)} className="w-full p-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm" />
                  </div>
                  <div className="col-span-2">
                     <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Address</label>
                     <input type="text" value={formData.address} onChange={e => updateField('address', e.target.value)} className="w-full p-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm" />
                  </div>
               </div>
            </div>
          )}

          {step === 'FUNDING' && (
            <div className="space-y-8 animate-in slide-in-from-right-4 duration-300 max-w-4xl mx-auto">
               <h4 className="text-lg font-bold text-stone-800 border-b border-stone-200 pb-2">Insurance & Authorization</h4>
               
               <div className="grid grid-cols-2 gap-6">
                   <div className="col-span-2 lg:col-span-1">
                      <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Primary Payer</label>
                      <select value={formData.payerName} onChange={e => updateField('payerName', e.target.value)} className="w-full p-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm">
                         <option value="">-- Select Payer --</option>
                         {MOCK_PAYERS.map(p => <option key={p.id} value={p.name}>{p.name}</option>)}
                         <option value="Private Pay">Private Pay</option>
                      </select>
                   </div>
                   <div className="col-span-2 lg:col-span-1">
                     <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Member ID</label>
                     <input type="text" value={authDetails.memberId} onChange={(e) => setAuthDetails(prev => ({...prev, memberId: e.target.value}))} className="w-full p-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm" placeholder="XXX-XX-XXXX" />
                  </div>
               </div>

               <div className="bg-blue-50 p-6 rounded-2xl border border-blue-100 shadow-sm">
                 <div className="flex items-start mb-4">
                    <Shield className="text-blue-600 mt-1 mr-3" size={24} />
                    <div>
                       <h5 className="font-bold text-blue-900 text-lg">Initial Authorization Setup</h5>
                       <p className="text-sm text-blue-700 mt-1">
                           Configure the primary billing code and authorized hours for the first service period.
                       </p>
                    </div>
                 </div>
                 
                 <div className="grid grid-cols-3 gap-4">
                    <div>
                        <label className="block text-xs font-bold text-blue-800 uppercase mb-2">Service Code</label>
                        <select 
                            value={authDetails.serviceCode} 
                            onChange={(e) => setAuthDetails(prev => ({...prev, serviceCode: e.target.value}))} 
                            className="w-full p-3 bg-white border border-blue-200 rounded-xl outline-none shadow-sm"
                            disabled={!formData.payerName}
                        >
                            <option value="">-- Select Code --</option>
                            {availableCodes.map(code => <option key={code} value={code}>{code}</option>)}
                        </select>
                        {!formData.payerName && <p className="text-[10px] text-blue-500 mt-1">Select Payer first.</p>}
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-blue-800 uppercase mb-2">Auth Hours / Week</label>
                        <input type="number" value={formData.authorizedHours} onChange={e => updateField('authorizedHours', Number(e.target.value))} className="w-full p-3 bg-white border border-blue-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none shadow-sm" />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-blue-800 uppercase mb-2">End Date</label>
                        <input type="date" value={authDetails.endDate} onChange={e => setAuthDetails(prev => ({...prev, endDate: e.target.value}))} className="w-full p-3 bg-white border border-blue-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none shadow-sm" />
                    </div>
                 </div>
               </div>
            </div>
          )}

          {step === 'CLINICAL' && (
            <div className="space-y-8 animate-in slide-in-from-right-4 duration-300 max-w-4xl mx-auto">
               <h4 className="text-lg font-bold text-stone-800 border-b border-stone-200 pb-2">Clinical Profile</h4>
               
               <div className="grid grid-cols-2 gap-6">
                   <div>
                      <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Primary Diagnosis</label>
                      <input type="text" value={formData.diagnosis} onChange={e => updateField('diagnosis', e.target.value)} className="w-full p-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm" placeholder="e.g. Autism Spectrum Disorder" />
                   </div>

                   <div>
                      <label className="block text-xs font-bold text-stone-500 uppercase mb-2">ICD-10 Code</label>
                      <input type="text" value={formData.icd10} onChange={e => updateField('icd10', e.target.value)} className="w-full p-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm" placeholder="F84.0" />
                   </div>
               </div>

               <div className="bg-stone-50 p-6 rounded-xl border border-stone-200 shadow-sm">
                  <h5 className="font-bold text-stone-700 text-sm mb-4">Scheduling & Location Preferences</h5>
                  <div className="grid grid-cols-3 gap-4">
                     <label className="flex flex-col items-center justify-center p-4 bg-white border-2 border-stone-200 rounded-xl cursor-pointer hover:border-indigo-200 transition-all">
                        <input type="checkbox" className="mb-2 rounded text-indigo-600 w-5 h-5" /> 
                        <span className="font-bold text-sm">Clinic Based</span>
                     </label>
                     <label className="flex flex-col items-center justify-center p-4 bg-white border-2 border-indigo-200 rounded-xl cursor-pointer shadow-sm">
                        <input type="checkbox" className="mb-2 rounded text-indigo-600 w-5 h-5" defaultChecked /> 
                        <span className="font-bold text-sm text-indigo-700">Home Based</span>
                     </label>
                     <label className="flex flex-col items-center justify-center p-4 bg-white border-2 border-stone-200 rounded-xl cursor-pointer hover:border-indigo-200 transition-all">
                        <input type="checkbox" className="mb-2 rounded text-indigo-600 w-5 h-5" /> 
                        <span className="font-bold text-sm">School/Community</span>
                     </label>
                  </div>
               </div>
            </div>
          )}

          {step === 'REVIEW' && (
            <div className="space-y-6 animate-in slide-in-from-right-4 duration-300 max-w-4xl mx-auto">
               <div className="text-center mb-8">
                  <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600 mx-auto mb-4 shadow-sm">
                     <Check size={40} />
                  </div>
                  <h4 className="text-2xl font-bold text-stone-900">Ready to Onboard</h4>
                  <p className="text-stone-500">Please review all details before activating the client profile.</p>
               </div>

               <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden divide-y divide-stone-100">
                  <div className="p-5 flex justify-between items-center bg-stone-50">
                     <h5 className="font-bold text-stone-700">Summary</h5>
                     <span className="text-xs text-stone-400 uppercase font-bold">{new Date().toLocaleDateString()}</span>
                  </div>
                  <div className="p-5 grid grid-cols-2 gap-y-4 gap-x-8">
                      <div>
                          <span className="text-xs text-stone-400 font-bold uppercase block mb-1">Client</span>
                          <span className="font-bold text-lg text-stone-800">{formData.name}</span>
                      </div>
                      <div>
                          <span className="text-xs text-stone-400 font-bold uppercase block mb-1">Diagnosis</span>
                          <span className="font-bold text-lg text-stone-800">{formData.diagnosis} <span className="text-stone-400 text-sm">({formData.icd10})</span></span>
                      </div>
                      <div>
                          <span className="text-xs text-stone-400 font-bold uppercase block mb-1">Funding Source</span>
                          <span className="font-bold text-stone-800">{formData.payerName}</span>
                      </div>
                      <div>
                          <span className="text-xs text-stone-400 font-bold uppercase block mb-1">Authorization</span>
                          <span className="font-bold text-stone-800">{authDetails.serviceCode}: {(formData.authorizedHours || 0) * 26} Hrs</span>
                      </div>
                  </div>
               </div>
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

           {step === 'REVIEW' ? (
             <button onClick={handleSubmit} className="bg-emerald-600 text-white font-bold px-8 py-3 rounded-xl hover:bg-emerald-700 transition-colors shadow-lg shadow-emerald-200 flex items-center">
               Create Profile & Auth <Check size={18} className="ml-2" />
             </button>
           ) : (
             <button onClick={handleNext} className="bg-stone-900 text-white font-bold px-8 py-3 rounded-xl hover:bg-stone-800 transition-colors shadow-lg flex items-center">
               Next Step <ChevronRight size={18} className="ml-2" />
             </button>
           )}
        </div>

      </div>
    </div>
  );
};

export default NewClientWizard;
