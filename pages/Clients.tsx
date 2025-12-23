
import React, { useState } from 'react';
import { ChevronRight, FileText, Activity, ShieldCheck, User } from 'lucide-react';
import NewClientWizard from '../components/NewClientWizard';
import { Client } from '../types';

interface ClientsProps {
  onSelectClient: (clientId: string) => void;
  clients: Client[];
  setClients: React.Dispatch<React.SetStateAction<Client[]>>;
}

const Clients: React.FC<ClientsProps> = ({ onSelectClient, clients, setClients }) => {
  const [isWizardOpen, setIsWizardOpen] = useState(false);

  const handleSaveClient = (newClient: Client) => {
    setClients([...clients, newClient]);
  };

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <header className="mb-8 flex justify-between items-center">
        <div>
           <h1 className="text-3xl font-bold text-stone-900">Client Directory</h1>
           <p className="text-stone-500 mt-2">Manage programs, authorizations, and clinical settings.</p>
        </div>
        <button 
            onClick={() => setIsWizardOpen(true)}
            className="bg-stone-900 text-white px-4 py-2 rounded-xl font-bold hover:bg-stone-800 transition-colors shadow-lg shadow-stone-200"
        >
            + New Client
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {clients.map(client => {
          const utilization = Math.round((client.usedHours / client.authorizedHours) * 100);
          return (
            <div 
                key={client.id} 
                className="bg-white rounded-2xl border border-stone-200 shadow-sm hover:shadow-md transition-all cursor-pointer group"
                onClick={() => onSelectClient(client.id)}
            >
              <div className="p-6">
                 <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center">
                        <div className="w-12 h-12 rounded-full bg-stone-100 flex items-center justify-center text-stone-400 font-bold text-xl overflow-hidden">
                            {client.avatarUrl ? <img src={client.avatarUrl} alt={client.name} className="w-full h-full object-cover" /> : <User size={24} />}
                        </div>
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
          );
        })}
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
