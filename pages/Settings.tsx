
import React, { useState } from 'react';
import { Save, RefreshCw, Trash2, Database, ShieldAlert, Clock, Lock, EyeOff, FileText, Activity, Palette, Bell, CheckSquare, CreditCard } from 'lucide-react';
import { getAuditLogs, CURRENT_USER } from '../services/securityService';
import { SystemSettings, Staff, BillingConfig } from '../types';
import SubscriptionManager from '../components/SubscriptionManager';

interface SettingsProps {
    settings: SystemSettings;
    setSettings: React.Dispatch<React.SetStateAction<SystemSettings>>;
    staff: Staff[];
}

const Settings: React.FC<SettingsProps> = ({ settings, setSettings, staff }) => {
  const [activeTab, setActiveTab] = useState<'GENERAL' | 'AUDIT' | 'NOTIFICATIONS' | 'SUBSCRIPTION'>('GENERAL');
  
  // Local state for immediate feedback
  const [clinicName, setClinicName] = useState(settings.clinicName);
  const [otThreshold, setOtThreshold] = useState(settings.otThreshold);
  const [isSaving, setIsSaving] = useState(false);

  // HIPAA Settings
  const [maskPHIByDefault, setMaskPHIByDefault] = useState(false);
  const [autoLockTimeout, setAutoLockTimeout] = useState(15);
  const [auditLogRetention, setAuditLogRetention] = useState('7_YEARS');

  const auditLogs = getAuditLogs();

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
    }, 1000);
  };

  const handleUpdateBilling = (config: BillingConfig) => {
    setSettings(prev => ({
        ...prev,
        billing: config
    }));
  };

  const handleThemeToggle = (mode: 'PLAYFUL' | 'CLINICAL' | 'FLAT' | 'EDITORIAL' | 'FLUID') => {
      setSettings(prev => ({ ...prev, theme: mode }));
  };

  const handleClearData = () => {
      if (confirm("Are you sure? This will wipe all local data and reset to mock defaults on next reload.")) {
          localStorage.clear();
          window.location.reload();
      }
  };

  const toggleNotification = (key: keyof typeof settings.notifications) => {
      if (!settings.notifications) return;
      setSettings(prev => ({
          ...prev,
          notifications: {
              ...prev.notifications!,
              [key]: !prev.notifications![key]
          }
      }));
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
                    onClick={() => setActiveTab('SUBSCRIPTION')}
                    className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'SUBSCRIPTION' ? 'bg-white shadow text-indigo-600' : 'text-stone-500'}`}
                >
                    Billing
                </button>
                <button 
                    onClick={() => setActiveTab('NOTIFICATIONS')}
                    className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'NOTIFICATIONS' ? 'bg-white shadow text-indigo-600' : 'text-stone-500'}`}
                >
                    Alerts
                </button>
                <button 
                    onClick={() => setActiveTab('AUDIT')}
                    className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'AUDIT' ? 'bg-white shadow text-indigo-600' : 'text-stone-500'}`}
                >
                    Audits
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

      {activeTab === 'GENERAL' && (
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
      </div>
      )}

      {activeTab === 'SUBSCRIPTION' && (
          <SubscriptionManager 
            staff={staff} 
            billing={settings.billing} 
            onUpdateBilling={handleUpdateBilling} 
          />
      )}

      {activeTab === 'NOTIFICATIONS' && settings.notifications && (
          <div className="animate-in fade-in slide-in-from-right-4">
              <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm">
                  <h3 className="text-lg font-bold text-stone-800 mb-4 flex items-center">
                      <Bell size={20} className="mr-2 text-indigo-500" /> Notification Engine Rules
                  </h3>
                  <p className="text-sm text-stone-500 mb-6">Configure which events trigger system-wide alerts.</p>
                  
                  <div className="space-y-4">
                      {/* Billing Alerts */}
                      <div className="p-4 bg-stone-50 rounded-xl border border-stone-100">
                          <h4 className="text-xs font-bold text-stone-400 uppercase mb-3">Revenue Cycle</h4>
                          <div className="space-y-3">
                              <label className="flex items-center justify-between cursor-pointer group">
                                  <div className="flex items-center">
                                      <div className={`w-5 h-5 rounded border mr-3 flex items-center justify-center transition-colors ${settings.notifications.billing_denials ? 'bg-indigo-600 border-indigo-600' : 'bg-white border-stone-300'}`}>
                                          {settings.notifications.billing_denials && <CheckSquare size={14} className="text-white"/>}
                                      </div>
                                      <div>
                                          <span className="text-sm font-bold text-stone-800">Claim Denials</span>
                                          <p className="text-xs text-stone-500">Notify when a claim status changes to DENIED.</p>
                                      </div>
                                  </div>
                                  <input type="checkbox" className="hidden" checked={settings.notifications.billing_denials} onChange={() => toggleNotification('billing_denials')} />
                              </label>
                          </div>
                      </div>
                  </div>
              </div>
          </div>
      )}

      {activeTab === 'AUDIT' && (
          <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden flex flex-col h-[600px] animate-in fade-in slide-in-from-right-4">
              <div className="p-4 border-b border-stone-100 bg-stone-50 flex justify-between items-center">
                  <h3 className="font-bold text-stone-800 flex items-center">
                      <Activity size={18} className="mr-2 text-indigo-600" />
                      WORM Compliance Log
                  </h3>
              </div>
              <div className="flex-1 overflow-y-auto p-0">
                  <table className="w-full text-left">
                      <thead className="bg-stone-50 text-xs text-stone-500 uppercase font-bold sticky top-0 border-b border-stone-200">
                          <tr>
                              <th className="p-4 w-32">Timestamp</th>
                              <th className="p-4 w-32">Actor</th>
                              <th className="p-4 w-24">Action</th>
                              <th className="p-4">Details</th>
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
                                  </td>
                              </tr>
                          ))}
                      </tbody>
                  </table>
              </div>
          </div>
      )}
    </div>
  );
};

export default Settings;
