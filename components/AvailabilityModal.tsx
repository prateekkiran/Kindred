
import React, { useState } from 'react';
import { Unavailability, Staff } from '../types';
import { X, Clock, Calendar, Check, AlertOctagon } from 'lucide-react';

interface AvailabilityModalProps {
  isOpen: boolean;
  onClose: () => void;
  staffList: Staff[];
  onSave: (block: Unavailability) => void;
}

const AvailabilityModal: React.FC<AvailabilityModalProps> = ({ isOpen, onClose, staffList, onSave }) => {
  const [staffId, setStaffId] = useState(staffList[0]?.id || '');
  const [type, setType] = useState<'PTO' | 'SICK' | 'ADMIN' | 'LUNCH' | 'OTHER'>('PTO');
  const [reason, setReason] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('17:00');
  const [isAllDay, setIsAllDay] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = () => {
    if (!staffId || !date) return;

    const start = new Date(`${date}T${isAllDay ? '00:00' : startTime}`);
    const end = new Date(`${date}T${isAllDay ? '23:59' : endTime}`);

    const newBlock: Unavailability = {
        id: Math.random().toString(),
        staffId,
        startTime: start.toISOString(),
        endTime: end.toISOString(),
        reason: reason || type,
        type
    };

    onSave(newBlock);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="px-6 py-4 border-b border-stone-100 flex justify-between items-center bg-stone-50">
          <div>
             <h3 className="font-bold text-lg text-stone-800">Block Time</h3>
             <p className="text-xs text-stone-500">Record staff unavailability</p>
          </div>
          <button onClick={onClose} className="text-stone-400 hover:text-stone-600 transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="p-6 space-y-4">
            <div>
                <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Staff Member</label>
                <select 
                    value={staffId}
                    onChange={(e) => setStaffId(e.target.value)}
                    className="w-full p-3 bg-white border border-stone-200 rounded-xl outline-none"
                >
                    {staffList.map(s => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
                <div>
                    <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Type</label>
                    <select 
                        value={type}
                        onChange={(e) => setType(e.target.value as any)}
                        className="w-full p-3 bg-white border border-stone-200 rounded-xl outline-none"
                    >
                        <option value="PTO">PTO / Vacation</option>
                        <option value="SICK">Sick Leave</option>
                        <option value="ADMIN">Admin Block</option>
                        <option value="LUNCH">Lunch Break</option>
                        <option value="OTHER">Other</option>
                    </select>
                </div>
                <div>
                    <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Reason</label>
                    <input 
                        type="text" 
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder="Optional details..."
                        className="w-full p-3 bg-white border border-stone-200 rounded-xl outline-none"
                    />
                </div>
            </div>

            <div>
                <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Date</label>
                <div className="relative">
                    <Calendar className="absolute left-3 top-3.5 text-stone-400" size={16} />
                    <input 
                        type="date"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="w-full pl-10 p-3 bg-white border border-stone-200 rounded-xl outline-none"
                    />
                </div>
            </div>

            <div className="flex items-center space-x-2 mb-2">
                <input 
                    type="checkbox" 
                    id="allDay" 
                    checked={isAllDay} 
                    onChange={(e) => setIsAllDay(e.target.checked)}
                    className="rounded text-indigo-600" 
                />
                <label htmlFor="allDay" className="text-sm font-bold text-stone-700 cursor-pointer">All Day Event</label>
            </div>

            {!isAllDay && (
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Start Time</label>
                        <input 
                            type="time"
                            value={startTime}
                            onChange={(e) => setStartTime(e.target.value)}
                            className="w-full p-3 bg-white border border-stone-200 rounded-xl outline-none"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-stone-500 uppercase mb-2">End Time</label>
                        <input 
                            type="time"
                            value={endTime}
                            onChange={(e) => setEndTime(e.target.value)}
                            className="w-full p-3 bg-white border border-stone-200 rounded-xl outline-none"
                        />
                    </div>
                </div>
            )}
        </div>

        <div className="px-6 py-4 bg-stone-50 border-t border-stone-100 flex justify-end space-x-3">
            <button onClick={onClose} className="px-4 py-2 text-stone-500 font-bold hover:text-stone-700">Cancel</button>
            <button 
                onClick={handleSubmit}
                className="bg-stone-900 text-white px-6 py-2 rounded-xl font-bold hover:bg-stone-800 transition-colors shadow-lg flex items-center"
            >
                <AlertOctagon size={18} className="mr-2" /> Block Time
            </button>
        </div>
      </div>
    </div>
  );
};

export default AvailabilityModal;
