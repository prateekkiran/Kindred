
import React, { useRef } from 'react';
import { Camera, Cat, Dog, Rabbit, Bird, Fish, Turtle, Bug, Snail, Upload } from 'lucide-react';

interface AvatarSelectorProps {
  currentAvatar: string | undefined;
  onSelect: (avatar: string) => void;
  allowUpload?: boolean;
}

const ANIMALS = [
  { id: 'cat', icon: Cat, color: 'bg-orange-100 text-orange-600' },
  { id: 'dog', icon: Dog, color: 'bg-amber-100 text-amber-600' },
  { id: 'rabbit', icon: Rabbit, color: 'bg-emerald-100 text-emerald-600' },
  { id: 'bird', icon: Bird, color: 'bg-sky-100 text-sky-600' },
  { id: 'fish', icon: Fish, color: 'bg-blue-100 text-blue-600' },
  { id: 'turtle', icon: Turtle, color: 'bg-lime-100 text-lime-600' },
  { id: 'bug', icon: Bug, color: 'bg-rose-100 text-rose-600' },
  { id: 'snail', icon: Snail, color: 'bg-violet-100 text-violet-600' },
];

export const AvatarSelector: React.FC<AvatarSelectorProps> = ({ currentAvatar, onSelect, allowUpload = false }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        onSelect(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const isInternalAvatar = (url: string | undefined) => {
      return url?.startsWith('internal:');
  };

  const getInternalIcon = (id: string) => {
      const animal = ANIMALS.find(a => a.id === id);
      if (!animal) return null;
      const Icon = animal.icon;
      return <Icon size={32} />;
  };

  return (
    <div className="space-y-4">
        <div className="flex items-center space-x-4">
            <div className={`w-20 h-20 rounded-full flex items-center justify-center border-4 border-white shadow-lg overflow-hidden ${!currentAvatar?.startsWith('data:') ? 'bg-stone-100' : ''}`}>
                {currentAvatar?.startsWith('data:') ? (
                    <img src={currentAvatar} alt="Profile" className="w-full h-full object-cover" />
                ) : isInternalAvatar(currentAvatar) ? (
                    <div className={`w-full h-full flex items-center justify-center ${ANIMALS.find(a => a.id === currentAvatar?.split(':')[1])?.color}`}>
                        {getInternalIcon(currentAvatar?.split(':')[1] || '')}
                    </div>
                ) : (
                    <div className="text-stone-300"><Camera size={32} /></div>
                )}
            </div>
            
            {allowUpload && (
                <div>
                    <button 
                        onClick={() => fileInputRef.current?.click()}
                        className="px-4 py-2 bg-white border border-stone-200 rounded-xl text-xs font-bold text-stone-700 hover:bg-stone-50 flex items-center shadow-sm"
                    >
                        <Upload size={14} className="mr-2" /> Upload Photo
                    </button>
                    <input 
                        type="file" 
                        ref={fileInputRef} 
                        onChange={handleFileUpload} 
                        className="hidden" 
                        accept="image/*"
                    />
                    <p className="text-[10px] text-stone-400 mt-1">JPG, PNG max 2MB</p>
                </div>
            )}
        </div>

        <div>
            <label className="block text-[10px] font-bold text-stone-400 uppercase mb-2">Choose Avatar</label>
            <div className="flex flex-wrap gap-3">
                {ANIMALS.map(animal => (
                    <button
                        key={animal.id}
                        onClick={() => onSelect(`internal:${animal.id}`)}
                        className={`w-12 h-12 rounded-full flex items-center justify-center transition-all hover:scale-110 ${animal.color} ${currentAvatar === `internal:${animal.id}` ? 'ring-2 ring-offset-2 ring-stone-900' : ''}`}
                    >
                        <animal.icon size={20} />
                    </button>
                ))}
            </div>
        </div>
    </div>
  );
};
        