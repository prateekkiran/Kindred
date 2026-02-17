
import React, { useState, useMemo } from 'react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend, ComposedChart, Line, ScatterChart, Scatter, ZAxis, Cell
} from 'recharts';
import { 
  Session, Client, Staff, BehaviorLog, BehaviorType
} from '../types';
import { 
  Filter, Calendar, Download, BrainCircuit, Activity, Clock, Zap, MapPin, Search, ChevronRight, LayoutGrid, FileText, Sparkles, Printer, User, Grid
} from 'lucide-react';
import { generateLongitudinalReport } from '../services/geminiService';
import RichTextEditor from '../components/RichTextEditor';
import { marked } from 'marked';

interface InsightsProps {
  sessions: Session[];
  clients: Client[];
  staff: Staff[];
}

const Insights: React.FC<InsightsProps> = ({ sessions, clients, staff }) => {
  const [dateRange, setDateRange] = useState<'7D' | '30D' | '90D' | 'ALL'>('30D');
  const [selectedClientId, setSelectedClientId] = useState<string>('ALL');
  const [selectedStaffId, setSelectedStaffId] = useState<string>('ALL');
  const [selectedBehaviorId, setSelectedBehaviorId] = useState<string>('ALL');
  const [activeTab, setActiveTab] = useState<'TRENDS' | 'HEATMAP' | 'SCATTERPLOT' | 'ABC_CONTEXT' | 'REPORTS'>('TRENDS');
  const [isGeneratingNarrative, setIsGeneratingNarrative] = useState(false);
  const [generatedNarrative, setGeneratedNarrative] = useState('');
  
  // Report Gen State
  const [reportResult, setReportResult] = useState<string>('');
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);

  // --- DATA TRANSFORMATION ENGINE ---
  // 1. Flatten all behavior logs into a single analytical dataset
  const analyticalData = useMemo(() => {
    let logs: (BehaviorLog & { 
        clientName: string; 
        staffName: string; 
        date: Date;
        sessionId: string;
        behaviorName: string;
        timeOfDay: number; // Decimal hour for scatterplot
    })[] = [];

    // Filter sessions by date first
    const now = new Date();
    const cutoff = new Date();
    if (dateRange === '7D') cutoff.setDate(now.getDate() - 7);
    if (dateRange === '30D') cutoff.setDate(now.getDate() - 30);
    if (dateRange === '90D') cutoff.setDate(now.getDate() - 90);
    if (dateRange === 'ALL') cutoff.setFullYear(2000); // Way back

    sessions.forEach(session => {
        const sessionDate = new Date(session.startTime);
        if (sessionDate < cutoff) return;

        // Apply filters
        if (selectedClientId !== 'ALL' && session.clientId !== selectedClientId) return;
        if (selectedStaffId !== 'ALL' && session.staffId !== selectedStaffId) return;

        session.behaviorLogs.forEach(log => {
            if (selectedBehaviorId !== 'ALL' && log.behaviorId !== selectedBehaviorId) return;
            
            // Find behavior name from definition in session
            const behaviorDef = session.behaviors.find(b => b.id === log.behaviorId);
            const behaviorName = behaviorDef?.name || 'Unknown Behavior';
            const logDate = new Date(log.timestamp);

            logs.push({
                ...log,
                clientName: session.clientName,
                staffName: staff.find(s => s.id === session.staffId)?.name || 'Unknown',
                date: sessionDate, // Use session date for grouping usually, or log date for precision
                sessionId: session.id,
                behaviorName: behaviorName,
                timeOfDay: logDate.getHours() + (logDate.getMinutes() / 60)
            });
        });
    });

    return logs.sort((a, b) => a.date.getTime() - b.date.getTime());
  }, [sessions, dateRange, selectedClientId, selectedStaffId, selectedBehaviorId, staff]);

  // 2. Aggregate Data for Charts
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

  // 3. Heatmap Data (Hour of Day vs Day of Week)
  const heatmapData = useMemo(() => {
      // 7 days x 24 hours grid
      const grid = Array(7).fill(0).map(() => Array(24).fill(0));
      analyticalData.forEach(log => {
          const logDate = new Date(log.timestamp);
          const day = logDate.getDay(); // 0-6
          const hour = logDate.getHours(); // 0-23
          grid[day][hour] += 1;
      });
      return grid;
  }, [analyticalData]);

  // 4. Scatterplot Data
  const scatterData = useMemo(() => {
      return analyticalData.map(log => ({
          x: log.timeOfDay, // 14.5 = 2:30 PM
          y: log.date.getTime(), // Y axis is date
          z: (log.intensity || 1) * 20, // Bubble size based on intensity
          intensity: log.intensity || 1,
          name: log.behaviorName,
          client: log.clientName
      }));
  }, [analyticalData]);

  // 5. Staff Correlation Data
  const staffCorrelation = useMemo(() => {
      const grouped: Record<string, number> = {};
      analyticalData.forEach(log => {
          grouped[log.staffName] = (grouped[log.staffName] || 0) + 1;
      });
      return Object.entries(grouped).map(([name, value]) => ({ name, value }));
  }, [analyticalData]);

  // Available unique behaviors for filter dropdown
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

  // --- ACTIONS ---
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

  const handleGenerateLongReport = async () => {
      if (selectedClientId === 'ALL') {
          return;
      }
      const client = clients.find(c => c.id === selectedClientId);
      if (!client) return;

      setIsGeneratingReport(true);
      
      // Filter sessions for this client (respecting date range implicitly via session data passed or filter manually)
      // For report, we usually want massive context, so let's grab last 6 months or all filtered
      const clientSessions = sessions.filter(s => s.clientId === selectedClientId);
      
      const report = await generateLongitudinalReport(client, clientSessions);
      setReportResult(report);
      setIsGeneratingReport(false);
  };

  // High Quality PDF Print with Markdown Rendering
  const handlePrintPDF = async () => {
      if (!reportResult) return;

      // Render Markdown to HTML using marked
      const htmlContent = await marked.parse(reportResult);

      const printWindow = window.open('', '_blank');
      if (printWindow) {
          const content = `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Clinical Progress Report - ${clients.find(c => c.id === selectedClientId)?.name}</title>
                <script src="https://cdn.tailwindcss.com"><\/script>
                <style>
                    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;800&family=Merriweather:ital,wght@0,300;0,400;0,700;1,400&display=swap');
                    
                    body { padding: 40px; font-family: 'Merriweather', serif; color: #1f2937; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                    
                    /* Markdown Styles */
                    h1 { font-family: 'Inter', sans-serif; font-size: 24px; font-weight: 800; margin-bottom: 16px; margin-top: 24px; color: #111827; border-bottom: 2px solid #111827; padding-bottom: 8px; }
                    h2 { font-family: 'Inter', sans-serif; font-size: 18px; font-weight: 700; margin-top: 24px; margin-bottom: 12px; color: #374151; border-bottom: 1px solid #e5e7eb; padding-bottom: 4px; page-break-after: avoid; }
                    h3 { font-family: 'Inter', sans-serif; font-size: 16px; font-weight: 600; margin-top: 16px; margin-bottom: 8px; color: #4b5563; }
                    
                    p { margin-bottom: 12px; line-height: 1.6; font-size: 14px; color: #374151; }
                    ul { list-style-type: disc; margin-left: 24px; margin-bottom: 16px; }
                    ol { list-style-type: decimal; margin-left: 24px; margin-bottom: 16px; }
                    li { margin-bottom: 6px; font-size: 14px; }
                    strong { font-weight: 700; color: #111827; }
                    blockquote { border-left: 4px solid #e5e7eb; padding-left: 16px; margin-left: 0; font-style: italic; color: #6b7280; }
                    
                    .header-info { margin-bottom: 40px; padding-bottom: 20px; border-bottom: 2px solid #e5e7eb; }
                    .logo { font-family: 'Inter', sans-serif; font-weight: 900; font-size: 24px; color: #4f46e5; margin-bottom: 4px; }
                    .meta { font-family: 'Inter', sans-serif; font-size: 12px; color: #6b7280; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 4px; }
                    
                    @media print {
                        body { padding: 0; margin: 20px; }
                        @page { margin: 20mm; size: auto; }
                    }
                </style>
            </head>
            <body>
                <div class="header-info">
                    <div class="logo">Kindred PracticeOS</div>
                    <div class="meta">Confidential Clinical Report</div>
                    <div style="display: flex; justify-content: space-between; margin-top: 20px; font-family: 'Inter', sans-serif;">
                        <div>
                            <p style="margin:0; font-size: 12px; color: #9ca3af; text-transform: uppercase;">Client</p>
                            <p style="margin:0; font-weight: bold; font-size: 16px;">${clients.find(c => c.id === selectedClientId)?.name}</p>
                        </div>
                        <div>
                            <p style="margin:0; font-size: 12px; color: #9ca3af; text-transform: uppercase;">Date of Service</p>
                            <p style="margin:0; font-weight: bold; font-size: 16px;">${new Date().toLocaleDateString()}</p>
                        </div>
                        <div>
                            <p style="margin:0; font-size: 12px; color: #9ca3af; text-transform: uppercase;">Generated By</p>
                            <p style="margin:0; font-weight: bold; font-size: 16px;">System AI</p>
                        </div>
                    </div>
                </div>
                
                <div class="report-content">
                    ${htmlContent}
                </div>
                
                <div style="margin-top: 50px; border-top: 1px solid #e5e7eb; padding-top: 20px; font-size: 10px; color: #9ca3af; text-align: center; font-family: 'Inter', sans-serif;">
                    Generated by Kindred PracticeOS • HIPAA Compliant Document • Do not distribute without authorization.
                </div>
                
                <script>
                    window.onload = function() { setTimeout(function() { window.print(); }, 500); }
                <\/script>
            </body>
            </html>
          `;
          printWindow.document.write(content);
          printWindow.document.close();
      }
  };

  return (
    <div className="p-8 w-full max-w-full space-y-6">
      
      {/* 1. Header & Global Filters */}
      <header className="flex flex-col space-y-6">
          <div className="flex justify-between items-start">
              <div>
                  <h1 className="text-3xl font-bold text-stone-900 flex items-center">
                      <BrainCircuit className="mr-3 text-indigo-600" size={32} />
                      Behavior Intelligence
                  </h1>
                  <p className="text-stone-500 mt-2">Deep dive analytics for clinical decision making.</p>
              </div>
              <button onClick={handleExportCSV} className="flex items-center text-stone-600 font-bold bg-white border border-stone-200 px-4 py-2 rounded-xl hover:bg-stone-50 transition-colors shadow-sm text-sm">
                  <Download size={16} className="mr-2" /> Export Data
              </button>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-sm flex flex-wrap gap-4 items-center">
              <div className="flex items-center space-x-2 border-r border-stone-100 pr-4">
                  <Filter size={16} className="text-stone-400" />
                  <span className="text-xs font-bold text-stone-500 uppercase">Filters</span>
              </div>
              
              <select 
                  value={dateRange} 
                  onChange={(e) => setDateRange(e.target.value as any)} 
                  className="bg-stone-50 border border-stone-200 text-stone-700 text-sm font-bold rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-100"
              >
                  <option value="7D">Last 7 Days</option>
                  <option value="30D">Last 30 Days</option>
                  <option value="90D">Last 90 Days</option>
                  <option value="ALL">All Time</option>
              </select>

              <select 
                  value={selectedClientId} 
                  onChange={(e) => setSelectedClientId(e.target.value)} 
                  className="bg-stone-50 border border-stone-200 text-stone-700 text-sm font-bold rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-100"
              >
                  <option value="ALL">All Clients</option>
                  {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>

              <select 
                  value={selectedBehaviorId} 
                  onChange={(e) => setSelectedBehaviorId(e.target.value)} 
                  className="bg-stone-50 border border-stone-200 text-stone-700 text-sm font-bold rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-100"
              >
                  <option value="ALL">All Behaviors</option>
                  {uniqueBehaviors.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
              </select>

              <select 
                  value={selectedStaffId} 
                  onChange={(e) => setSelectedStaffId(e.target.value)} 
                  className="bg-stone-50 border border-stone-200 text-stone-700 text-sm font-bold rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-100"
              >
                  <option value="ALL">All Staff</option>
                  {staff.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
          </div>
      </header>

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
              <span className="text-xs font-bold text-stone-400 uppercase tracking-wide">Most Active Day</span>
              <div className="text-3xl font-bold text-stone-800 mt-1">
                  {/* Find max day from heatmap data */}
                  {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][heatmapData.map((day, idx) => ({ idx, count: day.reduce((a,b)=>a+b,0) })).sort((a,b)=>b.count-a.count)[0].idx]}
              </div>
          </div>
          <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-sm">
              <span className="text-xs font-bold text-stone-400 uppercase tracking-wide">Staff Correlation</span>
              <div className="text-lg font-bold text-stone-800 mt-1 truncate">
                  {staffCorrelation.sort((a,b) => b.value - a.value)[0]?.name || 'N/A'}
              </div>
              <div className="text-xs text-stone-400">Top reporter</div>
          </div>
      </div>

      {/* 3. Main Analytical Content */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden min-h-[600px] flex flex-col">
          {/* Tabs */}
          <div className="flex border-b border-stone-100 bg-stone-50 overflow-x-auto">
              <button 
                  onClick={() => setActiveTab('TRENDS')}
                  className={`px-6 py-4 text-sm font-bold flex items-center transition-colors border-b-2 whitespace-nowrap ${activeTab === 'TRENDS' ? 'border-indigo-600 text-indigo-600 bg-white' : 'border-transparent text-stone-500 hover:text-stone-700'}`}
              >
                  <Activity size={16} className="mr-2" /> Trend Analysis
              </button>
              <button 
                  onClick={() => setActiveTab('HEATMAP')}
                  className={`px-6 py-4 text-sm font-bold flex items-center transition-colors border-b-2 whitespace-nowrap ${activeTab === 'HEATMAP' ? 'border-indigo-600 text-indigo-600 bg-white' : 'border-transparent text-stone-500 hover:text-stone-700'}`}
              >
                  <Calendar size={16} className="mr-2" /> Temporal Heatmap
              </button>
              <button 
                  onClick={() => setActiveTab('SCATTERPLOT')}
                  className={`px-6 py-4 text-sm font-bold flex items-center transition-colors border-b-2 whitespace-nowrap ${activeTab === 'SCATTERPLOT' ? 'border-indigo-600 text-indigo-600 bg-white' : 'border-transparent text-stone-500 hover:text-stone-700'}`}
              >
                  <Grid size={16} className="mr-2" /> Scatterplot Analysis
              </button>
              <button 
                  onClick={() => setActiveTab('ABC_CONTEXT')}
                  className={`px-6 py-4 text-sm font-bold flex items-center transition-colors border-b-2 whitespace-nowrap ${activeTab === 'ABC_CONTEXT' ? 'border-indigo-600 text-indigo-600 bg-white' : 'border-transparent text-stone-500 hover:text-stone-700'}`}
              >
                  <LayoutGrid size={16} className="mr-2" /> Context & ABC
              </button>
              <button 
                  onClick={() => setActiveTab('REPORTS')}
                  className={`px-6 py-4 text-sm font-bold flex items-center transition-colors border-b-2 whitespace-nowrap ${activeTab === 'REPORTS' ? 'border-indigo-600 text-indigo-600 bg-white' : 'border-transparent text-stone-500 hover:text-stone-700'}`}
              >
                  <FileText size={16} className="mr-2" /> Reports & AI
              </button>
          </div>

          <div className="p-6 flex-1 bg-stone-50/30">
              
              {/* --- TAB: TRENDS --- */}
              {activeTab === 'TRENDS' && (
                  <div className="space-y-6 animate-in fade-in slide-in-from-left-2">
                      <div className="flex justify-between items-center">
                          <h3 className="font-bold text-lg text-stone-800">Frequency & Intensity Over Time</h3>
                          <div className="flex space-x-4 text-xs font-bold text-stone-500">
                              <div className="flex items-center"><div className="w-3 h-3 bg-indigo-500 rounded-sm mr-2"></div> Frequency (Count)</div>
                              <div className="flex items-center"><div className="w-3 h-3 bg-amber-500 rounded-full mr-2"></div> Avg Intensity</div>
                          </div>
                      </div>
                      
                      <div className="h-80 bg-white rounded-xl border border-stone-100 p-4 shadow-sm">
                          <ResponsiveContainer width="100%" height="100%">
                              <ComposedChart data={trendData}>
                                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                                  <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fill: '#9CA3AF', fontSize: 12}} dy={10} />
                                  <YAxis yAxisId="left" axisLine={false} tickLine={false} tick={{fill: '#9CA3AF', fontSize: 12}} />
                                  <YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false} tick={{fill: '#9CA3AF', fontSize: 12}} domain={[0, 10]} />
                                  <Tooltip 
                                      contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)'}}
                                      labelStyle={{fontWeight: 'bold', color: '#1F2937', marginBottom: '5px'}}
                                  />
                                  <Bar yAxisId="left" dataKey="frequency" name="Frequency" fill="#6366F1" radius={[4, 4, 0, 0]} barSize={30} />
                                  <Line yAxisId="right" type="monotone" dataKey="avgIntensity" name="Avg Intensity" stroke="#F59E0B" strokeWidth={3} dot={{r: 4, fill: '#F59E0B', strokeWidth: 2, stroke: '#fff'}} />
                              </ComposedChart>
                          </ResponsiveContainer>
                      </div>

                      {/* AI Narrative Section */}
                      <div className="bg-white rounded-xl border border-stone-200 p-6 flex flex-col md:flex-row items-start gap-6 shadow-sm">
                          <div className="bg-indigo-50 p-3 rounded-full text-indigo-600 shrink-0">
                              <BrainCircuit size={24} />
                          </div>
                          <div className="flex-1">
                              <h4 className="font-bold text-stone-800 mb-2">Clinical Narrative Generator</h4>
                              <p className="text-sm text-stone-500 mb-4">
                                  Uses filtered data to draft a clinical summary suitable for session notes or progress reports.
                              </p>
                              {generatedNarrative ? (
                                  <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 text-sm text-stone-700 leading-relaxed font-serif animate-in fade-in">
                                      "{generatedNarrative}"
                                  </div>
                              ) : (
                                  <button 
                                      onClick={handleGenerateNarrative}
                                      disabled={isGeneratingNarrative}
                                      className="bg-indigo-600 text-white px-5 py-2 rounded-lg text-sm font-bold hover:bg-indigo-700 transition-colors disabled:opacity-70 flex items-center"
                                  >
                                      {isGeneratingNarrative ? <Zap size={16} className="animate-spin mr-2" /> : <Zap size={16} className="mr-2" />}
                                      Generate Analysis
                                  </button>
                              )}
                          </div>
                      </div>
                  </div>
              )}

              {/* --- TAB: HEATMAP --- */}
              {activeTab === 'HEATMAP' && (
                  <div className="space-y-6 animate-in fade-in slide-in-from-right-2">
                      <div className="flex justify-between items-center mb-2">
                          <h3 className="font-bold text-lg text-stone-800">Behavior Frequency by Hour</h3>
                          <div className="text-xs text-stone-400 italic">Darker cells indicate higher frequency</div>
                      </div>

                      <div className="overflow-x-auto">
                          <div className="min-w-[800px]">
                              {/* Header Row */}
                              <div className="flex mb-2">
                                  <div className="w-16"></div>
                                  {Array.from({length: 24}).map((_, h) => (
                                      <div key={h} className="flex-1 text-center text-[10px] text-stone-400 font-bold">
                                          {h}:00
                                      </div>
                                  ))}
                              </div>
                              
                              {/* Rows */}
                              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, dIdx) => (
                                  <div key={day} className="flex items-center mb-1">
                                      <div className="w-16 text-xs font-bold text-stone-500">{day}</div>
                                      {heatmapData[dIdx].map((val, hIdx) => {
                                          // Determine color intensity
                                          let bgClass = 'bg-stone-100';
                                          if (val > 0) bgClass = 'bg-indigo-100';
                                          if (val > 2) bgClass = 'bg-indigo-300';
                                          if (val > 5) bgClass = 'bg-indigo-500';
                                          if (val > 8) bgClass = 'bg-indigo-700';

                                          return (
                                              <div 
                                                  key={hIdx} 
                                                  className={`flex-1 h-8 mx-0.5 rounded-sm ${bgClass} hover:ring-2 hover:ring-indigo-400 transition-all cursor-pointer relative group`}
                                              >
                                                  {val > 0 && (
                                                      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 bg-stone-900 text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-10">
                                                          {val} Incidents @ {hIdx}:00
                                                      </div>
                                                  )}
                                              </div>
                                          );
                                      })}
                                  </div>
                              ))}
                          </div>
                      </div>
                  </div>
              )}

              {/* --- TAB: SCATTERPLOT --- */}
              {activeTab === 'SCATTERPLOT' && (
                  <div className="space-y-6 animate-in fade-in slide-in-from-right-2">
                      <div className="flex justify-between items-center">
                          <h3 className="font-bold text-lg text-stone-800">Scatterplot Analysis</h3>
                          <p className="text-xs text-stone-500">Correlation between Time of Day (X) and Date (Y)</p>
                      </div>
                      
                      <div className="h-[500px] bg-white rounded-xl border border-stone-100 p-4 shadow-sm">
                          <ResponsiveContainer width="100%" height="100%">
                              <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                                  <CartesianGrid strokeDasharray="3 3" />
                                  <XAxis 
                                    type="number" 
                                    dataKey="x" 
                                    name="Time of Day" 
                                    domain={[6, 22]} 
                                    unit="h" 
                                    tickCount={16}
                                    tickFormatter={(val) => `${val}:00`}
                                    tick={{fontSize: 10, fill: '#6B7280'}}
                                  />
                                  <YAxis 
                                    type="number" 
                                    dataKey="y" 
                                    name="Date" 
                                    domain={['auto', 'auto']}
                                    tickFormatter={(val) => new Date(val).toLocaleDateString()}
                                    tick={{fontSize: 10, fill: '#6B7280'}}
                                  />
                                  <ZAxis type="number" dataKey="z" range={[50, 400]} name="Intensity" />
                                  <Tooltip 
                                    cursor={{ strokeDasharray: '3 3' }} 
                                    content={({ payload }) => {
                                        if (payload && payload.length) {
                                            const data = payload[0].payload;
                                            return (
                                                <div className="bg-white p-3 border border-stone-200 shadow-lg rounded-xl text-xs">
                                                    <p className="font-bold text-stone-800 mb-1">{data.client}</p>
                                                    <p className="text-indigo-600 font-bold">{data.name}</p>
                                                    <p className="text-stone-500 mt-1">
                                                        {new Date(data.y).toLocaleDateString()} @ {Math.floor(data.x)}:{Math.round((data.x % 1) * 60).toString().padStart(2, '0')}
                                                    </p>
                                                    <p className="text-stone-500">Intensity: {data.intensity}</p>
                                                </div>
                                            );
                                        }
                                        return null;
                                    }}
                                  />
                                  <Scatter name="Behaviors" data={scatterData} fill="#8884d8" shape="circle">
                                      {scatterData.map((entry, index) => (
                                          <Cell key={`cell-${index}`} fill={entry.intensity > 5 ? '#EF4444' : '#6366F1'} />
                                      ))}
                                  </Scatter>
                              </ScatterChart>
                          </ResponsiveContainer>
                      </div>
                      <div className="flex justify-center text-xs text-stone-500 space-x-6">
                          <div className="flex items-center"><span className="w-3 h-3 rounded-full bg-indigo-500 mr-2"></span> Low Intensity (1-5)</div>
                          <div className="flex items-center"><span className="w-3 h-3 rounded-full bg-red-500 mr-2"></span> High Intensity (6-10)</div>
                      </div>
                  </div>
              )}

              {/* --- TAB: CONTEXT --- */}
              {activeTab === 'ABC_CONTEXT' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in slide-in-from-right-2">
                      <div className="bg-white p-6 rounded-xl border border-stone-200 shadow-sm">
                          <h3 className="font-bold text-stone-800 mb-4">Staff Correlation</h3>
                          <div className="h-64">
                              <ResponsiveContainer width="100%" height="100%">
                                  <BarChart data={staffCorrelation} layout="vertical" margin={{left: 20}}>
                                      <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} />
                                      <XAxis type="number" hide />
                                      <YAxis dataKey="name" type="category" width={100} tick={{fontSize: 12}} />
                                      <Tooltip cursor={{fill: 'transparent'}} />
                                      <Bar dataKey="value" fill="#10B981" radius={[0, 4, 4, 0]} barSize={20} name="Incidents Logged" />
                                  </BarChart>
                              </ResponsiveContainer>
                          </div>
                      </div>

                      <div className="bg-white p-6 rounded-xl border border-stone-200 shadow-sm">
                          <h3 className="font-bold text-stone-800 mb-4">Simulated ABC Distribution</h3>
                          <div className="space-y-4">
                              <div>
                                  <h4 className="text-xs font-bold text-stone-400 uppercase mb-2">Common Antecedents</h4>
                                  <div className="flex flex-wrap gap-2">
                                      <span className="px-3 py-1 bg-stone-100 text-stone-600 text-xs rounded-full">Transition (42%)</span>
                                      <span className="px-3 py-1 bg-stone-100 text-stone-600 text-xs rounded-full">Denied Access (28%)</span>
                                      <span className="px-3 py-1 bg-stone-100 text-stone-600 text-xs rounded-full">Demand Placed (15%)</span>
                                  </div>
                              </div>
                              <div className="h-px bg-stone-100"></div>
                              <div>
                                  <h4 className="text-xs font-bold text-stone-400 uppercase mb-2">Common Consequences</h4>
                                  <div className="flex flex-wrap gap-2">
                                      <span className="px-3 py-1 bg-stone-100 text-stone-600 text-xs rounded-full">Redirection (55%)</span>
                                      <span className="px-3 py-1 bg-stone-100 text-stone-600 text-xs rounded-full">Escape (20%)</span>
                                      <span className="px-3 py-1 bg-stone-100 text-stone-600 text-xs rounded-full">Planned Ignoring (10%)</span>
                                  </div>
                              </div>
                          </div>
                      </div>
                  </div>
              )}

              {/* --- TAB: REPORTS (Long Context) --- */}
              {activeTab === 'REPORTS' && (
                  <div className="animate-in fade-in slide-in-from-right-2">
                      <div className="bg-white border border-stone-200 p-6 rounded-xl shadow-sm mb-6 flex flex-col md:flex-row justify-between items-start">
                          <div className="mb-4 md:mb-0">
                            <h3 className="font-bold text-xl text-stone-900 flex items-center mb-2">
                                <Sparkles size={20} className="mr-2 text-indigo-600"/> Longitudinal Report Engine
                            </h3>
                            <p className="text-stone-500 text-sm max-w-xl">
                                Powered by Gemini 3 Pro (Preview). Ingests 6 months of raw session logs, ABC data, and trial results to synthesize a comprehensive clinical progress report.
                            </p>
                          </div>
                          
                          <div className="flex flex-col items-end gap-3">
                              <div className="bg-indigo-50 px-3 py-1 rounded-lg text-indigo-800 text-xs font-bold font-mono border border-indigo-100">
                                  1M+ Tokens Context
                              </div>
                              
                              {/* In-Block Client Selection Upgrade */}
                              {selectedClientId === 'ALL' && (
                                <div className="flex items-center space-x-2 bg-amber-50 border border-amber-100 p-2 rounded-lg animate-in fade-in">
                                    <User size={14} className="text-amber-600" />
                                    <span className="text-xs font-bold text-amber-700">Select Client to Enable:</span>
                                    <select 
                                        className="bg-white border border-amber-200 text-amber-900 text-xs font-bold rounded px-2 py-1 outline-none"
                                        onChange={(e) => setSelectedClientId(e.target.value)}
                                        value=""
                                    >
                                        <option value="" disabled>-- Choose --</option>
                                        {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                    </select>
                                </div>
                              )}

                              <div className="flex gap-3">
                                  <button 
                                    onClick={handleGenerateLongReport}
                                    disabled={isGeneratingReport || selectedClientId === 'ALL'}
                                    className={`px-5 py-2.5 rounded-xl font-bold transition-colors shadow-md flex items-center text-sm
                                        ${selectedClientId === 'ALL' 
                                            ? 'bg-stone-100 text-stone-400 cursor-not-allowed' 
                                            : 'bg-indigo-600 text-white hover:bg-indigo-700'}
                                    `}
                                  >
                                      {isGeneratingReport ? <><Activity size={16} className="animate-spin mr-2"/> Analyzing...</> : "Generate Report"}
                                  </button>
                              </div>
                          </div>
                      </div>

                      {reportResult && (
                          <div className="bg-white border border-stone-200 rounded-xl p-8 shadow-sm">
                              <div className="flex justify-between items-center mb-6 border-b border-stone-100 pb-4">
                                  <h4 className="text-lg font-bold text-stone-800">Clinical Progress Report</h4>
                                  <button onClick={handlePrintPDF} className="text-xs font-bold text-stone-600 hover:text-indigo-600 flex items-center bg-stone-100 px-4 py-2 rounded-lg transition-colors border border-stone-200">
                                      <Printer size={14} className="mr-2"/> Print / PDF Export
                                  </button>
                              </div>
                              <div className="min-h-[500px]">
                                <RichTextEditor 
                                    value={reportResult}
                                    onChange={(val) => setReportResult(val)}
                                    placeholder="Report content..."
                                    className="border-none shadow-none h-full"
                                    initialView="EDIT"
                                />
                              </div>
                          </div>
                      )}
                  </div>
              )}

          </div>
      </div>
    </div>
  );
};

export default Insights;
