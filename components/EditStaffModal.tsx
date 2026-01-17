
import React, { useState, useEffect } from 'react';
import { Staff } from '../types';
import { X, Save, User, Phone, MapPin, Mail, Award, Calendar } from 'lucide-react';
import { AvatarSelector } from './AvatarSelector';

interface EditStaffModalProps {
  isOpen: boolean;
  onClose: () => void;
  staff: Staff;
  onSave: (updatedStaff: Staff) => void;
}

const EditStaffModal: React.FC<EditStaffModalProps> = ({ isOpen, onClose, staff, onSave }) => {
  const [formData, setFormData] = useState<Staff>(staff);

  useEffect(() => {
    setFormData(staff);
  }, [staff, isOpen]);

  if (!isOpen) return null;

  const handleChange = (field: keyof Staff, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = () => {
    onSave(formData);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
        
        <div className="px-6 py-4 border-b border-stone-100 flex justify-between items-center bg-stone-50">
          <div>
             <h3 className="font-bold text-lg text-stone-900">Edit Staff Profile</h3>
             <p className="text-xs text-stone-500">Update personal and professional details for {staff.name}</p>
          </div>
          <button onClick={onClose} className="text-stone-400 hover:text-stone-600 transition-colors p-1 hover:bg-stone-200 rounded-full">
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 bg-warm-gray-10 space-y-8">
            
            <div className="space-y-4">
                <h4 className="text-xs font-bold text-stone-400 uppercase tracking-wide flex items-center">
                    <User size={14} className="mr-1.5"/> Personal Information
                </h4>
                
                <div className="bg-white p-4 rounded-xl border border-stone-200">
                    <AvatarSelector 
                        currentAvatar={formData.avatarUrl} 
                        onSelect={(url) => handleChange('avatarUrl', url)} 
                        allowUpload={false} 
                    />
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2">
                        <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Full Name</label>
                        <input type="text" value={formData.name} onChange={e => handleChange('name', e.target.value)} className="w-full p-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm" />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Role</label>
                        <select 
                            value={formData.role} 
                            onChange={e => handleChange('role', e.target.value)} 
                            className="w-full p-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm"
                        >
                            <option value="RBT">RBT</option>
                            <option value="BCBA">BCBA</option>
                            <option value="ADMIN">Admin</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Date of Birth</label>
                        <input type="date" value={formData.dob || ''} onChange={e => handleChange('dob', e.target.value)} className="w-full p-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm" />
                    </div>
                </div>
            </div>

            <div className="space-y-4">
                <h4 className="text-xs font-bold text-stone-400 uppercase tracking-wide flex items-center"><Phone size={14} className="mr-1.5"/> Contact & Location</h4>
                <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2">
                        <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Address</label>
                        <input type="text" value={formData.address || ''} onChange={e => handleChange('address', e.target.value)} className="w-full p-3 bg-white border border-stone-200 rounded-xl" placeholder="123 Staff Way" />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Email</label>
                        <input type="email" value={formData.email || ''} onChange={e => handleChange('email', e.target.value)} className="w-full p-3 bg-white border border-stone-200 rounded-xl" placeholder="email@clinic.com" />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Phone</label>
                        <input type="tel" value={formData.phone || ''} onChange={e => handleChange('phone', e.target.value)} className="w-full p-3 bg-white border border-stone-200 rounded-xl" placeholder="(555) 123-4567" />
                    </div>
                </div>
            </div>

            <div className="space-y-4">
                <h4 className="text-xs font-bold text-stone-400 uppercase tracking-wide flex items-center"><Award size={14} className="mr-1.5"/> Professional Identifiers</h4>
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-xs font-bold text-stone-500 uppercase mb-2">NPI</label>
                        <input type="text" value={formData.npi || ''} onChange={e => handleChange('npi', e.target.value)} className="w-full p-3 bg-white border border-stone-200 rounded-xl font-mono" />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-stone-500 uppercase mb-2">Taxonomy Code</label>
                        <input type="text" value={formData.taxonomyCode || ''} onChange={e => handleChange('taxonomyCode', e.target.value)} className="w-full p-3 bg-white border border-stone-200 rounded-xl font-mono" />
                    </div>
                </div>
            </div>
        </div>

        <div className="px-6 py-4 border-t border-stone-100 bg-stone-50 flex justify-end space-x-3">
            <button onClick={onClose} className="px-4 py-2 text-stone-500 font-bold hover:text-stone-700 hover:bg-stone-200 rounded-lg transition-colors">Cancel</button>
            <button onClick={handleSubmit} className="px-6 py-2 bg-stone-900 text-white font-bold rounded-xl hover:bg-stone-800 transition-colors shadow-lg flex items-center"><Save size={16} className="mr-2" /> Save Changes</button>
        </div>

      </div>
    </div>
  );
};

export default EditStaffModal;
