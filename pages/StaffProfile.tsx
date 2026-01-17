
import React, { useState, useEffect } from 'react';
import { Staff, Credential, Client, Office, Session } from '../types';
import { ArrowLeft, User, Award, Briefcase, Clock, ShieldCheck, HeartPulse, Save, Plus, Trash2, CheckCircle, AlertTriangle, MapPin, Tag, Building2, Search, X, Edit3, Calendar, Activity, BarChart2, PieChart, TrendingUp, CheckSquare } from 'lucide-react';
import { AvatarSelector } from '../components/AvatarSelector';
import EditStaffModal from '../components/EditStaffModal';
import { Cat, Dog, Rabbit, Bird, Fish, Turtle, Bug, Snail } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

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

interface StaffProfileProps {
  staff: Staff;
  onBack: () => void;
  onUpdateStaff: (updatedStaff: Staff) => void;
  clients?: Client[];
  offices: Office[];
  sessions: Session[];
  unavailability?: any[];
  settings?: any;
}

const StaffProfile: React.FC<StaffProfileProps> = ({ staff, onBack, onUpdateStaff, clients = [], offices = [], sessions = [] }) => {
  const [activeTab, setActiveTab] = useState<'OVERVIEW' | 'CREDENTIALS' | 'OPERATIONS' | 'KPIs'>('OVERVIEW');
  const [formData, setFormData] = useState<Staff>(staff);
  const [isDirty, setIsDirty] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  // Credential Form State
  const [newCredType, setNewCredType] = useState('RBT');
  const [newCredNumber, setNewCredNumber] = useState('');
  const [newCredExpiry, setNewCredExpiry] = useState('');

  // Operations State
  const [selectedOfficeId, setSelectedOfficeId] = useState('');
  const [clientSearchTerm, setClientSearchTerm] = useState('');

  useEffect(() => {
      setFormData(staff);
      setIsDirty(false);
  }, [staff]);

  const handleChange = (field: keyof Staff, value: any) => {
      setFormData(prev => ({ ...prev, [field]: value }));
      setIsDirty(true);
  };

  const handleSave = () => {
      onUpdateStaff(formData);
      setIsDirty(false);
  };

  // Credential Logic
  const addCredential = () => {
    if (newCredType && newCredNumber && newCredExpiry) {
      const newCred: Credential = {
          id: Math.random().toString(),
          type: newCredType,
          number: newCredNumber,
          expiryDate: newCredExpiry,
          status: 'ACTIVE'
      };
      setFormData(prev => ({
        ...prev,
        credentials: [...(prev.credentials || []), newCred]
      }));
      setNewCredNumber('');
      setNewCredExpiry('');
      setIsDirty(true);
    }
  };

  const removeCredential = (id: string) => {
    setFormData(prev => ({
      ...prev,
      credentials: (prev.credentials || []).filter(c => c.id !== id)
    }));
    setIsDirty(true);
  };

  // Office Unit Logic
  const addOfficeUnit = () => {
      if (selectedOfficeId && !formData.officeUnits?.includes(selectedOfficeId)) {
          setFormData(prev => ({
              ...prev,
              officeUnits: [...(prev.officeUnits || []), selectedOfficeId]
          }));
          setSelectedOfficeId('');
          setIsDirty(true);
      }
  };

  const removeOfficeUnit = (unitId: string) => {
      setFormData(prev => ({
          ...prev,
          officeUnits: (prev.officeUnits || []).filter(u => u !== unitId)
      }));
      setIsDirty(true);
  };

  // Assignment Logic
  const addClientAssignment = (clientId: string) => {
      if (!formData.assignedClientIds?.includes(clientId)) {
          setFormData(prev => ({ 
              ...prev, 
              assignedClientIds: [...(prev.assignedClientIds || []), clientId] 
          }));
          setIsDirty(true);
          setClientSearchTerm('');
      }
  };

  const removeClientAssignment = (clientId: string) => {
      setFormData(prev => ({ 
          ...prev, 
          assignedClientIds: (prev.assignedClientIds || []).filter(id => id !== clientId) 
      }));
      setIsDirty(true);
  };

  const getInternalIcon = (id: string) => {
      const animal = ANIMALS.find(a => a.id === id);
      if (!animal) return null;
      const Icon = animal.icon;
      return <Icon size={40} />;
  };

  const getSmallInternalIcon = (id: string) => {
      const animal = ANIMALS.find(a => a.id === id);
      if (!animal) return null;
      const Icon = animal.icon;
      return <Icon size={16} />;
  };

  const renderClientAvatar = (client: Client) => {
      if (client.avatarUrl?.startsWith('data:')) {
          return <img src={client.avatarUrl} alt={client.name} className="w-full h-full object-cover" />;
      }
      if (client.avatarUrl?.startsWith('internal:')) {
          return (
              <div className={`w-full h-full flex items-center justify-center ${ANIMALS.find(a => a.id === client.avatarUrl?.split(':')[1])?.color}`}>
                  {getSmallInternalIcon(client.avatarUrl?.split(':')[1] || '')}
              </div>
          );
      }
      return <div className="w-full h-full flex items-center justify-center bg-stone-200 text-stone-600 text-xs font-bold">{client.name.charAt(0)}</div>;
  };

  // Filter unassigned clients for search + Office Constraint
  const unassignedClients = clients.filter(c => {
      const notAssigned = !formData.assignedClientIds?.includes(c.id);
      const matchesSearch = c.name.toLowerCase().includes(clientSearchTerm.toLowerCase());
      
      const staffOffices = formData.officeUnits || [];
      const clientOffices = c.officeIds || [];
      const sharesOffice = staffOffices.some(so => clientOffices.includes(so));

      return notAssigned && matchesSearch && sharesOffice;
  });

  // Filter available offices for dropdown
  const availableOffices = offices.filter(o => !formData.officeUnits?.includes(o.id));

  // Recent Activity for Timeline
  const staffSessions = sessions.filter(s => s.staffId === staff.id).sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime()).slice(0, 5);

  // Utilization Mock Data
  const utilizationData = [
      { day: 'Mon', billable: 6.5, admin: 1.5 },
      { day: 'Tue', billable: 7.0, admin: 1.0 },
      { day: 'Wed', billable: 5.5, admin: 2.5 },
      { day: 'Thu', billable: 8.0, admin: 0.5 },
      { day: 'Fri', billable: 6.0, admin: 2.0 },
  ];

  return (
    <div className="h-full flex flex-col bg-stone-50 overflow-hidden">
      {/* Header */}
      <div className="bg-white border-b border-stone-200 px-8 py-6 shadow-sm z-10 flex-shrink-0">
        <div className="flex justify-between items-start mb-6">
            <button 
              onClick={onBack} 
              className="flex items-center text-sm text-stone-500 hover:text-stone-800 transition-colors group"
            >
              <ArrowLeft size={16} className="mr-1 group-hover:-translate-x-1 transition-transform" /> 
              Directory
            </button>
            {isDirty && (
                <button onClick={handleSave} className="bg-stone-900 text-white px-5 py-2 rounded-xl font-bold hover:bg-stone-800 transition-colors shadow-lg flex items-center animate-in fade-in">
                    <Save size={18} className="mr-2"/> Save Changes
                </button>
            )}
        </div>

        <div className="flex items-center justify-between">
             <div className="flex items-center space-x-6">
                <div className={`w-24 h-24 rounded-full flex items-center justify-center border-4 border-white shadow-lg overflow-hidden bg-stone-100`}>
                    {formData.avatarUrl?.startsWith('data:') ? (
                        <img src={formData.avatarUrl} alt={formData.name} className="w-full h-full object-cover" />
                    ) : formData.avatarUrl?.startsWith('internal:') ? (
                        <div className={`w-full h-full flex items-center justify-center ${ANIMALS.find(a => a.id === formData.avatarUrl?.split(':')[1])?.color}`}>
                            {getInternalIcon(formData.avatarUrl?.split(':')[1] || '')}
                        </div>
                    ) : (
                        <span className="text-2xl font-bold text-stone-400">{formData.name?.charAt(0)}</span>
                    )}
                </div>
                <div>
                    <h1 className="text-3xl font-bold text-stone-900">{formData.name}</h1>
                    <div className="flex items-center space-x-3 mt-1">
                        <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide bg-indigo-100 text-indigo-700">
                            {formData.role}
                        </span>
                        <span className="text-stone-500 text-sm flex items-center"><MapPin size={12} className="mr-1"/> {formData.address || 'No Address'}</span>
                    </div>
                </div>
             </div>
             <button 
                onClick={() => setIsEditModalOpen(true)}
                className="p-2 border border-stone-200 rounded-xl text-stone-500 hover:bg-stone-50 hover:text-stone-800 transition-colors"
                title="Edit Staff Profile"
             >
                <Edit3 size={20} />
             </button>
        </div>

        {/* Tab Nav */}
        <div className="flex space-x-8 mt-8 border-b border-transparent">
            {['OVERVIEW', 'CREDENTIALS', 'OPERATIONS', 'KPIs'].map(tab => (
                <button 
                    key={tab}
                    onClick={() => setActiveTab(tab as any)}
                    className={`pb-3 text-sm font-bold border-b-2 transition-colors ${activeTab === tab ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-stone-500 hover:text-stone-700'}`}
                >
                    {tab === 'KPIs' ? 'KPIs' : tab.charAt(0) + tab.slice(1).toLowerCase()}
                </button>
            ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-8 max-w-5xl mx-auto w-full">
          
          {activeTab === 'OVERVIEW' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-in fade-in slide-in-from-right-4">
                  {/* Left Column: Stats & Assignments */}
                  <div className="lg:col-span-2 space-y-6">
                      {/* Quick Stats */}
                      <div className="grid grid-cols-3 gap-4">
                          <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-sm">
                              <span className="text-xs font-bold text-stone-400 uppercase">Weekly Hours</span>
                              <div className="text-2xl font-bold text-stone-800 mt-1">{formData.weeklyHours}h</div>
                          </div>
                          <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-sm">
                              <span className="text-xs font-bold text-stone-400 uppercase">Active Clients</span>
                              <div className="text-2xl font-bold text-stone-800 mt-1">{formData.assignedClientIds?.length || 0}</div>
                          </div>
                          <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-sm">
                              <span className="text-xs font-bold text-stone-400 uppercase">Fatigue Score</span>
                              <div className={`text-2xl font-bold mt-1 ${formData.burnoutScore > 50 ? 'text-amber-500' : 'text-emerald-500'}`}>{formData.burnoutScore}</div>
                          </div>
                      </div>

                      {/* Active Assignments - Compact View */}
                      <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm">
                          <h3 className="font-bold text-stone-800 mb-4 flex items-center"><Briefcase size={18} className="mr-2 text-indigo-500"/> Active Caseload</h3>
                          <div className="divide-y divide-stone-100">
                              {formData.assignedClientIds && formData.assignedClientIds.length > 0 ? (
                                  formData.assignedClientIds.map(clientId => {
                                      const client = clients.find(c => c.id === clientId);
                                      if (!client) return null;
                                      return (
                                          <div key={client.id} className="flex items-center justify-between py-3 hover:bg-stone-50 transition-colors -mx-4 px-4">
                                              <div className="flex items-center">
                                                  <div className="w-8 h-8 rounded-full border border-stone-200 overflow-hidden mr-3">
                                                      {renderClientAvatar(client)}
                                                  </div>
                                                  <div>
                                                      <h4 className="font-bold text-sm text-stone-800">{client.name}</h4>
                                                      <span className="text-xs text-stone-500">{client.diagnosis}</span>
                                                  </div>
                                              </div>
                                              <div className="text-right">
                                                  <span className="text-[10px] font-bold bg-indigo-50 text-indigo-700 px-2 py-1 rounded-full uppercase tracking-wide">
                                                      Assigned
                                                  </span>
                                              </div>
                                          </div>
                                      );
                                  })
                              ) : (
                                  <p className="text-stone-400 text-sm italic py-4 text-center">No active assignments.</p>
                              )}
                          </div>
                      </div>
                  </div>

                  {/* Right Column: Timeline */}
                  <div className="space-y-6">
                      <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm">
                          <h3 className="font-bold text-stone-800 mb-4 flex items-center"><Activity size={18} className="mr-2 text-indigo-500"/> Recent Activity</h3>
                          <div className="space-y-6 relative pl-2">
                              {staffSessions.length > 0 ? (
                                  staffSessions.map((s, idx) => (
                                      <div key={s.id} className="relative pl-6 border-l-2 border-stone-100 last:border-0 pb-1">
                                          <div className="absolute -left-[5px] top-1 w-2.5 h-2.5 rounded-full bg-indigo-200 border-2 border-white ring-1 ring-indigo-50"></div>
                                          <p className="text-xs font-bold text-stone-400 uppercase mb-0.5">
                                              {new Date(s.startTime).toLocaleDateString()}
                                          </p>
                                          <h4 className="text-sm font-bold text-stone-800">Session with {s.clientName}</h4>
                                          <p className="text-xs text-stone-500 mt-1">{s.durationMinutes} mins • {s.status}</p>
                                      </div>
                                  ))
                              ) : (
                                  <p className="text-stone-400 text-xs italic">No recent activity found.</p>
                              )}
                          </div>
                      </div>
                  </div>
              </div>
          )}

          {activeTab === 'CREDENTIALS' && (
              <div className="space-y-6 animate-in fade-in slide-in-from-right-4">
                  <div className="grid grid-cols-2 gap-6">
                      <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm">
                          <h3 className="font-bold text-stone-800 mb-4 flex items-center"><Award size={18} className="mr-2"/> Professional IDs</h3>
                          <div className="space-y-4">
                              <div>
                                  <label className="block text-xs font-bold text-stone-500 uppercase mb-2">NPI Number</label>
                                  <input type="text" value={formData.npi || ''} onChange={e => handleChange('npi', e.target.value)} className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl outline-none font-mono" placeholder="10-digit NPI" />
                              </div>
                              <div>
                                  <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Taxonomy Code</label>
                                  <input type="text" value={formData.taxonomyCode || ''} onChange={e => handleChange('taxonomyCode', e.target.value)} className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl outline-none font-mono" />
                              </div>
                          </div>
                      </div>

                      <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm">
                          <h3 className="font-bold text-stone-800 mb-4">Add Credential</h3>
                          <div className="space-y-3">
                              <select value={newCredType} onChange={e => setNewCredType(e.target.value)} className="w-full p-2 bg-stone-50 border border-stone-200 rounded-lg text-sm font-bold">
                                  <option value="RBT">RBT</option>
                                  <option value="BCBA">BCBA</option>
                                  <option value="LBA">LBA</option>
                                  <option value="BLS">BLS/CPR</option>
                                  <option value="Safety Care">Safety Care</option>
                              </select>
                              <input type="text" placeholder="License #" value={newCredNumber} onChange={e => setNewCredNumber(e.target.value)} className="w-full p-2 bg-stone-50 border border-stone-200 rounded-lg text-sm" />
                              <input type="date" value={newCredExpiry} onChange={e => setNewCredExpiry(e.target.value)} className="w-full p-2 bg-stone-50 border border-stone-200 rounded-lg text-sm" />
                              <button onClick={addCredential} disabled={!newCredNumber || !newCredExpiry} className="w-full bg-indigo-600 text-white text-sm font-bold py-2 rounded-lg shadow-sm hover:bg-indigo-700 disabled:opacity-50">Add</button>
                          </div>
                      </div>
                  </div>

                  <div className="bg-white border border-stone-200 rounded-2xl p-6 shadow-sm">
                      <h4 className="text-sm font-bold text-stone-800 mb-4 flex items-center"><ShieldCheck size={16} className="mr-2 text-emerald-500" /> Active Credentials</h4>
                      {formData.credentials && formData.credentials.length > 0 ? (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              {formData.credentials.map(cred => {
                                  const isExpired = new Date(cred.expiryDate) < new Date();
                                  return (
                                      <div key={cred.id} className="flex justify-between items-center p-4 bg-stone-50 rounded-xl border border-stone-100">
                                          <div>
                                              <div className="flex items-center">
                                                  <span className="font-bold text-sm text-stone-800 mr-2">{cred.type}</span>
                                                  <span className="text-xs text-stone-500 font-mono">{cred.number}</span>
                                              </div>
                                              <div className={`text-xs font-bold mt-1 ${isExpired ? 'text-red-500' : 'text-emerald-600'}`}>
                                                  {isExpired ? 'EXPIRED' : 'Valid until'} {new Date(cred.expiryDate).toLocaleDateString()}
                                              </div>
                                          </div>
                                          <button onClick={() => removeCredential(cred.id)} className="text-stone-400 hover:text-red-500 p-2"><Trash2 size={16} /></button>
                                      </div>
                                  );
                              })}
                          </div>
                      ) : (
                          <p className="text-stone-400 text-sm italic text-center py-4">No credentials added.</p>
                      )}
                  </div>
              </div>
          )}

          {activeTab === 'OPERATIONS' && (
              <div className="space-y-6 animate-in fade-in slide-in-from-right-4">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      
                      {/* Left Column: Settings & Config */}
                      <div className="space-y-6">
                          {/* Capacity Card */}
                          <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm">
                              <h3 className="font-bold text-stone-800 mb-4 flex items-center"><Clock size={18} className="mr-2"/> Capacity</h3>
                              <div>
                                  <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Max Weekly Billable Hours</label>
                                  <div className="relative">
                                      <input 
                                          type="number" 
                                          value={formData.weeklyHours}
                                          onChange={e => handleChange('weeklyHours', Number(e.target.value))}
                                          className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm text-lg font-bold"
                                      />
                                      <span className="absolute right-4 top-4 text-stone-400 text-sm font-bold">HRS</span>
                                  </div>
                                  <p className="text-xs text-stone-400 mt-2">Used for scheduling alerts.</p>
                              </div>
                          </div>

                          {/* New: Office Units (Dropdown) - Filtered */}
                          <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm">
                              <h3 className="font-bold text-stone-800 mb-4 flex items-center"><Building2 size={18} className="mr-2"/> Office Units</h3>
                              <div className="flex flex-wrap gap-2 mb-3">
                                  {formData.officeUnits?.map((unitId, idx) => {
                                      const office = offices.find(o => o.id === unitId);
                                      return (
                                          <span key={idx} className="px-2 py-1 bg-indigo-50 text-indigo-700 text-xs font-bold rounded-lg border border-indigo-100 flex items-center">
                                              {office ? office.name : 'Unknown Office'}
                                              <button onClick={() => removeOfficeUnit(unitId)} className="ml-1 hover:text-red-500"><X size={12}/></button>
                                          </span>
                                      );
                                  })}
                              </div>
                              
                              <div className="flex gap-2">
                                  <select 
                                      value={selectedOfficeId}
                                      onChange={(e) => setSelectedOfficeId(e.target.value)}
                                      className="flex-1 p-2 bg-stone-50 border border-stone-200 rounded-lg text-xs outline-none focus:border-indigo-500"
                                  >
                                      <option value="">Select Office...</option>
                                      {availableOffices.map(o => (
                                          <option key={o.id} value={o.id}>{o.name}</option>
                                      ))}
                                  </select>
                                  <button 
                                      onClick={addOfficeUnit}
                                      className="p-2 bg-stone-900 text-white rounded-lg hover:bg-stone-700"
                                      disabled={!selectedOfficeId}
                                  >
                                      <Plus size={14} />
                                  </button>
                              </div>
                          </div>

                          {/* Clinical Competencies */}
                          <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm">
                              <h3 className="font-bold text-stone-800 mb-4 flex items-center"><Tag size={18} className="mr-2"/> Competencies</h3>
                              <div className="flex flex-wrap gap-2 mb-3">
                                  <span className="px-2 py-1 bg-indigo-50 text-indigo-700 text-xs font-bold rounded-lg border border-indigo-100">Early Intervention</span>
                                  <span className="px-2 py-1 bg-indigo-50 text-indigo-700 text-xs font-bold rounded-lg border border-indigo-100">Safety Care</span>
                              </div>
                              <input 
                                  type="text" 
                                  placeholder="Add Skill Tag..."
                                  className="w-full p-2 bg-stone-50 border border-stone-200 rounded-lg text-xs outline-none focus:border-indigo-500" 
                              />
                          </div>
                      </div>

                      {/* Right Column: Caseload Assignments */}
                      <div>
                          <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm h-full flex flex-col">
                              <div className="flex justify-between items-center mb-4">
                                  <h3 className="font-bold text-stone-800 flex items-center"><Briefcase size={18} className="mr-2"/> Client Assignments</h3>
                                  <p className="text-xs text-stone-500">
                                      <span className="text-amber-600 font-bold ml-1">Restricted to shared Office Units.</span>
                                  </p>
                              </div>
                              
                              {/* Search & Add Component */}
                              <div className="relative mb-6">
                                  <div className="flex items-center bg-stone-50 border border-stone-200 rounded-xl p-2 focus-within:ring-2 focus-within:ring-indigo-100 focus-within:border-indigo-300 transition-all">
                                      <Search size={16} className="text-stone-400 ml-2" />
                                      <input 
                                          type="text"
                                          className="bg-transparent border-none outline-none text-sm ml-2 w-full placeholder-stone-400"
                                          placeholder="Search eligible clients..."
                                          value={clientSearchTerm}
                                          onChange={(e) => setClientSearchTerm(e.target.value)}
                                      />
                                  </div>
                                  
                                  {clientSearchTerm && (
                                      <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-stone-200 rounded-xl shadow-lg z-20 max-h-48 overflow-y-auto">
                                          {unassignedClients.length > 0 ? (
                                              unassignedClients.map(client => (
                                                  <button
                                                      key={client.id}
                                                      onClick={() => addClientAssignment(client.id)}
                                                      className="w-full text-left p-3 hover:bg-indigo-50 flex items-center justify-between group transition-colors"
                                                  >
                                                      <div className="flex items-center">
                                                          <div className="w-6 h-6 rounded-full bg-stone-200 flex items-center justify-center text-xs font-bold text-stone-600 mr-2 border border-stone-300 overflow-hidden">
                                                              {renderClientAvatar(client)}
                                                          </div>
                                                          <span className="text-sm font-bold text-stone-700">{client.name}</span>
                                                      </div>
                                                      <span className="text-xs font-bold text-indigo-600 opacity-0 group-hover:opacity-100">+ Add</span>
                                                  </button>
                                              ))
                                          ) : (
                                              <div className="p-3 text-xs text-stone-400 text-center italic">
                                                  {formData.officeUnits?.length === 0 
                                                    ? "Assign Office Unit to staff first." 
                                                    : "No matching clients in shared offices."}
                                              </div>
                                          )}
                                      </div>
                                  )}
                              </div>

                              <div className="flex-1 overflow-y-auto pr-1">
                                  {formData.assignedClientIds && formData.assignedClientIds.length > 0 ? (
                                      <div className="flex flex-col space-y-2">
                                          {formData.assignedClientIds.map(clientId => {
                                              const client = clients.find(c => c.id === clientId) || { id: clientId, name: 'Unknown Client' } as Client;
                                              return (
                                                  <div 
                                                      key={clientId}
                                                      className="p-2 rounded-lg border border-stone-100 bg-white flex items-center justify-between hover:border-red-200 hover:bg-stone-50 transition-all group"
                                                  >
                                                      <div className="flex items-center">
                                                          <div className="w-8 h-8 rounded-full border border-stone-200 overflow-hidden mr-3">
                                                              {renderClientAvatar(client)}
                                                          </div>
                                                          <span className="font-bold text-sm text-stone-700">{client.name}</span>
                                                      </div>
                                                      <button 
                                                          onClick={() => removeClientAssignment(clientId)}
                                                          className="text-stone-300 hover:text-red-500 hover:bg-red-50 p-1.5 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                                                          title="Remove Assignment"
                                                      >
                                                          <X size={16} />
                                                      </button>
                                                  </div>
                                              );
                                          })}
                                      </div>
                                  ) : (
                                      <div className="h-40 flex flex-col items-center justify-center text-stone-400 border-2 border-dashed border-stone-200 rounded-xl bg-stone-50/50">
                                          <Briefcase size={24} className="mb-2 opacity-50"/>
                                          <p className="text-sm font-bold">No clients assigned</p>
                                          <p className="text-xs">Search above to add assignments</p>
                                      </div>
                                  )}
                              </div>
                          </div>
                      </div>
                  </div>
              </div>
          )}

          {activeTab === 'KPIs' && (
              <div className="space-y-6 animate-in fade-in slide-in-from-right-4">
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                      {/* KPI Metric Cards */}
                      <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-sm">
                          <span className="text-xs font-bold text-stone-400 uppercase">Fatigue Score</span>
                          <div className={`text-3xl font-bold mt-1 ${staff.burnoutScore > 70 ? 'text-red-500' : 'text-emerald-500'}`}>
                              {staff.burnoutScore}
                          </div>
                      </div>
                      <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-sm">
                          <span className="text-xs font-bold text-stone-400 uppercase">Cancel Rate</span>
                          <div className={`text-3xl font-bold mt-1 ${staff.cancellationRate > 5 ? 'text-amber-500' : 'text-stone-800'}`}>
                              {staff.cancellationRate}%
                          </div>
                      </div>
                      <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-sm">
                          <span className="text-xs font-bold text-stone-400 uppercase">Avg Drive Time</span>
                          <div className="text-3xl font-bold mt-1 text-indigo-600">
                              18m
                          </div>
                      </div>
                      <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-sm">
                          <span className="text-xs font-bold text-stone-400 uppercase">Session Completion</span>
                          <div className="text-3xl font-bold mt-1 text-stone-800">
                              94%
                          </div>
                      </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm">
                          <h3 className="font-bold text-stone-800 mb-4 flex items-center"><BarChart2 size={18} className="mr-2 text-indigo-500"/> Weekly Utilization</h3>
                          <div className="h-64">
                              <ResponsiveContainer width="100%" height="100%">
                                  <BarChart data={utilizationData} margin={{top: 10, right: 10, left: -20, bottom: 0}}>
                                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                      <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#9ca3af'}} />
                                      <YAxis axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#9ca3af'}} />
                                      <Tooltip cursor={{fill: 'transparent'}} contentStyle={{borderRadius: '8px'}} />
                                      <Bar dataKey="billable" name="Billable Hours" fill="#6366f1" stackId="a" radius={[0,0,4,4]} />
                                      <Bar dataKey="admin" name="Admin Hours" fill="#cbd5e1" stackId="a" radius={[4,4,0,0]} />
                                  </BarChart>
                              </ResponsiveContainer>
                          </div>
                      </div>

                      <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm flex flex-col">
                          <h3 className="font-bold text-stone-800 mb-4 flex items-center"><TrendingUp size={18} className="mr-2 text-emerald-500"/> Performance Goals</h3>
                          <div className="flex-1 space-y-4">
                              <div className="flex items-center justify-between p-3 bg-stone-50 rounded-xl border border-stone-100">
                                  <div className="flex items-center">
                                      <CheckSquare size={18} className="text-stone-400 mr-3" />
                                      <span className="text-sm font-bold text-stone-700">Submit Notes within 24h</span>
                                  </div>
                                  <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded">On Track</span>
                              </div>
                              <div className="flex items-center justify-between p-3 bg-stone-50 rounded-xl border border-stone-100">
                                  <div className="flex items-center">
                                      <CheckSquare size={18} className="text-stone-400 mr-3" />
                                      <span className="text-sm font-bold text-stone-700">Maintain 95% EVV Compliance</span>
                                  </div>
                                  <span className="text-xs font-bold text-amber-600 bg-amber-50 px-2 py-1 rounded">At Risk (92%)</span>
                              </div>
                              <div className="flex items-center justify-between p-3 bg-stone-50 rounded-xl border border-stone-100">
                                  <div className="flex items-center">
                                      <CheckSquare size={18} className="text-stone-400 mr-3" />
                                      <span className="text-sm font-bold text-stone-700">Complete RBT Competency Assessment</span>
                                  </div>
                                  <span className="text-xs font-bold text-stone-500 bg-stone-200 px-2 py-1 rounded">Due 12/31</span>
                              </div>
                          </div>
                      </div>
                  </div>
              </div>
          )}

      </div>

      <EditStaffModal 
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        staff={formData}
        onSave={(updated) => { setFormData(updated); onUpdateStaff(updated); }}
      />
    </div>
  );
};

export default StaffProfile;
