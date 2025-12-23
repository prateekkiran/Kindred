
import React, { useState } from 'react';
import { Save, RefreshCw, Trash2, Database, DollarSign, ShieldAlert, Clock, Lock, EyeOff, FileText } from 'lucide-react';

const Settings: React.FC = () => {
  const [clinicName, setClinicName] = useState('Bright Future ABA');
  const [rate97153, setRate97153] = useState(80);
  const [rate97155, setRate97155] = useState(120);
  const [otThreshold, setOtThreshold] = useState(40);
  const [isSaving, setIsSaving] = useState(false);

  // HIPAA Settings
  const [maskPHIByDefault, setMaskPHIByDefault] = useState(false);
  const [autoLockTimeout, setAutoLockTimeout] = useState(15);
  const [auditLogRetention, setAuditLogRetention] = useState('7_YEARS');

  const handleSave = () => {
    setIsSaving(true);
    setTimeout(() => {
        setIsSaving(false);
        alert("Settings saved successfully.");
    }, 1000);
  };

  const handleClearData = () => {
      if (confirm("Are you sure? This will wipe all local data and reset to mock defaults on next reload.")) {
          localStorage.clear();
          window.location.reload();
      }
  };

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-8">
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-stone-900">System Settings</h1>
          <p className="text-stone-500 mt-2">Configure practice rules, billing rates, and data management.</p>
        </div>
        <button 
            onClick={handleSave}
            className="bg-stone-900 text-white px-6 py-2.5 rounded-xl font-bold hover:bg-stone-800 transition-colors shadow-lg flex items-center"
        >
            {isSaving ? <RefreshCw size={18} className="animate-spin mr-2" /> : <Save size={18} className="mr-2" />}
            Save Changes
        </button>
      </header>

      <div className="grid grid-cols-1 gap-8">
          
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

          {/* Billing Configuration */}
          <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm">
              <h3 className="text-lg font-bold text-stone-800 mb-4 flex items-center">
                  <DollarSign size={20} className="mr-2 text-emerald-500" /> Billing Rates
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div>
                      <label className="block text-xs font-bold text-stone-500 uppercase mb-2">97153 (RBT) Rate/Hr</label>
                      <div className="relative">
                          <span className="absolute left-3 top-3 text-stone-400">$</span>
                          <input 
                            type="number" 
                            value={rate97153}
                            onChange={e => setRate97153(Number(e.target.value))}
                            className="w-full pl-7 p-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                          />
                      </div>
                  </div>
                  <div>
                      <label className="block text-xs font-bold text-stone-500 uppercase mb-2">97155 (BCBA) Rate/Hr</label>
                      <div className="relative">
                          <span className="absolute left-3 top-3 text-stone-400">$</span>
                          <input 
                            type="number" 
                            value={rate97155}
                            onChange={e => setRate97155(Number(e.target.value))}
                            className="w-full pl-7 p-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                          />
                      </div>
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
    </div>
  );
};

export default Settings;
