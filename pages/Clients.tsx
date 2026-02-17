
import React, { useState, useEffect } from 'react';
import { ChevronRight, FileText, Activity, ShieldCheck, User, LayoutGrid, List, Search } from 'lucide-react';
import NewClientWizard from '../components/NewClientWizard';
import { Client } from '../types';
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

interface ClientsProps {
  onSelectClient: (clientId: string) => void;
  clients: Client[];
  setClients: React.Dispatch<React.SetStateAction<Client[]>>;
}

const Clients: React.FC<ClientsProps> = ({ onSelectClient, clients, setClients }) => {
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'LIST' | 'CARD'>(() => {
      return (localStorage.getItem('clients_view_mode') as 'LIST' | 'CARD') || 'CARD';
  });
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
      localStorage.setItem('clients_view_mode', viewMode);
  }, [viewMode]);

  const handleSaveClient = (newClient: Client) => {
    setClients([...clients, newClient]);
  };

  const filteredClients = clients.filter(c => 
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
      c.diagnosis.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getInternalIcon = (id: string) => {
      const animal = ANIMALS.find(a => a.id === id);
      if (!animal) return null;
      const Icon = animal.icon;
      return <Icon size={20} />;
  };

  const renderAvatar = (client: Client, size: 'small' | 'large' = 'small') => {
      const avatarUrl = client.avatarUrl;
      const baseClasses = size === 'small' 
        ? "w-8 h-8 rounded-full flex items-center justify-center mr-3 overflow-hidden" 
        : "w-12 h-12 rounded-full flex items-center justify-center text-xl overflow-hidden";
      
      const bgColor = !avatarUrl?.startsWith('data:') ? 'bg-stone-100' : '';

      return (
          <div className={`${baseClasses} ${bgColor}`}>
              {avatarUrl?.startsWith('data:') ? (
                  <img src={avatarUrl} alt={client.name} className="w-full h-full object-cover" />
              ) : avatarUrl?.startsWith('internal:') ? (
                  <div className={`w-full h-full flex items-center justify-center ${ANIMALS.find(a => a.id === avatarUrl?.split(':')[1])?.color || 'bg-stone-200'}`}>
                      {getInternalIcon(avatarUrl?.split(':')[1] || '')}
                  </div>
              ) : (
                  <span className={`font-bold text-stone-400 ${size === 'large' ? 'text-lg' : 'text-xs'}`}>{client.name.charAt(0)}</span>
              )}
          </div>
      );
  };

  return (
    <div className="p-8 w-full max-w-full h-full flex flex-col">
      <header className="mb-8 flex justify-between items-center">
        <div>
           <h1 className="text-3xl font-bold text-stone-900">Client Directory</h1>
           <p className="text-stone-500 mt-2">Manage programs, authorizations, and clinical settings.</p>
        </div>
        <div className="flex items-center space-x-3">
            <div className="bg-white p-1 rounded-xl border border-stone-200 flex shadow-sm">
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
                  placeholder="Search clients..." 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 pr-4 py-2 border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-100 outline-none text-sm bg-white shadow-sm"
                />
            </div>
            <button 
                onClick={() => setIsWizardOpen(true)}
                className="bg-stone-900 text-white px-4 py-2 rounded-xl font-bold hover:bg-stone-800 transition-colors shadow-lg shadow-stone-200"
            >
                + New Client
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
                          <th className="p-4">Diagnosis</th>
                          <th className="p-4">Payer</th>
                          <th className="p-4">Auth Usage</th>
                          <th className="p-4">Status</th>
                          <th className="p-4 text-right">Actions</th>
                      </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                      {filteredClients.map((client, idx) => {
                          const utilization = Math.round((client.usedHours / client.authorizedHours) * 100);
                          return (
                              <tr 
                                  key={client.id} 
                                  onClick={() => onSelectClient(client.id)}
                                  className="hover:bg-stone-50 cursor-pointer transition-colors group animate-in fade-in"
                                  style={{ animationDelay: `${idx * 0.05}s` }}
                              >
                                  <td className="p-4">
                                      <div className="flex items-center">
                                          {renderAvatar(client, 'small')}
                                          <span className="font-bold text-stone-800">{client.name}</span>
                                      </div>
                                  </td>
                                  <td className="p-4 text-stone-600 text-sm">
                                      {client.diagnosis}
                                  </td>
                                  <td className="p-4 text-sm">
                                      <span className="flex items-center text-stone-600">
                                          <ShieldCheck size={14} className="mr-1.5 text-stone-400" />
                                          {client.payerName}
                                      </span>
                                  </td>
                                  <td className="p-4">
                                      <div className="flex items-center space-x-2">
                                          <div className="w-20 h-1.5 bg-stone-100 rounded-full overflow-hidden">
                                              <div 
                                                  className={`h-full ${utilization > 90 ? 'bg-amber-500' : 'bg-emerald-500'}`} 
                                                  style={{ width: `${Math.min(utilization, 100)}%` }}
                                              />
                                          </div>
                                          <span className="text-xs font-bold text-stone-500">{utilization}%</span>
                                      </div>
                                  </td>
                                  <td className="p-4">
                                      <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase ${client.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-700' : 'bg-stone-100 text-stone-600'}`}>
                                          {client.status}
                                      </span>
                                  </td>
                                  <td className="p-4 text-right">
                                      <button className="text-stone-400 hover:text-indigo-600 transition-colors">
                                          <ChevronRight size={18} />
                                      </button>
                                  </td>
                              </tr>
                          );
                      })}
                  </tbody>
              </table>
          </div>
      ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pb-6">
            {filteredClients.map((client, idx) => {
              const utilization = Math.round((client.usedHours / client.authorizedHours) * 100);
              return (
                <BlurFade key={client.id} delay={idx * 0.05}>
                <div 
                    className="bg-white rounded-2xl border border-stone-200 shadow-sm hover:shadow-md transition-all cursor-pointer group"
                    onClick={() => onSelectClient(client.id)}
                >
                  <div className="p-6">
                     <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center">
                            {renderAvatar(client, 'large')}
                            <div className="ml-4">
                                <h3 className="font-bold text-stone-900 text-lg group-hover:text-indigo-600 transition-colors">{client.name}</h3>
                                <p className="text-sm text-stone-500">{client.diagnosis}</p>
                            </div>
                        </div>
                        <ChevronRight className="text-stone-300 group-hover:text-indigo-500 transition-colors" />
                     </div>
                     
                     <div className="space-y-3">
                        <div className="bg-stone-50 rounded-lg p-3 flex items-center justify-between text-sm">
                            <div className="flex items-center text-stone-600">
                                <ShieldCheck size={16} className="mr-2 text-stone-400" />
                                <span>{client.payerName}</span>
                            </div>
                            <span className={`font-bold ${utilization > 90 ? 'text-amber-600' : 'text-emerald-600'}`}>
                                {utilization}% Used
                            </span>
                        </div>
                        <div className="flex space-x-2">
                            <div className="flex-1 bg-stone-50 rounded-lg p-3 text-center">
                                <Activity size={16} className="mx-auto text-indigo-500 mb-1" />
                                <span className="text-xs font-bold text-stone-600">Active Prog.</span>
                            </div>
                            <div className="flex-1 bg-stone-50 rounded-lg p-3 text-center">
                                <FileText size={16} className="mx-auto text-stone-400 mb-1" />
                                <span className="text-xs font-bold text-stone-600">Docs</span>
                            </div>
                        </div>
                     </div>
                  </div>
                  <div className="bg-stone-50 px-6 py-3 border-t border-stone-100 text-xs font-bold text-stone-500 uppercase tracking-wide flex justify-between">
                     <span>Manage Programs</span>
                     <span className="group-hover:translate-x-1 transition-transform">View Profile →</span>
                  </div>
                </div>
                </BlurFade>
              );
            })}
          </div>
      )}
      </div>

      <NewClientWizard 
        isOpen={isWizardOpen}
        onClose={() => setIsWizardOpen(false)}
        onSave={handleSaveClient}
      />
    </div>
  );
};

export default Clients;
