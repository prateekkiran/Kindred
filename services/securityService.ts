
import { AuditLogEntry, Staff } from "../types"; // Keep types import if needed, or redefine
import { logAudit } from './auditService';
import { getSupabase } from './supabaseClient';

// Mock Current User (Simulating Auth)
export const CURRENT_USER: Partial<Staff> = {
    id: 'st4',
    name: 'David K. (BCBA)',
    role: 'BCBA'
};

// --- AUDIT LOGGING ---
export const logAuditAction = async (
    action: string,
    resourceType: string,
    resourceId: string,
    details: string,
    changes?: any
) => {
    const supabase = getSupabase();
    let userId = 'system';
    
    if (supabase) {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) userId = user.id;
    }

    const entry = {
        action,
        entityType: resourceType,
        entityId: resourceId,
        details: {
            message: details,
            changes,
            userId // Log user ID in details for now if not in schema column (though schema has user_id)
        }
    };
    
    // Log to Supabase via auditService
    await logAudit(entry);
    
    console.log('[AUDIT LOG]', entry);
    return entry;
};

export const getAuditLogs = async () => {
    // This should fetch from Supabase via auditService
    const { fetchAuditLogs } = await import('./auditService');
    return await fetchAuditLogs();
};

// --- RBAC ENGINE ---
export type Role = 'ADMIN' | 'BCBA' | 'RBT' | 'BILLING';

const PERMISSIONS: Record<Role, string[]> = {
    ADMIN: ['ALL'],
    BCBA: ['view_all', 'edit_clinical', 'approve_notes', 'view_billing'],
    RBT: ['view_assigned', 'edit_session', 'collect_data'],
    BILLING: ['view_billing', 'edit_claims', 'view_all_clients']
};

export const checkPermission = (action: string, userRole: Role = 'RBT'): boolean => {
    const perms = PERMISSIONS[userRole];
    if (perms && perms.includes('ALL')) return true;
    return perms ? perms.includes(action) : false;
};

// --- SESSION MANAGEMENT (IDLE TIMER) ---
let idleTimer: any;
const IDLE_TIMEOUT_MS = 15 * 60 * 1000; // 15 minutes (HIPAA Standard)

export const initSessionMonitor = (onTimeout: () => void) => {
    const resetTimer = () => {
        clearTimeout(idleTimer);
        idleTimer = setTimeout(() => {
            onTimeout(); // Trigger lock screen
        }, IDLE_TIMEOUT_MS);
    };

    // Listen for activity
    window.addEventListener('mousemove', resetTimer);
    window.addEventListener('keydown', resetTimer);
    window.addEventListener('click', resetTimer);
    
    resetTimer(); // Start
    
    return () => {
        window.removeEventListener('mousemove', resetTimer);
        window.removeEventListener('keydown', resetTimer);
        window.removeEventListener('click', resetTimer);
        clearTimeout(idleTimer);
    };
};
