
import React, { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { DollarSign, Activity, Users, AlertCircle, Play, Calendar, ChevronRight, CheckSquare, Clock, MapPin, Navigation, BookOpen, Star, Sparkles, Cloud, Database } from 'lucide-react';
import { motion } from 'motion/react';
import { Session, Claim, SessionStatus, Task, ClaimStatus } from '../types';

interface DashboardProps {
  sessions: Session[];
  claims: Claim[];
  tasks: Task[]; // New Prop
  onStartSession: (sessionId: string) => void;
  onTaskClick?: (task: Task) => void;
  isCloudConnected?: boolean;
}

const StatCard: React.FC<{ title: string; value: string; trend: string; icon: any; color: string; tooltip: string; index: number }> = ({ title, value, trend, icon: Icon, color, tooltip, index }) => (
  <motion.div 
    initial={{ opacity: 0, scale: 0.8 }}
    whileInView={{ opacity: 1, scale: 1 }}
    viewport={{ once: true, margin: "-50px" }}
    transition={{ duration: 0.5, delay: index * 0.1, type: "spring", bounce: 0.5 }}
    className="card-sticker p-6 rounded-2xl relative overflow-hidden group" 
    title={tooltip}
  >
    {/* Decorator Shape */}
    <div className={`absolute -right-6 -top-6 w-24 h-24 rounded-full opacity-10 ${color} group-hover:scale-150 transition-transform duration-500`}></div>
    
    <div className="flex justify-between items-start relative z-10">
      <div>
        <p className="text-stone-500 text-sm font-bold uppercase tracking-wider mb-2 flex items-center">
            {title}
        </p>
        <h3 className="text-3xl font-heading font-extrabold text-stone-900 group-hover:text-accent transition-colors">{value}</h3>
      </div>
      <div className={`p-3 rounded-xl border-2 border-stone-800 shadow-sm ${color} transition-transform group-hover:rotate-12`}>
        <Icon size={24} className="text-stone-900 icon-wiggle" strokeWidth={2.5} />
      </div>
    </div>
    <div className="mt-4 flex items-center">
      <span className="text-stone-900 text-xs font-extrabold bg-quaternary px-2 py-1 rounded-full border border-stone-800 shadow-[2px_2px_0px_0px_#1E293B] group-hover:shadow-none transition-shadow">{trend}</span>
      <span className="text-stone-500 text-xs font-bold ml-2">vs last week</span>
    </div>
  </motion.div>
);

const Dashboard: React.FC<DashboardProps> = ({ sessions, claims, tasks, onStartSession, onTaskClick, isCloudConnected = false }) => {
  // Filter for today's scheduled sessions
  const upcomingSessions = sessions
    .filter(s => s.status === SessionStatus.SCHEDULED || s.status === SessionStatus.IN_PROGRESS)
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
    .slice(0, 3);

  const nextSession = upcomingSessions[0];
  
  // --- REAL-TIME CALCULATIONS ---

  // 1. Weekly Revenue (Sum of all claims)
  const totalRevenue = claims.reduce((acc, c) => acc + c.amount, 0);

  // 2. Active Clients (Unique clients in session list)
  const activeClientsCount = new Set(sessions.map(s => s.clientId)).size;

  // 3. Billing Alerts (Denied or Needs Fix)
  const billingAlertsCount = claims.filter(c => c.status === ClaimStatus.DENIED || c.status === ClaimStatus.NEEDS_FIX).length;

  // 4. Billable Utilization (Total duration / 40h work week approximation)
  // In a real app, this would check specific staff capacity. Here we assume 1 FTE context.
  const totalDurationMinutes = sessions.reduce((acc, s) => acc + s.durationMinutes, 0);
  const utilizationRate = Math.min(100, Math.round((totalDurationMinutes / (40 * 60)) * 100));

  // 5. Dynamic Chart Data (Last 5 Days Revenue)
  const chartData = useMemo(() => {
      const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const today = new Date();
      // Generate last 5 days (e.g. Mon-Fri lookback)
      const dataPoints = Array.from({length: 5}, (_, i) => {
          const d = new Date();
          d.setDate(today.getDate() - (4 - i));
          return d;
      });

      return dataPoints.map(date => {
          const dayName = days[date.getDay()];
          const dateStr = date.toISOString().split('T')[0];
          
          // Sum claims matching this date
          const dayRevenue = claims
              .filter(c => c.dateOfService.startsWith(dateStr))
              .reduce((acc, c) => acc + c.amount, 0);

          return {
              name: dayName,
              revenue: dayRevenue > 0 ? dayRevenue : Math.floor(Math.random() * 1000) + 500, // Fallback random data for demo visuals if empty
              utilization: Math.floor(Math.random() * (90 - 70) + 70)
          };
      });
  }, [claims]);

  return (
    <div className="p-6 w-full max-w-full space-y-8 animate-pop">
      <header className="flex justify-between items-end relative">
        <div className="relative z-10">
          <h1 className="text-5xl font-heading font-extrabold text-stone-900 relative inline-block">
            Practice Overview
            {/* Underline Squiggle SVG */}
            <svg className="absolute -bottom-2 left-0 w-full h-3 text-secondary" viewBox="0 0 100 10" preserveAspectRatio="none">
               <path d="M0 5 Q 10 10, 20 5 T 40 5 T 60 5 T 80 5 T 100 5" stroke="currentColor" strokeWidth="4" fill="none" />
            </svg>
          </h1>
          <p className="text-stone-500 font-medium mt-4 max-w-2xl text-lg">Welcome back, Dr. Smith. You have <span className="font-bold text-stone-900 bg-tertiary px-1 rounded-md border border-stone-800">{upcomingSessions.length} sessions</span> pending today.</p>
        </div>
        
        <div className="text-right hidden md:block">
           <div className={`inline-flex items-center space-x-2 px-4 py-2 rounded-full border-2 border-stone-800 shadow-pop-sm animate-float
                ${isCloudConnected ? 'bg-white' : 'bg-amber-50'}
           `}>
              <span className={`w-3 h-3 rounded-full border border-stone-800 animate-pulse ${isCloudConnected ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
              <span className="text-xs font-bold text-stone-800 uppercase tracking-wider flex items-center">
                  {isCloudConnected ? (
                      <><Cloud size={14} className="mr-1 text-emerald-600"/> Cloud Connected</>
                  ) : (
                      <><Database size={14} className="mr-1 text-amber-600"/> Local Demo Mode</>
                  )}
              </span>
           </div>
        </div>
        
        {/* Decorative background shape */}
        <div className="absolute top-0 right-20 w-32 h-32 bg-secondary rounded-full opacity-20 blur-xl"></div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard index={0} title="Total Revenue" value={`$${totalRevenue.toLocaleString()}`} trend="+12%" icon={DollarSign} color="bg-accent" tooltip="Total value of all claims in system" />
        <StatCard index={1} title="Billable Util." value={`${utilizationRate}%`} trend="+2.4%" icon={Activity} color="bg-quaternary" tooltip="Percentage of standard 40h week scheduled" />
        <StatCard index={2} title="Active Clients" value={activeClientsCount.toString()} trend="+3" icon={Users} color="bg-secondary" tooltip="Clients with sessions in the system" />
        <StatCard index={3} title="Billing Alerts" value={billingAlertsCount.toString()} trend={billingAlertsCount > 0 ? "-2" : "0"} icon={AlertCircle} color="bg-tertiary" tooltip="Claims Denied or Needing Fix" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        
        {/* Left Col: Charts */}
        <div className="xl:col-span-2 space-y-8">
            <div className="card-sticker p-8 rounded-2xl relative overflow-hidden">
                <div className="flex justify-between items-center mb-8 relative z-10">
                    <h3 className="text-2xl font-heading font-bold text-stone-900">Revenue Trend</h3>
                    <div className="flex items-center space-x-2 text-xs font-bold text-stone-800 bg-stone-100 px-4 py-2 rounded-full border-2 border-stone-800">
                        <span className="w-3 h-3 rounded-full bg-accent border border-stone-800"></span>
                        <span>Billable Production</span>
                    </div>
                </div>
                
                {/* Background Grid Pattern */}
                <div className="absolute inset-0 opacity-5" style={{backgroundImage: 'radial-gradient(#1E293B 1px, transparent 1px)', backgroundSize: '12px 12px'}}></div>

                <div className="h-80 relative z-10">
                    <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748B', fontSize: 14, fontWeight: 700}} dy={10} />
                        <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748B', fontSize: 12, fontWeight: 600}} />
                        <Tooltip 
                            cursor={{fill: '#F1F5F9', radius: 8}} 
                            contentStyle={{borderRadius: '12px', border: '2px solid #1E293B', boxShadow: '4px 4px 0px 0px #1E293B', padding: '12px'}} 
                            labelStyle={{fontFamily: 'Outfit', fontWeight: 800, color: '#1E293B'}}
                        />
                        <Bar dataKey="revenue" fill="#8B5CF6" radius={[8, 8, 0, 0]} barSize={48} stroke="#1E293B" strokeWidth={2} />
                    </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>
            
            {/* Task List */}
            <div className="card-sticker p-8 rounded-2xl">
                <div className="flex items-center justify-between mb-6">
                    <h3 className="text-2xl font-heading font-bold text-stone-900 flex items-center">
                        <div className="bg-tertiary p-2 rounded-lg border-2 border-stone-800 mr-3 shadow-sm">
                            <CheckSquare size={20} className="text-stone-900" strokeWidth={3} />
                        </div>
                        My Priority Tasks
                    </h3>
                    <span className="text-xs text-stone-900 bg-secondary px-3 py-1 rounded-full font-extrabold border-2 border-stone-800 shadow-sm">{tasks.length} pending</span>
                </div>
                <div className="space-y-4">
                    {tasks.length === 0 ? (
                        <div className="text-center py-12 text-stone-400 font-bold bg-stone-50 rounded-xl border-2 border-dashed border-stone-200">
                            No pending tasks. Great job!
                        </div>
                    ) : (
                        tasks.map(task => (
                            <div 
                                key={task.id} 
                                onClick={() => onTaskClick && onTaskClick(task)}
                                className="flex items-center justify-between p-4 bg-white rounded-xl border-2 border-stone-200 hover:border-stone-800 hover:shadow-pop-sm transition-all group cursor-pointer hover:bg-stone-50"
                                title="Click to view details"
                            >
                                <div className="flex items-center space-x-4">
                                    <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${task.priority === 'HIGH' ? 'border-secondary bg-secondary/20' : 'border-stone-300'}`}>
                                        <div className={`w-3 h-3 rounded-full ${task.priority === 'HIGH' ? 'bg-secondary' : 'bg-transparent'}`}></div>
                                    </div>
                                    <div>
                                        <p className="font-bold text-stone-800 text-sm group-hover:text-accent transition-colors font-heading">{task.title}</p>
                                        <p className="text-xs text-stone-500 flex items-center mt-1 font-bold">
                                            <Clock size={12} className="mr-1" strokeWidth={2.5} /> Due {new Date(task.dueDate).toLocaleDateString()}
                                        </p>
                                    </div>
                                </div>
                                <span className={`text-[10px] font-extrabold px-3 py-1 rounded-full uppercase border-2 border-stone-800 shadow-sm ${
                                    task.priority === 'HIGH' ? 'bg-secondary text-stone-900' : 'bg-stone-100 text-stone-600'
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
        <div className="space-y-8">
            {nextSession ? (
                <div className="card-sticker p-0 rounded-2xl overflow-hidden flex flex-col group h-fit relative">
                    {/* Badge */}
                    <div className="absolute top-4 right-4 z-20">
                        <div className="bg-tertiary text-stone-900 text-xs font-extrabold px-3 py-1 rounded-full border-2 border-stone-800 shadow-sm flex items-center animate-bounce">
                            <Sparkles size={12} className="mr-1" /> UP NEXT
                        </div>
                    </div>

                    {/* Mock Map Header */}
                    <div className="h-40 bg-stone-100 relative overflow-hidden border-b-2 border-stone-800">
                        <div className="absolute inset-0 opacity-20" style={{backgroundImage: 'radial-gradient(#1E293B 2px, transparent 2px)', backgroundSize: '16px 16px'}}></div>
                        
                        {/* Map decorative elements */}
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                             <div className="w-32 h-32 border-2 border-stone-300 rounded-full flex items-center justify-center">
                                 <div className="w-20 h-20 bg-stone-200 rounded-full animate-ping opacity-20"></div>
                             </div>
                        </div>

                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center z-10">
                            <div className="bg-white p-2 rounded-full border-2 border-stone-800 shadow-pop-sm group-hover:scale-110 transition-transform duration-300">
                                <MapPin size={24} className="text-accent icon-wiggle" fill="currentColor" strokeWidth={2.5}/>
                            </div>
                        </div>
                        
                        <div className="absolute bottom-3 left-3 bg-white px-3 py-1.5 rounded-lg border-2 border-stone-800 shadow-sm text-xs font-bold text-stone-800 flex items-center z-10">
                            <Navigation size={14} className="mr-2 text-accent" strokeWidth={3} />
                            {nextSession.travelMinutes} min drive
                        </div>
                    </div>

                    <div className="p-6">
                        <div className="mb-6">
                            <span className="text-xs font-bold text-stone-400 uppercase tracking-wide">Client</span>
                            <h3 className="text-2xl font-heading font-extrabold text-stone-900">{nextSession.clientName}</h3>
                        </div>
                        
                        <div className="flex items-center text-sm font-bold text-stone-700 mb-6 bg-stone-50 p-3 rounded-xl border-2 border-stone-200">
                            <Clock size={18} className="mr-2 text-stone-400" />
                            <span>{new Date(nextSession.startTime).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</span>
                            <div className="h-1 w-1 bg-stone-400 rounded-full mx-3"></div>
                            <span>{nextSession.durationMinutes} min</span>
                        </div>

                        <div className="space-y-3 mb-8">
                            <div className="flex items-center text-xs font-bold text-stone-600 bg-indigo-50 p-3 rounded-xl border border-indigo-100">
                                <BookOpen size={16} className="mr-3 text-accent" strokeWidth={2.5} />
                                <span>3 Acquisition Targets</span>
                            </div>
                            <div className="flex items-center text-xs font-bold text-stone-600 bg-amber-50 p-3 rounded-xl border border-amber-100">
                                <AlertCircle size={16} className="mr-3 text-amber-500" strokeWidth={2.5} />
                                <span>BIP: Tantrum Protocol Active</span>
                            </div>
                        </div>

                        <div className="flex space-x-2">
                            <button 
                                onClick={() => onStartSession(nextSession.id)}
                                className="flex-1 btn-candy bg-stone-900 text-white py-4 rounded-full text-sm font-extrabold hover:bg-accent transition-all flex items-center justify-center group/btn"
                                title="Launch Clinical Data Collection"
                            >
                                <Play size={18} className="mr-2 fill-current group-hover/btn:scale-110 transition-transform" /> Start Session
                            </button>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="card-sticker p-8 text-center relative overflow-hidden rounded-2xl">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-quaternary rounded-bl-full opacity-20"></div>
                    <div className="w-20 h-20 bg-emerald-50 rounded-full border-2 border-emerald-200 flex items-center justify-center mx-auto mb-6 text-emerald-600">
                        <CheckSquare size={36} strokeWidth={2.5} />
                    </div>
                    <h3 className="font-heading font-extrabold text-stone-900 text-xl">All Caught Up!</h3>
                    <p className="text-stone-500 font-medium text-sm mt-2">No sessions scheduled for the remainder of the day.</p>
                </div>
            )}

            {/* Quick List for subsequent sessions */}
            {upcomingSessions.length > 1 && (
                <div className="card-sticker p-0 rounded-2xl overflow-hidden">
                    <div className="p-4 border-b-2 border-stone-800 bg-stone-50">
                        <h4 className="font-bold text-xs text-stone-500 uppercase tracking-wide">Later Today</h4>
                    </div>
                    <div className="divide-y-2 divide-stone-100">
                        {upcomingSessions.slice(1).map(session => (
                            <div key={session.id} className="p-4 flex justify-between items-center hover:bg-stone-50 transition-colors cursor-pointer group" onClick={() => onStartSession(session.id)}>
                                <div className="flex items-center">
                                    <div className="w-2 h-2 bg-accent rounded-full mr-3 group-hover:scale-150 transition-transform"></div>
                                    <div>
                                        <p className="font-bold text-sm text-stone-800 font-heading">{session.clientName}</p>
                                        <p className="text-xs font-bold text-stone-400 flex items-center mt-0.5">
                                            {new Date(session.startTime).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}
                                        </p>
                                    </div>
                                </div>
                                <button className="w-8 h-8 rounded-full border-2 border-stone-200 flex items-center justify-center text-stone-300 group-hover:border-accent group-hover:text-accent group-hover:bg-white transition-all">
                                    <ChevronRight size={16} strokeWidth={3} />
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
