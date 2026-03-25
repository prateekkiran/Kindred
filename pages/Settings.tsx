
import React, { useState } from 'react';
import { Save, RefreshCw, Trash2, Database, ShieldAlert, Clock, Lock, EyeOff, FileText, Activity, Palette, Moon, Sun, Cloud, AlertCircle, AlertTriangle } from 'lucide-react';
import { getAuditLogs, CURRENT_USER } from '../services/securityService';
import { SystemSettings } from '../types';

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

interface SettingsProps {
    settings: SystemSettings;
    setSettings: React.Dispatch<React.SetStateAction<SystemSettings>>;
    isCloudConnected: boolean;
}

const Settings: React.FC<SettingsProps> = ({ settings, setSettings, isCloudConnected }) => {
  const [activeTab, setActiveTab] = useState<'GENERAL' | 'AUDIT'>('GENERAL');
  
  // Local state for immediate feedback, though parent state is source of truth
  const [clinicName, setClinicName] = useState(settings.clinicName);
  const [otThreshold, setOtThreshold] = useState(settings.otThreshold);
  const [isSaving, setIsSaving] = useState(false);

  // HIPAA Settings
  const [maskPHIByDefault, setMaskPHIByDefault] = useState(false);
  const [autoLockTimeout, setAutoLockTimeout] = useState(15);
  const [auditLogRetention, setAuditLogRetention] = useState('7_YEARS');

  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [confirmConfig, setConfirmConfig] = useState<{ isOpen: boolean, message: string, onConfirm: () => void } | null>(null);

  const showConfirm = (message: string, onConfirm: () => void) => {
      setConfirmConfig({ isOpen: true, message, onConfirm });
  };

  React.useEffect(() => {
      getAuditLogs().then(logs => setAuditLogs(logs || []));
  }, []);

  const handleSave = () => {
    setIsSaving(true);
    
    // Save to parent
    setSettings(prev => ({
        ...prev,
        clinicName,
        otThreshold
    }));

    setTimeout(() => {
        setIsSaving(false);
        // Alert logic or toast would go here
    }, 1000);
  };

  const handleThemeToggle = (mode: 'PLAYFUL' | 'CLINICAL' | 'FLAT' | 'EDITORIAL' | 'FLUID') => {
      setSettings(prev => ({ ...prev, theme: mode }));
  };

  const handleClearData = () => {
      showConfirm("Are you sure? This will wipe all local data and reset to mock defaults on next reload.", () => {
          localStorage.clear();
          window.location.reload();
      });
  };

  return (
    <div className="p-8 w-full max-w-full space-y-8 pb-20">
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-stone-900">System Settings</h1>
          <p className="text-stone-500 mt-2">Configure practice rules, compliance, and data management.</p>
        </div>
        <div className="flex items-center space-x-3">
            <div className="bg-stone-100 p-1 rounded-xl flex">
                <button 
                    onClick={() => setActiveTab('GENERAL')}
                    className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'GENERAL' ? 'bg-white shadow text-stone-800' : 'text-stone-500'}`}
                >
                    General
                </button>
                <button 
                    onClick={() => setActiveTab('AUDIT')}
                    className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'AUDIT' ? 'bg-white shadow text-indigo-600' : 'text-stone-500'}`}
                >
                    Security & Audits
                </button>
            </div>
            {activeTab === 'GENERAL' && (
                <button 
                    onClick={handleSave}
                    className="bg-stone-900 text-white px-6 py-2.5 rounded-xl font-bold hover:bg-stone-800 transition-colors shadow-lg flex items-center ml-4"
                >
                    {isSaving ? <RefreshCw size={18} className="animate-spin mr-2" /> : <Save size={18} className="mr-2" />}
                    Save Changes
                </button>
            )}
        </div>
      </header>

      {activeTab === 'GENERAL' ? (
      <div className="grid grid-cols-1 gap-8 animate-in fade-in slide-in-from-left-4">
          
          {/* THEME SELECTOR */}
          <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm">
              <h3 className="text-lg font-bold text-stone-800 mb-4 flex items-center">
                  <Palette size={20} className="mr-2 text-secondary" /> Theme & Appearance
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                  <button 
                    onClick={() => handleThemeToggle('EDITORIAL')}
                    className={`p-4 rounded-xl border-2 text-left transition-all relative overflow-hidden group
                        ${settings.theme === 'EDITORIAL' ? 'border-[#3d7068] bg-[#f7f6f2] shadow-md' : 'border-stone-200 hover:border-stone-300'}
                    `}
                  >
                      <div className="flex items-center mb-2">
                          <span className={`w-4 h-4 rounded-full border mr-2 ${settings.theme === 'EDITORIAL' ? 'bg-[#3d7068] border-[#3d7068]' : 'border-stone-300'}`}></span>
                          <span className="font-bold text-stone-800 font-serif">Editorial</span>
                      </div>
                      <p className="text-[10px] text-stone-500 mb-3 font-mono">Sophisticated serif typography, muted greens.</p>
                      <div className="flex gap-1">
                          <div className="w-4 h-4 bg-[#f7f6f2] border border-[#e5e4de]"></div>
                          <div className="w-4 h-4 bg-[#3d7068]"></div>
                          <div className="w-4 h-4 bg-[#1c1c1c]"></div>
                      </div>
                  </button>

                  <button 
                    onClick={() => handleThemeToggle('FLUID')}
                    className={`p-4 rounded-xl border-2 text-left transition-all relative overflow-hidden group
                        ${settings.theme === 'FLUID' ? 'border-[#FDE047] bg-[#0A0A0A] shadow-md ring-2 ring-[#FDE047]/20' : 'border-stone-200 hover:border-stone-300'}
                    `}
                  >
                      <div className="flex items-center mb-2">
                          <span className={`w-4 h-4 rounded-full border mr-2 ${settings.theme === 'FLUID' ? 'bg-[#FDE047] border-[#FDE047]' : 'border-stone-300'}`}></span>
                          <span className={`font-bold ${settings.theme === 'FLUID' ? 'text-white' : 'text-stone-800'}`}>Fluid Dark</span>
                      </div>
                      <p className={`text-[10px] mb-3 ${settings.theme === 'FLUID' ? 'text-stone-400' : 'text-stone-500'}`}>Hyper-saturated yellow on deep onyx void.</p>
                      <div className="flex gap-1">
                          <div className="w-4 h-4 bg-[#0A0A0A] border border-[#333]"></div>
                          <div className="w-4 h-4 bg-[#FDE047]"></div>
                          <div className="w-4 h-4 bg-white/20 backdrop-blur"></div>
                      </div>
                  </button>

                  <button 
                    onClick={() => handleThemeToggle('PLAYFUL')}
                    className={`p-4 rounded-xl border-2 text-left transition-all relative overflow-hidden group
                        ${settings.theme === 'PLAYFUL' ? 'border-stone-900 bg-stone-50 shadow-md' : 'border-stone-200 hover:border-stone-300'}
                    `}
                  >
                      <div className="flex items-center mb-2">
                          <span className={`w-4 h-4 rounded-full border mr-2 ${settings.theme === 'PLAYFUL' ? 'bg-stone-900 border-stone-900' : 'border-stone-300'}`}></span>
                          <span className="font-bold text-stone-800">Geometric</span>
                      </div>
                      <p className="text-[10px] text-stone-500 mb-3">High contrast, tactile buttons, energetic.</p>
                      <div className="flex gap-1">
                          <div className="w-4 h-4 rounded-full bg-secondary border border-stone-800"></div>
                          <div className="w-4 h-4 rounded-full bg-tertiary border border-stone-800"></div>
                          <div className="w-4 h-4 rounded-full bg-quaternary border border-stone-800"></div>
                      </div>
                  </button>

                  <button 
                    onClick={() => handleThemeToggle('CLINICAL')}
                    className={`p-4 rounded-xl border-2 text-left transition-all relative overflow-hidden group
                        ${settings.theme === 'CLINICAL' ? 'border-indigo-600 bg-indigo-50 shadow-md' : 'border-stone-200 hover:border-stone-300'}
                    `}
                  >
                      <div className="flex items-center mb-2">
                          <span className={`w-4 h-4 rounded-full border mr-2 ${settings.theme === 'CLINICAL' ? 'bg-indigo-600 border-indigo-600' : 'border-stone-300'}`}></span>
                          <span className="font-bold text-stone-800">Clinical Pro</span>
                      </div>
                      <p className="text-[10px] text-stone-500 mb-3">Clean lines, soft shadows, neutral tones.</p>
                      <div className="flex gap-1">
                          <div className="w-4 h-4 rounded bg-white border border-stone-200"></div>
                          <div className="w-4 h-4 rounded bg-indigo-500"></div>
                          <div className="w-4 h-4 rounded bg-stone-100"></div>
                      </div>
                  </button>

                  <button 
                    onClick={() => handleThemeToggle('FLAT')}
                    className={`p-4 rounded-xl border-2 text-left transition-all relative overflow-hidden group
                        ${settings.theme === 'FLAT' ? 'border-blue-500 bg-blue-50' : 'border-stone-200 hover:border-stone-300'}
                    `}
                  >
                      <div className="flex items-center mb-2">
                          <span className={`w-4 h-4 rounded-full border mr-2 ${settings.theme === 'FLAT' ? 'bg-blue-500 border-blue-500' : 'border-stone-300'}`}></span>
                          <span className="font-bold text-stone-800">Modern Flat</span>
                      </div>
                      <p className="text-[10px] text-stone-500 mb-3">Bold colors, zero depth, crisp type.</p>
                      <div className="flex gap-1">
                          <div className="w-4 h-4 rounded bg-blue-500"></div>
                          <div className="w-4 h-4 rounded bg-emerald-500"></div>
                          <div className="w-4 h-4 rounded bg-amber-500"></div>
                      </div>
                  </button>
              </div>
          </div>

          {/* Cloud Connection Settings */}
          <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm">
              <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-bold text-stone-800 flex items-center">
                      <Cloud size={20} className="mr-2 text-blue-500" /> Cloud Sync & Database
                  </h3>
                  <div className={`px-3 py-1 rounded-full text-[10px] font-extrabold uppercase border-2 border-stone-800 shadow-sm ${
                      isCloudConnected ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                  }`}>
                      {isCloudConnected ? 'Connected' : 'Local Mode'}
                  </div>
              </div>
              
              <div className="space-y-4">
                  <div className="p-4 bg-stone-50 rounded-xl border border-stone-100">
                      <div className="flex justify-between items-start">
                          <div>
                              <p className="text-sm font-bold text-stone-800">Supabase Integration</p>
                              <p className="text-xs text-stone-500 mt-1">
                                  {isCloudConnected 
                                    ? "Your practice data is being synced to your secure Supabase cloud instance." 
                                    : "You are currently using local mock data. Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to enable cloud sync."}
                              </p>
                          </div>
                          <button 
                            onClick={() => window.location.reload()}
                            className="p-2 bg-white border border-stone-200 rounded-lg hover:bg-stone-100 transition-colors text-stone-600 shadow-sm"
                            title="Retry Connection"
                          >
                              <RefreshCw size={16} />
                          </button>
                      </div>
                  </div>

                  {!isCloudConnected && (
                      <div className="p-4 bg-amber-50 rounded-xl border border-amber-100 flex items-start">
                          <AlertCircle size={18} className="text-amber-600 mt-0.5 mr-3 flex-shrink-0" />
                          <div>
                              <h4 className="text-sm font-bold text-amber-900">Connection Troubleshooting</h4>
                              <p className="text-xs text-amber-700 mt-1 leading-relaxed">
                                  If you've set your environment variables but still see "Local Mode", ensure:
                                  <ul className="list-disc ml-4 mt-1 space-y-1">
                                      <li>Your Supabase project is active (not paused).</li>
                                      <li>The URL starts with <code className="bg-amber-100 px-1 rounded">https://</code>.</li>
                                      <li>No adblockers are interfering with the request.</li>
                                      <li>You've restarted the dev server after changing variables.</li>
                                  </ul>
                              </p>
                          </div>
                      </div>
                  )}
              </div>
          </div>

          {/* General Settings */}
          <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm">
              <h3 className="text-lg font-bold text-stone-800 mb-4 flex items-center">
                  <Database size={20} className="mr-2 text-indigo-500" /> General Information
              </h3>
              <div className="grid grid-cols-2 gap-6">
                  <div>
                      <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Clinic Name</label>
                      <input 
                        type="text" 
                        value={clinicName}
                        onChange={e => setClinicName(e.target.value)}
                        className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                      />
                  </div>
                  <div>
                      <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Time Zone</label>
                      <select className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl outline-none">
                          <option>Eastern Time (ET)</option>
                          <option>Central Time (CT)</option>
                          <option>Pacific Time (PT)</option>
                      </select>
                  </div>
              </div>
          </div>

          {/* Compliance Rules */}
          <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm">
              <h3 className="text-lg font-bold text-stone-800 mb-4 flex items-center">
                  <ShieldAlert size={20} className="mr-2 text-amber-500" /> Operational Rules
              </h3>
              <div className="grid grid-cols-2 gap-6">
                  <div>
                      <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Overtime Threshold (Hrs)</label>
                      <div className="relative">
                          <Clock size={16} className="absolute left-3 top-3 text-stone-400" />
                          <input 
                            type="number" 
                            value={otThreshold}
                            onChange={e => setOtThreshold(Number(e.target.value))}
                            className="w-full pl-9 p-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none"
                          />
                      </div>
                  </div>
                  <div>
                      <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Cancellation Window</label>
                      <select className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl outline-none">
                          <option>24 Hours</option>
                          <option>48 Hours</option>
                          <option>Same Day</option>
                      </select>
                  </div>
              </div>
          </div>

          {/* HIPAA & Security Section */}
          <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm">
              <h3 className="text-lg font-bold text-stone-800 mb-4 flex items-center">
                  <Lock size={20} className="mr-2 text-indigo-600" /> HIPAA & Compliance
              </h3>
              
              <div className="space-y-6">
                  {/* Data Masking Toggle */}
                  <div className="flex items-center justify-between p-4 bg-stone-50 rounded-xl border border-stone-100">
                      <div className="flex items-start">
                          <div className="bg-white p-2 rounded-lg border border-stone-200 mr-3 text-stone-500">
                              <EyeOff size={18} />
                          </div>
                          <div>
                              <p className="text-sm font-bold text-stone-800">Mask PHI by Default</p>
                              <p className="text-xs text-stone-500 mt-0.5">Automatically apply privacy filters (aliases) when logging in.</p>
                          </div>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                          <input type="checkbox" checked={maskPHIByDefault} onChange={e => setMaskPHIByDefault(e.target.checked)} className="sr-only peer" />
                          <div className="w-11 h-6 bg-stone-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                      </label>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                          <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Session Auto-Lock (Minutes)</label>
                          <div className="relative">
                              <Clock size={16} className="absolute left-3 top-3 text-stone-400" />
                              <input 
                                  type="number" 
                                  value={autoLockTimeout}
                                  onChange={e => setAutoLockTimeout(Number(e.target.value))}
                                  className="w-full pl-9 p-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                              />
                          </div>
                      </div>
                      <div>
                          <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Audit Log Retention</label>
                          <select 
                              value={auditLogRetention}
                              onChange={e => setAuditLogRetention(e.target.value)}
                              className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl outline-none"
                          >
                              <option value="1_YEAR">1 Year</option>
                              <option value="3_YEARS">3 Years</option>
                              <option value="6_YEARS">6 Years</option>
                              <option value="7_YEARS">7 Years (Recommended)</option>
                          </select>
                      </div>
                  </div>

                  <div className="p-4 bg-indigo-50 rounded-xl border border-indigo-100 flex items-start">
                      <FileText size={18} className="text-indigo-600 mt-0.5 mr-3 flex-shrink-0" />
                      <div>
                          <h4 className="text-sm font-bold text-indigo-900">Audit Trail Active</h4>
                          <p className="text-xs text-indigo-700 mt-1 leading-relaxed">
                              Comprehensive logging is enabled. All access to Patient Health Information (PHI) is recorded, including user ID, timestamp, IP address, and specific resource accessed, in compliance with HIPAA Security Rule §164.312(b).
                          </p>
                      </div>
                  </div>
              </div>
          </div>

          {/* Danger Zone */}
          <div className="bg-red-50 p-6 rounded-2xl border border-red-100">
              <h3 className="text-lg font-bold text-red-800 mb-2">Data Management</h3>
              <p className="text-sm text-red-600 mb-4">Resetting data will clear all locally stored clients, sessions, and claims. This cannot be undone.</p>
              <button 
                onClick={handleClearData}
                className="px-4 py-2 bg-white border border-red-200 text-red-600 font-bold rounded-lg hover:bg-red-100 transition-colors flex items-center"
              >
                  <Trash2 size={16} className="mr-2" /> Reset Application Data
              </button>
          </div>

      </div>
      ) : (
          <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden flex flex-col h-[600px] animate-in fade-in slide-in-from-right-4">
              <div className="p-4 border-b border-stone-100 bg-stone-50 flex justify-between items-center">
                  <h3 className="font-bold text-stone-800 flex items-center">
                      <Activity size={18} className="mr-2 text-indigo-600" />
                      WORM Compliance Log
                  </h3>
                  <div className="text-xs text-stone-500">
                      Logged As: <span className="font-bold">{CURRENT_USER.name}</span> ({CURRENT_USER.role})
                  </div>
              </div>
              <div className="flex-1 overflow-y-auto p-0">
                  <table className="w-full text-left">
                      <thead className="bg-stone-50 text-xs text-stone-500 uppercase font-bold sticky top-0 border-b border-stone-200">
                          <tr>
                              <th className="p-4 w-32">Timestamp</th>
                              <th className="p-4 w-32">Actor</th>
                              <th className="p-4 w-24">Action</th>
                              <th className="p-4">Details</th>
                              <th className="p-4">Resource</th>
                          </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100 text-sm">
                          {auditLogs.map(log => (
                              <tr key={log.id} className="hover:bg-stone-50/50">
                                  <td className="p-4 font-mono text-stone-500 text-xs">
                                      {new Date(log.timestamp).toLocaleString()}
                                  </td>
                                  <td className="p-4 font-bold text-stone-700">
                                      {log.userName}
                                  </td>
                                  <td className="p-4">
                                      <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase
                                          ${log.action === 'CREATE' ? 'bg-emerald-100 text-emerald-700' :
                                            log.action === 'UPDATE' ? 'bg-amber-100 text-amber-700' :
                                            log.action === 'DELETE' ? 'bg-red-100 text-red-700' :
                                            'bg-stone-100 text-stone-600'}
                                      `}>
                                          {log.action}
                                      </span>
                                  </td>
                                  <td className="p-4">
                                      <p className="text-stone-800 mb-1">{log.details}</p>
                                      {log.changes && (
                                          <div className="bg-amber-50 border border-amber-100 rounded p-2 text-xs font-mono text-amber-800">
                                              {log.changes.map((change, idx) => (
                                                  <div key={idx} className="flex space-x-2">
                                                      <span className="font-bold">{change.field}:</span>
                                                      <span className="line-through text-red-400 opacity-70">"{change.oldValue}"</span>
                                                      <span>→</span>
                                                      <span className="text-emerald-600">"{change.newValue}"</span>
                                                  </div>
                                              ))}
                                          </div>
                                      )}
                                  </td>
                                  <td className="p-4 text-xs text-stone-500">
                                      {log.resourceType} <span className="font-mono">#{log.resourceId}</span>
                                  </td>
                              </tr>
                          ))}
                      </tbody>
                  </table>
              </div>
          </div>
      )}
      
      <CustomConfirm 
          isOpen={confirmConfig !== null} 
          message={confirmConfig?.message || ''} 
          onConfirm={() => confirmConfig?.onConfirm()} 
          onCancel={() => setConfirmConfig(null)} 
      />
    </div>
  );
};

export default Settings;
