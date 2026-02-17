
import React, { useState } from 'react';
import { SystemSettings } from '../types';
import { DollarSign, Save, RefreshCw, Hash, FileText, Info } from 'lucide-react';
import { RateAdjustmentModal } from '../components/RateAdjustmentModal';

interface FeeScheduleProps {
  settings: SystemSettings;
  setSettings: React.Dispatch<React.SetStateAction<SystemSettings>>;
}

const FeeSchedule: React.FC<FeeScheduleProps> = ({ settings, setSettings }) => {
  const [isSaving, setIsSaving] = useState(false);
  const [isRateWizardOpen, setIsRateWizardOpen] = useState(false);

  // Local state handling for inputs before save (optional, but good practice)
  // For simplicity here, we update parent state directly but show a "Save" simulation
  const handleRateChange = (key: keyof SystemSettings, value: number) => {
      setSettings(prev => ({ ...prev, [key]: value }));
  };

  const handleBulkRateUpdate = (updates: Partial<SystemSettings>) => {
      setSettings(prev => ({ ...prev, ...updates }));
      // Optional: Auto-save or wait for user to click Save
  };

  const handleSave = () => {
    setIsSaving(true);
    setTimeout(() => {
        setIsSaving(false);
        // Logic to persist to backend would go here
    }, 800);
  };

  return (
    <div className="p-8 w-full max-w-full space-y-8 animate-in fade-in duration-500">
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-stone-900">Fee Schedule</h1>
          <p className="text-stone-500 mt-2">Manage standard billing rates and CPT code configurations.</p>
        </div>
        <button 
            onClick={handleSave}
            className="bg-stone-900 text-white px-6 py-2.5 rounded-xl font-bold hover:bg-stone-800 transition-colors shadow-lg flex items-center"
        >
            {isSaving ? <RefreshCw size={18} className="animate-spin mr-2" /> : <Save size={18} className="mr-2" />}
            Save Updates
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Context Card */}
          <div className="md:col-span-3 bg-blue-50 border border-blue-100 p-4 rounded-xl flex items-start">
              <Info size={20} className="text-blue-600 mt-0.5 mr-3 flex-shrink-0" />
              <div>
                  <h4 className="font-bold text-blue-900 text-sm">Global Standard Rates</h4>
                  <p className="text-xs text-blue-700 mt-1">
                      These rates serve as the default for new private pay clients or generic reporting. 
                      Specific insurance contract rates configured in the <strong>Payer Master</strong> will override these values during claim generation.
                  </p>
              </div>
          </div>

          {/* Rate Configuration */}
          <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm md:col-span-2">
              <h3 className="text-lg font-bold text-stone-800 mb-6 flex items-center">
                  <DollarSign size={20} className="mr-2 text-emerald-500" /> Standard CPT Codes
              </h3>
              
              <div className="space-y-6">
                  {/* ASSESSMENT */}
                  <div className="space-y-2">
                      <h4 className="text-xs font-bold text-stone-400 uppercase tracking-wide">Assessment & Planning</h4>
                      <div className="space-y-3">
                          <RateRow 
                              code="97151" 
                              title="Behavior Identification Assessment" 
                              desc="QHP / BCBA (15 min unit)" 
                              value={settings.rate97151} 
                              onChange={(v) => handleRateChange('rate97151', v)} 
                          />
                          <RateRow 
                              code="97152" 
                              title="Supporting Assessment" 
                              desc="Tech / RBT (15 min unit)" 
                              value={settings.rate97152} 
                              onChange={(v) => handleRateChange('rate97152', v)} 
                          />
                      </div>
                  </div>

                  {/* TREATMENT */}
                  <div className="space-y-2 pt-2 border-t border-stone-100">
                      <h4 className="text-xs font-bold text-stone-400 uppercase tracking-wide">Treatment</h4>
                      <div className="space-y-3">
                          <RateRow 
                              code="97153" 
                              title="Adaptive Behavior Treatment" 
                              desc="Tech / RBT (15 min unit)" 
                              value={settings.rate97153} 
                              onChange={(v) => handleRateChange('rate97153', v)} 
                          />
                          <RateRow 
                              code="97155" 
                              title="Protocol Modification" 
                              desc="QHP / BCBA (15 min unit)" 
                              value={settings.rate97155} 
                              onChange={(v) => handleRateChange('rate97155', v)} 
                          />
                      </div>
                  </div>

                  {/* FAMILY & GROUP */}
                  <div className="space-y-2 pt-2 border-t border-stone-100">
                      <h4 className="text-xs font-bold text-stone-400 uppercase tracking-wide">Family & Group</h4>
                      <div className="space-y-3">
                          <RateRow 
                              code="97156" 
                              title="Family Guidance" 
                              desc="QHP / BCBA (15 min unit)" 
                              value={settings.rate97156} 
                              onChange={(v) => handleRateChange('rate97156', v)} 
                          />
                          <RateRow 
                              code="97157" 
                              title="Multi-Family Group Guidance" 
                              desc="QHP / BCBA (15 min unit)" 
                              value={settings.rate97157} 
                              onChange={(v) => handleRateChange('rate97157', v)} 
                          />
                          <RateRow 
                              code="97154" 
                              title="Group Adaptive Behavior" 
                              desc="Tech / RBT (15 min unit)" 
                              value={settings.rate97154} 
                              onChange={(v) => handleRateChange('rate97154', v)} 
                          />
                          <RateRow 
                              code="97158" 
                              title="Group Protocol Modification" 
                              desc="QHP / BCBA (15 min unit)" 
                              value={settings.rate97158} 
                              onChange={(v) => handleRateChange('rate97158', v)} 
                          />
                      </div>
                  </div>
              </div>
          </div>

          {/* Quick Stats / Info */}
          <div className="space-y-6">
              <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm">
                  <h3 className="text-sm font-bold text-stone-800 mb-4 flex items-center">
                      <Hash size={16} className="mr-2 text-indigo-500"/> Code Usage
                  </h3>
                  <div className="space-y-3">
                      <div className="flex justify-between items-center text-xs">
                          <span className="text-stone-600 font-mono">97153</span>
                          <span className="bg-stone-100 text-stone-500 px-2 py-0.5 rounded">High Volume</span>
                      </div>
                      <div className="flex justify-between items-center text-xs">
                          <span className="text-stone-600 font-mono">97155</span>
                          <span className="bg-stone-100 text-stone-500 px-2 py-0.5 rounded">Supervision</span>
                      </div>
                      <div className="flex justify-between items-center text-xs">
                          <span className="text-stone-600 font-mono">97151</span>
                          <span className="bg-stone-100 text-stone-500 px-2 py-0.5 rounded">Initial Intake</span>
                      </div>
                  </div>
                  <button className="w-full mt-4 text-xs font-bold text-indigo-600 hover:bg-indigo-50 py-2 rounded-lg transition-colors border border-dashed border-indigo-200">
                      + Add Custom Code
                  </button>
              </div>

              <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm">
                  <h3 className="text-sm font-bold text-stone-800 mb-2 flex items-center">
                      <FileText size={16} className="mr-2 text-stone-400"/> Bulk Update
                  </h3>
                  <p className="text-xs text-stone-500 mb-4">
                      Apply a percentage increase across all standard rates.
                  </p>
                  <button 
                    onClick={() => setIsRateWizardOpen(true)}
                    className="w-full bg-stone-100 text-stone-600 text-xs font-bold py-2 rounded-lg hover:bg-stone-200 transition-colors"
                  >
                      Run Rate Adjustment Wizard
                  </button>
              </div>
          </div>
      </div>

      <RateAdjustmentModal 
        isOpen={isRateWizardOpen}
        onClose={() => setIsRateWizardOpen(false)}
        settings={settings}
        onApply={handleBulkRateUpdate}
      />
    </div>
  );
};

// Helper Component for Row
const RateRow = ({ code, title, desc, value, onChange }: { code: string, title: string, desc: string, value: number | undefined, onChange: (v: number) => void }) => (
    <div className="flex items-center justify-between p-3 bg-stone-50 rounded-xl border border-stone-100 hover:border-indigo-100 transition-colors">
        <div className="flex items-center">
            <div className="h-10 w-12 rounded-lg bg-white border border-stone-200 flex items-center justify-center text-stone-500 mr-3 font-mono font-bold text-xs shadow-sm">
                {code}
            </div>
            <div>
                <p className="font-bold text-stone-800 text-sm">{title}</p>
                <p className="text-[10px] text-stone-500">{desc}</p>
            </div>
        </div>
        <div className="text-right">
            <div className="relative w-24">
                <span className="absolute left-2 top-2 text-stone-400 font-bold text-xs">$</span>
                <input 
                  type="number" 
                  value={value || 0}
                  onChange={e => onChange(Number(e.target.value))}
                  className="w-full pl-5 pr-2 py-1.5 bg-white border border-stone-200 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none font-bold text-stone-800 text-right text-sm"
                />
            </div>
        </div>
    </div>
);

export default FeeSchedule;
