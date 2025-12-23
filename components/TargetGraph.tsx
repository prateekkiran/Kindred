import React, { useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { Trial, TrialResponse } from '../types';

interface TargetGraphProps {
  trials: Trial[];
  targetName: string;
}

const TargetGraph: React.FC<TargetGraphProps> = ({ trials, targetName }) => {
  const data = useMemo(() => {
    let correctCount = 0;
    return trials.map((trial, index) => {
      if (trial.response === TrialResponse.CORRECT) {
        correctCount++;
      }
      return {
        trial: index + 1,
        accuracy: Math.round((correctCount / (index + 1)) * 100),
        response: trial.response
      };
    });
  }, [trials]);

  // Mastery Threshold (e.g. 80%)
  const MASTERY_THRESHOLD = 80;

  if (trials.length === 0) {
    return (
      <div className="h-64 flex flex-col items-center justify-center bg-stone-50 rounded-xl border border-stone-100 text-stone-400">
        <p>No data collected yet.</p>
        <span className="text-xs mt-1">Start logging trials to see trends.</span>
      </div>
    );
  }

  return (
    <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-sm">
      <div className="flex justify-between items-center mb-4">
        <div>
           <h4 className="text-sm font-bold text-stone-700">Real-Time Mastery Trend</h4>
           <p className="text-xs text-stone-500">{targetName}</p>
        </div>
        <div className="flex items-center text-xs space-x-3">
           <div className="flex items-center"><span className="w-2 h-2 rounded-full bg-emerald-500 mr-1"></span> Accuracy</div>
           <div className="flex items-center"><span className="w-2 h-2 rounded-full bg-stone-300 mr-1"></span> Target (80%)</div>
        </div>
      </div>
      
      <div className="h-48 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 5, right: 5, bottom: 5, left: -20 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f5f5f4" />
            <XAxis 
              dataKey="trial" 
              stroke="#a8a29e" 
              fontSize={10} 
              tickLine={false}
              label={{ value: 'Trials', position: 'insideBottom', offset: -5, fontSize: 10, fill: '#a8a29e' }}
            />
            <YAxis 
              stroke="#a8a29e" 
              fontSize={10} 
              tickLine={false} 
              domain={[0, 100]}
            />
            <Tooltip 
              contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)', fontSize: '12px' }}
            />
            <ReferenceLine y={MASTERY_THRESHOLD} stroke="#d6d3d1" strokeDasharray="3 3" />
            <Line 
              type="monotone" 
              dataKey="accuracy" 
              stroke="#10B981" 
              strokeWidth={3} 
              dot={{ r: 3, fill: '#10B981', strokeWidth: 0 }} 
              activeDot={{ r: 5 }} 
              animationDuration={500}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default TargetGraph;