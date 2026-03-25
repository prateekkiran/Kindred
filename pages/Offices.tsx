
import React, { useState } from 'react';
import { Office } from '../types';
import { Plus, Building2, MapPin, Phone, Mail, Clock, Edit2, Archive, CheckCircle2, XCircle, Search, AlertTriangle } from 'lucide-react';
import { createOffice, updateOffice } from '../services/officeService';
import { logAuditAction } from '../services/securityService';

const CustomAlert = ({ isOpen, message, onClose }: { isOpen: boolean, message: string, onClose: () => void }) => {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 bg-stone-900/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden animate-in fade-in zoom-in-95 p-6 text-center">
                <div className="mx-auto w-12 h-12 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center mb-4">
                    <AlertTriangle size={24} />
                </div>
                <p className="text-stone-800 font-medium mb-6 whitespace-pre-wrap">{message}</p>
                <button onClick={onClose} className="w-full py-2 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700">OK</button>
            </div>
        </div>
    );
};

interface OfficesProps {
  offices: Office[];
  setOffices: React.Dispatch<React.SetStateAction<Office[]>>;
}

const Offices: React.FC<OfficesProps> = ({ offices, setOffices }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [currentOffice, setCurrentOffice] = useState<Partial<Office>>({});
  const [searchTerm, setSearchTerm] = useState('');
  const [alertMessage, setAlertMessage] = useState<string | null>(null);

  const showAlert = (msg: string) => setAlertMessage(msg);

  const handleSave = async () => {
      if (!currentOffice.name || !currentOffice.address) return;
      
      const newOffice = {
          ...currentOffice,
          id: currentOffice.id || Math.random().toString(36).substr(2, 9),
          status: currentOffice.status || 'ACTIVE'
      } as Office;

      let savedOffice: Office | null = null;

      if (currentOffice.id) {
          savedOffice = await updateOffice(newOffice);
          if (savedOffice) {
              setOffices(prev => prev.map(o => o.id === savedOffice!.id ? savedOffice! : o));
              await logAuditAction('UPDATE', 'OFFICE', savedOffice.id, `Updated office: ${savedOffice.name}`);
          }
      } else {
          savedOffice = await createOffice(newOffice);
          if (savedOffice) {
              setOffices(prev => [...prev, savedOffice!]);
              await logAuditAction('CREATE', 'OFFICE', savedOffice.id, `Created new office: ${savedOffice.name}`);
          }
      }

      if (savedOffice) {
          setIsEditing(false);
          setCurrentOffice({});
      } else {
          showAlert('Failed to save office. Please try again.');
      }
  };

  const handleEdit = (office: Office) => {
      setCurrentOffice(office);
      setIsEditing(true);
  };

  const filteredOffices = offices.filter(o => 
      o.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
      o.address.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-8 w-full max-w-full h-full flex flex-col">
      <header className="mb-8 flex justify-between items-center">
        <div>
           <h1 className="text-3xl font-bold text-stone-900 flex items-center">
               <Building2 className="mr-3 text-indigo-600" size={32} />
               Office Management
           </h1>
           <p className="text-stone-500 mt-2">Configure operational units, locations, and regional settings.</p>
        </div>
        <button 
            onClick={() => { setCurrentOffice({}); setIsEditing(true); }}
            className="bg-stone-900 text-white px-4 py-2 rounded-xl font-bold hover:bg-stone-800 transition-colors shadow-lg flex items-center"
        >
            <Plus size={18} className="mr-2" /> Add Office
        </button>
      </header>

      {isEditing ? (
          <div className="bg-white rounded-2xl border border-stone-200 shadow-sm p-8 max-w-3xl mx-auto w-full animate-in fade-in slide-in-from-bottom-4">
              <h3 className="text-xl font-bold text-stone-800 mb-6 border-b border-stone-100 pb-4">
                  {currentOffice.id ? 'Edit Office Unit' : 'New Office Unit'}
              </h3>
              
              <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-6">
                      <div className="col-span-2">
                          <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Office Name</label>
                          <input 
                              type="text" 
                              value={currentOffice.name || ''}
                              onChange={e => setCurrentOffice({...currentOffice, name: e.target.value})}
                              placeholder="e.g. North County Clinic"
                              className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-bold text-stone-800"
                          />
                      </div>
                      <div className="col-span-2">
                          <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Physical Address</label>
                          <div className="relative">
                              <MapPin size={18} className="absolute left-3 top-3 text-stone-400" />
                              <input 
                                  type="text" 
                                  value={currentOffice.address || ''}
                                  onChange={e => setCurrentOffice({...currentOffice, address: e.target.value})}
                                  placeholder="123 Wellness Way, City, ST"
                                  className="w-full pl-10 p-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                              />
                          </div>
                      </div>
                      <div>
                          <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Phone</label>
                          <div className="relative">
                              <Phone size={18} className="absolute left-3 top-3 text-stone-400" />
                              <input 
                                  type="tel" 
                                  value={currentOffice.phone || ''}
                                  onChange={e => setCurrentOffice({...currentOffice, phone: e.target.value})}
                                  placeholder="(555) 123-4567"
                                  className="w-full pl-10 p-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                              />
                          </div>
                      </div>
                      <div>
                          <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Email</label>
                          <div className="relative">
                              <Mail size={18} className="absolute left-3 top-3 text-stone-400" />
                              <input 
                                  type="email" 
                                  value={currentOffice.email || ''}
                                  onChange={e => setCurrentOffice({...currentOffice, email: e.target.value})}
                                  placeholder="admin@location.com"
                                  className="w-full pl-10 p-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                              />
                          </div>
                      </div>
                      <div>
                          <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Timezone</label>
                          <div className="relative">
                              <Clock size={18} className="absolute left-3 top-3 text-stone-400" />
                              <select 
                                  value={currentOffice.timezone || 'America/New_York'}
                                  onChange={e => setCurrentOffice({...currentOffice, timezone: e.target.value})}
                                  className="w-full pl-10 p-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none appearance-none"
                              >
                                  <option value="America/New_York">Eastern Time</option>
                                  <option value="America/Chicago">Central Time</option>
                                  <option value="America/Denver">Mountain Time</option>
                                  <option value="America/Los_Angeles">Pacific Time</option>
                              </select>
                          </div>
                      </div>
                      <div>
                          <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Status</label>
                          <select 
                              value={currentOffice.status || 'ACTIVE'}
                              onChange={e => setCurrentOffice({...currentOffice, status: e.target.value as any})}
                              className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                          >
                              <option value="ACTIVE">Active</option>
                              <option value="INACTIVE">Inactive</option>
                          </select>
                      </div>
                  </div>

                  <div className="flex justify-end space-x-3 pt-6 border-t border-stone-100">
                      <button 
                          onClick={() => setIsEditing(false)}
                          className="px-6 py-2.5 text-stone-500 font-bold hover:bg-stone-100 rounded-xl transition-colors"
                      >
                          Cancel
                      </button>
                      <button 
                          onClick={handleSave}
                          disabled={!currentOffice.name}
                          className="px-8 py-2.5 bg-stone-900 text-white font-bold rounded-xl hover:bg-stone-800 transition-colors shadow-lg disabled:opacity-50"
                      >
                          Save Office
                      </button>
                  </div>
              </div>
          </div>
      ) : (
          <div className="space-y-6">
              <div className="relative max-w-md">
                  <Search size={18} className="absolute left-3 top-3 text-stone-400" />
                  <input 
                      type="text" 
                      placeholder="Search offices..." 
                      value={searchTerm}
                      onChange={e => setSearchTerm(e.target.value)}
                      className="w-full pl-10 p-2.5 bg-white border border-stone-200 rounded-xl shadow-sm outline-none focus:ring-2 focus:ring-indigo-100"
                  />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredOffices.map(office => (
                      <div key={office.id} className="bg-white rounded-2xl border border-stone-200 p-6 shadow-sm hover:shadow-md transition-all group relative overflow-hidden">
                          <div className={`absolute top-0 right-0 px-3 py-1 text-[10px] font-bold uppercase rounded-bl-xl ${office.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-700' : 'bg-stone-100 text-stone-500'}`}>
                              {office.status}
                          </div>
                          
                          <div className="flex items-center mb-4">
                              <div className="w-12 h-12 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600 mr-4 group-hover:scale-110 transition-transform">
                                  <Building2 size={24} />
                              </div>
                              <div>
                                  <h3 className="font-bold text-lg text-stone-900">{office.name}</h3>
                                  <p className="text-xs text-stone-500">{office.timezone}</p>
                              </div>
                          </div>

                          <div className="space-y-3 text-sm text-stone-600 mb-6">
                              <div className="flex items-start">
                                  <MapPin size={16} className="mr-2 text-stone-400 mt-0.5 flex-shrink-0" />
                                  <span>{office.address}</span>
                              </div>
                              <div className="flex items-center">
                                  <Phone size={16} className="mr-2 text-stone-400" />
                                  <span>{office.phone}</span>
                              </div>
                              <div className="flex items-center">
                                  <Mail size={16} className="mr-2 text-stone-400" />
                                  <span className="truncate">{office.email}</span>
                              </div>
                          </div>

                          <button 
                              onClick={() => handleEdit(office)}
                              className="w-full py-2 border border-stone-200 rounded-lg text-xs font-bold text-stone-600 hover:bg-stone-50 hover:text-indigo-600 hover:border-indigo-200 transition-all flex items-center justify-center"
                          >
                              <Edit2 size={14} className="mr-2" /> Manage Details
                          </button>
                      </div>
                  ))}
              </div>
          </div>
      )}
      
      <CustomAlert 
          isOpen={alertMessage !== null} 
          message={alertMessage || ''} 
          onClose={() => setAlertMessage(null)} 
      />
    </div>
  );
};

export default Offices;
