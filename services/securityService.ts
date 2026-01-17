
import { AuditLogEntry, Staff } from "../types";

// Mock Current User (Simulating Auth)
export const CURRENT_USER: Partial<Staff> = {
    id: 'st4',
    name: 'David K. (BCBA)',
    role: 'BCBA'
};

// --- AUDIT LOGGING (WORM SIMULATION) ---
// In a real app, this would be an append-only database table with checksums.
let AUDIT_LOGS: AuditLogEntry[] = [
    {
        id: 'aud_1',
        timestamp: new Date(Date.now() - 86400000).toISOString(),
        userId: 'st4',
        userName: 'David K.',
        action: 'UPDATE',
        resourceType: 'SESSION',
        resourceId: 's4',
        details: 'Updated clinical note narrative.',
        changes: [
            { field: 'notes', oldValue: 'Session went well.', newValue: 'Client met mastery criteria for Mands.' }
        ]
    },
    {
        id: 'aud_2',
        timestamp: new Date(Date.now() - 43200000).toISOString(),
        userId: 'st1',
        userName: 'Sarah L.',
        action: 'VIEW',
        resourceType: 'CLIENT',
        resourceId: '1',
        details: 'Accessed client face sheet (PHI).'
    }
];

export const logAuditAction = (
    action: AuditLogEntry['action'],
    resourceType: AuditLogEntry['resourceType'],
    resourceId: string,
    details: string,
    changes?: AuditLogEntry['changes']
) => {
    const entry: AuditLogEntry = {
        id: `aud_${Date.now()}`,
        timestamp: new Date().toISOString(),
        userId: CURRENT_USER.id || 'unknown',
        userName: CURRENT_USER.name || 'Unknown User',
        action,
        resourceType,
        resourceId,
        details,
        changes
    };
    
    // Unshift to show newest first
    AUDIT_LOGS.unshift(entry);
    console.log('[AUDIT LOG]', entry); // Dev console proof
    return entry;
};

export const getAuditLogs = () => {
    return AUDIT_LOGS;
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
    if (perms.includes('ALL')) return true;
    return perms.includes(action);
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
