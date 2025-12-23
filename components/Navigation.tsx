
import React from 'react';
import { LayoutDashboard, Calendar, FileText, Activity, ShieldCheck, Users, Briefcase, Bell, Search, UserCheck, Settings, Lightbulb, Hexagon, CreditCard } from 'lucide-react';

interface NavigationProps {
  currentTab: string;
  onTabChange: (tab: string) => void;
  onOpenNotifications: () => void;
  onOpenCommandPalette: () => void;
  unreadCount: number;
  isPrivacyMode: boolean;
  onTogglePrivacy: () => void;
}

const Navigation: React.FC<NavigationProps> = ({ currentTab, onTabChange, onOpenNotifications, onOpenCommandPalette, unreadCount }) => {
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'clients', label: 'Clients', icon: Users },
    { id: 'schedule', label: 'Schedule', icon: Calendar },
    { id: 'clinical', label: 'Clinical Flow', icon: Activity },
    { id: 'insights', label: 'Insights & Analytics', icon: Lightbulb },
    { id: 'supervision', label: 'Supervision', icon: UserCheck },
    { id: 'team', label: 'Staff & Payroll', icon: Briefcase },
    { id: 'billing', label: 'Billing & AR', icon: FileText },
    { id: 'payers', label: 'Payer Master', icon: CreditCard },
    { id: 'compliance', label: 'Compliance', icon: ShieldCheck },
  ];

  return (
    <nav className="fixed left-0 top-0 h-screen bg-white border-r border-stone-200 z-50 flex flex-col transition-all duration-300 ease-in-out group w-20 hover:w-64 shadow-xl overflow-hidden">
      {/* Brand Header */}
      <div className="h-16 flex items-center px-4 border-b border-stone-100 flex-shrink-0 bg-stone-50/50 backdrop-blur">
        <div className="flex items-center min-w-[200px]">
            <div className="w-10 h-10 bg-gradient-to-br from-indigo-600 to-violet-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-200 flex-shrink-0 relative overflow-hidden">
                <Hexagon size={24} className="absolute opacity-20 rotate-12 scale-150" />
                <span className="font-bold text-xl relative z-10">K</span>
            </div>
            <div className="ml-3 flex flex-col justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 delay-75 transform -translate-x-4 group-hover:translate-x-0">
                <span className="font-extrabold text-xl bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-violet-600 whitespace-nowrap tracking-tight">
                    Kindred
                </span>
                <span className="text-[9px] text-stone-400 font-bold uppercase tracking-widest leading-none">PracticeOS</span>
            </div>
        </div>
      </div>
      
      {/* Search Trigger */}
      <div className="px-3 py-4 flex-shrink-0 space-y-2">
         <button 
           onClick={onOpenCommandPalette}
           className="w-full bg-stone-50 border border-stone-200 text-stone-400 rounded-xl p-2.5 flex items-center hover:bg-white hover:border-stone-300 transition-all overflow-hidden"
           title="Search (Ctrl+K)"
         >
             <Search size={20} className="flex-shrink-0 text-stone-500" />
             <div className="ml-3 flex items-center justify-between flex-1 opacity-0 group-hover:opacity-100 transition-all duration-300 whitespace-nowrap">
                 <span className="text-sm">Search...</span>
                 <div className="flex space-x-1">
                     <kbd className="bg-white border border-stone-200 rounded px-1.5 text-[10px] font-bold text-stone-500">Ctrl</kbd>
                     <kbd className="bg-white border border-stone-200 rounded px-1.5 text-[10px] font-bold text-stone-500">K</kbd>
                 </div>
             </div>
         </button>
      </div>

      {/* Nav Items */}
      <div className="flex-1 py-2 space-y-1 overflow-y-auto overflow-x-hidden px-3">
        {navItems.map((item) => {
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={`w-full flex items-center px-2.5 py-3 rounded-xl transition-all duration-200 group/item relative overflow-hidden
                ${isActive ? 'text-indigo-600 bg-indigo-50 shadow-sm' : 'text-stone-500 hover:text-stone-800 hover:bg-stone-50'}
              `}
              title={item.label}
            >
              <item.icon size={22} className={`flex-shrink-0 transition-transform duration-300 ${isActive ? 'scale-110' : 'group-hover/item:scale-110'}`} />
              <span className={`ml-3 font-medium text-sm whitespace-nowrap opacity-0 group-hover:opacity-100 transition-all duration-300 transform -translate-x-4 group-hover:translate-x-0 ${isActive ? 'font-bold' : ''}`}>
                  {item.label}
              </span>
              
              {/* Active Indicator Dot (Collapsed View) */}
              {isActive && (
                  <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-indigo-600 rounded-r-full group-hover:hidden transition-all"></div>
              )}
            </button>
          );
        })}
      </div>

      <div className="px-3 pb-2 flex-shrink-0">
         <button
            onClick={() => onTabChange('settings')}
            className={`w-full flex items-center px-2.5 py-3 rounded-xl transition-all duration-200 relative overflow-hidden
                ${currentTab === 'settings' ? 'text-indigo-600 bg-indigo-50' : 'text-stone-500 hover:text-stone-800 hover:bg-stone-50'}
            `}
            title="Settings"
         >
            <Settings size={22} className="flex-shrink-0" />
            <span className="ml-3 font-medium text-sm whitespace-nowrap opacity-0 group-hover:opacity-100 transition-all duration-300 transform -translate-x-4 group-hover:translate-x-0">
                Settings
            </span>
         </button>
      </div>

      {/* Footer Profile */}
      <div className="p-4 border-t border-stone-100 flex-shrink-0 bg-stone-50/50">
        <button 
            onClick={onOpenNotifications}
            className="w-full flex items-center px-2 py-2 text-stone-500 hover:bg-white hover:shadow-sm rounded-lg transition-all mb-3 relative overflow-hidden"
            title="Notifications"
        >
            <div className="relative flex-shrink-0">
                <Bell size={20} />
                {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white animate-pulse"></span>
                )}
            </div>
            <div className="ml-3 flex items-center justify-between flex-1 opacity-0 group-hover:opacity-100 transition-all duration-300 whitespace-nowrap overflow-hidden">
                <span className="text-sm font-medium">Notifications</span>
                {unreadCount > 0 && (
                    <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                        {unreadCount}
                    </span>
                )}
            </div>
        </button>

        <div className="flex items-center overflow-hidden pt-1">
          <div className="w-9 h-9 rounded-full bg-stone-200 overflow-hidden flex-shrink-0 border-2 border-white shadow-sm">
             <img src="https://i.pravatar.cc/150?u=st4" alt="User" className="w-full h-full object-cover" />
          </div>
          <div className="ml-3 opacity-0 group-hover:opacity-100 transition-all duration-300 whitespace-nowrap">
            <p className="text-sm font-bold text-stone-900">Dr. Smith</p>
            <p className="text-[10px] font-bold text-stone-400 uppercase tracking-wide">Clinical Director</p>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navigation;
