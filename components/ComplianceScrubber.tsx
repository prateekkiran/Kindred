
import React, { useMemo } from 'react';
import { AlertCircle, CheckCircle2, ShieldCheck, RefreshCw } from 'lucide-react';

interface ComplianceScrubberProps {
  text: string;
  onFix?: (fixedText: string) => void;
}

const RED_FLAGS = [
    { word: 'mad', suggestion: 'agitated' },
    { word: 'sad', suggestion: 'depressed affect' },
    { word: 'happy', suggestion: 'content/engaged' },
    { word: 'bad day', suggestion: 'high frequency of behaviors' },
    { word: 'threw a fit', suggestion: 'engaged in tantrum behavior' },
    { word: 'hates', suggestion: 'displays non-compliance with' },
    { word: 'lazy', suggestion: 'low response effort' },
    { word: 'stubborn', suggestion: 'persistent non-compliance' }
];

const ComplianceScrubber: React.FC<ComplianceScrubberProps> = ({ text, onFix }) => {
  const findings = useMemo(() => {
      if (!text) return [];
      const lowerText = text.toLowerCase();
      return RED_FLAGS.filter(flag => lowerText.includes(flag.word));
  }, [text]);

  const score = Math.max(0, 100 - (findings.length * 15));
  const isPassing = score > 80;

  const handleAutoFix = () => {
      let newText = text;
      findings.forEach(flag => {
          // Simple replace (case insensitive regex would be better in prod)
          newText = newText.replace(new RegExp(flag.word, 'gi'), flag.suggestion);
      });
      if (onFix) onFix(newText);
  };

  return (
    <div className={`rounded-xl border p-4 transition-all ${isPassing ? 'bg-emerald-50 border-emerald-100' : 'bg-amber-50 border-amber-200'}`}>
        <div className="flex justify-between items-start mb-3">
            <div className="flex items-center">
                {isPassing ? (
                    <ShieldCheck size={20} className="text-emerald-600 mr-2" />
                ) : (
                    <AlertCircle size={20} className="text-amber-600 mr-2" />
                )}
                <div>
                    <h4 className={`text-sm font-bold ${isPassing ? 'text-emerald-800' : 'text-amber-800'}`}>
                        Clinical Integrity Score: {score}/100
                    </h4>
                    <p className={`text-xs ${isPassing ? 'text-emerald-600' : 'text-amber-600'}`}>
                        {isPassing ? 'Note meets objective language standards.' : 'Subjective language detected. Risk of insurance denial.'}
                    </p>
                </div>
            </div>
            {!isPassing && onFix && (
                <button 
                    onClick={handleAutoFix}
                    className="flex items-center text-xs bg-white border border-amber-200 text-amber-700 px-3 py-1.5 rounded-lg hover:bg-amber-100 font-bold shadow-sm"
                >
                    <RefreshCw size={12} className="mr-1" /> Auto-Fix
                </button>
            )}
        </div>

        {findings.length > 0 && (
            <div className="space-y-2 mt-2">
                {findings.map((flag, idx) => (
                    <div key={idx} className="flex items-center text-xs bg-white/60 p-2 rounded border border-black/5">
                        <span className="text-red-500 font-bold strike-through line-through mr-2">{flag.word}</span>
                        <span className="text-stone-400 mr-2">→</span>
                        <span className="text-emerald-700 font-bold">{flag.suggestion}</span>
                    </div>
                ))}
            </div>
        )}
    </div>
  );
};

export default ComplianceScrubber;
