
import React, { useState } from 'react';
import { Staff, Session, Unavailability, SystemSettings } from '../types';
import { DollarSign, Clock, Users, Download, Lock, CheckCircle2, Search, ArrowRight, Calendar, Sparkles } from 'lucide-react';
import PayrollApprovalModal from '../components/PayrollApprovalModal';
import { auditPayrollWithThinking } from '../services/geminiService';

interface PayrollProps {
  staffList: Staff[];
  sessions: Session[];
  unavailability: Unavailability[];
  settings: SystemSettings;
}

const Payroll: React.FC<PayrollProps> = ({ staffList, sessions, unavailability, settings }) => {
  const [payPeriodStart, setPayPeriodStart] = useState(() => {
      const d = new Date();
      d.setDate(d.getDate() - 14);
      return d.toISOString().split('T')[0];
  });
  const [payPeriodEnd, setPayPeriodEnd] = useState(new Date().toISOString().split('T')[0]);
  const [status, setStatus] = useState<'DRAFT' | 'APPROVED' | 'PAID'>('DRAFT');
  const [isApprovalModalOpen, setIsApprovalModalOpen] = useState(false);
  const [auditResult, setAuditResult] = useState<string | null>(null);
  const [isAuditing, setIsAuditing] = useState(false);
  const [expandedStaffId, setExpandedStaffId] = useState<string | null>(null);

  // Payroll Calculation Logic (Reused)
  const calculatePayroll = (staffId: string) => {
      const start = new Date(payPeriodStart).getTime();
      const end = new Date(payPeriodEnd).getTime() + 86400000;

      const staffSessions = sessions.filter(s => {
          const sTime = new Date(s.startTime).getTime();
          return s.staffId === staffId && s.status === 'COMPLETED' && sTime >= start && sTime < end;
      });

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
              rate: staffList.find(st => st.id === staffId)?.role === 'BCBA' ? settings.rate97155 : settings.rate97153,
              mileage: s.travelMinutes ? s.travelMinutes * 0.8 : 0
          })),
          ...staffBlocks.map(b => ({
              id: b.id,
              date: b.startTime,
              description: `${b.type}: ${b.reason}`,
              hours: (new Date(b.endTime).getTime() - new Date(b.startTime).getTime()) / 3600000,
              type: 'NON_BILLABLE',
              rate: 25,
              mileage: 0
          }))
      ].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

      const totalHours = entries.reduce((acc, e) => acc + e.hours, 0);
      const overtimeHours = Math.max(0, totalHours - 40);
      const grossPay = entries.reduce((acc, e) => acc + e.hours * e.rate, 0);
      const mileagePay = entries.reduce((acc, e) => acc + e.mileage * 0.67, 0);

      return { entries, totalHours, overtimeHours, grossPay, mileagePay, totalPay: grossPay + mileagePay };
  };

  const consolidatedData = staffList.map(s => ({
      ...s,
      payroll: calculatePayroll(s.id)
  }));

  const totals = consolidatedData.reduce((acc, s) => ({
      hours: acc.hours + s.payroll.totalHours,
      ot: acc.ot + s.payroll.overtimeHours,
      payout: acc.payout + s.payroll.totalPay
  }), { hours: 0, ot: 0, payout: 0 });

  const handleAIAudit = async () => {
      setIsAuditing(true);
      const summary = {
          totalStaff: staffList.length,
          totalPayout: totals.payout,
          overtimeCount: consolidatedData.filter(s => s.payroll.overtimeHours > 0).length,
          highEarners: consolidatedData.filter(s => s.payroll.totalPay > 2000).map(s => s.name)
      };
      const result = await auditPayrollWithThinking(summary);
      setAuditResult(result);
      setIsAuditing(false);
  };

  return (
    <div className="p-8 max-w-7xl mx-auto h-full flex flex-col">
      <header className="mb-8 flex justify-between items-center">
        <div>
           <h1 className="text-3xl font-bold text-stone-900 flex items-center">
               <DollarSign className="mr-3 text-emerald-600" size={32} /> Payroll Operations
           </h1>
           <p className="text-stone-500 mt-2">Manage timesheets, reimbursements, and final approvals.</p>
        </div>
        <div className="flex items-center space-x-3">
            <div className="bg-stone-100 p-1 rounded-xl flex items-center px-3 space-x-2">
                <Calendar size={16} className="text-stone-500" />
                <input type="date" value={payPeriodStart} onChange={e => setPayPeriodStart(e.target.value)} className="bg-transparent text-xs font-bold w-24 outline-none"/>
                <ArrowRight size={14} className="text-stone-400" />
                <input type="date" value={payPeriodEnd} onChange={e => setPayPeriodEnd(e.target.value)} className="bg-transparent text-xs font-bold w-24 outline-none"/>
            </div>
            
            {status === 'DRAFT' ? (
                <button 
                    onClick={() => setIsApprovalModalOpen(true)}
                    className="bg-indigo-600 text-white px-4 py-2 rounded-xl font-bold hover:bg-indigo-700 transition-colors shadow-lg flex items-center"
                >
                    <Lock size={18} className="mr-2" /> Approve Run
                </button>
            ) : (
                <span className="bg-emerald-100 text-emerald-700 px-4 py-2 rounded-xl font-bold border border-emerald-200 flex items-center">
                    <CheckCircle2 size={18} className="mr-2" /> {status}
                </span>
            )}
        </div>
      </header>

      {/* Totals Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm flex justify-between items-center">
              <div>
                  <p className="text-xs font-bold text-stone-400 uppercase">Total Payout</p>
                  <h3 className="text-3xl font-bold text-emerald-600">${totals.payout.toFixed(2)}</h3>
              </div>
              <div className="p-3 bg-emerald-50 rounded-xl text-emerald-600"><DollarSign size={24}/></div>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm flex justify-between items-center">
              <div>
                  <p className="text-xs font-bold text-stone-400 uppercase">Total Hours</p>
                  <h3 className="text-3xl font-bold text-stone-800">{totals.hours.toFixed(1)}</h3>
                  <p className="text-xs text-amber-600 font-bold">{totals.ot.toFixed(1)} OT Hrs</p>
              </div>
              <div className="p-3 bg-stone-50 rounded-xl text-stone-500"><Clock size={24}/></div>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm">
              <div className="flex justify-between items-start mb-2">
                  <p className="text-xs font-bold text-stone-400 uppercase flex items-center"><Sparkles size={12} className="mr-1"/> AI Compliance Check</p>
                  <button onClick={handleAIAudit} className="text-indigo-600 text-xs font-bold hover:underline" disabled={isAuditing}>
                      {isAuditing ? 'Scanning...' : 'Run Audit'}
                  </button>
              </div>
              <p className="text-sm text-stone-600 leading-relaxed min-h-[40px]">
                  {auditResult || "Ready to scan for anomalies."}
              </p>
          </div>
      </div>

      <div className="flex-1 bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden flex flex-col">
          <div className="overflow-y-auto flex-1">
              <table className="w-full text-left border-collapse">
                  <thead className="bg-stone-50 text-xs font-bold text-stone-500 uppercase border-b border-stone-200 sticky top-0 z-10">
                      <tr>
                          <th className="p-4">Staff Member</th>
                          <th className="p-4">Regular Hrs</th>
                          <th className="p-4">OT Hrs</th>
                          <th className="p-4">Mileage</th>
                          <th className="p-4 text-right">Total Pay</th>
                          <th className="p-4"></th>
                      </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                      {consolidatedData.map(s => (
                          <React.Fragment key={s.id}>
                              <tr className="hover:bg-stone-50 transition-colors cursor-pointer" onClick={() => setExpandedStaffId(expandedStaffId === s.id ? null : s.id)}>
                                  <td className="p-4 font-bold text-stone-800">{s.name}</td>
                                  <td className="p-4 text-stone-600">{(s.payroll.totalHours - s.payroll.overtimeHours).toFixed(1)}</td>
                                  <td className={`p-4 font-bold ${s.payroll.overtimeHours > 0 ? 'text-amber-600' : 'text-stone-400'}`}>{s.payroll.overtimeHours.toFixed(1)}</td>
                                  <td className="p-4 text-stone-600">${s.payroll.mileagePay.toFixed(2)}</td>
                                  <td className="p-4 text-right font-bold text-emerald-700">${s.payroll.totalPay.toFixed(2)}</td>
                                  <td className="p-4 text-right text-stone-400 text-xs">{expandedStaffId === s.id ? 'Collapse' : 'Details'}</td>
                              </tr>
                              {expandedStaffId === s.id && (
                                  <tr className="bg-stone-50">
                                      <td colSpan={6} className="p-4">
                                          <div className="bg-white border border-stone-200 rounded-xl overflow-hidden">
                                              <table className="w-full text-xs text-left">
                                                  <thead className="bg-stone-100 font-bold text-stone-500">
                                                      <tr>
                                                          <th className="p-2">Date</th>
                                                          <th className="p-2">Description</th>
                                                          <th className="p-2">Type</th>
                                                          <th className="p-2">Hours</th>
                                                          <th className="p-2">Rate</th>
                                                          <th className="p-2">Total</th>
                                                      </tr>
                                                  </thead>
                                                  <tbody>
                                                      {s.payroll.entries.map((entry, idx) => (
                                                          <tr key={idx} className="border-b border-stone-50 last:border-0">
                                                              <td className="p-2">{new Date(entry.date).toLocaleDateString()}</td>
                                                              <td className="p-2 text-stone-600">{entry.description}</td>
                                                              <td className="p-2"><span className="bg-stone-100 px-1.5 py-0.5 rounded font-bold">{entry.type}</span></td>
                                                              <td className="p-2">{entry.hours.toFixed(2)}</td>
                                                              <td className="p-2">${entry.rate}</td>
                                                              <td className="p-2 font-bold">${(entry.hours * entry.rate).toFixed(2)}</td>
                                                          </tr>
                                                      ))}
                                                  </tbody>
                                              </table>
                                          </div>
                                      </td>
                                  </tr>
                              )}
                          </React.Fragment>
                      ))}
                  </tbody>
              </table>
          </div>
      </div>

      <PayrollApprovalModal 
        isOpen={isApprovalModalOpen}
        onClose={() => setIsApprovalModalOpen(false)}
        onApprove={() => setStatus('APPROVED')}
        periodStart={payPeriodStart}
        periodEnd={payPeriodEnd}
        summary={{
            totalStaff: staffList.length,
            totalHours: totals.hours,
            overtimeHours: totals.ot,
            totalPayout: totals.payout
        }}
      />
    </div>
  );
};

export default Payroll;
        