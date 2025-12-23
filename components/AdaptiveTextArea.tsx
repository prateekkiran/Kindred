
import React, { useState, useRef, useEffect } from 'react';
import { Mic, Wand2 } from 'lucide-react';

interface AdaptiveTextAreaProps {
  value: string;
  onChange: (val: string) => void;
  onGenerateAI?: () => void;
  isGenerating?: boolean;
  label: string;
}

const AdaptiveTextArea: React.FC<AdaptiveTextAreaProps> = ({ 
  value, 
  onChange, 
  onGenerateAI, 
  isGenerating,
  label 
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [isFocused, setIsFocused] = useState(false);

  // Auto-resize
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
    }
  }, [value]);

  return (
    <div className={`relative transition-all duration-200 rounded-xl border-2 overflow-hidden bg-white
      ${isFocused ? 'border-indigo-400 shadow-md ring-4 ring-indigo-50/50' : 'border-stone-200'}
    `}>
      <div className="flex justify-between items-center px-4 py-2 bg-stone-50 border-b border-stone-100">
        <span className="text-xs font-semibold text-stone-500 uppercase tracking-wider">{label}</span>
        <div className="flex space-x-2">
          {onGenerateAI && (
            <button 
              onClick={onGenerateAI}
              disabled={isGenerating}
              className="flex items-center text-xs text-indigo-600 hover:bg-indigo-50 px-2 py-1 rounded transition-colors disabled:opacity-50"
              title="Generate a draft note based on session data using AI"
            >
              <Wand2 size={12} className="mr-1" />
              {isGenerating ? 'Drafting...' : 'AI Assist'}
            </button>
          )}
          <button className="text-stone-400 hover:text-stone-600 p-1" title="Voice dictation">
            <Mic size={14} />
          </button>
        </div>
      </div>
      
      <textarea
        ref={textareaRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        className="w-full p-4 text-stone-800 focus:outline-none resize-none min-h-[120px] bg-transparent leading-relaxed"
        placeholder="Type observation notes here..."
      />
      
      {/* Offline/Save Indicator */}
      <div className="absolute bottom-2 right-4 pointer-events-none">
        <span className="text-[10px] text-stone-400">Saved to local buffer</span>
      </div>
    </div>
  );
};

export default AdaptiveTextArea;
