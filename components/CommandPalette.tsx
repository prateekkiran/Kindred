import React, { useState, useEffect, useRef } from 'react';
import { Search, Command, Users, Calendar, Briefcase, ChevronRight, PlayCircle, PlusCircle } from 'lucide-react';
import { Client, Staff } from '../types';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  clients: Client[];
  staff: Staff[];
  onNavigate: (tab: string, id?: string) => void;
  onAction: (action: string) => void;
}

const CommandPalette: React.FC<CommandPaletteProps> = ({ 
  isOpen, 
  onClose, 
  clients, 
  staff, 
  onNavigate,
  onAction 
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery('');
      setSelectedIndex(0);
    }
  }, [isOpen]);

  const filteredItems = React.useMemo(() => {
    if (!query) return [];
    const q = query.toLowerCase();
    const items = [
      // Navigation
      { type: 'NAV', id: 'dashboard', label: 'Go to Dashboard', icon: Command, category: 'Pages' },
      { type: 'NAV', id: 'schedule', label: 'Go to Schedule', icon: Calendar, category: 'Pages' },
      { type: 'NAV', id: 'reports', label: 'Go to Reports', icon: Command, category: 'Pages' },
      { type: 'NAV', id: 'supervision', label: 'Go to Supervision Hub', icon: Users, category: 'Pages' },
      
      // Actions
      { type: 'ACTION', id: 'add_session', label: 'Schedule New Session', icon: PlusCircle, category: 'Actions' },
      { type: 'ACTION', id: 'new_client', label: 'Add New Client', icon: PlusCircle, category: 'Actions' },

      // Clients
      ...clients
        .filter(c => c.name.toLowerCase().includes(q))
        .map(c => ({ type: 'CLIENT', id: c.id, label: c.name, icon: Users, category: 'Clients', sub: c.payerName })),

      // Staff
      ...staff
        .filter(s => s.name.toLowerCase().includes(q))
        .map(s => ({ type: 'STAFF', id: s.id, label: s.name, icon: Briefcase, category: 'Staff', sub: s.role })),
    ];
    return items.slice(0, 10);
  }, [query, clients, staff]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex(prev => (prev + 1) % filteredItems.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex(prev => (prev - 1 + filteredItems.length) % filteredItems.length);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (filteredItems[selectedIndex]) {
          handleSelect(filteredItems[selectedIndex]);
        }
      } else if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, filteredItems, selectedIndex]);

  const handleSelect = (item: any) => {
    if (item.type === 'NAV') {
      onNavigate(item.id);
    } else if (item.type === 'CLIENT') {
      onNavigate('clients', item.id);
    } else if (item.type === 'STAFF') {
      onNavigate('team', item.id); // Or supervision
    } else if (item.type === 'ACTION') {
      onAction(item.id);
    }
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[15vh] bg-stone-900/50 backdrop-blur-sm">
      <div className="w-full max-w-xl bg-white rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 ring-1 ring-stone-900/5">
        <div className="flex items-center border-b border-stone-100 px-4 py-3">
          <Search size={20} className="text-stone-400 mr-3" />
          <input
            ref={inputRef}
            type="text"
            className="flex-1 bg-transparent border-none outline-none text-lg text-stone-800 placeholder-stone-400"
            placeholder="Search clients, pages, or actions..."
            value={query}
            onChange={e => { setQuery(e.target.value); setSelectedIndex(0); }}
          />
          <div className="text-xs font-bold text-stone-400 border border-stone-200 px-1.5 py-0.5 rounded">ESC</div>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2">
          {filteredItems.length === 0 ? (
            <div className="py-12 text-center text-stone-400">
              {query ? 'No results found.' : 'Type to search...'}
            </div>
          ) : (
            <>
              {/* Group by Category manually for display if needed, but simple list for now */}
              {filteredItems.map((item, index) => (
                <div
                  key={`${item.type}-${item.id}`}
                  onClick={() => handleSelect(item)}
                  className={`flex items-center justify-between px-4 py-3 rounded-lg cursor-pointer transition-colors
                    ${index === selectedIndex ? 'bg-indigo-50 text-indigo-900' : 'text-stone-700 hover:bg-stone-50'}
                  `}
                >
                  <div className="flex items-center">
                    <div className={`p-2 rounded-lg mr-3 ${index === selectedIndex ? 'bg-indigo-100 text-indigo-600' : 'bg-stone-100 text-stone-500'}`}>
                      <item.icon size={18} />
                    </div>
                    <div>
                      <div className="font-bold text-sm">{item.label}</div>
                      {item.sub && <div className="text-xs opacity-70">{item.sub}</div>}
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-[10px] font-bold uppercase text-stone-400 tracking-wider">{item.category}</span>
                    {index === selectedIndex && <ChevronRight size={14} className="text-indigo-400" />}
                  </div>
                </div>
              ))}
            </>
          )}
        </div>
        
        <div className="bg-stone-50 border-t border-stone-100 px-4 py-2 text-xs text-stone-400 flex justify-between">
           <span>Use arrow keys to navigate</span>
           <span>Press Enter to select</span>
        </div>
      </div>
    </div>
  );
};

export default CommandPalette;