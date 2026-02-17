
import React, { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { DollarSign, Activity, Users, AlertCircle, Play, Clock, MapPin, Navigation, Sparkles, Cloud, Database, CheckSquare } from 'lucide-react';
import { Session, Claim, SessionStatus, Task, ClaimStatus } from '../types';
import { SpotlightCard, CountUp, BlurFade, DecryptedText, TiltedCard, ShinyButton, AnimatedGradientText } from '../components/ReactBits';

interface DashboardProps {
  sessions: Session[];
  claims: Claim[];
  tasks: Task[]; 
  onStartSession: (sessionId: string) => void;
  onTaskClick?: (task: Task) => void;
  isCloudConnected?: boolean;
  revenueData: { name: string, revenue: number, utilization: number }[]; // New Prop
}

// Updated StatCard to use SpotlightCard and CountUp
const StatCard: React.FC<{ title: string; value: number; prefix?: string; suffix?: string; trend: string; icon: any; color: string; tooltip: string; delay: number }> = ({ 
  title, value, prefix, suffix, trend, icon: Icon, color, tooltip, delay 
}) => (
  <BlurFade delay={delay}>
    <SpotlightCard className="card-sticker p-5 rounded-2xl relative group bg-white h-full border border-stone-200" spotlightColor={color.includes('accent') ? 'rgba(139, 92, 246, 0.15)' : 'rgba(16, 185, 129, 0.15)'}>
      <div className={`absolute -right-6 -top-6 w-24 h-24 rounded-full opacity-10 ${color} group-hover:scale-150 transition-transform duration-500`}></div>
      
      <div className="flex justify-between items-start relative z-10">
        <div>
          <p className="text-stone-500 text-sm font-bold uppercase tracking-wider mb-2 flex items-center">
              {title}
          </p>
          <h3 className="text-3xl font-heading font-extrabold text-stone-900 group-hover:text-accent transition-colors">
            <CountUp to={value} prefix={prefix} suffix={suffix} decimals={prefix === '$' ? 0 : 0} />
          </h3>
        </div>
        <div className={`p-3 rounded-xl border-2 border-stone-800 shadow-sm ${color} transition-transform group-hover:rotate-12`}>
          <Icon size={24} className="text-stone-900 icon-wiggle" strokeWidth={2.5} />
        </div>
      </div>
      <div className="mt-4 flex items-center">
        <span className="text-stone-900 text-xs font-extrabold bg-quaternary px-2 py-1 rounded-full border border-stone-800 shadow-[2px_2px_0px_0px_#1E293B] group-hover:shadow-none transition-shadow">{trend}</span>
        <span className="text-stone-500 text-xs font-bold ml-2">vs last week</span>
      </div>
    </SpotlightCard>
  </BlurFade>
);

const Dashboard: React.FC<DashboardProps> = ({ sessions, claims, tasks, onStartSession, onTaskClick, isCloudConnected = false, revenueData }) => {
  // Filter for today's scheduled sessions
  const upcomingSessions = sessions
    .filter(s => s.status === SessionStatus.SCHEDULED || s.status === SessionStatus.IN_PROGRESS)
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
    .slice(0, 3);

  const nextSession = upcomingSessions[0];
  
  // --- REAL-TIME CALCULATIONS ---

  // 1. Weekly Revenue (Sum of all claims)
  const totalRevenue = claims.reduce((acc, c) => acc + (c.amount || 0), 0);

  // 2. Active Clients (Unique clients in session list)
  const activeClientsCount = new Set(sessions.map(s => s.clientId)).size;

  // 3. Billing Alerts (Denied or Needs Fix)
  const billingAlertsCount = claims.filter(c => c.status === ClaimStatus.DENIED || c.status === ClaimStatus.NEEDS_FIX).length;

  // 4. Billable Utilization (Total duration / 40h work week approximation)
  const totalDurationMinutes = sessions.reduce((acc, s) => acc + s.durationMinutes, 0);
  const utilizationRate = Math.min(100, Math.round((totalDurationMinutes / (40 * 60 * 5)) * 100)); // Roughly weekly capacity

  return (
    <div className="p-6 w-full max-w-full space-y-6">
      <header className="flex justify-between items-end relative">
        <div className="relative z-10">
          <BlurFade delay={0.1}>
            <h1 className="text-5xl font-heading font-extrabold text-stone-900 relative inline-block">
              <AnimatedGradientText text="Practice Overview" colors={["#1e293b", "#475569", "#6366f1", "#1e293b"]} />
              <svg className="absolute -bottom-2 left-0 w-full h-3 text-secondary" viewBox="0 0 100 10" preserveAspectRatio="none">
                 <path d="M0 5 Q 10 10, 20 5 T 40 5 T 60 5 T 80 5 T 100 5" stroke="currentColor" strokeWidth="4" fill="none" />
              </svg>
            </h1>
          </BlurFade>
          <BlurFade delay={0.2}>
            <p className="text-stone-500 font-medium mt-4 max-w-2xl text-lg">
              Welcome back, Dr. Smith. You have <span className="font-bold text-stone-900 bg-tertiary px-1 rounded-md border border-stone-800">{upcomingSessions.length} sessions</span> pending today.
            </p>
          </BlurFade>
        </div>
        
        <div className="text-right hidden md:block">
           <BlurFade delay={0.3}>
             <div className={`inline-flex items-center space-x-2 px-4 py-2 rounded-full border-2 border-stone-800 shadow-pop-sm hover:-translate-y-1 transition-transform
                  ${isCloudConnected ? 'bg-white' : 'bg-amber-50'}
             `}>
                <span className={`w-3 h-3 rounded-full border border-stone-800 animate-pulse ${isCloudConnected ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
                <span className="text-xs font-bold text-stone-800 uppercase tracking-wider flex items-center">
                    {isCloudConnected ? (
                        <><Cloud size={14} className="mr-1 text-emerald-600"/> <DecryptedText text="Cloud Connected" speed={70} /></>
                    ) : (
                        <><Database size={14} className="mr-1 text-amber-600"/> Local Demo Mode</>
                    )}
                </span>
             </div>
           </BlurFade>
        </div>
      </header>

      {/* Stats Grid with Staggered Fade */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard delay={0.1} title="Total Revenue" value={totalRevenue} prefix="$" trend="+12%" icon={DollarSign} color="bg-accent" tooltip="Total value of all claims in system" />
        <StatCard delay={0.2} title="Billable Util." value={utilizationRate} suffix="%" trend="+2.4%" icon={Activity} color="bg-quaternary" tooltip="Percentage of standard 40h week scheduled" />
        <StatCard delay={0.3} title="Active Clients" value={activeClientsCount} trend="+3" icon={Users} color="bg-secondary" tooltip="Clients with sessions in the system" />
        <StatCard delay={0.4} title="Billing Alerts" value={billingAlertsCount} trend={billingAlertsCount > 0 ? "-2" : "0"} icon={AlertCircle} color="bg-tertiary" tooltip="Claims Denied or Needing Fix" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        
        {/* Left Col: Charts */}
        <div className="xl:col-span-2 space-y-4">
            <BlurFade delay={0.5}>
              <SpotlightCard className="card-sticker p-5 rounded-2xl relative overflow-hidden bg-white">
                  <div className="flex justify-between items-center mb-4 relative z-10">
                      <h3 className="text-2xl font-heading font-bold text-stone-900">Revenue Trend</h3>
                      <div className="flex items-center space-x-2 text-xs font-bold text-stone-800 bg-stone-100 px-4 py-2 rounded-full border-2 border-stone-800">
                          <span className="w-3 h-3 rounded-full bg-accent border border-stone-800"></span>
                          <span>Billable Production</span>
                      </div>
                  </div>
                  
                  {/* Tightened height and minimal spacing */}
                  <div className="h-60 relative z-10">
                      <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={revenueData}>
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
              </SpotlightCard>
            </BlurFade>
            
            {/* Task List */}
            <BlurFade delay={0.6}>
              <SpotlightCard className="card-sticker p-5 rounded-2xl bg-white">
                  <div className="flex items-center justify-between mb-4">
                      <h3 className="text-2xl font-heading font-bold text-stone-900 flex items-center">
                          <div className="bg-tertiary p-2 rounded-lg border-2 border-stone-800 mr-3 shadow-sm">
                              <CheckSquare size={20} className="text-stone-900" strokeWidth={3} />
                          </div>
                          My Priority Tasks
                      </h3>
                      <span className="text-xs text-stone-900 bg-secondary px-3 py-1 rounded-full font-extrabold border-2 border-stone-800 shadow-sm">{tasks.length} pending</span>
                  </div>
                  <div className="space-y-3">
                      {tasks.length === 0 ? (
                          <div className="text-center py-12 text-stone-400 font-bold bg-stone-50 rounded-xl border-2 border-dashed border-stone-200">
                              No pending tasks. Great job!
                          </div>
                      ) : (
                          tasks.map((task, i) => (
                              <BlurFade key={task.id} delay={0.1 * i} yOffset={5}>
                                <div 
                                    onClick={() => onTaskClick && onTaskClick(task)}
                                    className="flex items-center justify-between p-3.5 bg-white rounded-xl border-2 border-stone-200 hover:border-stone-800 hover:shadow-pop-sm transition-all group cursor-pointer hover:bg-stone-50"
                                >
                                    <div className="flex items-center space-x-4">
                                        <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${task.priority === 'HIGH' ? 'border-secondary bg-secondary/20' : 'border-stone-300'}`}>
                                            <div className={`w-3 h-3 rounded-full ${task.priority === 'HIGH' ? 'bg-secondary' : 'bg-transparent'}`}></div>
                                        </div>
                                        <div>
                                            <p className="font-bold text-stone-800 text-sm group-hover:text-accent transition-colors font-heading">{task.title}</p>
                                            <p className="text-xs text-stone-500 flex items-center mt-0.5 font-bold">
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
                              </BlurFade>
                          ))
                      )}
                  </div>
              </SpotlightCard>
            </BlurFade>
        </div>

        {/* Right Col: Smart "Up Next" Widget */}
        <div className="space-y-6">
            <BlurFade delay={0.7}>
              {nextSession ? (
                  <TiltedCard className="card-sticker p-0 rounded-2xl overflow-hidden flex flex-col group h-fit relative bg-white">
                      {/* Badge */}
                      <div className="absolute top-4 right-4 z-20">
                          <div className="bg-tertiary text-stone-900 text-xs font-extrabold px-3 py-1 rounded-full border-2 border-stone-800 shadow-sm flex items-center animate-bounce">
                              <Sparkles size={12} className="mr-1" /> UP NEXT
                          </div>
                      </div>

                      <div className="h-44 bg-stone-100 relative overflow-hidden border-b-2 border-stone-800">
                          <div className="absolute inset-0 opacity-20" style={{backgroundImage: 'radial-gradient(#1E293B 2px, transparent 2px)', backgroundSize: '16px 16px'}}></div>
                          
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
                              <CountUp to={nextSession.travelMinutes} suffix=" min drive" />
                          </div>
                      </div>

                      <div className="p-6 flex flex-col gap-4">
                          <div>
                              <span className="text-xs font-bold text-stone-400 uppercase tracking-wide">Client</span>
                              <h3 className="text-2xl font-heading font-extrabold text-stone-900 leading-tight">{nextSession.clientName}</h3>
                          </div>
                          
                          <div className="flex items-center justify-between text-sm font-bold text-stone-700 bg-stone-50 p-3 rounded-xl border-2 border-stone-200">
                              <div className="flex items-center">
                                <Clock size={18} className="mr-2 text-stone-400" />
                                <span>{new Date(nextSession.startTime).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</span>
                              </div>
                              <span className="bg-stone-200 text-stone-600 px-2 py-0.5 rounded text-xs">{nextSession.durationMinutes} min</span>
                          </div>

                          <div className="pt-2">
                              {/* REDESIGNED BUTTON */}
                              <button 
                                  onClick={() => onStartSession(nextSession.id)}
                                  className="w-full relative overflow-hidden group bg-stone-900 text-white py-4 rounded-xl font-extrabold text-base transition-all hover:scale-[1.02] active:scale-95 shadow-xl shadow-stone-200"
                              >
                                  <div className="absolute inset-0 bg-gradient-to-r from-indigo-600 to-violet-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                                  <div className="relative z-10 flex items-center justify-center">
                                      <Play size={20} className="mr-3 fill-current" /> 
                                      Start Session
                                  </div>
                              </button>
                          </div>
                      </div>
                  </TiltedCard>
              ) : (
                  <div className="card-sticker p-8 text-center relative overflow-hidden rounded-2xl bg-white">
                      <h3 className="font-heading font-extrabold text-stone-900 text-xl">All Caught Up!</h3>
                      <p className="text-stone-500 font-medium text-sm mt-2">No sessions scheduled for the remainder of the day.</p>
                  </div>
              )}
            </BlurFade>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
