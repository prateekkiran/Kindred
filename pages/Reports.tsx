
import React, { useState } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend } from 'recharts';
import { MOCK_STAFF, MOCK_STALLED_TARGETS, MOCK_OUTCOME_TRENDS } from '../mockData';
import { BrainCircuit, AlertTriangle, TrendingUp, Users, HeartPulse } from 'lucide-react';

const Reports: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'outcomes' | 'staff'>('outcomes');

  // Staff Burnout Classification
  const highRiskStaff = MOCK_STAFF.filter(s => s.burnoutScore > 70).length;
  const mediumRiskStaff = MOCK_STAFF.filter(s => s.burnoutScore > 40 && s.burnoutScore <= 70).length;
  const lowRiskStaff = MOCK_STAFF.filter(s => s.burnoutScore <= 40).length;

  const burnoutData = [
    { name: 'Low Risk', count: lowRiskStaff, fill: '#10B981' },
    { name: 'Medium Risk', count: mediumRiskStaff, fill: '#F59E0B' },
    { name: 'High Risk', count: highRiskStaff, fill: '#EF4444' },
  ];

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-stone-900">Intelligence & Reports</h1>
          <p className="text-stone-500 mt-2">Strategic insights for clinical outcomes and operational health.</p>
        </div>
        
        <div className="flex bg-stone-100 p-1 rounded-xl">
           <button
             onClick={() => setActiveTab('outcomes')}
             className={`px-4 py-2 rounded-lg text-sm font-bold transition-all flex items-center ${
               activeTab === 'outcomes' ? 'bg-white text-indigo-600 shadow-sm' : 'text-stone-500 hover:text-stone-700'
             }`}
           >
             <BrainCircuit size={16} className="mr-2" />
             Clinical Intelligence
           </button>
           <button
             onClick={() => setActiveTab('staff')}
             className={`px-4 py-2 rounded-lg text-sm font-bold transition-all flex items-center ${
               activeTab === 'staff' ? 'bg-white text-indigo-600 shadow-sm' : 'text-stone-500 hover:text-stone-700'
             }`}
           >
             <HeartPulse size={16} className="mr-2" />
             Staff Health
           </button>
        </div>
      </header>

      {activeTab === 'outcomes' && (
        <div className="animate-in fade-in slide-in-from-bottom-2 duration-300 space-y-6">
          
          {/* Main Trend Chart */}
          <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm">
             <div className="flex justify-between items-center mb-6">
                <div>
                  <h3 className="text-lg font-bold text-stone-800">Target Mastery Velocity</h3>
                  <p className="text-sm text-stone-500">Skills acquired vs. Skills in-progress across all clients.</p>
                </div>
                <div className="flex items-center space-x-2 bg-emerald-50 text-emerald-700 px-3 py-1 rounded-lg text-sm font-bold">
                   <TrendingUp size={16} />
                   <span>+12% this month</span>
                </div>
             </div>
             <div className="h-72">
               <ResponsiveContainer width="100%" height="100%">
                 <AreaChart data={MOCK_OUTCOME_TRENDS} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                   <defs>
                     <linearGradient id="colorMastered" x1="0" y1="0" x2="0" y2="1">
                       <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.1}/>
                       <stop offset="95%" stopColor="#4F46E5" stopOpacity={0}/>
                     </linearGradient>
                   </defs>
                   <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fill: '#9CA3AF', fontSize: 12}} dy={10} />
                   <YAxis axisLine={false} tickLine={false} tick={{fill: '#9CA3AF', fontSize: 12}} />
                   <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#f0f0f0" />
                   <Tooltip contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'}} />
                   <Area type="monotone" dataKey="masteredCount" name="Mastered Skills" stroke="#4F46E5" fillOpacity={1} fill="url(#colorMastered)" strokeWidth={3} />
                   <Area type="monotone" dataKey="inProgressCount" name="In Progress" stroke="#9CA3AF" fill="transparent" strokeDasharray="5 5" strokeWidth={2} />
                   <Legend verticalAlign="top" height={36}/>
                 </AreaChart>
               </ResponsiveContainer>
             </div>
          </div>

          {/* AI Stalled Targets Detection */}
          <div>
            <h3 className="text-lg font-bold text-stone-800 mb-4 flex items-center">
               <AlertTriangle size={20} className="text-amber-500 mr-2" />
               Stalled Targets (AI Detected)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {MOCK_STALLED_TARGETS.map(target => (
                 <div key={target.id} className="bg-white p-5 rounded-xl border-l-4 border-l-amber-500 border-y border-r border-stone-200 shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex justify-between items-start mb-2">
                       <div>
                          <h4 className="font-bold text-stone-800">{target.clientName}</h4>
                          <p className="text-sm text-stone-600 font-medium">{target.targetName}</p>
                       </div>
                       <span className="bg-amber-100 text-amber-800 text-xs font-bold px-2 py-1 rounded">
                          STUCK {target.daysStuck} DAYS
                       </span>
                    </div>
                    <div className="mt-4 bg-indigo-50 p-3 rounded-lg">
                       <p className="text-xs text-indigo-800 font-bold mb-1 flex items-center">
                          <BrainCircuit size={12} className="mr-1" /> AI Recommendation
                       </p>
                       <p className="text-xs text-indigo-700 leading-relaxed">
                          "{target.aiRecommendation}"
                       </p>
                    </div>
                    <div className="mt-3 flex justify-end">
                       <button className="text-stone-500 text-xs font-bold hover:text-stone-800 underline">View Clinical Data</button>
                    </div>
                 </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'staff' && (
        <div className="animate-in fade-in slide-in-from-bottom-2 duration-300 grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Burnout Overview */}
          <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm lg:col-span-2">
             <h3 className="text-lg font-bold text-stone-800 mb-6">Staff Fatigue Risk Distribution</h3>
             <div className="h-64">
               <ResponsiveContainer width="100%" height="100%">
                 <BarChart data={burnoutData} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                    <XAxis type="number" hide />
                    <YAxis dataKey="name" type="category" width={100} axisLine={false} tickLine={false} tick={{fill: '#4B5563', fontSize: 12, fontWeight: 600}} />
                    <Tooltip cursor={{fill: 'transparent'}} contentStyle={{borderRadius: '8px'}} />
                    <Bar dataKey="count" radius={[0, 4, 4, 0]} barSize={32} label={{ position: 'right', fill: '#6B7280', fontSize: 12 }} />
                 </BarChart>
               </ResponsiveContainer>
             </div>
          </div>

          {/* At Risk List */}
          <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm">
             <div className="flex items-center mb-4">
                <div className="p-2 bg-red-100 rounded-lg text-red-600 mr-3">
                   <HeartPulse size={20} />
                </div>
                <div>
                   <h3 className="font-bold text-stone-800">High Risk Staff</h3>
                   <p className="text-xs text-stone-500">{highRiskStaff} requiring attention</p>
                </div>
             </div>
             
             <div className="space-y-4">
                {MOCK_STAFF.filter(s => s.burnoutScore > 50).map(staff => (
                   <div key={staff.id} className="border-b border-stone-100 pb-3 last:border-0 last:pb-0">
                      <div className="flex justify-between items-center mb-1">
                         <span className="font-bold text-sm text-stone-700">{staff.name}</span>
                         <span className={`text-xs font-bold px-1.5 py-0.5 rounded ${staff.burnoutScore > 70 ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>
                            Risk: {staff.burnoutScore}
                         </span>
                      </div>
                      <div className="flex justify-between text-xs text-stone-500">
                         <span>{staff.weeklyHours} hrs/wk</span>
                         <span>{staff.cancellationRate}% cancel rate</span>
                      </div>
                      <div className="w-full bg-stone-100 h-1.5 rounded-full mt-2">
                         <div 
                           className={`h-full rounded-full ${staff.burnoutScore > 70 ? 'bg-red-500' : 'bg-amber-500'}`}
                           style={{ width: `${staff.burnoutScore}%` }} 
                         />
                      </div>
                   </div>
                ))}
             </div>
             
             <button className="w-full mt-6 py-2 border border-stone-200 rounded-lg text-sm font-bold text-stone-600 hover:bg-stone-50 transition-colors">
                View Schedule Impact
             </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Reports;
