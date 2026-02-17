
import React, { useState, useEffect } from 'react';
import { Staff, Session, Unavailability, SystemSettings } from '../types';
import { HeartPulse, Clock, XCircle, Search, Plus, List, LayoutGrid, ChevronRight } from 'lucide-react';
import { Cat, Dog, Rabbit, Bird, Fish, Turtle, Bug, Snail } from 'lucide-react';
import { BlurFade } from '../components/ReactBits';

const ANIMALS = [
  { id: 'cat', icon: Cat, color: 'bg-orange-100 text-orange-600' },
  { id: 'dog', icon: Dog, color: 'bg-amber-100 text-amber-600' },
  { id: 'rabbit', icon: Rabbit, color: 'bg-emerald-100 text-emerald-600' },
  { id: 'bird', icon: Bird, color: 'bg-sky-100 text-sky-600' },
  { id: 'fish', icon: Fish, color: 'bg-blue-100 text-blue-600' },
  { id: 'turtle', icon: Turtle, color: 'bg-lime-100 text-lime-600' },
  { id: 'bug', icon: Bug, color: 'bg-rose-100 text-rose-600' },
  { id: 'snail', icon: Snail, color: 'bg-violet-100 text-violet-600' },
];

interface StaffPageProps {
  staffList: Staff[];
  onUpdateStaff?: (updatedStaff: Staff) => void;
  onAddStaff?: (newStaff: Staff) => void;
  sessions?: Session[];
  unavailability?: Unavailability[];
  settings?: SystemSettings;
  onSelectStaff: (staffId: string) => void;
}

const StaffPage: React.FC<StaffPageProps> = ({ 
    staffList, 
    onUpdateStaff, 
    onAddStaff,
    onSelectStaff
}) => {
  const [viewMode, setViewMode] = useState<'LIST' | 'CARD'>(() => {
      return (localStorage.getItem('staff_view_mode') as 'LIST' | 'CARD') || 'CARD';
  });
  const [searchTerm, setSearchTerm] = useState('');

  // Persist view mode
  useEffect(() => {
      localStorage.setItem('staff_view_mode', viewMode);
  }, [viewMode]);

  const filteredStaff = staffList.filter(s => 
    s.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    s.role.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getBurnoutColor = (score: number) => {
    if (score > 70) return 'text-inverse-02 bg-inverse-01'; // High Risk
    if (score > 40) return 'text-amber-600 bg-amber-50';
    return 'text-emerald-600 bg-emerald-50';
  };

  const handleAddClick = () => {
      const newStaff: Staff = {
          id: Math.random().toString(36).substr(2, 9),
          name: 'New Member',
          role: 'RBT',
          burnoutScore: 0,
          weeklyHours: 40,
          cancellationRate: 0,
          credentials: [],
          avatarUrl: 'internal:cat' // Default abstract avatar
      };
      if (onAddStaff) {
          onAddStaff(newStaff);
          onSelectStaff(newStaff.id); // Jump to profile for editing
      }
  };

  const getInternalIcon = (id: string) => {
      const animal = ANIMALS.find(a => a.id === id);
      if (!animal) return null;
      const Icon = animal.icon;
      return <Icon size={20} />;
  };

  return (
    <div className="p-8 w-full max-w-full h-full flex flex-col">
      <header className="mb-8 flex justify-between items-center">
        <div>
           <h1 className="text-3xl font-bold text-stone-900">Staff</h1>
           <p className="text-stone-500 mt-2">Manage workforce profiles, credentials, and assignments.</p>
        </div>
        <div className="flex items-center space-x-3">
            <div className="bg-white p-1 rounded-xl border border-stone-200 flex">
                <button 
                    onClick={() => setViewMode('LIST')}
                    className={`p-2 rounded-lg transition-colors ${viewMode === 'LIST' ? 'bg-indigo-50 text-indigo-600' : 'text-stone-400 hover:text-stone-600'}`}
                    title="List View"
                >
                    <List size={18} />
                </button>
                <button 
                    onClick={() => setViewMode('CARD')}
                    className={`p-2 rounded-lg transition-colors ${viewMode === 'CARD' ? 'bg-indigo-50 text-indigo-600' : 'text-stone-400 hover:text-stone-600'}`}
                    title="Card View"
                >
                    <LayoutGrid size={18} />
                </button>
            </div>
            <div className="relative">
                <Search size={16} className="absolute left-3 top-3 text-stone-400" />
                <input 
                  type="text" 
                  placeholder="Search staff..." 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 pr-4 py-2 border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-100 outline-none text-sm bg-white"
                />
            </div>
            <button 
                onClick={handleAddClick}
                className="bg-stone-900 text-white px-4 py-2 rounded-xl font-bold hover:bg-stone-800 transition-colors shadow-lg shadow-stone-200 flex items-center"
            >
                <Plus size={18} className="mr-2" /> Add Member
            </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto">
         {viewMode === 'LIST' ? (
            <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
                <table className="w-full text-left border-collapse">
                    <thead className="bg-stone-50 text-xs font-bold text-stone-500 uppercase border-b border-stone-200 sticky top-0 z-10">
                        <tr>
                            <th className="p-4">Name</th>
                            <th className="p-4">Role</th>
                            <th className="p-4">Weekly Hours</th>
                            <th className="p-4">Fatigue Score</th>
                            <th className="p-4">Cancel Rate</th>
                            <th className="p-4 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                        {filteredStaff.map((staff, idx) => (
                            <tr 
                                key={staff.id} 
                                onClick={() => onSelectStaff(staff.id)}
                                className="hover:bg-stone-50 cursor-pointer transition-colors group animate-in fade-in"
                                style={{ animationDelay: `${idx * 0.05}s` }}
                            >
                                <td className="p-4">
                                    <div className="flex items-center">
                                        <div className={`w-8 h-8 rounded-full flex items-center justify-center mr-3 overflow-hidden ${!staff.avatarUrl?.startsWith('data:') ? 'bg-stone-100' : ''}`}>
                                            {staff.avatarUrl?.startsWith('data:') ? (
                                                <img src={staff.avatarUrl} alt={staff.name} className="w-full h-full object-cover" />
                                            ) : staff.avatarUrl?.startsWith('internal:') ? (
                                                <div className={`w-full h-full flex items-center justify-center ${ANIMALS.find(a => a.id === staff.avatarUrl?.split(':')[1])?.color}`}>
                                                    {getInternalIcon(staff.avatarUrl?.split(':')[1] || '')}
                                                </div>
                                            ) : (
                                                <span className="font-bold text-stone-400">{staff.name.charAt(0)}</span>
                                            )}
                                        </div>
                                        <span className="font-bold text-stone-800">{staff.name}</span>
                                    </div>
                                </td>
                                <td className="p-4">
                                    <span className="px-2 py-1 rounded-full bg-stone-100 text-stone-600 text-xs font-bold">{staff.role}</span>
                                </td>
                                <td className="p-4 text-stone-600 font-mono">{staff.weeklyHours} hrs</td>
                                <td className="p-4">
                                    <span className={`px-2 py-1 rounded text-xs font-bold ${getBurnoutColor(staff.burnoutScore)}`}>
                                        {staff.burnoutScore}/100
                                    </span>
                                </td>
                                <td className="p-4 text-stone-600">{staff.cancellationRate}%</td>
                                <td className="p-4 text-right">
                                    <button className="text-stone-400 hover:text-indigo-600 transition-colors">
                                        <ChevronRight size={18} />
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
         ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pb-6">
                {filteredStaff.map((staff, idx) => (
                    <BlurFade key={staff.id} delay={idx * 0.05}>
                    <div 
                        onClick={() => onSelectStaff(staff.id)}
                        className="bg-white p-5 rounded-2xl border border-stone-200 transition-all cursor-pointer hover:shadow-md hover:border-indigo-200 group relative overflow-hidden"
                    >
                        {/* Burnout Indicator Bar */}
                        <div className="absolute top-0 left-0 right-0 h-1 bg-stone-100">
                            <div 
                                className={`h-full ${staff.burnoutScore > 70 ? 'bg-red-500' : staff.burnoutScore > 40 ? 'bg-amber-500' : 'bg-emerald-500'}`} 
                                style={{ width: `${staff.burnoutScore}%` }}
                            />
                        </div>

                        <div className="flex items-start justify-between mt-2">
                            <div className="flex items-center">
                                <div className={`w-12 h-12 rounded-full flex items-center justify-center mr-3 border-2 border-white shadow-sm overflow-hidden ${!staff.avatarUrl?.startsWith('data:') ? 'bg-stone-100' : ''}`}>
                                    {staff.avatarUrl?.startsWith('data:') ? (
                                        <img src={staff.avatarUrl} alt={staff.name} className="w-full h-full object-cover" />
                                    ) : staff.avatarUrl?.startsWith('internal:') ? (
                                        <div className={`w-full h-full flex items-center justify-center ${ANIMALS.find(a => a.id === staff.avatarUrl?.split(':')[1])?.color}`}>
                                            {getInternalIcon(staff.avatarUrl?.split(':')[1] || '')}
                                        </div>
                                    ) : (
                                        <span className="text-lg font-bold text-stone-400">{staff.name.charAt(0)}</span>
                                    )}
                                </div>
                                <div>
                                    <h3 className="font-bold text-stone-800 group-hover:text-indigo-600 transition-colors">{staff.name}</h3>
                                    <p className="text-xs text-stone-500 font-medium">{staff.role}</p>
                                </div>
                            </div>
                            <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wide ${getBurnoutColor(staff.burnoutScore)}`}>
                                Risk: {staff.burnoutScore}
                            </span>
                        </div>

                        <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
                            <div className="bg-stone-50 p-2 rounded-lg">
                                <span className="text-xs text-stone-400 block mb-1">Weekly Load</span>
                                <div className="font-bold text-stone-700 flex items-center">
                                    <Clock size={14} className="mr-1.5 text-indigo-400" />
                                    {staff.weeklyHours} hrs
                                </div>
                            </div>
                            <div className="bg-stone-50 p-2 rounded-lg">
                                <span className="text-xs text-stone-400 block mb-1">Cancel Rate</span>
                                <div className="font-bold text-stone-700 flex items-center">
                                    <XCircle size={14} className="mr-1.5 text-rose-400" />
                                    {staff.cancellationRate}%
                                </div>
                            </div>
                        </div>
                    </div>
                    </BlurFade>
                ))}
            </div>
         )}
      </div>
    </div>
  );
};

export default StaffPage;
