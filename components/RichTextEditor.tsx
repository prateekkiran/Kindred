
import React, { useRef, useState, useEffect } from 'react';
import { 
  Bold, Italic, List, ListOrdered, Type, Heading1, Heading2, Heading3, 
  Quote, Code, Minus, Link as LinkIcon, Eye, Edit2, SplitSquareHorizontal 
} from 'lucide-react';
import { marked } from 'marked';

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  readOnly?: boolean;
  initialView?: 'EDIT' | 'PREVIEW' | 'SPLIT';
}

// Expose a ref type for parent components to insert text
export interface RichTextEditorHandle {
  insertAtCursor: (text: string) => void;
}

const RichTextEditor = React.forwardRef<RichTextEditorHandle, RichTextEditorProps>(({ 
  value, 
  onChange, 
  placeholder, 
  className, 
  readOnly = false,
  initialView = 'EDIT'
}, ref) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [viewMode, setViewMode] = useState<'EDIT' | 'PREVIEW' | 'SPLIT'>(initialView);

  // Force Preview mode if readOnly
  useEffect(() => {
    if (readOnly) {
        setViewMode('PREVIEW');
    }
  }, [readOnly]);

  // Expose insertion method to parent
  React.useImperativeHandle(ref, () => ({
    insertAtCursor: (text: string) => {
      if (readOnly) return;
      const textarea = textareaRef.current;
      if (!textarea) return;

      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const previousValue = textarea.value;
      
      const newValue = previousValue.substring(0, start) + text + previousValue.substring(end);
      onChange(newValue);
      
      // Restore focus and cursor position after insert
      setTimeout(() => {
        textarea.focus();
        textarea.setSelectionRange(start + text.length, start + text.length);
      }, 0);
    }
  }));

  const handleFormat = (format: string) => {
    if (readOnly) return;
    if (viewMode === 'PREVIEW') setViewMode('EDIT'); // Force edit mode
    
    setTimeout(() => {
      const textarea = textareaRef.current;
      if (!textarea) return;

      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const selectedText = value.substring(start, end);
      let newText = '';
      let cursorOffset = 0;
      let selectionOffset = 0;

      switch (format) {
        case 'bold':
          newText = `**${selectedText || 'bold text'}**`;
          cursorOffset = 2;
          selectionOffset = 2;
          break;
        case 'italic':
          newText = `*${selectedText || 'italic text'}*`;
          cursorOffset = 1;
          selectionOffset = 1;
          break;
        case 'strikethrough':
          newText = `~~${selectedText || 'text'}~~`;
          cursorOffset = 2;
          selectionOffset = 2;
          break;
        case 'h1':
          newText = `\n# ${selectedText || 'Heading 1'}\n`;
          cursorOffset = 3;
          break;
        case 'h2':
          newText = `\n## ${selectedText || 'Heading 2'}\n`;
          cursorOffset = 4;
          break;
        case 'h3':
          newText = `\n### ${selectedText || 'Heading 3'}\n`;
          cursorOffset = 5;
          break;
        case 'ul':
          newText = `\n- ${selectedText || 'List item'}`;
          cursorOffset = 3;
          break;
        case 'ol':
          newText = `\n1. ${selectedText || 'List item'}`;
          cursorOffset = 4;
          break;
        case 'quote':
          newText = `\n> ${selectedText || 'Quote'}`;
          cursorOffset = 3;
          break;
        case 'code':
          newText = `\`${selectedText || 'code'}\``;
          cursorOffset = 1;
          selectionOffset = 1;
          break;
        case 'codeblock':
          newText = `\n\`\`\`\n${selectedText || 'code block'}\n\`\`\`\n`;
          cursorOffset = 5;
          break;
        case 'hr':
          newText = `\n---\n`;
          cursorOffset = 5;
          break;
      }

      const newValue = value.substring(0, start) + newText + value.substring(end);
      onChange(newValue);

      setTimeout(() => {
        textarea.focus();
        if (selectedText) {
           textarea.setSelectionRange(start + cursorOffset, end + selectionOffset);
        } else {
           textarea.setSelectionRange(start + cursorOffset, start + cursorOffset + (newText.length - (cursorOffset * 2)));
        }
      }, 0);
    }, 0);
  };

  const RenderedContent = () => (
    <div 
      className={`prose prose-sm max-w-none p-8 h-full overflow-y-auto text-stone-800 leading-relaxed ${readOnly ? 'cursor-not-allowed' : ''}`}
      dangerouslySetInnerHTML={{ __html: marked.parse(value) as string }} 
    />
  );

  return (
    <div className={`flex flex-col border border-stone-200 rounded-xl overflow-hidden bg-white shadow-sm transition-all ${readOnly ? 'opacity-80' : 'focus-within:ring-2 focus-within:ring-indigo-100'} ${className}`}>
      {/* Toolbar */}
      {!readOnly && (
        <div className="flex flex-wrap items-center gap-1 p-2 border-b border-stone-100 bg-stone-50 text-stone-600">
            
            {/* View Toggles */}
            <div className="flex bg-white border border-stone-200 rounded-lg p-0.5 mr-2">
                <button 
                    onClick={() => setViewMode('EDIT')} 
                    className={`p-1.5 rounded transition-colors ${viewMode === 'EDIT' ? 'bg-indigo-50 text-indigo-600' : 'text-stone-400 hover:text-stone-600'}`}
                    title="Edit Mode"
                >
                    <Edit2 size={14} />
                </button>
                <button 
                    onClick={() => setViewMode('SPLIT')} 
                    className={`p-1.5 rounded transition-colors ${viewMode === 'SPLIT' ? 'bg-indigo-50 text-indigo-600' : 'text-stone-400 hover:text-stone-600'}`}
                    title="Split View"
                >
                    <SplitSquareHorizontal size={14} />
                </button>
                <button 
                    onClick={() => setViewMode('PREVIEW')} 
                    className={`p-1.5 rounded transition-colors ${viewMode === 'PREVIEW' ? 'bg-indigo-50 text-indigo-600' : 'text-stone-400 hover:text-stone-600'}`}
                    title="Preview Mode"
                >
                    <Eye size={14} />
                </button>
            </div>

            <div className="w-px h-5 bg-stone-300 mx-1" />

            {/* Formatting Tools */}
            <button onClick={() => handleFormat('bold')} className="p-1.5 hover:bg-white hover:shadow-sm rounded transition-colors" title="Bold (Ctrl+B)">
            <Bold size={16} />
            </button>
            <button onClick={() => handleFormat('italic')} className="p-1.5 hover:bg-white hover:shadow-sm rounded transition-colors" title="Italic (Ctrl+I)">
            <Italic size={16} />
            </button>
            
            <div className="w-px h-5 bg-stone-300 mx-1" />
            
            <button onClick={() => handleFormat('h1')} className="p-1.5 hover:bg-white hover:shadow-sm rounded transition-colors" title="Heading 1">
            <Heading1 size={16} />
            </button>
            <button onClick={() => handleFormat('h2')} className="p-1.5 hover:bg-white hover:shadow-sm rounded transition-colors" title="Heading 2">
            <Heading2 size={16} />
            </button>
            <button onClick={() => handleFormat('h3')} className="p-1.5 hover:bg-white hover:shadow-sm rounded transition-colors" title="Heading 3">
            <Heading3 size={16} />
            </button>
            
            <div className="w-px h-5 bg-stone-300 mx-1" />
            
            <button onClick={() => handleFormat('ul')} className="p-1.5 hover:bg-white hover:shadow-sm rounded transition-colors" title="Bullet List">
            <List size={16} />
            </button>
            <button onClick={() => handleFormat('ol')} className="p-1.5 hover:bg-white hover:shadow-sm rounded transition-colors" title="Ordered List">
            <ListOrdered size={16} />
            </button>
            <button onClick={() => handleFormat('quote')} className="p-1.5 hover:bg-white hover:shadow-sm rounded transition-colors" title="Blockquote">
            <Quote size={16} />
            </button>
            <button onClick={() => handleFormat('codeblock')} className="p-1.5 hover:bg-white hover:shadow-sm rounded transition-colors" title="Code Block">
            <Code size={16} />
            </button>
            <button onClick={() => handleFormat('hr')} className="p-1.5 hover:bg-white hover:shadow-sm rounded transition-colors" title="Horizontal Rule">
            <Minus size={16} />
            </button>
        </div>
      )}

      {/* Editor Area */}
      <div className="flex-1 flex overflow-hidden min-h-[300px]">
          {/* Edit Pane */}
          {(!readOnly && (viewMode === 'EDIT' || viewMode === 'SPLIT')) && (
              <textarea
                ref={textareaRef}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                className={`resize-none outline-none text-sm leading-relaxed text-stone-800 bg-white
                    ${viewMode === 'SPLIT' ? 'w-1/2 border-r-2 border-stone-200' : 'w-full'}
                    p-8
                `}
                spellCheck={false}
              />
          )}

          {/* Preview Pane - Shown if ReadOnly OR Preview Mode OR Split Mode */}
          {(readOnly || viewMode === 'PREVIEW' || viewMode === 'SPLIT') && (
              <div className={`${viewMode === 'SPLIT' && !readOnly ? 'w-1/2' : 'w-full'} bg-stone-50/50`}>
                  <RenderedContent />
              </div>
          )}
      </div>
    </div>
  );
});

export default RichTextEditor;
