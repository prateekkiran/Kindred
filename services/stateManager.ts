
import { create } from 'zustand';
import { QueryClient } from '@tanstack/react-query';
import { Session } from '../types';

// 1. React Query Client
// This handles data fetching, caching, and background updates.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // Data is fresh for 5 minutes
      gcTime: 1000 * 60 * 60, // Garbage collect after 1 hour
      refetchOnWindowFocus: false, // Prevent aggressive refetching
    },
  },
});

// 2. Global UI Store (Zustand)
// This handles ephemeral UI state like selections, modals, and toasts.
interface UIState {
  // Session Note Selection
  selectedSessionId: string | null;
  selectedForBulk: Set<string>;
  
  // Actions
  setSelectedSessionId: (id: string | null) => void;
  toggleBulkSelection: (id: string) => void;
  selectAll: (ids: string[]) => void;
  clearSelection: () => void;
  
  // Toast Notification System
  toast: { message: string, type: 'success' | 'error' | 'info' } | null;
  showToast: (message: string, type: 'success' | 'error' | 'info') => void;
  hideToast: () => void;
}

export const useUIStore = create<UIState>((set) => ({
  selectedSessionId: null,
  selectedForBulk: new Set(),
  toast: null,

  setSelectedSessionId: (id) => set({ selectedSessionId: id }),

  toggleBulkSelection: (id) => set((state) => {
    const newSet = new Set(state.selectedForBulk);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    return { selectedForBulk: newSet };
  }),

  selectAll: (ids) => set({ selectedForBulk: new Set(ids) }),
  
  clearSelection: () => set({ selectedForBulk: new Set() }),

  showToast: (message, type) => {
      set({ toast: { message, type } });
      setTimeout(() => set({ toast: null }), 3000);
  },
  
  hideToast: () => set({ toast: null })
}));
