
import React from 'react';
import { X, Bell, AlertTriangle, ShieldAlert, HeartPulse, FileText, CheckCircle2, ChevronRight } from 'lucide-react';
import { Notification } from '../types';

interface NotificationPanelProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: Notification[];
  onNotificationClick: (notification: Notification) => void;
}

const NotificationPanel: React.FC<NotificationPanelProps> = ({ isOpen, onClose, notifications, onNotificationClick }) => {
  if (!isOpen) return null;

  const getIcon = (type: Notification['type'], category: Notification['category']) => {
    if (category === 'STAFF') return <HeartPulse className="text-red-500" size={18} />;
    if (category === 'BILLING') return <FileText className="text-amber-500" size={18} />;
    
    switch (type) {
      case 'WARNING': return <AlertTriangle className="text-amber-500" size={18} />;
      case 'ALERT': return <ShieldAlert className="text-red-500" size={18} />;
      case 'SUCCESS': return <CheckCircle2 className="text-emerald-500" size={18} />;
      default: return <Bell className="text-blue-500" size={18} />;
    }
  };

  const getBgColor = (type: Notification['type']) => {
    switch (type) {
      case 'WARNING': return 'bg-amber-50 border-amber-100 hover:bg-amber-100/50';
      case 'ALERT': return 'bg-red-50 border-red-100 hover:bg-red-100/50';
      case 'SUCCESS': return 'bg-emerald-50 border-emerald-100 hover:bg-emerald-100/50';
      default: return 'bg-white border-stone-100 hover:bg-stone-50';
    }
  };

  const unreadCount = notifications.filter(n => !n.isRead).length;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-stone-900/20 backdrop-blur-sm transition-opacity" onClick={onClose} />
      
      {/* Drawer */}
      <div className="relative w-full max-w-sm bg-white h-full shadow-2xl animate-in slide-in-from-right duration-300 flex flex-col border-l border-stone-200">
        <div className="p-5 border-b border-stone-100 flex justify-between items-center bg-stone-50">
          <div className="flex items-center space-x-2">
            <Bell size={20} className="text-stone-700" />
            <h2 className="font-bold text-stone-900">Notifications</h2>
            {unreadCount > 0 && (
              <span className="bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full animate-pulse">
                {unreadCount} New
              </span>
            )}
          </div>
          <button onClick={onClose} className="text-stone-400 hover:text-stone-700 transition-colors p-1 hover:bg-stone-200 rounded-full">
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-stone-50/30">
          {notifications.length === 0 ? (
            <div className="text-center py-10 text-stone-400">
              <p>No new notifications</p>
            </div>
          ) : (
            notifications.map(notification => (
              <div 
                key={notification.id} 
                onClick={() => onNotificationClick(notification)}
                className={`p-4 rounded-xl border transition-all cursor-pointer relative group
                  ${getBgColor(notification.type)} ${!notification.isRead ? 'border-l-4 border-l-indigo-500 shadow-sm' : ''}
                `}
              >
                {!notification.isRead && (
                  <div className="absolute top-4 right-4 w-2 h-2 bg-indigo-500 rounded-full" />
                )}
                
                <div className="flex items-start space-x-3">
                  <div className="mt-0.5 p-2 bg-white rounded-lg shadow-sm border border-stone-100 flex-shrink-0">
                     {getIcon(notification.type, notification.category)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className={`text-sm font-bold truncate ${notification.isRead ? 'text-stone-600' : 'text-stone-900'}`}>
                      {notification.title}
                    </h4>
                    <p className="text-xs text-stone-500 mt-1 leading-relaxed line-clamp-2">
                      {notification.message}
                    </p>
                    <div className="flex items-center justify-between mt-3">
                      <span className="text-[10px] text-stone-400 uppercase tracking-wide font-medium">
                        {new Date(notification.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                      </span>
                      {notification.actionLabel && (
                        <button className="flex items-center text-xs font-bold text-indigo-600 hover:text-indigo-800 transition-colors bg-white/50 px-2 py-1 rounded hover:bg-white border border-transparent hover:border-indigo-100">
                          {notification.actionLabel} <ChevronRight size={12} className="ml-1" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="p-4 border-t border-stone-100 bg-stone-50 text-center">
           <p className="text-[10px] text-stone-400">Click a notification to view details and mark as read.</p>
        </div>
      </div>
    </div>
  );
};

export default NotificationPanel;
