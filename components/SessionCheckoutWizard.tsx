
import React, { useState } from 'react';
import { Session, SignatureDetails } from '../types';
import { CheckCircle2, PenTool, Calendar, ChevronRight, ChevronLeft, ShieldCheck, UserCheck, User, MapPin, Clock, Smartphone, Tag, FileWarning, LocateFixed, Wand2, Sparkles } from 'lucide-react';
import SessionNoteBuilder from './SessionNoteBuilder';
import { generateSessionNote, suggestCoding } from '../services/geminiService';

interface SessionCheckoutWizardProps {
  session: Session;
  onComplete: () => void;
  onCancel: () => void;
  onUpdateSession: (updates: Partial<Session>) => void;
}

const MODIFIERS = ['95', 'HM', 'HN', 'HO', 'HP', 'XP'];

const SessionCheckoutWizard: React.FC<SessionCheckoutWizardProps> = ({ session, onComplete, onCancel, onUpdateSession }) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  
  // Rich Signature State
  const [caregiverName, setCaregiverName] = useState('');
  const [caregiverRelation, setCaregiverRelation] = useState('Parent');
  const [caregiverSig, setCaregiverSig] = useState<SignatureDetails | null>(null);
  
  const [staffSig, setStaffSig] = useState<SignatureDetails | null>(null);
  const staffName = 'Sarah L. (RBT)'; // Mock logged-in user

  const [nextApptConfirmed, setNextApptConfirmed] = useState(false);
  const [isSigningStaff, setIsSigningStaff] = useState(false);
  
  // Note Generation State
  const [isGeneratingNote, setIsGeneratingNote] = useState(false);

  // Coding Adjustment State
  const [activeCode, setActiveCode] = useState(session.serviceCode || '97153');
  const [activeModifiers, setActiveModifiers] = useState<string[]>(session.modifiers || []);
  
  // AI Auto-Coding State
  const [isAutoCoding, setIsAutoCoding] = useState(false);
  const [autoCodingReason, setAutoCodingReason] = useState<string | null>(null);

  // Step 1: Data Review Logic
  const trialCount = session.targets.reduce((acc, t) => acc + t.trials.length, 0);
  const behaviorCount = session.behaviorLogs.length;
  
  // Validation Logic
  const validationWarnings = [];
  if (activeCode === '97155' && !session.notes.toLowerCase().includes('modification')) {
      validationWarnings.push("Service Code 97155 (Protocol Modification) requires note to specify changes made to the treatment plan.");
  }
  if (activeCode === '97153' && session.notes.toLowerCase().includes('protocol modification')) {
      validationWarnings.push("Service Code 97153 (Adaptive Behavior) typically should not include 'Protocol Modification' language. Verify scope.");
  }

  const handleNext = () => {
    if (step === 1) {
        // Save any coding changes
        onUpdateSession({ serviceCode: activeCode, modifiers: activeModifiers });
        setStep(2);
    }
    else if (step === 2) {
        if (!caregiverSig || !staffSig) return;
        setStep(3);
    }
  };

  const handleBack = () => {
    if (step > 1) setStep(prev => (prev - 1) as 1 | 2);
  };

  const handleAIRequest = async () => {
    setIsGeneratingNote(true);
    const note = await generateSessionNote(session);
    onUpdateSession({ notes: note });
    setIsGeneratingNote(false);
  };

  const handleAutoCode = async () => {
      setIsAutoCoding(true);
      const result = await suggestCoding(session);
      if (result.code) {
          setActiveCode(result.code);
          setActiveModifiers(result.modifiers || []);
          setAutoCodingReason(result.reasoning);
      }
      setIsAutoCoding(false);
  };

  const toggleModifier = (mod: string) => {
      setActiveModifiers(prev => prev.includes(mod) ? prev.filter(m => m !== mod) : [...prev, mod]);
  };

  const captureSignature = (role: 'STAFF' | 'CAREGIVER') => {
      if (role === 'STAFF') setIsSigningStaff(true);
      
      if (!('geolocation' in navigator)) {
          alert("Geolocation is not supported by your browser. EVV requires location access.");
          setIsSigningStaff(false);
          return;
      }

      navigator.geolocation.getCurrentPosition(
          (position) => {
              const { latitude, longitude, accuracy } = position.coords;
              
              const sig: SignatureDetails = {
                  signedByName: role === 'STAFF' ? staffName : caregiverName,
                  signedAt: new Date().toISOString(),
                  relationship: role === 'CAREGIVER' ? caregiverRelation : 'Provider',
                  location: {
                      latitude,
                      longitude,
                      accuracy
                  },
                  generalArea: `${latitude.toFixed(4)}, ${longitude.toFixed(4)} (±${Math.round(accuracy)}m)`,
                  deviceInfo: navigator.userAgent
              };

              if (role === 'STAFF') {
                  setStaffSig(sig);
                  setIsSigningStaff(false);
              } else {
                  setCaregiverSig(sig);
              }
          },
          (error) => {
              console.error("Geolocation error:", error);
              let msg = "Unable to retrieve location.";
              if (error.code === error.PERMISSION_DENIED) msg = "Location access denied. Please enable permissions.";
              else if (error.code === error.POSITION_UNAVAILABLE) msg = "Location unavailable.";
              else if (error.code === error.TIMEOUT) msg = "Location request timed out.";
              
              alert(msg + " EVV compliance requires location tagging.");
              setIsSigningStaff(false);
          },
          { 
              enableHighAccuracy: true, 
              timeout: 15000, 
              maximumAge: 0 
          }
      );
  };

  const SignatureDataRow = ({ label, value, icon: Icon }: { label: string, value: string, icon?: any }) => (
      <div className="flex items-start">
          <div className="w-24 flex-shrink-0 text-xs font-bold text-stone-400 uppercase text-right mr-3 pt-0.5">
              {label}
          </div>
          <div className="flex-1 font-bold text-stone-800 text-sm flex items-center">
              {Icon && <Icon size={14} className="mr-1.5 text-indigo-500" />}
              {value}
          </div>
      </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/60 backdrop-blur-sm p-4">
      {/* Updated Width to max-w-6xl and Height to h-[90vh] */}
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl overflow-hidden flex flex-col h-[90vh] animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header / Progress */}
        <div className="bg-stone-50 border-b border-stone-100 p-6 flex-shrink-0">
            <h2 className="text-xl font-bold text-stone-900 mb-4">Session Checkout</h2>
            <div className="flex items-center justify-between relative px-8 max-w-3xl mx-auto">
                <div className="absolute left-0 right-0 top-1/2 h-0.5 bg-stone-200 -z-10"></div>
                
                {/* Step 1 Indicator */}
                <div className={`flex flex-col items-center gap-2 bg-stone-50 px-2 ${step >= 1 ? 'text-indigo-600' : 'text-stone-400'}`}>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-colors ${step >= 1 ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white border-stone-300'}`}>1</div>
                    <span className="text-[10px] font-bold uppercase">Note & Data</span>
                </div>

                {/* Step 2 Indicator */}
                <div className={`flex flex-col items-center gap-2 bg-stone-50 px-2 ${step >= 2 ? 'text-indigo-600' : 'text-stone-400'}`}>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-colors ${step >= 2 ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white border-stone-300'}`}>2</div>
                    <span className="text-[10px] font-bold uppercase">Signatures</span>
                </div>

                {/* Step 3 Indicator */}
                <div className={`flex flex-col items-center gap-2 bg-stone-50 px-2 ${step >= 3 ? 'text-indigo-600' : 'text-stone-400'}`}>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-colors ${step >= 3 ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white border-stone-300'}`}>3</div>
                    <span className="text-[10px] font-bold uppercase">Finalize</span>
                </div>
            </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 lg:p-8 bg-warm-gray-10">
            
            {/* STEP 1: REVIEW & NOTE EDIT */}
            {step === 1 && (
                <div className="space-y-6 animate-in slide-in-from-right-4 h-full flex flex-col">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 flex-shrink-0">
                        <div className="p-4 bg-white border border-stone-200 rounded-xl shadow-sm">
                            <h4 className="text-stone-500 font-bold text-xs uppercase mb-1">Duration</h4>
                            <p className="text-xl font-bold text-stone-800">{session.durationMinutes} mins</p>
                        </div>
                        <div className="p-4 bg-white border border-stone-200 rounded-xl shadow-sm">
                            <h4 className="text-stone-500 font-bold text-xs uppercase mb-1">Targets</h4>
                            <p className="text-xl font-bold text-stone-800">{trialCount} Trials</p>
                        </div>
                        <div className="p-4 bg-white border border-stone-200 rounded-xl shadow-sm">
                            <h4 className="text-stone-500 font-bold text-xs uppercase mb-1">Behaviors</h4>
                            <p className="text-xl font-bold text-stone-800">{behaviorCount} Logs</p>
                        </div>
                    </div>

                    {/* Coding Adjustment Block */}
                    <div className="bg-white p-4 rounded-xl border border-stone-200 flex-shrink-0">
                        <div className="flex justify-between items-center mb-3">
                            <h4 className="text-xs font-bold text-stone-500 uppercase flex items-center">
                                <Tag size={14} className="mr-1" /> Service Coding
                            </h4>
                            <button 
                                onClick={handleAutoCode}
                                disabled={isAutoCoding}
                                className="flex items-center px-3 py-1.5 bg-indigo-50 text-indigo-700 text-xs font-bold rounded-lg hover:bg-indigo-100 transition-colors border border-indigo-100 disabled:opacity-50"
                            >
                                {isAutoCoding ? <Wand2 size={12} className="animate-spin mr-1"/> : <Sparkles size={12} className="mr-1"/>}
                                AI Assistant
                            </button>
                        </div>
                        
                        {autoCodingReason && (
                            <div className="mb-3 p-3 bg-indigo-50/50 rounded-lg border border-indigo-100 text-xs text-indigo-800 animate-in fade-in">
                                <span className="font-bold">AI Reasoning:</span> {autoCodingReason}
                            </div>
                        )}

                        <div className="flex flex-col md:flex-row gap-4 items-center">
                            <select 
                                value={activeCode}
                                onChange={(e) => setActiveCode(e.target.value)}
                                className="p-2 border border-stone-300 rounded-lg text-sm font-bold text-stone-700 bg-stone-50 flex-1 w-full md:w-auto"
                            >
                                <option value="97153">97153 (Adaptive Behavior)</option>
                                <option value="97155">97155 (Protocol Mod)</option>
                                <option value="97151">97151 (Assessment)</option>
                                <option value="97156">97156 (Parent Training)</option>
                            </select>
                            
                            <div className="flex flex-wrap gap-2 flex-1">
                                {MODIFIERS.map(mod => (
                                    <button 
                                        key={mod}
                                        onClick={() => toggleModifier(mod)}
                                        className={`px-3 py-1.5 rounded text-xs font-bold border transition-colors ${activeModifiers.includes(mod) ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-stone-50 text-stone-500 border-stone-200 hover:border-indigo-300'}`}
                                    >
                                        {mod}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    {validationWarnings.length > 0 && (
                        <div className="bg-amber-50 border-l-4 border-amber-500 p-4 rounded-r-lg flex-shrink-0">
                            <h4 className="text-amber-800 font-bold text-xs uppercase mb-1 flex items-center">
                                <FileWarning size={14} className="mr-1" /> Compliance Warning
                            </h4>
                            <ul className="text-xs text-amber-700 space-y-1 list-disc list-inside">
                                {validationWarnings.map((warn, i) => <li key={i}>{warn}</li>)}
                            </ul>
                        </div>
                    )}

                    <div className="flex-1 min-h-[400px]">
                        <SessionNoteBuilder 
                            session={session}
                            noteValue={session.notes}
                            onChange={(val) => onUpdateSession({ notes: val })}
                            onGenerateAI={handleAIRequest}
                            isGenerating={isGeneratingNote}
                        />
                    </div>
                </div>
            )}

            {/* STEP 2: DUAL SIGNATURES */}
            {step === 2 && (
                <div className="space-y-8 animate-in slide-in-from-right-4 max-w-4xl mx-auto">
                    <div className="bg-amber-50 border border-amber-200 p-3 rounded-lg flex items-start">
                        <ShieldCheck size={16} className="text-amber-600 mt-0.5 mr-2 flex-shrink-0" />
                        <p className="text-xs text-amber-800">
                            <strong>EVV Compliance:</strong> Digital signatures now capture GPS location and precise timestamp to meet federal verification standards.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* PROVIDER CARD */}
                        <div className={`border-2 rounded-2xl p-5 transition-all ${staffSig ? 'border-emerald-500 bg-emerald-50/30' : 'border-stone-200 bg-white'}`}>
                            <div className="flex items-center mb-4">
                                <div className="bg-stone-100 p-2 rounded-full mr-3">
                                    <UserCheck size={20} className="text-stone-600" />
                                </div>
                                <div>
                                    <h4 className="font-bold text-stone-800 text-sm">Provider Attestation</h4>
                                    <p className="text-xs text-stone-500">Clinical Accuracy</p>
                                </div>
                            </div>
                            
                            <div className="space-y-4">
                                {staffSig ? (
                                    <>
                                        <div className="p-3 bg-white/50 border border-emerald-200 rounded-xl flex items-center justify-center text-emerald-700 font-bold shadow-sm mb-4">
                                            <CheckCircle2 size={18} className="mr-2"/> Signature Verified
                                        </div>
                                        <div className="space-y-2">
                                            <SignatureDataRow label="Name" value={staffSig.signedByName} />
                                            <SignatureDataRow label="Role" value="Provider" />
                                            <SignatureDataRow label="Time" value={new Date(staffSig.signedAt).toLocaleTimeString()} icon={Clock} />
                                            <SignatureDataRow 
                                                label="GPS" 
                                                value={`[${staffSig.location?.latitude?.toFixed(4)}, ${staffSig.location?.longitude?.toFixed(4)}]`} 
                                                icon={LocateFixed} 
                                            />
                                            {staffSig.generalArea && (
                                                <SignatureDataRow label="Vicinity" value={staffSig.generalArea} icon={MapPin} />
                                            )}
                                        </div>
                                    </>
                                ) : (
                                    <div className="flex flex-col justify-center h-full pb-4">
                                        <div className="mb-4 text-center">
                                            <label className="text-xs font-bold text-stone-400 uppercase mb-1 block">Signatory</label>
                                            <div className="font-bold text-stone-800 text-lg">{staffName}</div>
                                        </div>
                                        <button 
                                            onClick={() => captureSignature('STAFF')}
                                            disabled={isSigningStaff}
                                            className="w-full py-4 bg-stone-900 text-white text-xs font-bold rounded-xl hover:bg-stone-800 transition-colors shadow-lg disabled:opacity-70 flex items-center justify-center"
                                        >
                                            {isSigningStaff ? 'Acquiring GPS...' : `Attest & Sign`}
                                        </button>
                                        <p className="text-[10px] text-stone-400 text-center mt-3 leading-tight">
                                            I certify that services were rendered as documented.
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* CAREGIVER CARD */}
                        <div className={`border-2 rounded-2xl p-5 transition-all ${caregiverSig ? 'border-indigo-500 bg-indigo-50/30' : 'border-stone-200 bg-white'}`}>
                            <div className="flex items-center mb-4">
                                <div className="bg-stone-100 p-2 rounded-full mr-3">
                                    <User size={20} className="text-stone-600" />
                                </div>
                                <div>
                                    <h4 className="font-bold text-stone-800 text-sm">Caregiver Verification</h4>
                                    <p className="text-xs text-stone-500">EVV & Times</p>
                                </div>
                            </div>

                            <div className="space-y-4">
                                {caregiverSig ? (
                                    <div className="space-y-4">
                                        <div className="p-4 bg-white border-2 border-indigo-100 rounded-xl text-center shadow-sm relative overflow-hidden mb-4">
                                            <div className="absolute top-0 right-0 bg-indigo-100 text-[9px] font-bold text-indigo-600 px-2 py-0.5 rounded-bl">DIGITAL SIG</div>
                                            <div className="font-handwriting text-2xl text-indigo-800 rotate-[-2deg] mt-2">{caregiverSig.signedByName}</div>
                                        </div>
                                        <div className="space-y-2">
                                            <SignatureDataRow label="Signatory" value={caregiverSig.signedByName} />
                                            <SignatureDataRow label="Relation" value={caregiverSig.relationship || 'Guardian'} />
                                            <SignatureDataRow label="Time" value={new Date(caregiverSig.signedAt).toLocaleTimeString()} icon={Clock} />
                                            <SignatureDataRow 
                                                label="GPS" 
                                                value={`[${caregiverSig.location?.latitude?.toFixed(4)}, ${caregiverSig.location?.longitude?.toFixed(4)}]`} 
                                                icon={LocateFixed} 
                                            />
                                            {caregiverSig.generalArea && (
                                                <SignatureDataRow label="Vicinity" value={caregiverSig.generalArea} icon={MapPin} />
                                            )}
                                        </div>
                                        <button onClick={() => { setCaregiverSig(null); setCaregiverName(''); }} className="text-xs text-red-500 hover:underline w-full text-right font-bold mt-2">Clear Signature</button>
                                    </div>
                                ) : (
                                    <>
                                        <div className="grid grid-cols-2 gap-3 mb-4">
                                            <div>
                                                <label className="text-[10px] font-bold text-stone-400 uppercase mb-1 block">Full Name</label>
                                                <input 
                                                    type="text" 
                                                    value={caregiverName}
                                                    onChange={e => setCaregiverName(e.target.value)}
                                                    className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-lg text-sm outline-none focus:border-indigo-500 font-bold text-stone-800"
                                                    placeholder="e.g. John Doe"
                                                />
                                            </div>
                                            <div>
                                                <label className="text-[10px] font-bold text-stone-400 uppercase mb-1 block">Relation</label>
                                                <select 
                                                    value={caregiverRelation}
                                                    onChange={e => setCaregiverRelation(e.target.value)}
                                                    className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-lg text-sm outline-none font-bold text-stone-800"
                                                >
                                                    <option>Parent</option>
                                                    <option>Guardian</option>
                                                    <option>Authorized Rep</option>
                                                </select>
                                            </div>
                                        </div>
                                        <div 
                                            onClick={() => { if(caregiverName) captureSignature('CAREGIVER'); }}
                                            className={`h-24 border-2 border-dashed rounded-xl flex flex-col items-center justify-center cursor-pointer transition-all
                                                ${caregiverName ? 'border-indigo-300 bg-indigo-50 hover:bg-indigo-100 hover:shadow-md' : 'border-stone-200 bg-stone-50 opacity-50 cursor-not-allowed'}
                                            `}
                                        >
                                            <PenTool size={24} className={caregiverName ? "text-indigo-500 mb-2" : "text-stone-400 mb-2"} />
                                            <span className={`text-xs font-bold ${caregiverName ? 'text-indigo-700' : 'text-stone-500'}`}>
                                                {caregiverName ? 'Tap to Capture & Geo-Tag' : 'Enter Name to Sign'}
                                            </span>
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* STEP 3: FINALIZATION */}
            {step === 3 && (
                <div className="space-y-6 animate-in slide-in-from-right-4 text-center py-4 max-w-md mx-auto">
                    <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto text-emerald-600 shadow-sm mb-4">
                        <CheckCircle2 size={40} />
                    </div>
                    <div>
                        <h3 className="text-2xl font-bold text-stone-900">All Set!</h3>
                        <p className="text-stone-500 mt-1">Session data secured. Signatures encrypted & timestamped.</p>
                        <p className="text-sm font-bold text-stone-600 mt-2">Billed as: {activeCode} {activeModifiers.length > 0 && `(${activeModifiers.join(', ')})`}</p>
                    </div>

                    <div className="bg-stone-50 border border-stone-200 p-5 rounded-2xl text-left shadow-sm">
                        <div className="flex justify-between items-center mb-4 pb-4 border-b border-stone-200">
                            <h4 className="text-stone-700 text-sm font-bold">Next Appointment</h4>
                            <span className="text-xs font-bold bg-white border border-stone-200 px-2 py-1 rounded text-stone-500">Auto-Detected</span>
                        </div>
                        <div className="flex items-center space-x-3 mb-4">
                            <div className="bg-white p-3 rounded-xl border border-stone-200 text-stone-400 shadow-sm">
                                <Calendar size={24} />
                            </div>
                            <div>
                                <p className="font-bold text-stone-900 text-lg">Tomorrow</p>
                                <p className="text-xs text-stone-500 font-bold uppercase">9:00 AM • Recurring Series</p>
                            </div>
                        </div>
                        <label className="flex items-center space-x-3 p-3 bg-white rounded-xl border border-indigo-100 cursor-pointer hover:border-indigo-300 transition-colors">
                            <input 
                                type="checkbox" 
                                checked={nextApptConfirmed} 
                                onChange={(e) => setNextApptConfirmed(e.target.checked)}
                                className="w-5 h-5 rounded text-indigo-600 focus:ring-indigo-500 border-stone-300" 
                            />
                            <span className="text-sm font-bold text-indigo-900">Confirm with Caregiver</span>
                        </label>
                    </div>
                </div>
            )}

        </div>

        {/* Footer Actions */}
        <div className="p-6 border-t border-stone-100 bg-stone-50 flex justify-between flex-shrink-0">
            {step === 1 ? (
                <button onClick={onCancel} className="px-6 py-2.5 text-stone-500 font-bold hover:text-stone-800 transition-colors">Cancel</button>
            ) : (
                <button onClick={handleBack} className="flex items-center px-6 py-2.5 text-stone-600 font-bold hover:bg-stone-200 rounded-xl transition-colors">
                    <ChevronLeft size={18} className="mr-1" /> Back
                </button>
            )}

            {step < 3 ? (
                <button 
                    onClick={handleNext}
                    disabled={step === 2 && (!caregiverSig || !staffSig)}
                    className="flex items-center px-8 py-3 bg-stone-900 text-white font-bold rounded-xl hover:bg-stone-800 transition-colors shadow-lg disabled:opacity-50 disabled:shadow-none disabled:cursor-not-allowed"
                >
                    {step === 2 ? 'Complete Session' : 'Next Step'} <ChevronRight size={18} className="ml-2" />
                </button>
            ) : (
                <button 
                    onClick={onComplete}
                    className="flex items-center px-10 py-3 bg-emerald-600 text-white font-bold rounded-xl hover:bg-emerald-700 transition-colors shadow-lg shadow-emerald-200"
                >
                    Return to Dashboard
                </button>
            )}
        </div>
      </div>
    </div>
  );
};

export default SessionCheckoutWizard;
