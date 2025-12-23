
import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { DollarSign, Activity, Users, AlertCircle, Play, Calendar, ChevronRight, CheckSquare, Clock, MapPin, Navigation, BookOpen } from 'lucide-react';
import { Session, Claim, SessionStatus, Task } from '../types';

interface DashboardProps {
  sessions: Session[];
  claims: Claim[];
  tasks: Task[]; // New Prop
  onStartSession: (sessionId: string) => void;
  onTaskClick?: (task: Task) => void;
}

const data = [
  { name: 'Mon', revenue: 4000, utilization: 85 },
  { name: 'Tue', revenue: 3000, utilization: 78 },
  { name: 'Wed', revenue: 2000, utilization: 92 },
  { name: 'Thu', revenue: 2780, utilization: 81 },
  { name: 'Fri', revenue: 1890, utilization: 75 },
];

const StatCard: React.FC<{ title: string; value: string; trend: string; icon: any; color: string; tooltip: string }> = ({ title, value, trend, icon: Icon, color, tooltip }) => (
  <div className="bg-white p-6 rounded-2xl border border-stone-100 shadow-sm group hover:border-indigo-100 transition-colors" title={tooltip}>
    <div className="flex justify-between items-start">
      <div>
        <p className="text-stone-500 text-sm font-medium mb-1 flex items-center">
            {title}
        </p>
        <h3 className="text-2xl font-bold text-stone-900">{value}</h3>
      </div>
      <div className={`p-3 rounded-xl ${color} shadow-sm group-hover:scale-110 transition-transform`}>
        <Icon size={20} className="text-white" />
      </div>
    </div>
    <div className="mt-4 flex items-center">
      <span className="text-emerald-600 text-xs font-bold bg-emerald-50 px-2 py-1 rounded-full">{trend}</span>
      <span className="text-stone-400 text-xs ml-2">vs last week</span>
    </div>
  </div>
);

const Dashboard: React.FC<DashboardProps> = ({ sessions, claims, tasks, onStartSession, onTaskClick }) => {
  // Filter for today's scheduled sessions
  const upcomingSessions = sessions
    .filter(s => s.status === SessionStatus.SCHEDULED || s.status === SessionStatus.IN_PROGRESS)
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
    .slice(0, 3);

  const nextSession = upcomingSessions[0];
  const totalRevenue = claims.reduce((acc, c) => acc + c.amount, 0);

  return (
    <div className="p-6 w-full max-w-full space-y-8 animate-in fade-in duration-500">
      <header className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold text-stone-900">Practice Overview</h1>
          <p className="text-stone-500 mt-2">Welcome back, Dr. Smith. You have {upcomingSessions.length} sessions pending today.</p>
        </div>
        <div className="text-right">
           <p className="text-sm font-bold text-stone-400 uppercase tracking-wide">System Status</p>
           <div className="flex items-center space-x-2 text-emerald-600 text-sm font-bold mt-1" title="All systems are fully operational">
              <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
              <span>All Systems Operational</span>
           </div>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Weekly Revenue" value={`$${totalRevenue.toLocaleString()}`} trend="+12%" icon={DollarSign} color="bg-indigo-600" tooltip="Total billed amount for the current week" />
        <StatCard title="Billable Utilization" value="84%" trend="+2.4%" icon={Activity} color="bg-emerald-500" tooltip="Percentage of staff hours that are billable" />
        <StatCard title="Active Clients" value="42" trend="+3" icon={Users} color="bg-blue-500" tooltip="Clients with at least one session this month" />
        <StatCard title="Billing Alerts" value="5" trend="-2" icon={AlertCircle} color="bg-amber-500" tooltip="Claims requiring immediate attention" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        
        {/* Left Col: Charts */}
        <div className="xl:col-span-2 space-y-8">
            <div className="bg-white p-6 rounded-2xl border border-stone-100 shadow-sm">
                <div className="flex justify-between items-center mb-6">
                    <h3 className="text-lg font-bold text-stone-800">Revenue Trend</h3>
                    <div className="flex items-center space-x-2 text-xs font-bold text-stone-500 bg-stone-50 px-3 py-1 rounded-lg">
                        <span className="w-2 h-2 rounded-full bg-indigo-600"></span>
                        <span>Billable Production</span>
                    </div>
                </div>
                <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#9CA3AF', fontSize: 12}} dy={10} />
                        <YAxis axisLine={false} tickLine={false} tick={{fill: '#9CA3AF', fontSize: 12}} />
                        <Tooltip cursor={{fill: '#F9FAFB'}} contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'}} />
                        <Bar dataKey="revenue" fill="#4F46E5" radius={[4, 4, 0, 0]} barSize={40} />
                    </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>
            
            {/* Task List */}
            <div className="bg-white p-6 rounded-2xl border border-stone-100 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-bold text-stone-800 flex items-center">
                        <CheckSquare size={20} className="mr-2 text-indigo-500" /> My Priority Tasks
                    </h3>
                    <span className="text-xs text-stone-400 bg-stone-50 px-2 py-1 rounded font-bold">{tasks.length} pending</span>
                </div>
                <div className="space-y-3">
                    {tasks.length === 0 ? (
                        <div className="text-center py-6 text-stone-400 text-sm">
                            No pending tasks. Great job!
                        </div>
                    ) : (
                        tasks.map(task => (
                            <div 
                                key={task.id} 
                                onClick={() => onTaskClick && onTaskClick(task)}
                                className="flex items-center justify-between p-3 bg-stone-50 rounded-xl hover:bg-stone-100 transition-colors group cursor-pointer border border-transparent hover:border-indigo-100"
                                title="Click to view details"
                            >
                                <div className="flex items-center space-x-3">
                                    <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${task.priority === 'HIGH' ? 'border-red-400' : 'border-stone-300'}`}></div>
                                    <div>
                                        <p className="font-bold text-stone-700 text-sm group-hover:text-indigo-700">{task.title}</p>
                                        <p className="text-xs text-stone-400 flex items-center mt-0.5">
                                            <Clock size={10} className="mr-1" /> Due {new Date(task.dueDate).toLocaleDateString()}
                                        </p>
                                    </div>
                                </div>
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                                    task.priority === 'HIGH' ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-600'
                                }`}>
                                    {task.priority}
                                </span>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>

        {/* Right Col: Smart "Up Next" Widget */}
        <div className="space-y-6">
            {nextSession ? (
                <div className="bg-white rounded-2xl border border-stone-200 shadow-md overflow-hidden flex flex-col group h-fit">
                    {/* Mock Map Header */}
                    <div className="h-32 bg-stone-200 relative overflow-hidden">
                        <div className="absolute inset-0 opacity-40" style={{backgroundImage: 'radial-gradient(#6366f1 1px, transparent 1px)', backgroundSize: '16px 16px'}}></div>
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
                            <MapPin size={24} className="text-indigo-600 drop-shadow-md animate-bounce" fill="currentColor"/>
                        </div>
                        <div className="absolute bottom-3 left-3 bg-white/90 backdrop-blur px-2 py-1 rounded-lg shadow-sm text-xs font-bold text-stone-600 flex items-center" title="Estimated travel time based on current traffic">
                            <Navigation size={12} className="mr-1 text-indigo-500" />
                            {nextSession.travelMinutes} min drive
                        </div>
                    </div>

                    <div className="p-5">
                        <div className="flex justify-between items-start mb-1">
                            <div>
                                <span className="text-xs font-bold text-stone-400 uppercase tracking-wide">Up Next</span>
                                <h3 className="text-xl font-bold text-stone-900">{nextSession.clientName}</h3>
                            </div>
                            <div className="bg-stone-100 p-2 rounded-lg" title="Scheduled Start Time">
                                <Clock size={20} className="text-stone-500" />
                            </div>
                        </div>
                        
                        <div className="flex items-center text-sm text-stone-600 mb-4">
                            <span>{new Date(nextSession.startTime).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</span>
                            <span className="mx-2">•</span>
                            <span>{nextSession.durationMinutes} min</span>
                        </div>

                        <div className="space-y-2 mb-6">
                            <div className="flex items-center text-xs text-stone-500 bg-stone-50 p-2 rounded-lg" title="Number of acquisition programs planned">
                                <BookOpen size={14} className="mr-2 text-indigo-500" />
                                <span>3 Acquisition Targets</span>
                            </div>
                            <div className="flex items-center text-xs text-stone-500 bg-stone-50 p-2 rounded-lg" title="Active Behavior Intervention Plan">
                                <AlertCircle size={14} className="mr-2 text-amber-500" />
                                <span>BIP: Tantrum Protocol Active</span>
                            </div>
                        </div>

                        <div className="flex space-x-2">
                            <button 
                                onClick={() => onStartSession(nextSession.id)}
                                className="flex-1 bg-stone-900 text-white py-3 rounded-xl text-sm font-bold hover:bg-stone-800 transition-colors flex items-center justify-center shadow-lg"
                                title="Launch Clinical Data Collection"
                            >
                                <Play size={16} className="mr-2" /> Start Session
                            </button>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="bg-white rounded-2xl border border-stone-200 shadow-sm p-8 text-center">
                    <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center mx-auto mb-4 text-emerald-500">
                        <CheckSquare size={32} />
                    </div>
                    <h3 className="font-bold text-stone-800 text-lg">All Caught Up!</h3>
                    <p className="text-stone-500 text-sm mt-1">No sessions scheduled for the remainder of the day.</p>
                </div>
            )}

            {/* Quick List for subsequent sessions */}
            {upcomingSessions.length > 1 && (
                <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
                    <div className="p-4 border-b border-stone-100 bg-stone-50/50">
                        <h4 className="font-bold text-xs text-stone-500 uppercase tracking-wide">Later Today</h4>
                    </div>
                    <div className="divide-y divide-stone-100">
                        {upcomingSessions.slice(1).map(session => (
                            <div key={session.id} className="p-4 flex justify-between items-center hover:bg-stone-50 transition-colors cursor-pointer" onClick={() => onStartSession(session.id)} title="Start this session">
                                <div>
                                    <p className="font-bold text-sm text-stone-800">{session.clientName}</p>
                                    <p className="text-xs text-stone-500 flex items-center mt-0.5">
                                        <Clock size={10} className="mr-1" />
                                        {new Date(session.startTime).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}
                                    </p>
                                </div>
                                <button className="text-stone-300 hover:text-indigo-600 transition-colors">
                                    <Play size={16} fill="currentColor" />
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>

      </div>
    </div>
  );
};

export default Dashboard;
