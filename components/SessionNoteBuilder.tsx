
import React, { useState, useRef } from 'react';
import { 
  Wand2, BrainCircuit, Activity, LayoutTemplate, 
  CheckCircle2, AlertCircle, ArrowRight, MousePointerClick, Info, PanelRightOpen, PanelRightClose, ShieldCheck, Lock 
} from 'lucide-react';
import { Session, TrialResponse } from '../types';
import RichTextEditor, { RichTextEditorHandle } from './RichTextEditor';
import ComplianceScrubber from './ComplianceScrubber';

interface SessionNoteBuilderProps {
  session: Session;
  noteValue: string;
  onChange: (val: string) => void;
  onGenerateAI: () => void;
  isGenerating: boolean;
  readOnly?: boolean;
}

// --- TEMPLATES DEFINITION ---
const TEMPLATES = [
  {
    id: 'SOAP',
    label: 'SOAP Note',
    description: 'Standard Subjective, Objective, Assessment, Plan format.',
    content: `**S (Subjective):**
Client appeared [MOOD] upon arrival. Caregiver reported [CAREGIVER_REPORT].

**O (Objective):**
Session occurred at [LOCATION]. 
- Programs run: [TARGET_LIST]
- Behaviors observed: [BEHAVIOR_SUMMARY]

**A (Assessment):**
Client demonstrated [PROGRESS_LEVEL] with acquisition targets (Avg: [AVG_ACCURACY]%). 
Barriers to learning included [BARRIERS].

**P (Plan):**
Continue with current treatment plan. Next session scheduled for [NEXT_SESSION].`
  },
  {
    id: 'GIRP',
    label: 'GIRP Note',
    description: 'Goal, Intervention, Response, Plan structure.',
    content: `**G (Goal):**
Focus on communication and adaptive skills including: [TARGET_LIST].

**I (Intervention):**
Implemented DTT, Natural Environment Teaching (NET), and [INTERVENTIONS].
Used a [REINFORCEMENT_SCHEDULE] reinforcement schedule.

**R (Response):**
Client responded with [AVG_ACCURACY]% accuracy across programs. 
Maladaptive behaviors: [BEHAVIOR_SUMMARY].

**P (Plan):**
Modify [STALLED_TARGET] to increase success rate. Continue schedule.`
  },
  {
    id: 'DTT',
    label: 'Data-Driven Summary',
    description: 'Heavy focus on quantitative trial data.',
    content: `**Session Summary**
Date: [DATE]
Provider: [STAFF_NAME]
Duration: [DURATION] min

**Trial Data Analysis**
[TARGET_TABLE]

**Behavioral Data**
[BEHAVIOR_SUMMARY]

**Narrative**
Session focused on intensive table work. Client...`
  }
];

const SessionNoteBuilder: React.FC<SessionNoteBuilderProps> = ({ 
  session, 
  noteValue, 
  onChange, 
  onGenerateAI, 
  isGenerating,
  readOnly = false
}) => {
  const editorRef = useRef<RichTextEditorHandle>(null);
  const [activeTab, setActiveTab] = useState<'DATA' | 'TEMPLATES' | 'COMPLIANCE'>('COMPLIANCE');
  const [previewTemplateId, setPreviewTemplateId] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // --- SMART DATA GENERATORS ---
  const getSmartData = (key: string) => {
      switch(key) {
          case 'DATE': return new Date(session.startTime).toLocaleDateString();
          case 'TIME_RANGE': return `${new Date(session.startTime).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})} - ${new Date(new Date(session.startTime).getTime() + session.durationMinutes*60000).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}`;
          case 'DURATION': return session.durationMinutes.toString();
          case 'PAUSE_DURATION': return (session.pauseDurationMinutes || 0).toString();
          case 'CLIENT_NAME': return session.clientName;
          case 'CLIENT_FIRST_NAME': return session.clientName.split(' ')[0];
          case 'STAFF_NAME': return 'Staff Member'; // In real app, pull from session.staffName
          case 'LOCATION': return 'Home';
          case 'MOOD': return 'regulated and ready to learn';
          case 'CAREGIVER_REPORT': return 'no significant events overnight';
          case 'NEXT_SESSION': return 'tomorrow at usual time';
          case 'INTERVENTIONS': return 'positive reinforcement, token economy';
          case 'PROGRESS_LEVEL': return 'steady progress';
          case 'BARRIERS': return 'attention to task, sensory seeking';
          case 'REINFORCEMENT_SCHEDULE': return 'FR-1';
          case 'STALLED_TARGET': return 'N/A';
          case 'TARGET_LIST': 
              return session.targets.length > 0 ? session.targets.map(t => t.name).join(', ') : "No targets run";
          case 'TARGET_TABLE': 
              if (session.targets.length === 0) return "No data collected.";
              let table = "\n| Target | Trials | % |\n|---|---|---|\n";
              session.targets.forEach(t => {
                  const correct = t.trials.filter(tr => tr.response === TrialResponse.CORRECT).length;
                  const total = t.trials.length;
                  const pct = total > 0 ? Math.round((correct/total)*100) : 0;
                  table += `| ${t.name} | ${total} | ${pct}% |\n`;
              });
              return table;
          case 'AVG_ACCURACY':
              const allTrials = session.targets.flatMap(t => t.trials);
              const correctTotal = allTrials.filter(t => t.response === TrialResponse.CORRECT).length;
              return allTrials.length > 0 ? Math.round((correctTotal / allTrials.length) * 100).toString() : '0';
          case 'BEHAVIOR_SUMMARY':
              if (session.behaviorLogs.length === 0) return "No maladaptive behaviors recorded.";
              const grouped: Record<string, { count: number, totalIntensity: number }> = {};
              session.behaviorLogs.forEach(log => {
                  const name = session.behaviors.find(b => b.id === log.behaviorId)?.name || 'Unknown';
                  if (!grouped[name]) grouped[name] = { count: 0, totalIntensity: 0 };
                  grouped[name].count += 1;
                  grouped[name].totalIntensity += (log.intensity || 0);
              });
              return Object.entries(grouped).map(([name, stats]) => {
                  const avgInt = stats.count > 0 ? (stats.totalIntensity / stats.count).toFixed(1) : 0;
                  return `${name} (${stats.count}x, Avg Int: ${avgInt})`;
              }).join(', ');
          default: return `[${key}]`;
      }
  };

  const processTemplate = (template: string) => {
      // Replace known keys using a consistent regex
      return template.replace(/\[([A-Z_]+)\]/g, (match, key) => {
          const val = getSmartData(key);
          return val !== undefined ? String(val) : match;
      });
  };

  // --- HANDLERS ---
  const handleInsert = (text: string) => {
    if (editorRef.current && !readOnly) {
      editorRef.current.insertAtCursor(text);
    }
  };

  const handleApplyTemplate = (templateContent: string) => {
    if (readOnly) return;
    // Immediate application for real-time responsiveness
    const processed = processTemplate(templateContent);
    onChange(processed);
    setPreviewTemplateId(null);
  };

  return (
    <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden flex flex-col h-full relative">
        {readOnly && (
            <div className="bg-emerald-50 border-b border-emerald-100 px-4 py-2 flex items-center justify-center text-emerald-800 text-xs font-bold uppercase tracking-wider">
                <Lock size={12} className="mr-2" /> Record Locked • View Only
            </div>
        )}

        {/* Top Bar */}
        <div className="px-4 py-3 border-b border-stone-100 bg-stone-50 flex justify-between items-center">
            <div className="flex items-center space-x-2">
                <BrainCircuit size={18} className="text-indigo-600" />
                <span className="font-bold text-stone-700 text-sm">Clinical Documentation</span>
            </div>
            <div className="flex items-center space-x-3">
               <span className="text-[10px] font-bold text-stone-400 uppercase">
                  {noteValue.length} chars
               </span>
               
               {!readOnly && (
                   <>
                       <button 
                          onClick={onGenerateAI}
                          disabled={isGenerating}
                          className="flex items-center px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-bold shadow hover:bg-indigo-700 transition-colors disabled:opacity-50 mr-2"
                          title="Generate a draft note using AI"
                       >
                          {isGenerating ? <Activity size={14} className="animate-spin mr-1"/> : <Wand2 size={14} className="mr-1"/>}
                          AI Draft
                       </button>
                       <button
                          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                          className={`p-1.5 rounded-lg border transition-colors ${isSidebarOpen ? 'bg-indigo-50 border-indigo-200 text-indigo-600' : 'bg-white border-stone-200 text-stone-500'}`}
                          title={isSidebarOpen ? "Hide Tools" : "Show Smart Tools"}
                       >
                           {isSidebarOpen ? <PanelRightClose size={16} /> : <PanelRightOpen size={16} />}
                       </button>
                   </>
               )}
            </div>
        </div>

        <div className="flex flex-1 overflow-hidden">
            {/* Main Editor Area - Updated for Page/Canvas look */}
            <div className="flex-1 p-6 flex flex-col min-w-0 bg-stone-50/50">
                <RichTextEditor 
                    ref={editorRef}
                    value={noteValue} 
                    onChange={onChange}
                    placeholder={readOnly ? "No notes recorded." : "Start typing or select a template..."}
                    className="flex-1 h-full shadow-sm" // Removed 'border-none' to keep card look inside the canvas
                    readOnly={readOnly}
                    initialView="EDIT"
                />
            </div>

            {/* Right Rail: Clinical Toolbox */}
            {isSidebarOpen && !readOnly && (
                <div className="w-80 bg-stone-50 border-l border-stone-200 flex flex-col animate-in slide-in-from-right duration-200">
                    {/* Rail Tabs */}
                    <div className="flex border-b border-stone-200">
                        <button 
                            onClick={() => setActiveTab('COMPLIANCE')}
                            className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider ${activeTab === 'COMPLIANCE' ? 'text-indigo-600 bg-white border-b-2 border-indigo-600' : 'text-stone-500 hover:text-stone-800'}`}
                        >
                            Review
                        </button>
                        <button 
                            onClick={() => setActiveTab('DATA')}
                            className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider ${activeTab === 'DATA' ? 'text-indigo-600 bg-white border-b-2 border-indigo-600' : 'text-stone-500 hover:text-stone-800'}`}
                        >
                            Data
                        </button>
                        <button 
                            onClick={() => setActiveTab('TEMPLATES')}
                            className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider ${activeTab === 'TEMPLATES' ? 'text-indigo-600 bg-white border-b-2 border-indigo-600' : 'text-stone-500 hover:text-stone-800'}`}
                        >
                            Templates
                        </button>
                    </div>

                    <div className="flex-1 overflow-y-auto p-4 space-y-4">
                        
                        {activeTab === 'COMPLIANCE' && (
                            <div className="space-y-4 animate-in fade-in slide-in-from-right-2">
                                <ComplianceScrubber text={noteValue} onFix={onChange} />
                                
                                <div className="p-3 bg-white border border-stone-200 rounded-xl shadow-sm">
                                    <h4 className="text-xs font-bold text-stone-400 uppercase mb-3 flex items-center">
                                        <ShieldCheck size={12} className="mr-1" /> Requirements
                                    </h4>
                                    <div className="space-y-2">
                                        <div className="flex items-center text-xs">
                                            {noteValue.length > 50 ? <CheckCircle2 size={12} className="text-emerald-500 mr-2"/> : <AlertCircle size={12} className="text-amber-500 mr-2"/>}
                                            <span className={noteValue.length > 50 ? 'text-stone-700' : 'text-stone-400'}>Length &gt; 50 chars</span>
                                        </div>
                                        <div className="flex items-center text-xs">
                                            {noteValue.includes('**') || noteValue.includes('#') ? <CheckCircle2 size={12} className="text-emerald-500 mr-2"/> : <AlertCircle size={12} className="text-amber-500 mr-2"/>}
                                            <span className={noteValue.includes('**') ? 'text-stone-700' : 'text-stone-400'}>Structured Format</span>
                                        </div>
                                        <div className="flex items-center text-xs">
                                            {session.targets.length > 0 && noteValue.includes(session.targets[0]?.name) ? <CheckCircle2 size={12} className="text-emerald-500 mr-2"/> : <AlertCircle size={12} className="text-amber-500 mr-2"/>}
                                            <span className="text-stone-400">Mentions Targets</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {activeTab === 'DATA' && (
                            <div className="space-y-4 animate-in fade-in slide-in-from-right-2">
                                <div className="flex items-start p-3 bg-blue-50 border border-blue-100 rounded-xl">
                                    <Info size={16} className="text-blue-500 mt-0.5 mr-2 flex-shrink-0" />
                                    <p className="text-xs text-blue-700 leading-relaxed">
                                        Click below to insert real-time session data directly into your note at the cursor position.
                                    </p>
                                </div>
                                
                                {/* Section: Vitals */}
                                <div className="bg-white p-3 rounded-xl border border-stone-200 shadow-sm">
                                    <h4 className="text-xs font-bold text-stone-400 uppercase mb-3 flex items-center">
                                        <Activity size={12} className="mr-1" /> Session Vitals
                                    </h4>
                                    <div className="space-y-2">
                                        <button onClick={() => handleInsert(`Date: ${getSmartData('DATE')}\nTime: ${getSmartData('TIME_RANGE')}\nLocation: ${getSmartData('LOCATION')}`)} className="w-full text-left px-3 py-2 bg-stone-50 rounded-lg text-xs font-bold text-stone-600 hover:bg-indigo-50 hover:text-indigo-600 transition-colors">
                                            Full Header Block
                                        </button>
                                        <div className="grid grid-cols-2 gap-2">
                                            <button onClick={() => handleInsert(getSmartData('DATE'))} className="p-2 bg-stone-50 rounded-lg text-xs hover:bg-stone-100 text-center text-stone-600">Date</button>
                                            <button onClick={() => handleInsert(getSmartData('DURATION') + ' min')} className="p-2 bg-stone-50 rounded-lg text-xs hover:bg-stone-100 text-center text-stone-600">Duration</button>
                                            <button onClick={() => handleInsert(getSmartData('PAUSE_DURATION') + ' min')} className="p-2 bg-stone-50 rounded-lg text-xs hover:bg-stone-100 text-center text-stone-600">Pause Duration</button>
                                        </div>
                                    </div>
                                </div>

                                {/* Section: Performance */}
                                <div className="bg-white p-3 rounded-xl border border-stone-200 shadow-sm">
                                    <h4 className="text-xs font-bold text-stone-400 uppercase mb-3 flex items-center">
                                        <CheckCircle2 size={12} className="mr-1" /> Performance Data
                                    </h4>
                                    <div className="space-y-2">
                                        <button onClick={() => handleInsert(getSmartData('TARGET_TABLE'))} className="w-full text-left px-3 py-2 bg-stone-50 rounded-lg text-xs font-bold text-stone-600 hover:bg-indigo-50 hover:text-indigo-600 transition-colors flex justify-between items-center">
                                            <span>Results Table</span>
                                            <span className="text-[10px] bg-white px-1.5 rounded border border-stone-200">{session.targets.length}</span>
                                        </button>
                                        <button onClick={() => handleInsert(getSmartData('TARGET_LIST'))} className="w-full text-left px-3 py-2 bg-stone-50 rounded-lg text-xs font-bold text-stone-600 hover:bg-indigo-50 hover:text-indigo-600 transition-colors">
                                            List Targets
                                        </button>
                                        <button onClick={() => handleInsert(`${getSmartData('AVG_ACCURACY')}%`)} className="w-full text-left px-3 py-2 bg-stone-50 rounded-lg text-xs font-bold text-stone-600 hover:bg-indigo-50 hover:text-indigo-600 transition-colors">
                                            Avg Accuracy %
                                        </button>
                                    </div>
                                </div>

                                {/* Section: Behaviors */}
                                <div className="bg-white p-3 rounded-xl border border-stone-200 shadow-sm">
                                    <h4 className="text-xs font-bold text-stone-400 uppercase mb-3 flex items-center">
                                        <AlertCircle size={12} className="mr-1" /> Behavior Logs
                                    </h4>
                                    <button onClick={() => handleInsert(getSmartData('BEHAVIOR_SUMMARY'))} className="w-full text-left px-3 py-2 bg-stone-50 rounded-lg text-xs font-bold text-stone-600 hover:bg-indigo-50 hover:text-indigo-600 transition-colors flex justify-between items-center">
                                        <span>Summary Line</span>
                                        <span className="text-[10px] bg-white px-1.5 rounded border border-stone-200">{session.behaviorLogs.length}</span>
                                    </button>
                                </div>
                            </div>
                        )}

                        {activeTab === 'TEMPLATES' && (
                            <div className="space-y-3 animate-in fade-in slide-in-from-right-2">
                                {previewTemplateId ? (
                                    <div className="flex flex-col h-full">
                                        <button onClick={() => setPreviewTemplateId(null)} className="text-xs font-bold text-stone-500 mb-2 flex items-center hover:text-indigo-600">
                                            <ArrowRight size={12} className="rotate-180 mr-1"/> Back to list
                                        </button>
                                        <div className="bg-white border-2 border-indigo-100 rounded-xl p-3 shadow-sm mb-3 relative overflow-hidden">
                                            <div className="absolute top-0 right-0 bg-indigo-100 text-indigo-700 text-[10px] font-bold px-2 py-1 rounded-bl-lg">LIVE PREVIEW</div>
                                            <div className="text-[10px] text-stone-600 font-mono whitespace-pre-wrap leading-relaxed h-64 overflow-y-auto">
                                                {processTemplate(TEMPLATES.find(t => t.id === previewTemplateId)?.content || '')}
                                            </div>
                                        </div>
                                        <button 
                                            onClick={() => handleApplyTemplate(TEMPLATES.find(t => t.id === previewTemplateId)?.content || '')}
                                            className="w-full py-2 bg-indigo-600 text-white text-xs font-bold rounded-lg hover:bg-indigo-700 shadow-md transition-all"
                                        >
                                            Apply Template
                                        </button>
                                    </div>
                                ) : (
                                    TEMPLATES.map(t => (
                                        <div 
                                            key={t.id} 
                                            className="p-4 bg-white border border-stone-200 rounded-xl hover:border-indigo-300 hover:shadow-md transition-all group"
                                        >
                                            <div className="flex justify-between items-center mb-2">
                                                <span className="font-bold text-sm text-stone-800">{t.label}</span>
                                                <LayoutTemplate size={16} className="text-indigo-500" />
                                            </div>
                                            <p className="text-xs text-stone-500 line-clamp-2 mb-4 leading-relaxed">
                                                {t.description}
                                            </p>
                                            
                                            <div className="grid grid-cols-2 gap-2">
                                                <button 
                                                    onClick={() => handleApplyTemplate(t.content)}
                                                    className="flex items-center justify-center py-2 bg-indigo-600 text-white text-xs font-bold rounded-lg shadow-sm hover:bg-indigo-700 transition-colors"
                                                    title="Apply this template immediately"
                                                >
                                                    <MousePointerClick size={12} className="mr-2" /> Apply Now
                                                </button>
                                                {/* Hidden Preview button logic was simplified for cleanliness */}
                                                <button 
                                                    onClick={() => setPreviewTemplateId(t.id)}
                                                    className="flex items-center justify-center py-2 bg-stone-50 text-stone-600 text-xs font-bold rounded-lg hover:bg-stone-100 transition-colors border border-stone-200"
                                                    title="Preview content before applying"
                                                >
                                                    Preview
                                                </button>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        )}

                    </div>
                </div>
            )}
        </div>
    </div>
  );
};

export default SessionNoteBuilder;
