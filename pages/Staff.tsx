
import React, { useState, useEffect } from 'react';
import { Staff, Session, Unavailability, SystemSettings } from '../types';
import { HeartPulse, Clock, XCircle, Award, Briefcase, Search, Plus, FileText, Calendar, Download, AlertCircle, CheckCircle2, ArrowRight, Lock, CheckCircle, Sparkles, MapPin } from 'lucide-react';
import StaffDetailModal from '../components/StaffDetailModal';
import { auditPayrollWithThinking } from '../services/geminiService';

interface StaffPageProps {
  staffList: Staff[];
  onUpdateStaff?: (updatedStaff: Staff) => void;
  onAddStaff?: (newStaff: Staff) => void;
  sessions?: Session[];
  unavailability?: Unavailability[];
  settings?: SystemSettings;
}

const StaffPage: React.FC<StaffPageProps> = ({ 
    staffList, 
    onUpdateStaff, 
    onAddStaff,
    sessions = [],
    unavailability = [],
    settings = { rate97153: 80, rate97155: 120, otThreshold: 40, cancellationWindow: 24, clinicName: '' } 
}) => {
  const [activeTab, setActiveTab] = useState<'OVERVIEW' | 'PAYROLL'>('OVERVIEW');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStaff, setSelectedStaff] = useState<Staff | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [payrollStatus, setPayrollStatus] = useState<'DRAFT' | 'APPROVED' | 'PAID'>('DRAFT');
  const [auditResult, setAuditResult] = useState<string | null>(null);
  const [isAuditing, setIsAuditing] = useState(false);

  // Pay Period State - Default to last 14 days to ensure data visibility
  const [payPeriodStart, setPayPeriodStart] = useState(() => {
      const d = new Date();
      d.setDate(d.getDate() - 14);
      return d.toISOString().split('T')[0];
  });
  const [payPeriodEnd, setPayPeriodEnd] = useState(new Date().toISOString().split('T')[0]);

  // Reset payroll status when switching staff
  useEffect(() => {
      setPayrollStatus('DRAFT');
      setAuditResult(null);
  }, [selectedStaff?.id]);

  const filteredStaff = staffList.filter(s => 
    s.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    s.role.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getBurnoutColor = (score: number) => {
    if (score > 70) return 'text-inverse-02 bg-inverse-01'; // High Risk
    if (score > 40) return 'text-amber-600 bg-amber-50';
    return 'text-emerald-600 bg-emerald-50';
  };

  const handleEditClick = () => {
      setIsEditModalOpen(true);
  };

  const handleAddClick = () => {
      const newStaff: Staff = {
          id: Math.random().toString(36).substr(2, 9),
          name: '',
          role: 'RBT',
          burnoutScore: 0,
          weeklyHours: 40,
          cancellationRate: 0,
          credentials: [],
          avatarUrl: ''
      };
      setSelectedStaff(newStaff);
      setIsEditModalOpen(true);
  };

  const handleSaveStaff = (staff: Staff) => {
      const exists = staffList.some(s => s.id === staff.id);
      if (exists && onUpdateStaff) {
          onUpdateStaff(staff);
      } else if (!exists && onAddStaff) {
          onAddStaff(staff);
      }
      setSelectedStaff(staff);
  };

  const handleApprovePayroll = () => {
      // Direct state update for responsiveness, confirm is optional or could be custom modal
      if (window.confirm("Lock this pay period? Modifications will be restricted.")) {
          setPayrollStatus('APPROVED');
      }
  };

  const handleMarkPaid = () => {
      if (window.confirm("Mark these entries as PAID? This will update financial records.")) {
          setPayrollStatus('PAID');
      }
  };

  // --- PAYROLL LOGIC ---
  const generateTimesheet = (staffId: string) => {
      const start = new Date(payPeriodStart).getTime();
      const end = new Date(payPeriodEnd).getTime() + 86400000; // Include end date fully

      // Filter sessions
      const staffSessions = sessions.filter(s => {
          const sTime = new Date(s.startTime).getTime();
          return s.staffId === staffId && s.status === 'COMPLETED' && sTime >= start && sTime < end;
      });

      // Filter unavailability blocks (PTO/Admin)
      const staffBlocks = unavailability.filter(u => {
          const uTime = new Date(u.startTime).getTime();
          return u.staffId === staffId && (u.type === 'ADMIN' || u.type === 'PTO' || u.type === 'SICK') && uTime >= start && uTime < end;
      });

      const entries = [
          ...staffSessions.map(s => ({
              id: s.id,
              date: s.startTime,
              description: `Session: ${s.clientName}`,
              hours: s.durationMinutes / 60,
              type: 'BILLABLE',
              rate: s.staffId === selectedStaff?.id && selectedStaff?.role === 'BCBA' ? settings.rate97155 : settings.rate97153,
              mileage: s.travelMinutes ? s.travelMinutes * 0.8 : 0 // Approx miles
          })),
          ...staffBlocks.map(b => ({
              id: b.id,
              date: b.startTime,
              description: `${b.type}: ${b.reason}`,
              hours: (new Date(b.endTime).getTime() - new Date(b.startTime).getTime()) / 3600000,
              type: 'NON_BILLABLE',
              rate: 25, // Flat admin rate for proto
              mileage: 0
          }))
      ].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

      const totalHours = entries.reduce((acc, e) => acc + e.hours, 0);
      const regularHours = Math.min(totalHours, 40);
      const overtimeHours = Math.max(0, totalHours - 40);
      const totalMileage = entries.reduce((acc, e) => acc + e.mileage, 0);
      
      let grossPay = 0;
      entries.forEach(e => {
          grossPay += e.hours * e.rate;
      });
      if (overtimeHours > 0) {
          grossPay += overtimeHours * (25 * 0.5); 
      }
      
      const mileageReimbursement = totalMileage * 0.67; // IRS rate 2024

      return { entries, totalHours, regularHours, overtimeHours, grossPay, totalMileage, mileageReimbursement };
  };

  const handleAIAudit = async () => {
      if (!selectedStaff) return;
      setIsAuditing(true);
      const ts = generateTimesheet(selectedStaff.id);
      
      const auditPayload = {
          staffName: selectedStaff.name,
          totalHours: ts.totalHours,
          overtimeHours: ts.overtimeHours,
          entries: ts.entries.map(e => ({date: e.date, type: e.type, hours: e.hours})) // Simplified payload
      };

      const result = await auditPayrollWithThinking(auditPayload);
      setAuditResult(result);
      setIsAuditing(false);
  };

  const handleDownloadCSV = () => {
      if (!selectedStaff) return;
      const ts = generateTimesheet(selectedStaff.id);
      let csvContent = "data:text/csv;charset=utf-8,";
      csvContent += `Payroll Export for ${selectedStaff.name}\n`;
      csvContent += `Period: ${payPeriodStart} to ${payPeriodEnd}\n`;
      csvContent += `Status: ${payrollStatus}\n\n`;
      csvContent += "Date,Activity,Type,Hours,Rate,Mileage,Total\n";
      
      ts.entries.forEach(e => {
          const row = [
              new Date(e.date).toLocaleDateString(),
              `"${e.description.replace(/"/g, '""')}"`,
              e.type,
              e.hours.toFixed(2),
              e.rate.toFixed(2),
              e.mileage.toFixed(1),
              (e.hours * e.rate).toFixed(2)
          ].join(",");
          csvContent += row + "\n";
      });
      
      csvContent += `\n,,Total,${ts.totalHours.toFixed(2)},,${ts.totalMileage.toFixed(1)},${(ts.grossPay + ts.mileageReimbursement).toFixed(2)}\n`;
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", `Payroll_${selectedStaff.name.replace(/\s+/g, '_')}_${payPeriodStart}_${payPeriodEnd}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
  };

  return (
    <div className="p-8 max-w-7xl mx-auto h-full flex flex-col bg-warm-gray-10">
      <header className="mb-8 flex justify-between items-center">
        <div>
           <h1 className="text-3xl font-bold text-stone-900">Staff & Payroll Manager</h1>
           <p className="text-stone-500 mt-2">Manage workforce wellness, credentials, and compensation.</p>
        </div>
        <div className="flex items-center space-x-3">
            <div className="relative">
                <Search size={16} className="absolute left-3 top-3 text-stone-400" />
                <input 
                  type="text" 
                  placeholder="Search staff..." 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 pr-4 py-2 border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-100 outline-none text-sm bg-white"
                />
            </div>
            <button 
                onClick={handleAddClick}
                className="bg-stone-900 text-white px-4 py-2 rounded-xl font-bold hover:bg-stone-800 transition-colors shadow-lg shadow-stone-200 flex items-center"
            >
                <Plus size={18} className="mr-2" /> Add Member
            </button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 flex-1 overflow-hidden">
         {/* Staff List */}
         <div className="lg:col-span-2 overflow-y-auto pr-2">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredStaff.map(staff => (
                    <div 
                        key={staff.id} 
                        onClick={() => { setSelectedStaff(staff); setAuditResult(null); }}
                        className={`bg-white p-5 rounded-2xl border transition-all cursor-pointer hover:shadow-md group relative overflow-hidden
                            ${selectedStaff?.id === staff.id ? 'border-indigo-500 shadow-md ring-1 ring-indigo-500' : 'border-stone-200 hover:border-indigo-200'}
                        `}
                    >
                        {/* Burnout Indicator Bar */}
                        <div className="absolute top-0 left-0 right-0 h-1 bg-stone-100">
                            <div 
                                className={`h-full ${staff.burnoutScore > 70 ? 'bg-red-500' : staff.burnoutScore > 40 ? 'bg-amber-500' : 'bg-emerald-500'}`} 
                                style={{ width: `${staff.burnoutScore}%` }}
                            />
                        </div>

                        <div className="flex items-start justify-between mt-2">
                            <div className="flex items-center">
                                <div className="w-12 h-12 rounded-full bg-stone-100 overflow-hidden mr-3 border-2 border-white shadow-sm flex items-center justify-center">
                                    {staff.avatarUrl ? <img src={staff.avatarUrl} alt={staff.name} className="w-full h-full object-cover" /> : <span className="font-bold text-stone-300 text-lg">{staff.name.charAt(0)}</span>}
                                </div>
                                <div>
                                    <h3 className="font-bold text-stone-800">{staff.name}</h3>
                                    <p className="text-xs text-stone-500 font-medium">{staff.role}</p>
                                </div>
                            </div>
                            <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wide ${getBurnoutColor(staff.burnoutScore)}`}>
                                Fatigue: {staff.burnoutScore}%
                            </span>
                        </div>

                        <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
                            <div className="bg-stone-50 p-2 rounded-lg">
                                <span className="text-xs text-stone-400 block mb-1">Weekly Load</span>
                                <div className="font-bold text-stone-700 flex items-center">
                                    <Clock size={14} className="mr-1.5 text-indigo-400" />
                                    {staff.weeklyHours} hrs
                                </div>
                            </div>
                            <div className="bg-stone-50 p-2 rounded-lg">
                                <span className="text-xs text-stone-400 block mb-1">Cancel Rate</span>
                                <div className="font-bold text-stone-700 flex items-center">
                                    <XCircle size={14} className="mr-1.5 text-rose-400" />
                                    {staff.cancellationRate}%
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
         </div>

         {/* Detail View */}
         <div className="bg-white rounded-2xl border border-stone-200 shadow-sm flex flex-col h-full overflow-hidden">
            {selectedStaff && selectedStaff.name ? (
                <div className="flex flex-col h-full">
                    <div className="p-6 border-b border-stone-100 text-center bg-stone-50">
                         <div className="w-20 h-20 rounded-full bg-white mx-auto mb-3 shadow-sm border-2 border-white overflow-hidden flex items-center justify-center">
                             {selectedStaff.avatarUrl ? <img src={selectedStaff.avatarUrl} alt={selectedStaff.name} className="w-full h-full object-cover" /> : <span className="text-3xl font-bold text-stone-300">{selectedStaff.name.charAt(0)}</span>}
                         </div>
                         <h2 className="text-xl font-bold text-stone-900">{selectedStaff.name}</h2>
                         <span className="inline-block mt-1 px-3 py-1 bg-stone-200 text-stone-600 text-xs font-bold rounded-full">{selectedStaff.role}</span>
                         
                         <div className="flex justify-center space-x-4 mt-6">
                             <button onClick={() => setActiveTab('OVERVIEW')} className={`text-sm font-bold pb-2 border-b-2 transition-colors ${activeTab === 'OVERVIEW' ? 'border-stone-800 text-stone-800' : 'border-transparent text-stone-400 hover:text-stone-600'}`}>Profile</button>
                             <button onClick={() => setActiveTab('PAYROLL')} className={`text-sm font-bold pb-2 border-b-2 transition-colors ${activeTab === 'PAYROLL' ? 'border-stone-800 text-stone-800' : 'border-transparent text-stone-400 hover:text-stone-600'}`}>Payroll & Timesheets</button>
                         </div>
                    </div>

                    <div className="p-6 flex-1 overflow-y-auto space-y-6">
                        {activeTab === 'OVERVIEW' && (
                            <>
                                <div>
                                    <h4 className="text-sm font-bold text-stone-700 mb-3 flex items-center">
                                        <HeartPulse size={16} className="mr-2 text-stone-400" /> Wellness Status
                                    </h4>
                                    <div className="bg-white border border-stone-200 rounded-xl p-4">
                                        <div className="flex justify-between items-end mb-2">
                                            <span className="text-xs text-stone-500 font-bold uppercase">Current Fatigue Score</span>
                                            <span className={`text-2xl font-bold ${selectedStaff.burnoutScore > 70 ? 'text-inverse-02' : 'text-stone-800'}`}>
                                                {selectedStaff.burnoutScore}/100
                                            </span>
                                        </div>
                                        <div className="w-full bg-stone-100 h-2 rounded-full overflow-hidden mb-2">
                                            <div 
                                                className={`h-full rounded-full ${selectedStaff.burnoutScore > 70 ? 'bg-red-500' : 'bg-emerald-500'}`}
                                                style={{ width: `${selectedStaff.burnoutScore}%` }}
                                            />
                                        </div>
                                        <p className="text-xs text-stone-400">
                                            {selectedStaff.burnoutScore > 70 
                                                ? "High risk of turnover. Recommend reducing hours." 
                                                : "Workload is sustainable."}
                                        </p>
                                    </div>
                                </div>

                                <div>
                                    <h4 className="text-sm font-bold text-stone-700 mb-3 flex items-center">
                                        <Award size={16} className="mr-2 text-stone-400" /> Credentials
                                    </h4>
                                    <div className="flex flex-wrap gap-2">
                                        {selectedStaff.credentials?.map((cred, i) => (
                                            <span key={i} className="px-3 py-1.5 bg-indigo-50 text-indigo-700 border border-indigo-100 rounded-lg text-xs font-bold" title={`Expires: ${cred.expiryDate}`}>
                                                {cred.type}
                                            </span>
                                        ))}
                                    </div>
                                </div>

                                <div>
                                    <h4 className="text-sm font-bold text-stone-700 mb-3 flex items-center">
                                        <Briefcase size={16} className="mr-2 text-stone-400" /> Active Assignments
                                    </h4>
                                    <div className="space-y-2">
                                        <div className="flex justify-between p-3 bg-stone-50 rounded-lg text-sm">
                                            <span className="text-stone-600">Total Clients</span>
                                            <span className="font-bold">4</span>
                                        </div>
                                        <div className="flex justify-between p-3 bg-stone-50 rounded-lg text-sm">
                                            <span className="text-stone-600">Weekly Target</span>
                                            <span className="font-bold">{selectedStaff.weeklyHours} / 40 hrs</span>
                                        </div>
                                    </div>
                                </div>
                            </>
                        )}

                        {activeTab === 'PAYROLL' && (
                            <div className="animate-in fade-in slide-in-from-right-2 duration-300">
                                {(() => {
                                    const ts = generateTimesheet(selectedStaff.id);
                                    return (
                                        <div className="space-y-6">
                                            {/* Date Picker & Controls */}
                                            <div className="bg-stone-50 p-4 rounded-xl border border-stone-200">
                                                <div className="flex justify-between items-center mb-3">
                                                    <span className="text-xs font-bold text-stone-500 uppercase flex items-center">
                                                        <Calendar size={14} className="mr-1" /> Pay Period
                                                    </span>
                                                    {payrollStatus !== 'DRAFT' && (
                                                        <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${payrollStatus === 'PAID' ? 'bg-emerald-100 text-emerald-700' : 'bg-indigo-100 text-indigo-700'}`}>
                                                            {payrollStatus}
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="flex items-center space-x-2 bg-white p-1 rounded-lg border border-stone-100 mb-4">
                                                    <input 
                                                        type="date" 
                                                        value={payPeriodStart}
                                                        onChange={(e) => setPayPeriodStart(e.target.value)}
                                                        className="flex-1 p-2 bg-transparent text-xs font-medium outline-none"
                                                        disabled={payrollStatus !== 'DRAFT'}
                                                    />
                                                    <span className="text-stone-300"><ArrowRight size={14} /></span>
                                                    <input 
                                                        type="date" 
                                                        value={payPeriodEnd}
                                                        onChange={(e) => setPayPeriodEnd(e.target.value)}
                                                        className="flex-1 p-2 bg-transparent text-xs font-medium outline-none"
                                                        disabled={payrollStatus !== 'DRAFT'}
                                                    />
                                                </div>
                                                
                                                <div className="grid grid-cols-2 gap-2">
                                                    <div className="bg-white p-2 rounded-lg border border-stone-100">
                                                        <span className="text-[10px] text-stone-400 uppercase font-bold">Gross Service Pay</span>
                                                        <div className="text-sm font-bold text-stone-800">${ts.grossPay.toFixed(2)}</div>
                                                    </div>
                                                    <div className="bg-white p-2 rounded-lg border border-stone-100">
                                                        <span className="text-[10px] text-stone-400 uppercase font-bold">Expenses / Mileage</span>
                                                        <div className="text-sm font-bold text-emerald-600">+${ts.mileageReimbursement.toFixed(2)}</div>
                                                    </div>
                                                    <div className="col-span-2 bg-stone-800 p-2 rounded-lg text-white flex justify-between items-center">
                                                        <span className="text-[10px] uppercase font-bold">Total Payout</span>
                                                        <span className="text-lg font-bold">${(ts.grossPay + ts.mileageReimbursement).toFixed(2)}</span>
                                                    </div>
                                                </div>
                                                
                                                <div className="flex space-x-2 text-[10px] text-stone-500 font-bold mt-2">
                                                    <span className="bg-stone-200 px-2 py-1 rounded">Reg: {ts.regularHours.toFixed(1)}h</span>
                                                    <span className={`px-2 py-1 rounded ${ts.overtimeHours > 0 ? 'bg-amber-100 text-amber-700' : 'bg-stone-100'}`}>OT: {ts.overtimeHours.toFixed(1)}h</span>
                                                    <span className="bg-stone-100 px-2 py-1 rounded">Miles: {ts.totalMileage.toFixed(1)}</span>
                                                </div>
                                            </div>

                                            {/* AI Audit Action */}
                                            <div className="bg-support-01 border border-blue-200 rounded-xl p-4">
                                                <div className="flex justify-between items-center mb-2">
                                                    <h4 className="text-sm font-bold text-support-02 flex items-center">
                                                        <Sparkles size={16} className="mr-2" /> Payroll Intelligence
                                                    </h4>
                                                    {!auditResult && (
                                                        <button 
                                                            onClick={handleAIAudit}
                                                            disabled={isAuditing}
                                                            className="text-xs bg-white text-indigo-600 font-bold px-3 py-1.5 rounded-lg border border-blue-100 hover:bg-indigo-50 transition-colors flex items-center"
                                                        >
                                                            {isAuditing ? 'Analyzing...' : 'Run AI Audit'}
                                                        </button>
                                                    )}
                                                </div>
                                                {auditResult ? (
                                                    <p className="text-xs text-blue-800 leading-relaxed italic">
                                                        "{auditResult}"
                                                    </p>
                                                ) : (
                                                    <p className="text-xs text-blue-600">
                                                        Use Thinking Mode to scan for overtime risks, overlapping shifts, and non-compliance before approval.
                                                    </p>
                                                )}
                                            </div>

                                            {/* Timesheet Table */}
                                            <div>
                                                <div className="flex justify-between items-center mb-3">
                                                    <h4 className="text-sm font-bold text-stone-700 flex items-center">
                                                        <FileText size={16} className="mr-2 text-stone-400" /> Timesheet Details
                                                    </h4>
                                                </div>
                                                <div className="bg-white rounded-xl border border-stone-200 overflow-hidden shadow-sm">
                                                    <table className="w-full text-left text-sm">
                                                        <thead className="bg-stone-50 text-stone-500 text-xs font-bold uppercase border-b border-stone-200">
                                                            <tr>
                                                                <th className="p-3">Date</th>
                                                                <th className="p-3">Activity</th>
                                                                <th className="p-3 text-right">Hrs</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody className="divide-y divide-stone-200">
                                                            {ts.entries.length === 0 ? (
                                                                <tr>
                                                                    <td colSpan={3} className="p-6 text-center text-stone-400 italic">No activity recorded for this period.</td>
                                                                </tr>
                                                            ) : (
                                                                ts.entries.map((e, idx) => (
                                                                    <tr key={e.id + idx} className="hover:bg-stone-50">
                                                                        <td className="p-3 text-stone-600 font-mono text-xs whitespace-nowrap">
                                                                            {new Date(e.date).toLocaleDateString(undefined, {month:'numeric', day:'numeric'})}
                                                                        </td>
                                                                        <td className="p-3">
                                                                            <span className={`block font-bold text-xs flex items-center mb-0.5 ${e.type === 'BILLABLE' ? 'text-indigo-600' : 'text-amber-600'}`}>
                                                                                {e.type === 'BILLABLE' ? <CheckCircle2 size={10} className="mr-1"/> : <AlertCircle size={10} className="mr-1"/>}
                                                                                {e.type}
                                                                            </span>
                                                                            <span className="text-stone-700 text-xs line-clamp-1">{e.description}</span>
                                                                            {e.mileage > 0 && <span className="text-[10px] text-stone-400 flex items-center mt-0.5"><MapPin size={8} className="mr-1"/> {e.mileage.toFixed(1)} miles</span>}
                                                                        </td>
                                                                        <td className="p-3 text-right font-mono font-bold text-stone-700">
                                                                            {e.hours.toFixed(1)}
                                                                        </td>
                                                                    </tr>
                                                                ))
                                                            )}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            </div>

                                            {/* Actions */}
                                            <div className="flex space-x-2 pt-2 border-t border-stone-100">
                                                <button 
                                                    onClick={handleDownloadCSV}
                                                    disabled={ts.entries.length === 0}
                                                    className="flex-1 text-xs font-bold text-stone-600 hover:text-stone-800 flex items-center justify-center bg-stone-100 hover:bg-stone-200 px-3 py-2.5 rounded-xl transition-all disabled:opacity-50"
                                                >
                                                    <Download size={14} className="mr-2" /> Export CSV
                                                </button>
                                                {payrollStatus === 'DRAFT' && (
                                                    <button 
                                                        onClick={handleApprovePayroll}
                                                        disabled={ts.entries.length === 0}
                                                        className="flex-1 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 flex items-center justify-center px-3 py-2.5 rounded-xl transition-all disabled:opacity-50 disabled:bg-stone-300 disabled:cursor-not-allowed"
                                                    >
                                                        <Lock size={14} className="mr-2" /> Approve Run
                                                    </button>
                                                )}
                                                {payrollStatus === 'APPROVED' && (
                                                    <button 
                                                        onClick={handleMarkPaid}
                                                        className="flex-1 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 flex items-center justify-center px-3 py-2.5 rounded-xl transition-all"
                                                    >
                                                        <CheckCircle size={14} className="mr-2" /> Mark Paid
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })()}
                            </div>
                        )}
                    </div>
                    
                    {activeTab === 'OVERVIEW' && (
                        <div className="p-4 border-t border-stone-100">
                            <button 
                                onClick={handleEditClick}
                                className="w-full py-2.5 border border-stone-300 rounded-xl text-stone-600 font-bold hover:bg-stone-50 transition-colors"
                            >
                                Edit Profile
                            </button>
                        </div>
                    )}
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center h-full text-stone-300 p-8 text-center">
                    <div className="w-16 h-16 bg-stone-50 rounded-full flex items-center justify-center mb-4">
                        <Search size={32} className="text-stone-200" />
                    </div>
                    <p className="font-bold text-stone-400">Select a team member</p>
                    <p className="text-sm">or add a new employee</p>
                </div>
            )}
         </div>

         {selectedStaff && (
             <StaffDetailModal 
                isOpen={isEditModalOpen}
                onClose={() => setIsEditModalOpen(false)}
                staff={selectedStaff}
                onSave={handleSaveStaff}
             />
         )}
      </div>
    </div>
  );
};

export default StaffPage;
