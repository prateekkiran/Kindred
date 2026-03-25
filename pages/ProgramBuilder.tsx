
import React, { useState } from 'react';
import { Program, Target, Client, MasteryCriteria, TargetType } from '../types';
import { 
  ArrowLeft, Plus, ChevronDown, ChevronRight, Trash2, 
  CheckCircle2, BookOpen, Layout, 
  Settings, Clock, Hash, Timer, Activity, Sparkles, Search,
  Eye, HelpCircle, Copy, FileText, ListChecks, Wand2, Image as ImageIcon, AlertTriangle
} from 'lucide-react';
import { generateClinicalTargets, generateStimulusImage } from '../services/geminiService';
import RichTextEditor from '../components/RichTextEditor';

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

const CustomConfirm = ({ isOpen, message, onConfirm, onCancel }: { isOpen: boolean, message: string, onConfirm: () => void, onCancel: () => void }) => {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 bg-stone-900/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden animate-in fade-in zoom-in-95 p-6 text-center">
                <div className="mx-auto w-12 h-12 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mb-4">
                    <AlertTriangle size={24} />
                </div>
                <p className="text-stone-800 font-medium mb-6 whitespace-pre-wrap">{message}</p>
                <div className="flex gap-3">
                    <button onClick={onCancel} className="flex-1 py-2 bg-stone-100 text-stone-700 rounded-xl font-bold hover:bg-stone-200">Cancel</button>
                    <button onClick={() => { onConfirm(); onCancel(); }} className="flex-1 py-2 bg-rose-600 text-white rounded-xl font-bold hover:bg-rose-700">Confirm</button>
                </div>
            </div>
        </div>
    );
};

interface ProgramBuilderProps {
  clientId: string;
  onBack: () => void;
  programs: Program[];
  setPrograms: React.Dispatch<React.SetStateAction<Program[]>>;
  clients: Client[];
}

const TEMPLATE_LIBRARY = [
  { 
    category: 'Communication', 
    targets: [
      { name: 'Mand "Water"', type: TargetType.DTT, desc: 'Requests water when motivated' },
      { name: 'Tact Common Animals', type: TargetType.DTT, desc: 'Labels 10 animals from flashcards' },
      { name: 'Echoic: Vowels', type: TargetType.DTT, desc: 'Repeats vowel sounds' },
      { name: 'Rate of Mands', type: TargetType.FLUENCY, desc: 'Spontaneous mands per minute' },
    ]
  },
  { 
    category: 'Social Skills', 
    targets: [
      { name: 'Eye Contact (Duration)', type: TargetType.DURATION, desc: 'Sustains gaze for 5s' },
      { name: 'Turn Taking', type: TargetType.DTT, desc: 'Waits for turn in game' },
      { name: 'Peer Interaction', type: TargetType.INTERVAL, desc: 'Engages with peer (Partial Interval)' },
    ]
  },
  { 
    category: 'Adaptive', 
    targets: [
      { name: 'Hand Washing', type: TargetType.DTT, desc: 'Completes steps independently' },
      { name: 'Tooth Brushing', type: TargetType.DTT, desc: 'Completes steps independently' },
    ]
  }
];

const INSTRUCTION_TEMPLATES = {
  DTT: "1. Clear the field and secure attention.\n2. Present SD: \"[Insert SD]\"\n3. Wait 3 seconds for response.\n4. If Correct: Praise immediately.\n5. If Incorrect: Use error correction (Prompt -> Transfer -> Distract -> Check).",
  NET: "1. Observe client motivation (MO).\n2. When client initiates or approaches item, prompt target.\n3. Ensure natural consequence follows immediately.",
  FLUENCY: "1. Set timer for 1 minute.\n2. Present targets rapidly.\n3. Count only independent correct responses.\n4. Record total count.",
};

const MASTERY_PRESETS = [
  { label: 'Standard', criteria: { percentage: 80, consecutiveSessions: 3, minTrials: 10 } },
  { label: 'Strict', criteria: { percentage: 95, consecutiveSessions: 5, minTrials: 20 } },
  { label: 'Maintenance', criteria: { percentage: 100, consecutiveSessions: 1, minTrials: 1 } },
];

const ProgramBuilder: React.FC<ProgramBuilderProps> = ({ clientId, onBack, programs, setPrograms, clients }) => {
  const client = clients.find(c => c.id === clientId);
  const clientPrograms = programs.filter(p => p.clientId === clientId);
  
  const [activeView, setActiveView] = useState<'PLAN' | 'LIBRARY'>('PLAN');
  const [expandedProgramId, setExpandedProgramId] = useState<string | null>(clientPrograms[0]?.id || null);
  const [selectedTargetId, setSelectedTargetId] = useState<string | null>(null);
  
  // Create Program State
  const [isCreatingProgram, setIsCreatingProgram] = useState(false);
  const [newProgramName, setNewProgramName] = useState('');
  const [newProgramDomain, setNewProgramDomain] = useState('Communication');

  // AI Gen States
  const [isGeneratingTargets, setIsGeneratingTargets] = useState(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);

  // Search
  const [searchQuery, setSearchQuery] = useState('');

  const [alertMessage, setAlertMessage] = useState<string | null>(null);
  const [confirmConfig, setConfirmConfig] = useState<{ message: string, onConfirm: () => void } | null>(null);

  const showAlert = (msg: string) => setAlertMessage(msg);
  const showConfirm = (msg: string, onConfirm: () => void) => setConfirmConfig({ message: msg, onConfirm });

  // Helpers
  const activeProgram = clientPrograms.find(p => p.id === expandedProgramId);
  const activeTarget = activeProgram?.targets.find(t => t.id === selectedTargetId);

  const defaultCriteria: MasteryCriteria = { percentage: 80, consecutiveSessions: 3, minTrials: 10 };

  const handleCreateProgram = () => {
      if (!newProgramName) return;
      const newProgram: Program = {
          id: Math.random().toString(),
          clientId,
          name: newProgramName,
          domain: newProgramDomain,
          status: 'ACTIVE',
          targets: []
      };
      setPrograms([...programs, newProgram]);
      setIsCreatingProgram(false);
      setNewProgramName('');
      setExpandedProgramId(newProgram.id);
  };

  const handleAddTarget = (progId: string, template?: any) => {
      const newTarget: Target = {
          id: Math.random().toString(),
          name: template ? template.name : 'New Target',
          program: '', // populated on save or derived
          programId: progId,
          type: template ? template.type : TargetType.DTT,
          status: 'IN_PROGRESS',
          description: template ? template.desc : '',
          instructions: '',
          masteryCriteria: defaultCriteria,
          trials: [],
          targetConfig: template?.type === TargetType.FLUENCY ? { durationSeconds: 60 } : 
                        template?.type === TargetType.INTERVAL ? { intervalSeconds: 30, intervalType: 'PARTIAL' } : 
                        undefined
      };

      setPrograms(prev => prev.map(p => {
          if (p.id === progId) {
              return { ...p, targets: [...p.targets, newTarget] };
          }
          return p;
      }));
      
      setExpandedProgramId(progId);
      setSelectedTargetId(newTarget.id);
      setActiveView('PLAN'); 
  };

  const handleDuplicateTarget = () => {
      if (!activeTarget || !expandedProgramId) return;
      const copy: Target = {
          ...activeTarget,
          id: Math.random().toString(),
          name: `${activeTarget.name} (Copy)`,
          trials: [] // Don't copy data
      };
      
      setPrograms(prev => prev.map(p => {
          if (p.id === expandedProgramId) {
              return { ...p, targets: [...p.targets, copy] };
          }
          return p;
      }));
      setSelectedTargetId(copy.id);
  };

  const handleUpdateTarget = (field: keyof Target, value: any, nestedField?: string) => {
      if (!expandedProgramId || !selectedTargetId) return;
      
      setPrograms(prev => prev.map(p => {
          if (p.id === expandedProgramId) {
              return {
                  ...p,
                  targets: p.targets.map(t => {
                      if (t.id === selectedTargetId) {
                          if (nestedField && field === 'targetConfig') {
                              return { ...t, targetConfig: { ...t.targetConfig, [nestedField]: value } };
                          }
                          if (nestedField && field === 'masteryCriteria') {
                              return { ...t, masteryCriteria: { ...t.masteryCriteria, [nestedField]: value } };
                          }
                          return { ...t, [field]: value };
                      }
                      return t;
                  })
              };
          }
          return p;
      }));
  };

  const handleDeleteTarget = () => {
      if (!expandedProgramId || !selectedTargetId) return;
      showConfirm('Delete this target? Data cannot be recovered.', () => {
          setPrograms(prev => prev.map(p => {
              if (p.id === expandedProgramId) {
                  return { ...p, targets: p.targets.filter(t => t.id !== selectedTargetId) };
              }
              return p;
          }));
          setSelectedTargetId(null);
      });
  };

  const handleAIGenerateTargets = async () => {
      if (!activeProgram) return;
      setIsGeneratingTargets(true);
      const generated = await generateClinicalTargets(activeProgram.domain, client.name, activeProgram.name);
      
      if (generated.length > 0) {
          const newTargets = generated.map(t => ({
              id: Math.random().toString(),
              name: t.name,
              programId: activeProgram.id,
              program: activeProgram.name,
              type: (TargetType[t.type as keyof typeof TargetType]) || TargetType.DTT,
              status: 'IN_PROGRESS' as const,
              description: t.desc,
              masteryCriteria: defaultCriteria,
              trials: []
          }));

          setPrograms(prev => prev.map(p => {
              if (p.id === activeProgram.id) {
                  return { ...p, targets: [...p.targets, ...newTargets] };
              }
              return p;
          }));
      }
      setIsGeneratingTargets(false);
  };

  const handleGenerateStimulus = async () => {
      if (!activeTarget) return;
      setIsGeneratingImage(true);
      const imageUrl = await generateStimulusImage(activeTarget.name);
      if (imageUrl) {
          setGeneratedImage(imageUrl);
      }
      setIsGeneratingImage(false);
  };

  if (!client) return <div>Loading...</div>;

  return (
    <div className="flex h-full bg-stone-50 overflow-hidden">
      
      {/* 1. SIDEBAR: Navigation & Library */}
      <div className="w-80 flex-shrink-0 bg-white border-r border-stone-200 flex flex-col h-full z-10 shadow-sm">
         {/* Sidebar Header */}
         <div className="p-4 border-b border-stone-100">
             <button onClick={onBack} className="flex items-center text-xs font-bold text-stone-500 hover:text-stone-800 mb-4 transition-colors">
                 <ArrowLeft size={14} className="mr-1" /> Directory
             </button>
             <h2 className="text-xl font-bold text-stone-900 truncate">{client.name}</h2>
             <div className="flex space-x-1 mt-4 bg-stone-100 p-1 rounded-lg">
                 <button 
                    onClick={() => setActiveView('PLAN')}
                    className={`flex-1 flex items-center justify-center py-2 rounded-md text-xs font-bold transition-all ${activeView === 'PLAN' ? 'bg-white shadow text-indigo-600' : 'text-stone-500 hover:text-stone-700'}`}
                 >
                     <Layout size={14} className="mr-2" /> Plan
                 </button>
                 <button 
                    onClick={() => setActiveView('LIBRARY')}
                    className={`flex-1 flex items-center justify-center py-2 rounded-md text-xs font-bold transition-all ${activeView === 'LIBRARY' ? 'bg-white shadow text-indigo-600' : 'text-stone-500 hover:text-stone-700'}`}
                 >
                     <BookOpen size={14} className="mr-2" /> Library
                 </button>
             </div>
         </div>

         {/* Sidebar Content */}
         <div className="flex-1 overflow-y-auto p-4 space-y-4">
             {activeView === 'PLAN' && (
                 <>
                    {/* Add Program Button */}
                    {!isCreatingProgram ? (
                        <button 
                            onClick={() => setIsCreatingProgram(true)}
                            className="w-full py-3 border-2 border-dashed border-stone-200 rounded-xl text-stone-400 font-bold text-sm hover:border-indigo-300 hover:text-indigo-600 hover:bg-indigo-50 transition-all flex items-center justify-center"
                        >
                            <Plus size={16} className="mr-2" /> New Program Area
                        </button>
                    ) : (
                        <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 animate-in zoom-in-95">
                            <input 
                                type="text" 
                                value={newProgramName}
                                onChange={e => setNewProgramName(e.target.value)}
                                placeholder="Program Name"
                                className="w-full p-2 text-sm border border-stone-300 rounded-lg mb-2 outline-none focus:border-indigo-500 bg-white"
                                autoFocus
                            />
                            <select 
                                value={newProgramDomain}
                                onChange={e => setNewProgramDomain(e.target.value)}
                                className="w-full p-2 text-sm border border-stone-200 rounded-lg mb-3 outline-none bg-white text-stone-800"
                            >
                                <option>Communication</option>
                                <option>Social Skills</option>
                                <option>Adaptive</option>
                                <option>Behavior Reduction</option>
                            </select>
                            <div className="flex space-x-2">
                                <button onClick={handleCreateProgram} className="flex-1 bg-stone-900 text-white text-xs font-bold py-2 rounded-lg">Add</button>
                                <button onClick={() => setIsCreatingProgram(false)} className="flex-1 bg-white border border-stone-200 text-stone-600 text-xs font-bold py-2 rounded-lg">Cancel</button>
                            </div>
                        </div>
                    )}

                    {/* Program List */}
                    {clientPrograms.filter(p => p.status !== 'ARCHIVED').map(prog => (
                        <div key={prog.id} className="select-none">
                            <div 
                                onClick={() => setExpandedProgramId(expandedProgramId === prog.id ? null : prog.id)}
                                className={`flex items-center justify-between p-3 rounded-lg cursor-pointer transition-colors group ${expandedProgramId === prog.id ? 'bg-indigo-50' : 'hover:bg-stone-50'}`}
                            >
                                <div>
                                    <span className="text-[10px] font-bold text-stone-400 uppercase">{prog.domain}</span>
                                    <h4 className={`text-sm font-bold ${expandedProgramId === prog.id ? 'text-indigo-700' : 'text-stone-700'}`}>{prog.name}</h4>
                                </div>
                                {expandedProgramId === prog.id ? <ChevronDown size={16} className="text-indigo-400" /> : <ChevronRight size={16} className="text-stone-300" />}
                            </div>

                            {expandedProgramId === prog.id && (
                                <div className="pl-3 mt-1 space-y-1 relative">
                                    <div className="absolute left-3 top-0 bottom-0 w-0.5 bg-indigo-100"></div>
                                    {prog.targets.map(target => (
                                        <div 
                                            key={target.id}
                                            onClick={() => { setSelectedTargetId(target.id); setGeneratedImage(null); }}
                                            className={`relative pl-4 py-2 pr-2 text-xs font-medium cursor-pointer rounded-r-lg transition-colors flex items-center justify-between
                                                ${selectedTargetId === target.id ? 'bg-indigo-100 text-indigo-800' : 'text-stone-500 hover:bg-stone-50 hover:text-stone-800'}
                                            `}
                                        >
                                            <span className="truncate">{target.name}</span>
                                            {target.status === 'MASTERED' && <CheckCircle2 size={12} className="text-emerald-500 ml-2 flex-shrink-0" />}
                                        </div>
                                    ))}
                                    <div className="flex space-x-2 pl-4 pt-1">
                                        <button 
                                            onClick={() => handleAddTarget(prog.id)}
                                            className="flex-1 py-1.5 text-xs font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded border border-indigo-100 flex items-center justify-center transition-colors"
                                        >
                                            <Plus size={12} className="mr-1" /> Add
                                        </button>
                                        <button 
                                            onClick={handleAIGenerateTargets}
                                            disabled={isGeneratingTargets}
                                            className="flex-1 py-1.5 text-xs font-bold text-violet-600 bg-violet-50 hover:bg-violet-100 rounded border border-violet-100 flex items-center justify-center transition-colors disabled:opacity-50"
                                        >
                                            {isGeneratingTargets ? <Wand2 size={12} className="animate-spin" /> : <><Wand2 size={12} className="mr-1" /> AI Gen</>}
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    ))}
                 </>
             )}

             {activeView === 'LIBRARY' && (
                 <div className="space-y-6">
                     <div className="relative">
                         <Search size={14} className="absolute left-3 top-3 text-stone-400" />
                         <input 
                            type="text" 
                            placeholder="Search templates..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-9 p-2 bg-stone-50 border border-stone-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-indigo-100"
                         />
                     </div>
                     
                     {TEMPLATE_LIBRARY.map((category) => (
                         <div key={category.category}>
                             <h4 className="text-xs font-bold text-stone-400 uppercase mb-2">{category.category}</h4>
                             <div className="space-y-2">
                                 {category.targets.filter(t => t.name.toLowerCase().includes(searchQuery.toLowerCase())).map((template, idx) => (
                                     <div key={idx} className="p-3 bg-white border border-stone-200 rounded-xl hover:border-indigo-300 hover:shadow-sm transition-all group">
                                         <div className="flex justify-between items-start mb-1">
                                             <span className="font-bold text-stone-800 text-sm">{template.name}</span>
                                             <span className="text-[10px] font-bold bg-stone-100 text-stone-500 px-1.5 py-0.5 rounded">{template.type}</span>
                                         </div>
                                         <p className="text-xs text-stone-500 mb-3">{template.desc}</p>
                                         <button 
                                            onClick={() => {
                                                if (expandedProgramId) {
                                                    handleAddTarget(expandedProgramId, template);
                                                } else {
                                                    showAlert("Please select or create a program first.");
                                                    setActiveView('PLAN');
                                                }
                                            }}
                                            className="w-full py-1.5 bg-stone-50 text-stone-600 text-xs font-bold rounded-lg group-hover:bg-indigo-600 group-hover:text-white transition-colors"
                                         >
                                             + Add to Plan
                                         </button>
                                     </div>
                                 ))}
                             </div>
                         </div>
                     ))}
                 </div>
             )}
         </div>
      </div>

      {/* 2. MAIN EDITOR */}
      <div className="flex-1 overflow-y-auto bg-warm-gray-10">
          {activeTarget ? (
              <div className="max-w-4xl mx-auto p-8 animate-in fade-in slide-in-from-right-4 duration-300">
                  {/* Header */}
                  <div className="flex justify-between items-start mb-8">
                      <div>
                          <div className="flex items-center space-x-2 text-xs font-bold text-stone-400 uppercase mb-2">
                              <span>{activeProgram?.name}</span>
                              <ChevronRight size={12} />
                              <span className="text-indigo-500">Configuration</span>
                          </div>
                          <input 
                             type="text" 
                             value={activeTarget.name}
                             onChange={(e) => handleUpdateTarget('name', e.target.value)}
                             className="text-3xl font-bold text-stone-900 bg-transparent border-b border-transparent hover:border-stone-300 focus:border-indigo-500 outline-none w-full placeholder-stone-300 transition-colors"
                             placeholder="Target Name"
                          />
                      </div>
                      <div className="flex items-center space-x-2">
                          <button onClick={handleDuplicateTarget} className="p-2 text-stone-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors" title="Duplicate Target">
                              <Copy size={20} />
                          </button>
                          <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${activeTarget.status === 'MASTERED' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'}`}>
                              {activeTarget.status.replace('_', ' ')}
                          </span>
                          <button onClick={handleDeleteTarget} className="p-2 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                              <Trash2 size={20} />
                          </button>
                      </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                      {/* Left: Configuration Form */}
                      <div className="lg:col-span-2 space-y-8">
                          
                          {/* 1. Target Type Selector */}
                          <section>
                              <h3 className="text-sm font-bold text-stone-800 mb-4 flex items-center">
                                  <Settings size={16} className="mr-2 text-indigo-500" /> Data Collection Type
                              </h3>
                              <div className="grid grid-cols-3 gap-3">
                                  {[
                                      { id: TargetType.DTT, label: 'Discrete Trial', icon: CheckCircle2, desc: '+ / - / Prompt' },
                                      { id: TargetType.FLUENCY, label: 'Fluency / Rate', icon: Timer, desc: 'Count per min' },
                                      { id: TargetType.INTERVAL, label: 'Interval', icon: Clock, desc: 'Partial / Whole' },
                                      { id: TargetType.FREQUENCY, label: 'Frequency', icon: Hash, desc: 'Simple Count' },
                                      { id: TargetType.DURATION, label: 'Duration', icon: Activity, desc: 'Time length' },
                                  ].map(type => (
                                      <div 
                                        key={type.id}
                                        onClick={() => handleUpdateTarget('type', type.id)}
                                        className={`p-3 rounded-xl border-2 cursor-pointer transition-all ${activeTarget.type === type.id ? 'border-indigo-600 bg-indigo-50' : 'border-stone-200 hover:border-indigo-200 bg-white'}`}
                                      >
                                          <div className={`mb-2 ${activeTarget.type === type.id ? 'text-indigo-600' : 'text-stone-400'}`}>
                                              <type.icon size={20} />
                                          </div>
                                          <div className="font-bold text-sm text-stone-800">{type.label}</div>
                                          <div className="text-[10px] text-stone-500">{type.desc}</div>
                                      </div>
                                  ))}
                              </div>
                          </section>

                          {/* 2. Specific Configurations */}
                          <section className="bg-stone-50 p-6 rounded-2xl border border-stone-200 shadow-sm">
                              <div className="flex justify-between items-center mb-4">
                                  <h3 className="text-sm font-bold text-stone-800">Protocol Details</h3>
                                  <div className="flex space-x-2">
                                      <button onClick={() => handleUpdateTarget('instructions', INSTRUCTION_TEMPLATES.DTT)} className="text-[10px] font-bold bg-white border border-stone-200 px-2 py-1 rounded text-stone-500 hover:text-indigo-600 hover:border-indigo-200">DTT</button>
                                      <button onClick={() => handleUpdateTarget('instructions', INSTRUCTION_TEMPLATES.NET)} className="text-[10px] font-bold bg-white border border-stone-200 px-2 py-1 rounded text-stone-500 hover:text-indigo-600 hover:border-indigo-200">NET</button>
                                      <button onClick={() => handleUpdateTarget('instructions', INSTRUCTION_TEMPLATES.FLUENCY)} className="text-[10px] font-bold bg-white border border-stone-200 px-2 py-1 rounded text-stone-500 hover:text-indigo-600 hover:border-indigo-200">Rate</button>
                                  </div>
                              </div>
                              
                              <div className="grid grid-cols-2 gap-6">
                                  {activeTarget.type === TargetType.FLUENCY && (
                                      <div className="col-span-2">
                                          <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Timer Duration (Seconds)</label>
                                          <input 
                                            type="number" 
                                            value={activeTarget.targetConfig?.durationSeconds || 60}
                                            onChange={(e) => handleUpdateTarget('targetConfig', Number(e.target.value), 'durationSeconds')}
                                            className="w-full p-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                                          />
                                      </div>
                                  )}

                                  {activeTarget.type === TargetType.INTERVAL && (
                                      <>
                                          <div>
                                              <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Interval Length (Sec)</label>
                                              <input 
                                                type="number" 
                                                value={activeTarget.targetConfig?.intervalSeconds || 30}
                                                onChange={(e) => handleUpdateTarget('targetConfig', Number(e.target.value), 'intervalSeconds')}
                                                className="w-full p-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                                              />
                                          </div>
                                          <div>
                                              <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Recording Type</label>
                                              <select 
                                                value={activeTarget.targetConfig?.intervalType || 'PARTIAL'}
                                                onChange={(e) => handleUpdateTarget('targetConfig', e.target.value, 'intervalType')}
                                                className="w-full p-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                                              >
                                                  <option value="PARTIAL">Partial Interval</option>
                                                  <option value="WHOLE">Whole Interval</option>
                                                  <option value="MOMENTARY">Momentary Time Sample</option>
                                              </select>
                                          </div>
                                      </>
                                  )}

                                  <div className="col-span-2">
                                      <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Instructions for RBT</label>
                                      <div className="relative">
                                          <RichTextEditor 
                                            value={activeTarget.instructions}
                                            onChange={(val) => handleUpdateTarget('instructions', val)}
                                            className="min-h-[200px] border-stone-200 rounded-xl"
                                            placeholder="Step-by-step instructions..."
                                            defaultViewMode="SPLIT"
                                          />
                                          <button className="absolute right-3 top-14 text-indigo-400 hover:text-indigo-600 z-10" title="AI Polish">
                                              <Sparkles size={16} />
                                          </button>
                                      </div>
                                  </div>
                              </div>
                          </section>

                          {/* 3. Mastery Criteria */}
                          <section>
                              <div className="flex justify-between items-center mb-4">
                                  <h3 className="text-sm font-bold text-stone-800 flex items-center">
                                      <ListChecks size={16} className="mr-2 text-emerald-500" /> Mastery Criteria
                                  </h3>
                                  <div className="flex space-x-2">
                                      {MASTERY_PRESETS.map(preset => (
                                          <button 
                                            key={preset.label}
                                            onClick={() => handleUpdateTarget('masteryCriteria', preset.criteria)}
                                            className="text-[10px] font-bold bg-white border border-stone-200 px-2 py-1 rounded text-stone-500 hover:text-emerald-600 hover:border-emerald-200"
                                          >
                                              {preset.label}
                                          </button>
                                      ))}
                                  </div>
                              </div>
                              <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm">
                                  <div className="flex items-center justify-between space-x-4">
                                      <div className="flex-1">
                                          <label className="block text-xs font-bold text-stone-400 uppercase mb-2">Accuracy %</label>
                                          <input 
                                            type="number" 
                                            value={activeTarget.masteryCriteria?.percentage}
                                            onChange={(e) => handleUpdateTarget('masteryCriteria', Number(e.target.value), 'percentage')}
                                            className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl font-bold text-center outline-none focus:ring-2 focus:ring-emerald-500"
                                          />
                                      </div>
                                      <div className="text-stone-300 font-bold text-xl pt-6">&times;</div>
                                      <div className="flex-1">
                                          <label className="block text-xs font-bold text-stone-400 uppercase mb-2">Consecutive Sessions</label>
                                          <input 
                                            type="number" 
                                            value={activeTarget.masteryCriteria?.consecutiveSessions}
                                            onChange={(e) => handleUpdateTarget('masteryCriteria', Number(e.target.value), 'consecutiveSessions')}
                                            className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl font-bold text-center outline-none focus:ring-2 focus:ring-emerald-500"
                                          />
                                      </div>
                                      <div className="text-stone-300 font-bold text-xl pt-6">+</div>
                                      <div className="flex-1">
                                          <label className="block text-xs font-bold text-stone-400 uppercase mb-2">Min Trials</label>
                                          <input 
                                            type="number" 
                                            value={activeTarget.masteryCriteria?.minTrials}
                                            onChange={(e) => handleUpdateTarget('masteryCriteria', Number(e.target.value), 'minTrials')}
                                            className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl font-bold text-center outline-none focus:ring-2 focus:ring-emerald-500"
                                          />
                                      </div>
                                  </div>
                              </div>
                          </section>
                      </div>

                      {/* Right: Preview Panel & Stimulus Generator */}
                      <div className="space-y-6">
                          <div className="sticky top-6 space-y-6">
                              
                              {/* Stimulus Generator Card */}
                              <div className="bg-gradient-to-br from-indigo-900 to-violet-900 rounded-2xl p-5 text-white shadow-lg">
                                  <h4 className="font-bold text-sm mb-2 flex items-center">
                                      <ImageIcon size={16} className="mr-2" /> Stimulus Generator
                                  </h4>
                                  <p className="text-indigo-200 text-xs mb-4">
                                      Need materials? Use Imagen to generate unique stimulus images for this target.
                                  </p>
                                  {generatedImage ? (
                                      <div className="mb-4 rounded-xl overflow-hidden border-2 border-white/20">
                                          <img src={generatedImage} alt="Generated Stimulus" className="w-full h-auto" />
                                      </div>
                                  ) : null}
                                  <button 
                                      onClick={handleGenerateStimulus}
                                      disabled={isGeneratingImage}
                                      className="w-full py-2 bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl text-xs font-bold transition-all flex items-center justify-center"
                                  >
                                      {isGeneratingImage ? <Wand2 size={14} className="animate-spin mr-2"/> : <Wand2 size={14} className="mr-2"/>}
                                      {generatedImage ? 'Regenerate Image' : 'Generate Image'}
                                  </button>
                              </div>

                              <h3 className="text-xs font-bold text-stone-400 uppercase flex items-center">
                                  <Eye size={12} className="mr-2" /> RBT View Preview
                              </h3>
                              
                              {/* MOCK RBT CARD PREVIEW */}
                              <div className="bg-white rounded-2xl border border-stone-200 shadow-lg overflow-hidden relative pointer-events-none transform scale-95 origin-top">
                                  <div className="p-6">
                                      <div className="flex justify-center mb-4">
                                          <span className="px-3 py-1 bg-indigo-50 text-indigo-600 text-[10px] font-bold uppercase rounded-full">
                                              {activeTarget.type}
                                          </span>
                                      </div>
                                      <h3 className="text-center text-xl font-bold text-stone-800 mb-2">{activeTarget.name}</h3>
                                      <p className="text-center text-xs text-stone-500 mb-6 font-medium bg-stone-50 p-2 rounded-lg line-clamp-3">
                                          "{activeTarget.instructions || 'Waiting for instructions...'}"
                                      </p>
                                      
                                      {activeTarget.type === TargetType.DTT && (
                                          <div className="grid grid-cols-2 gap-4">
                                              <div className="h-20 bg-emerald-50 border-2 border-emerald-100 rounded-xl flex items-center justify-center text-emerald-700 font-bold">Correct</div>
                                              <div className="h-20 bg-red-50 border-2 border-red-100 rounded-xl flex items-center justify-center text-red-700 font-bold">Incorrect</div>
                                          </div>
                                      )}
                                      {activeTarget.type === TargetType.FLUENCY && (
                                          <div className="flex flex-col items-center">
                                              <div className="w-32 h-32 rounded-full border-4 border-indigo-100 flex items-center justify-center mb-4">
                                                  <span className="text-2xl font-mono font-bold text-stone-700">{activeTarget.targetConfig?.durationSeconds}s</span>
                                              </div>
                                              <div className="w-full bg-indigo-600 h-10 rounded-xl flex items-center justify-center text-white font-bold">Start Timer</div>
                                          </div>
                                      )}
                                      {activeTarget.type === TargetType.INTERVAL && (
                                          <div className="space-y-4">
                                              <div className="h-2 bg-stone-100 rounded-full overflow-hidden">
                                                  <div className="w-1/2 h-full bg-indigo-500"></div>
                                              </div>
                                              <div className="grid grid-cols-2 gap-4">
                                                  <div className="h-16 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-center text-emerald-700 font-bold">+</div>
                                                  <div className="h-16 bg-stone-50 border border-stone-200 rounded-xl flex items-center justify-center text-stone-600 font-bold">-</div>
                                              </div>
                                          </div>
                                      )}
                                  </div>
                              </div>

                              <div className="p-4 bg-blue-50 border border-blue-100 rounded-xl">
                                  <div className="flex items-start">
                                      <HelpCircle size={16} className="text-blue-500 mt-0.5 mr-2" />
                                      <div>
                                          <h4 className="text-xs font-bold text-blue-800">Did you know?</h4>
                                          <p className="text-xs text-blue-600 mt-1">
                                              {activeTarget.type === TargetType.FLUENCY 
                                                ? "Fluency targets automatically calculate rate per minute based on the timer duration." 
                                                : "Mastery criteria will auto-notify the RBT when met during a session."}
                                          </p>
                                      </div>
                                  </div>
                              </div>
                          </div>
                      </div>
                  </div>
              </div>
          ) : (
              <div className="h-full flex flex-col items-center justify-center text-stone-300">
                  <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center mb-6 shadow-sm border border-stone-100">
                      <Layout size={40} className="text-stone-200" />
                  </div>
                  <h3 className="text-lg font-bold text-stone-400">Clinical Programming</h3>
                  {activeProgram ? (
                      <div className="mt-4 text-center">
                          <p className="text-stone-500 font-medium">{activeProgram.name}</p>
                          <p className="text-xs text-stone-400 mt-1">{activeProgram.targets.length} targets configured</p>
                          <button onClick={() => handleAddTarget(activeProgram.id)} className="mt-4 text-sm font-bold text-indigo-600 hover:underline">
                              + Create first target
                          </button>
                      </div>
                  ) : (
                      <div className="mt-4 flex flex-col items-center">
                          {clientPrograms.length === 0 ? (
                              <>
                                <p className="text-sm max-w-xs text-center mb-6 text-stone-400">
                                    No programs found for this client. Create a domain to get started.
                                </p>
                                <button 
                                    onClick={() => setIsCreatingProgram(true)}
                                    className="bg-indigo-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-indigo-700 transition-colors shadow-lg flex items-center animate-bounce"
                                >
                                    <Plus size={18} className="mr-2" /> Create First Program
                                </button>
                              </>
                          ) : (
                              <p className="text-sm max-w-xs text-center mt-2">Select a program from the sidebar to configure targets, or browse the library for templates.</p>
                          )}
                      </div>
                  )}
              </div>
          )}
      </div>
      
      <CustomAlert 
          isOpen={alertMessage !== null} 
          message={alertMessage || ''} 
          onClose={() => setAlertMessage(null)} 
      />
      <CustomConfirm 
          isOpen={confirmConfig !== null} 
          message={confirmConfig?.message || ''} 
          onConfirm={() => confirmConfig?.onConfirm()} 
          onCancel={() => setConfirmConfig(null)} 
      />
    </div>
  );
};

export default ProgramBuilder;
