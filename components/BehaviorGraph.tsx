
import React from 'react';
import { ComposedChart, Line, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { BehaviorLog, BehaviorType } from '../types';

interface BehaviorGraphProps {
  logs: BehaviorLog[];
  behaviorName: string;
  type: BehaviorType;
}

const BehaviorGraph: React.FC<BehaviorGraphProps> = ({ logs, behaviorName, type }) => {
  // Aggregate logs by date
  const data = React.useMemo(() => {
    const grouped: Record<string, { date: string, value: number, count: number }> = {};
    
    // Sort logs by time
    const sorted = [...logs].sort((a, b) => a.timestamp - b.timestamp);
    
    sorted.forEach(log => {
        const date = new Date(log.timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
        if (!grouped[date]) {
            grouped[date] = { date, value: 0, count: 0 };
        }
        grouped[date].value += log.value;
        grouped[date].count += 1;
    });

    return Object.values(grouped);
  }, [logs]);

  if (data.length === 0) {
      return (
          <div className="h-64 flex flex-col items-center justify-center bg-stone-50 rounded-xl border border-stone-100 text-stone-400">
              <p>No behavior data logged.</p>
          </div>
      );
  }

  return (
    <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm">
      <div className="flex justify-between items-center mb-6">
        <div>
           <h3 className="font-bold text-stone-800">{behaviorName}</h3>
           <p className="text-xs text-stone-500 uppercase tracking-wide">
               {type === BehaviorType.DURATION ? 'Total Duration (Minutes)' : 'Total Frequency (Count)'}
           </p>
        </div>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
            <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fill: '#9CA3AF', fontSize: 11}} dy={10} />
            <YAxis axisLine={false} tickLine={false} tick={{fill: '#9CA3AF', fontSize: 11}} />
            <Tooltip 
                contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'}}
                cursor={{fill: '#F9FAFB'}}
            />
            <Bar dataKey="value" name="Value" barSize={20} fill={type === BehaviorType.FREQUENCY ? '#F59E0B' : '#6366F1'} radius={[4, 4, 0, 0]} />
            <Line type="monotone" dataKey="value" stroke="#9CA3AF" strokeWidth={2} dot={false} activeDot={false} strokeDasharray="5 5" />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default BehaviorGraph;
