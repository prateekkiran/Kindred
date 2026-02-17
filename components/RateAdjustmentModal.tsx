
import React, { useState } from 'react';
import { X, TrendingUp, Check, AlertCircle } from 'lucide-react';
import { SystemSettings } from '../types';

interface RateAdjustmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: SystemSettings;
  onApply: (updates: Partial<SystemSettings>) => void;
}

const RATE_KEYS: (keyof SystemSettings)[] = [
    'rate97151', 'rate97152', 'rate97153', 'rate97154', 
    'rate97155', 'rate97156', 'rate97157', 'rate97158'
];

const CODE_LABELS: Record<string, string> = {
    'rate97151': '97151 - Assessment',
    'rate97152': '97152 - Supporting Assessment',
    'rate97153': '97153 - Adaptive Behavior',
    'rate97154': '97154 - Group',
    'rate97155': '97155 - Protocol Mod',
    'rate97156': '97156 - Family Guidance',
    'rate97157': '97157 - Multi-Family',
    'rate97158': '97158 - Group Protocol'
};

export const RateAdjustmentModal: React.FC<RateAdjustmentModalProps> = ({ isOpen, onClose, settings, onApply }) => {
    const [percentage, setPercentage] = useState<number>(3);
    const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set(RATE_KEYS));

    if (!isOpen) return null;

    const toggleKey = (key: string) => {
        const newSet = new Set(selectedKeys);
        if (newSet.has(key)) newSet.delete(key);
        else newSet.add(key);
        setSelectedKeys(newSet);
    };

    const handleApply = () => {
        const updates: Partial<SystemSettings> = {};
        selectedKeys.forEach(key => {
            const k = key as keyof SystemSettings;
            const current = settings[k] as number;
            if (current) {
                // Round to 2 decimal places
                (updates as any)[k] = parseFloat((current * (1 + percentage / 100)).toFixed(2));
            }
        });
        onApply(updates);
        onClose();
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/60 backdrop-blur-sm p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                <div className="px-6 py-4 border-b border-stone-100 flex justify-between items-center bg-stone-50">
                    <div>
                        <h3 className="font-bold text-lg text-stone-900 flex items-center">
                            <TrendingUp size={18} className="mr-2 text-indigo-600"/> Rate Adjustment Wizard
                        </h3>
                        <p className="text-xs text-stone-500">Bulk update standard fee schedule</p>
                    </div>
                    <button onClick={onClose} className="text-stone-400 hover:text-stone-600"><X size={20} /></button>
                </div>

                <div className="p-6 space-y-6">
                    {/* Percentage Input */}
                    <div className="bg-indigo-50 p-4 rounded-xl border border-indigo-100">
                        <label className="block text-xs font-bold text-indigo-800 uppercase mb-2">Percentage Increase</label>
                        <div className="flex items-center">
                            <input 
                                type="range" 
                                min="0" 
                                max="20" 
                                step="0.5" 
                                value={percentage} 
                                onChange={(e) => setPercentage(Number(e.target.value))}
                                className="flex-1 mr-4 h-2 bg-indigo-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                            />
                            <div className="bg-white px-3 py-1 rounded-lg border border-indigo-200 text-indigo-700 font-bold font-mono">
                                +{percentage}%
                            </div>
                        </div>
                    </div>

                    {/* Preview Table */}
                    <div className="max-h-60 overflow-y-auto border border-stone-200 rounded-xl">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-stone-50 text-xs font-bold text-stone-500 uppercase sticky top-0">
                                <tr>
                                    <th className="p-3 w-10">
                                        <input 
                                            type="checkbox" 
                                            checked={selectedKeys.size === RATE_KEYS.length} 
                                            onChange={() => selectedKeys.size === RATE_KEYS.length ? setSelectedKeys(new Set()) : setSelectedKeys(new Set(RATE_KEYS))}
                                            className="rounded text-indigo-600 focus:ring-indigo-500"
                                        />
                                    </th>
                                    <th className="p-3">Code</th>
                                    <th className="p-3 text-right">Current</th>
                                    <th className="p-3 text-right text-emerald-600">New Rate</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-stone-100">
                                {RATE_KEYS.map(key => {
                                    const current = settings[key] as number || 0;
                                    const projected = (current * (1 + percentage / 100)).toFixed(2);
                                    const isSelected = selectedKeys.has(key);

                                    return (
                                        <tr key={key} className={`hover:bg-stone-50 transition-colors ${isSelected ? '' : 'opacity-50 grayscale'}`}>
                                            <td className="p-3">
                                                <input 
                                                    type="checkbox" 
                                                    checked={isSelected} 
                                                    onChange={() => toggleKey(key)}
                                                    className="rounded text-indigo-600 focus:ring-indigo-500"
                                                />
                                            </td>
                                            <td className="p-3 font-medium text-stone-700">{CODE_LABELS[key]}</td>
                                            <td className="p-3 text-right text-stone-500">${current.toFixed(2)}</td>
                                            <td className="p-3 text-right font-bold text-emerald-600">
                                                ${isSelected ? projected : '-'}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    <div className="flex items-start text-xs text-amber-600 bg-amber-50 p-3 rounded-lg border border-amber-100">
                        <AlertCircle size={16} className="mr-2 flex-shrink-0 mt-0.5"/>
                        <p>This will update the <strong>Global Standard Rates</strong>. It does not affect client-specific overrides or negotiated payer contracts unless they are linked to the base rate.</p>
                    </div>
                </div>

                <div className="px-6 py-4 bg-stone-50 border-t border-stone-100 flex justify-end space-x-3">
                    <button onClick={onClose} className="px-4 py-2 text-stone-500 font-bold hover:text-stone-700">Cancel</button>
                    <button 
                        onClick={handleApply}
                        disabled={selectedKeys.size === 0}
                        className="bg-indigo-600 text-white px-6 py-2 rounded-xl font-bold hover:bg-indigo-700 transition-colors shadow-lg flex items-center disabled:opacity-50 disabled:shadow-none"
                    >
                        <Check size={18} className="mr-2" /> Apply Update
                    </button>
                </div>
            </div>
        </div>
    );
};
