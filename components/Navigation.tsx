
import React, { useState } from 'react';
import { LayoutDashboard, Calendar, FileText, Activity, ShieldCheck, Users, Briefcase, Bell, Search, UserCheck, Settings, Lightbulb, Hexagon, CreditCard, DollarSign, Building2, ChevronDown, ChevronRight, Hash, BookOpen } from 'lucide-react';

interface NavigationProps {
  currentTab: string;
  onTabChange: (tab: string) => void;
  onOpenNotifications: () => void;
  onOpenCommandPalette: () => void;
  unreadCount: number;
  isPrivacyMode: boolean;
  onTogglePrivacy: () => void;
}

type NavItemType = {
    id: string;
    label: string;
    icon: any;
    children?: { id: string; label: string; icon?: any }[];
};

const Navigation: React.FC<NavigationProps> = ({ currentTab, onTabChange, onOpenNotifications, onOpenCommandPalette, unreadCount }) => {
  const [expandedGroups, setExpandedGroups] = useState<string[]>(['admin']);

  const navItems: NavItemType[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'clients', label: 'Clients', icon: Users },
    { id: 'schedule', label: 'Schedule', icon: Calendar },
    { id: 'clinical', label: 'Clinical Flow', icon: Activity },
    { id: 'notes', label: 'Documentation', icon: BookOpen },
    { id: 'billing', label: 'Billing & AR', icon: FileText },
    { id: 'insights', label: 'Insights', icon: Lightbulb },
    { id: 'compliance', label: 'Compliance', icon: ShieldCheck },
    { 
        id: 'admin', 
        label: 'Administration', 
        icon: Briefcase,
        children: [
            { id: 'staff', label: 'Staff Roster', icon: Users },
            { id: 'payroll', label: 'Payroll Ops', icon: DollarSign }, 
            { id: 'supervision', label: 'Supervision', icon: UserCheck },
            { id: 'offices', label: 'Offices', icon: Building2 },
            { id: 'payers', label: 'Payer Master', icon: CreditCard },
            { id: 'rates', label: 'Fee Schedule', icon: Hash },
            { id: 'settings', label: 'System Settings', icon: Settings }
        ]
    }
  ];

  const toggleGroup = (groupId: string) => {
      setExpandedGroups(prev => 
          prev.includes(groupId) ? prev.filter(g => g !== groupId) : [...prev, groupId]
      );
  };

  const isGroupActive = (item: NavItemType) => {
      return item.children?.some(child => child.id === currentTab);
  };

  return (
    <nav className="fixed left-0 top-0 h-screen bg-white border-r-3 border-stone-800 z-50 flex flex-col transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group w-20 hover:w-72 shadow-pop overflow-visible">
      {/* Brand Header */}
      <div className="h-20 flex items-center px-4 border-b-3 border-stone-800 flex-shrink-0 bg-background">
        <div className="flex items-center min-w-[200px] group/brand cursor-pointer">
            <div className="w-12 h-12 bg-accent rounded-xl border-2 border-stone-800 flex items-center justify-center text-white shadow-pop-sm flex-shrink-0 relative overflow-hidden group-hover/brand:rotate-3 transition-transform">
                <Hexagon size={28} className="absolute opacity-20 rotate-12 scale-150 text-white" strokeWidth={2.5} />
                <span className="font-heading font-extrabold text-2xl relative z-10 text-white">K</span>
            </div>
            <div className="ml-4 flex flex-col justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 delay-75 transform -translate-x-4 group-hover:translate-x-0">
                <span className="font-heading font-bold text-2xl text-stone-800 tracking-tight leading-none">
                    Kindred
                </span>
                <span className="text-[10px] text-stone-500 font-bold uppercase tracking-widest leading-none mt-1">PracticeOS</span>
            </div>
        </div>
      </div>
      
      {/* Search Trigger */}
      <div className="px-3 py-6 flex-shrink-0 space-y-2 bg-background">
         <button 
           onClick={onOpenCommandPalette}
           className="w-full btn-candy bg-white text-stone-400 rounded-xl p-3 flex items-center overflow-hidden"
           title="Search (Ctrl+K)"
         >
             <Search size={24} className="flex-shrink-0 text-stone-800 icon-wiggle" strokeWidth={2.5} />
             <div className="ml-3 flex items-center justify-between flex-1 opacity-0 group-hover:opacity-100 transition-all duration-300 whitespace-nowrap">
                 <span className="text-sm font-bold text-stone-600">Search...</span>
                 <div className="flex space-x-1">
                     <kbd className="bg-stone-100 border-2 border-stone-300 rounded px-1.5 text-[10px] font-bold text-stone-500">Ctrl</kbd>
                     <kbd className="bg-stone-100 border-2 border-stone-300 rounded px-1.5 text-[10px] font-bold text-stone-500">K</kbd>
                 </div>
             </div>
         </button>
      </div>

      {/* Nav Items */}
      <div className="flex-1 py-2 space-y-2 overflow-y-auto overflow-x-hidden px-3 no-scrollbar bg-background">
        {navItems.map((item) => {
          // Check if item is a group or leaf
          if (item.children) {
              const isExpanded = expandedGroups.includes(item.id);
              const isActiveGroup = isGroupActive(item);
              
              return (
                  <div key={item.id} className="mb-2">
                      <button
                          onClick={() => toggleGroup(item.id)}
                          className={`w-full flex items-center px-3 py-3 rounded-xl border-2 transition-all duration-300 ease-bouncy group/item relative overflow-hidden
                              ${isActiveGroup 
                                ? 'bg-indigo-100 border-stone-800 text-indigo-900 shadow-pop-sm' 
                                : 'bg-transparent border-transparent hover:bg-white hover:border-stone-800 hover:shadow-pop-sm text-stone-600 hover:text-stone-900'}
                          `}
                      >
                          <div className={`p-1 rounded-full ${isActiveGroup ? 'bg-indigo-200' : 'bg-stone-200 group-hover/item:bg-tertiary'}`}>
                             <item.icon size={20} className="flex-shrink-0 text-stone-800 icon-wiggle" strokeWidth={2.5} />
                          </div>
                          <div className="ml-3 flex-1 flex items-center justify-between opacity-0 group-hover:opacity-100 transition-all duration-300 transform -translate-x-4 group-hover:translate-x-0">
                              <span className="font-heading font-bold text-sm whitespace-nowrap">{item.label}</span>
                              {isExpanded ? <ChevronDown size={16} strokeWidth={3} /> : <ChevronRight size={16} strokeWidth={3} />}
                          </div>
                      </button>
                      
                      {/* Children */}
                      <div className={`overflow-hidden transition-all duration-300 ${isExpanded ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'}`}>
                          <div className="ml-5 pl-4 border-l-2 border-stone-300 space-y-1 mt-1 group-hover:block hidden border-dashed">
                              {item.children.map(child => (
                                  <button
                                      key={child.id}
                                      onClick={() => onTabChange(child.id)}
                                      className={`w-full flex items-center px-3 py-2 rounded-lg transition-all text-xs font-bold border-2 border-transparent group/child
                                          ${currentTab === child.id 
                                            ? 'bg-white border-stone-800 text-stone-900 shadow-pop-sm -translate-y-0.5' 
                                            : 'text-stone-500 hover:text-stone-900 hover:bg-white/50'}
                                      `}
                                  >
                                      {child.icon && <child.icon size={14} className="mr-2 opacity-70 group-hover/child:scale-110 transition-transform" strokeWidth={2.5} />}
                                      <span>{child.label}</span>
                                  </button>
                              ))}
                          </div>
                      </div>
                  </div>
              );
          }

          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={`w-full flex items-center px-3 py-3 rounded-xl border-2 transition-all duration-300 ease-bouncy group/item relative overflow-hidden
                ${isActive 
                    ? 'bg-accent text-white border-stone-800 shadow-pop translate-x-[-2px] translate-y-[-2px] hover:shadow-pop-hover' 
                    : 'bg-transparent border-transparent hover:bg-white hover:border-stone-800 hover:shadow-pop-sm hover:-translate-y-0.5 text-stone-600 hover:text-stone-900'}
              `}
              title={item.label}
            >
              <div className={`p-1 rounded-full transition-colors ${isActive ? 'bg-white/20' : 'bg-stone-200 group-hover/item:bg-secondary'}`}>
                  <item.icon size={20} className={`flex-shrink-0 icon-wiggle ${isActive ? 'text-white' : 'text-stone-800'}`} strokeWidth={2.5} />
              </div>
              <span className={`ml-3 font-heading font-bold text-sm whitespace-nowrap opacity-0 group-hover:opacity-100 transition-all duration-300 transform -translate-x-4 group-hover:translate-x-0`}>
                  {item.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Footer Profile */}
      <div className="p-4 border-t-3 border-stone-800 flex-shrink-0 bg-stone-100">
        <button 
            onClick={onOpenNotifications}
            className="w-full flex items-center px-2 py-2 text-stone-600 rounded-xl transition-all mb-3 relative overflow-hidden btn-candy bg-white group"
            title="Notifications"
        >
            <div className="relative flex-shrink-0 bg-white border-2 border-stone-800 p-1.5 rounded-full shadow-[2px_2px_0px_0px_#1E293B] group-hover:rotate-12 transition-transform">
                <Bell size={18} strokeWidth={2.5} className="text-stone-900" />
                {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-3 h-3 bg-secondary rounded-full border-2 border-stone-800 animate-bounce"></span>
                )}
            </div>
            <div className="ml-3 flex items-center justify-between flex-1 opacity-0 group-hover:opacity-100 transition-all duration-300 whitespace-nowrap overflow-hidden">
                <span className="text-sm font-bold">Notifications</span>
                {unreadCount > 0 && (
                    <span className="bg-secondary text-stone-900 text-[10px] font-extrabold px-2 py-0.5 rounded-full border border-stone-800 shadow-sm">
                        {unreadCount}
                    </span>
                )}
            </div>
        </button>

        <div className="flex items-center overflow-hidden pt-1 cursor-pointer group/profile">
          <div className="w-10 h-10 rounded-full bg-tertiary overflow-hidden flex-shrink-0 border-2 border-stone-800 shadow-pop-sm group-hover/profile:rotate-3 transition-transform">
             <img src="https://i.pravatar.cc/150?u=st4" alt="User" className="w-full h-full object-cover grayscale contrast-125" />
          </div>
          <div className="ml-3 opacity-0 group-hover:opacity-100 transition-all duration-300 whitespace-nowrap">
            <p className="text-sm font-extrabold text-stone-900 font-heading">Dr. Smith</p>
            <p className="text-[10px] font-bold text-stone-500 uppercase tracking-wide bg-stone-200 px-2 py-0.5 rounded-full inline-block mt-0.5">Clinical Director</p>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navigation;
