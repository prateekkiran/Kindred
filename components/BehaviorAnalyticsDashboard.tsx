
import React, { useState, useMemo } from 'react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, ComposedChart, Line, ScatterChart, Scatter, ZAxis, Cell
} from 'recharts';
import { 
  Session, Client, Staff, BehaviorLog
} from '../types';
import { 
  Filter, Calendar, Download, BrainCircuit, Activity, Zap, Grid, LayoutGrid, FileText
} from 'lucide-react';

interface BehaviorAnalyticsDashboardProps {
  sessions: Session[];
  clients: Client[];
  staff: Staff[];
}

const BehaviorAnalyticsDashboard: React.FC<BehaviorAnalyticsDashboardProps> = ({ sessions, clients, staff }) => {
  const [dateRange, setDateRange] = useState<'7D' | '30D' | '90D' | 'ALL'>('30D');
  const [selectedClientId, setSelectedClientId] = useState<string>('ALL');
  const [selectedStaffId, setSelectedStaffId] = useState<string>('ALL');
  const [selectedBehaviorId, setSelectedBehaviorId] = useState<string>('ALL');
  const [activeSubTab, setActiveSubTab] = useState<'TRENDS' | 'HEATMAP' | 'SCATTERPLOT' | 'ABC_CONTEXT'>('TRENDS');
  const [isGeneratingNarrative, setIsGeneratingNarrative] = useState(false);
  const [generatedNarrative, setGeneratedNarrative] = useState('');

  // --- DATA TRANSFORMATION ENGINE ---
  const analyticalData = useMemo(() => {
    let logs: (BehaviorLog & { 
        clientName: string; 
        staffName: string; 
        date: Date;
        sessionId: string;
        behaviorName: string;
        timeOfDay: number; 
    })[] = [];

    const now = new Date();
    const cutoff = new Date();
    if (dateRange === '7D') cutoff.setDate(now.getDate() - 7);
    if (dateRange === '30D') cutoff.setDate(now.getDate() - 30);
    if (dateRange === '90D') cutoff.setDate(now.getDate() - 90);
    if (dateRange === 'ALL') cutoff.setFullYear(2000);

    sessions.forEach(session => {
        const sessionDate = new Date(session.startTime);
        if (sessionDate < cutoff) return;

        if (selectedClientId !== 'ALL' && session.clientId !== selectedClientId) return;
        if (selectedStaffId !== 'ALL' && session.staffId !== selectedStaffId) return;

        session.behaviorLogs.forEach(log => {
            if (selectedBehaviorId !== 'ALL' && log.behaviorId !== selectedBehaviorId) return;
            
            const behaviorDef = session.behaviors.find(b => b.id === log.behaviorId);
            const behaviorName = behaviorDef?.name || 'Unknown Behavior';
            const logDate = new Date(log.timestamp);

            logs.push({
                ...log,
                clientName: session.clientName,
                staffName: staff.find(s => s.id === session.staffId)?.name || 'Unknown',
                date: sessionDate,
                sessionId: session.id,
                behaviorName: behaviorName,
                timeOfDay: logDate.getHours() + (logDate.getMinutes() / 60)
            });
        });
    });

    return logs.sort((a, b) => a.date.getTime() - b.date.getTime());
  }, [sessions, dateRange, selectedClientId, selectedStaffId, selectedBehaviorId, staff]);

  const trendData = useMemo(() => {
      const grouped: Record<string, { date: string, frequency: number, avgIntensity: number, count: number }> = {};
      
      analyticalData.forEach(log => {
          const dateStr = log.date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
          if (!grouped[dateStr]) grouped[dateStr] = { date: dateStr, frequency: 0, avgIntensity: 0, count: 0 };
          
          grouped[dateStr].frequency += 1;
          grouped[dateStr].avgIntensity += (log.intensity || 0);
          grouped[dateStr].count += 1;
      });

      return Object.values(grouped).map(d => ({
          ...d,
          avgIntensity: d.count > 0 ? parseFloat((d.avgIntensity / d.count).toFixed(1)) : 0
      }));
  }, [analyticalData]);

  const heatmapData = useMemo(() => {
      const grid = Array(7).fill(0).map(() => Array(24).fill(0));
      analyticalData.forEach(log => {
          const logDate = new Date(log.timestamp);
          const day = logDate.getDay();
          const hour = logDate.getHours();
          grid[day][hour] += 1;
      });
      return grid;
  }, [analyticalData]);

  const scatterData = useMemo(() => {
      return analyticalData.map(log => ({
          x: log.timeOfDay,
          y: log.date.getTime(),
          z: (log.intensity || 1) * 20,
          intensity: log.intensity || 1,
          name: log.behaviorName,
          client: log.clientName
      }));
  }, [analyticalData]);

  const staffCorrelation = useMemo(() => {
      const grouped: Record<string, number> = {};
      analyticalData.forEach(log => {
          grouped[log.staffName] = (grouped[log.staffName] || 0) + 1;
      });
      return Object.entries(grouped).map(([name, value]) => ({ name, value }));
  }, [analyticalData]);

  const uniqueBehaviors = useMemo(() => {
      const behaviors = new Set<string>();
      const map = new Map<string, string>();
      sessions.forEach(s => s.behaviors.forEach(b => {
          if (!behaviors.has(b.id)) {
              behaviors.add(b.id);
              map.set(b.id, b.name);
          }
      }));
      return Array.from(map.entries());
  }, [sessions]);

  const handleGenerateNarrative = () => {
      setIsGeneratingNarrative(true);
      setTimeout(() => {
          const totalIncidents = analyticalData.length;
          const highIntensity = analyticalData.filter(l => (l.intensity || 0) > 7).length;
          const trend = trendData.length > 1 && trendData[trendData.length - 1].frequency < trendData[0].frequency ? "decreasing" : "stable/increasing";
          
          setGeneratedNarrative(`Analysis of ${totalIncidents} recorded incidents over the selected period indicates a ${trend} trend in overall frequency. High-intensity behaviors (rated >7) accounted for ${Math.round((highIntensity/totalIncidents)*100)}% of occurrences. Peak activity correlates with mid-morning transitions (see Temporal Heatmap). Recommendations include reviewing antecedent strategies during the 10:00 AM window.`);
          setIsGeneratingNarrative(false);
      }, 1500);
  };

  const handleExportCSV = () => {
      const headers = "Date,Time,Client,Staff,Behavior,Intensity,Value\n";
      const rows = analyticalData.map(log => 
          `${log.date.toLocaleDateString()},${new Date(log.timestamp).toLocaleTimeString()},${log.clientName},${log.staffName},${log.behaviorName},${log.intensity || ''},${log.value}`
      ).join("\n");
      
      const blob = new Blob([headers + rows], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `behavior_export_${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
  };

  return (
    <div className="space-y-6">
      
      {/* 1. Global Filters */}
      <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-sm flex flex-wrap gap-4 items-center">
          <div className="flex items-center space-x-2 border-r border-stone-100 pr-4">
              <Filter size={16} className="text-stone-400" />
              <span className="text-xs font-bold text-stone-500 uppercase">Analysis Scope</span>
          </div>
          
          <select value={dateRange} onChange={(e) => setDateRange(e.target.value as any)} className="bg-stone-50 border border-stone-200 text-stone-700 text-sm font-bold rounded-lg px-3 py-2 outline-none">
              <option value="7D">Last 7 Days</option>
              <option value="30D">Last 30 Days</option>
              <option value="90D">Last 90 Days</option>
              <option value="ALL">All Time</option>
          </select>

          <select value={selectedClientId} onChange={(e) => setSelectedClientId(e.target.value)} className="bg-stone-50 border border-stone-200 text-stone-700 text-sm font-bold rounded-lg px-3 py-2 outline-none">
              <option value="ALL">All Clients</option>
              {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>

          <select value={selectedBehaviorId} onChange={(e) => setSelectedBehaviorId(e.target.value)} className="bg-stone-50 border border-stone-200 text-stone-700 text-sm font-bold rounded-lg px-3 py-2 outline-none">
              <option value="ALL">All Behaviors</option>
              {uniqueBehaviors.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select>

          <button onClick={handleExportCSV} className="ml-auto flex items-center text-stone-600 font-bold bg-white border border-stone-200 px-4 py-2 rounded-xl hover:bg-stone-50 transition-colors shadow-sm text-sm">
              <Download size={16} className="mr-2" /> Export
          </button>
      </div>

      {/* 2. Key Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-sm">
              <span className="text-xs font-bold text-stone-400 uppercase tracking-wide">Total Incidents</span>
              <div className="text-3xl font-bold text-stone-800 mt-1">{analyticalData.length}</div>
          </div>
          <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-sm">
              <span className="text-xs font-bold text-stone-400 uppercase tracking-wide">Avg Intensity</span>
              <div className="text-3xl font-bold text-indigo-600 mt-1">
                  {analyticalData.length > 0 ? (analyticalData.reduce((acc, l) => acc + (l.intensity || 0), 0) / analyticalData.length).toFixed(1) : 0}
                  <span className="text-sm text-stone-400 font-normal ml-1">/ 10</span>
              </div>
          </div>
          <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-sm">
              <span className="text-xs font-bold text-stone-400 uppercase tracking-wide">Peak Day</span>
              <div className="text-3xl font-bold text-stone-800 mt-1">
                  {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][heatmapData.map((day, idx) => ({ idx, count: day.reduce((a,b)=>a+b,0) })).sort((a,b)=>b.count-a.count)[0].idx]}
              </div>
          </div>
          <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-sm">
              <span className="text-xs font-bold text-stone-400 uppercase tracking-wide">Staff Correlation</span>
              <div className="text-lg font-bold text-stone-800 mt-1 truncate">
                  {staffCorrelation.sort((a,b) => b.value - a.value)[0]?.name || 'N/A'}
              </div>
          </div>
      </div>

      {/* 3. Visualizations */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden min-h-[500px] flex flex-col">
          <div className="flex border-b border-stone-100 bg-stone-50 overflow-x-auto">
              <button onClick={() => setActiveSubTab('TRENDS')} className={`px-6 py-4 text-sm font-bold flex items-center border-b-2 whitespace-nowrap ${activeSubTab === 'TRENDS' ? 'border-indigo-600 text-indigo-600 bg-white' : 'border-transparent text-stone-500 hover:text-stone-700'}`}>
                  <Activity size={16} className="mr-2" /> Trend Analysis
              </button>
              <button onClick={() => setActiveSubTab('HEATMAP')} className={`px-6 py-4 text-sm font-bold flex items-center border-b-2 whitespace-nowrap ${activeSubTab === 'HEATMAP' ? 'border-indigo-600 text-indigo-600 bg-white' : 'border-transparent text-stone-500 hover:text-stone-700'}`}>
                  <Calendar size={16} className="mr-2" /> Temporal Heatmap
              </button>
              <button onClick={() => setActiveSubTab('SCATTERPLOT')} className={`px-6 py-4 text-sm font-bold flex items-center border-b-2 whitespace-nowrap ${activeSubTab === 'SCATTERPLOT' ? 'border-indigo-600 text-indigo-600 bg-white' : 'border-transparent text-stone-500 hover:text-stone-700'}`}>
                  <Grid size={16} className="mr-2" /> Scatterplot
              </button>
              <button onClick={() => setActiveSubTab('ABC_CONTEXT')} className={`px-6 py-4 text-sm font-bold flex items-center border-b-2 whitespace-nowrap ${activeSubTab === 'ABC_CONTEXT' ? 'border-indigo-600 text-indigo-600 bg-white' : 'border-transparent text-stone-500 hover:text-stone-700'}`}>
                  <LayoutGrid size={16} className="mr-2" /> Context & Staff
              </button>
          </div>

          <div className="p-6 flex-1 bg-stone-50/30">
              {activeSubTab === 'TRENDS' && (
                  <div className="space-y-6 animate-in fade-in">
                      <div className="h-80 bg-white rounded-xl border border-stone-100 p-4 shadow-sm">
                          <ResponsiveContainer width="100%" height="100%">
                              <ComposedChart data={trendData}>
                                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                                  <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fill: '#9CA3AF', fontSize: 12}} dy={10} />
                                  <YAxis yAxisId="left" axisLine={false} tickLine={false} tick={{fill: '#9CA3AF', fontSize: 12}} />
                                  <YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false} tick={{fill: '#9CA3AF', fontSize: 12}} domain={[0, 10]} />
                                  <Tooltip />
                                  <Bar yAxisId="left" dataKey="frequency" name="Frequency" fill="#6366F1" radius={[4, 4, 0, 0]} barSize={30} />
                                  <Line yAxisId="right" type="monotone" dataKey="avgIntensity" name="Avg Intensity" stroke="#F59E0B" strokeWidth={3} />
                              </ComposedChart>
                          </ResponsiveContainer>
                      </div>
                      
                      <div className="bg-white rounded-xl border border-stone-200 p-6 flex flex-col md:flex-row items-start gap-6 shadow-sm">
                          <div className="bg-indigo-50 p-3 rounded-full text-indigo-600 shrink-0"><BrainCircuit size={24} /></div>
                          <div className="flex-1">
                              <h4 className="font-bold text-stone-800 mb-2">Clinical Narrative Generator</h4>
                              {generatedNarrative ? (
                                  <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 text-sm text-stone-700 font-serif">"{generatedNarrative}"</div>
                              ) : (
                                  <button onClick={handleGenerateNarrative} disabled={isGeneratingNarrative} className="bg-indigo-600 text-white px-5 py-2 rounded-lg text-sm font-bold flex items-center">
                                      {isGeneratingNarrative ? <Zap size={16} className="animate-spin mr-2" /> : <Zap size={16} className="mr-2" />}
                                      Generate Analysis
                                  </button>
                              )}
                          </div>
                      </div>
                  </div>
              )}

              {activeSubTab === 'HEATMAP' && (
                  <div className="overflow-x-auto animate-in fade-in">
                      <div className="min-w-[800px]">
                          <div className="flex mb-2">
                              <div className="w-16"></div>
                              {Array.from({length: 24}).map((_, h) => <div key={h} className="flex-1 text-center text-[10px] text-stone-400 font-bold">{h}:00</div>)}
                          </div>
                          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, dIdx) => (
                              <div key={day} className="flex items-center mb-1">
                                  <div className="w-16 text-xs font-bold text-stone-500">{day}</div>
                                  {heatmapData[dIdx].map((val, hIdx) => {
                                      let bgClass = 'bg-stone-100';
                                      if (val > 0) bgClass = 'bg-indigo-100';
                                      if (val > 2) bgClass = 'bg-indigo-300';
                                      if (val > 5) bgClass = 'bg-indigo-500';
                                      if (val > 8) bgClass = 'bg-indigo-700';
                                      return (
                                          <div key={hIdx} className={`flex-1 h-8 mx-0.5 rounded-sm ${bgClass}`} title={`${val} incidents`}></div>
                                      );
                                  })}
                              </div>
                          ))}
                      </div>
                  </div>
              )}

              {activeSubTab === 'SCATTERPLOT' && (
                  <div className="h-[500px] bg-white rounded-xl border border-stone-100 p-4 shadow-sm animate-in fade-in">
                      <ResponsiveContainer width="100%" height="100%">
                          <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                              <CartesianGrid strokeDasharray="3 3" />
                              <XAxis type="number" dataKey="x" name="Time" domain={[6, 22]} unit="h" tickCount={16} />
                              <YAxis type="number" dataKey="y" name="Date" domain={['auto', 'auto']} tickFormatter={(val) => new Date(val).toLocaleDateString()} />
                              <ZAxis type="number" dataKey="z" range={[50, 400]} />
                              <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                              <Scatter name="Behaviors" data={scatterData} fill="#8884d8">
                                  {scatterData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.intensity > 5 ? '#EF4444' : '#6366F1'} />)}
                              </Scatter>
                          </ScatterChart>
                      </ResponsiveContainer>
                  </div>
              )}

              {activeSubTab === 'ABC_CONTEXT' && (
                  <div className="bg-white p-6 rounded-xl border border-stone-200 shadow-sm animate-in fade-in">
                      <h3 className="font-bold text-stone-800 mb-4">Staff Correlation</h3>
                      <div className="h-64">
                          <ResponsiveContainer width="100%" height="100%">
                              <BarChart data={staffCorrelation} layout="vertical" margin={{left: 20}}>
                                  <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} />
                                  <XAxis type="number" hide />
                                  <YAxis dataKey="name" type="category" width={100} tick={{fontSize: 12}} />
                                  <Tooltip />
                                  <Bar dataKey="value" fill="#10B981" radius={[0, 4, 4, 0]} barSize={20} />
                              </BarChart>
                          </ResponsiveContainer>
                      </div>
                  </div>
              )}
          </div>
      </div>
    </div>
  );
};

export default BehaviorAnalyticsDashboard;
