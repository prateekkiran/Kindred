
import { Notification, Claim, Authorization, Staff, Session, NotificationSettings, ClaimStatus } from "../types";

export const generateNotifications = (
    claims: Claim[], 
    auths: Authorization[], 
    staffList: Staff[],
    sessions: Session[],
    settings: NotificationSettings
): Notification[] => {
    const notifications: Notification[] = [];

    // 1. Billing Notifications
    if (settings.billing_denials) {
        claims.forEach(c => {
            if (c.status === ClaimStatus.DENIED) {
                notifications.push({
                    id: `alert_denial_${c.id}`,
                    type: 'ALERT',
                    title: 'Claim Denied',
                    message: `Claim for ${c.clientName} ($${c.amount}) was denied.`,
                    timestamp: new Date().toISOString(), // In real app, use denial date
                    isRead: false,
                    category: 'BILLING',
                    actionLabel: 'Fix',
                    resourceId: c.id
                });
            } else if (c.status === ClaimStatus.NEEDS_FIX) {
                notifications.push({
                    id: `alert_fix_${c.id}`,
                    type: 'WARNING',
                    title: 'Claim Needs Attention',
                    message: `Scrubber flagged claim for ${c.clientName}.`,
                    timestamp: new Date().toISOString(),
                    isRead: false,
                    category: 'BILLING',
                    actionLabel: 'Review',
                    resourceId: c.id
                });
            }
        });
    }

    if (settings.billing_high_value) {
        claims.filter(c => c.amount > 200 && c.status === ClaimStatus.DRAFT).forEach(c => {
            notifications.push({
                id: `alert_highval_${c.id}`,
                type: 'INFO',
                title: 'High Value Claim',
                message: `Draft claim for ${c.clientName} exceeds $200.`,
                timestamp: new Date().toISOString(),
                isRead: false,
                category: 'BILLING',
                actionLabel: 'Review',
                resourceId: c.id
            });
        });
    }

    // 2. Authorization Notifications
    auths.forEach(auth => {
        const utilization = auth.usedHours / auth.totalHours;
        const daysLeft = Math.ceil((new Date(auth.endDate).getTime() - Date.now()) / (1000 * 3600 * 24));

        if (settings.auth_low_units && utilization > 0.9 && auth.status !== 'EXHAUSTED') {
            notifications.push({
                id: `auth_util_${auth.id}`,
                type: 'WARNING',
                title: 'Auth Critical Utilization',
                message: `${auth.clientName} has used ${Math.round(utilization * 100)}% of authorized hours.`,
                timestamp: new Date().toISOString(),
                isRead: false,
                category: 'BILLING',
                actionLabel: 'Renew',
                resourceId: auth.id
            });
        }

        if (settings.auth_expiry && daysLeft < 30 && daysLeft > 0) {
            notifications.push({
                id: `auth_exp_${auth.id}`,
                type: 'WARNING',
                title: 'Auth Expiring Soon',
                message: `Authorization for ${auth.clientName} expires in ${daysLeft} days.`,
                timestamp: new Date().toISOString(),
                isRead: false,
                category: 'BILLING',
                actionLabel: 'Renew',
                resourceId: auth.id
            });
        }
    });

    // 3. Staff Notifications
    if (settings.staff_burnout) {
        staffList.forEach(s => {
            if (s.burnoutScore > 80) {
                notifications.push({
                    id: `staff_burn_${s.id}`,
                    type: 'ALERT',
                    title: 'High Burnout Risk',
                    message: `${s.name} is showing signs of high fatigue (Score: ${s.burnoutScore}).`,
                    timestamp: new Date().toISOString(),
                    isRead: false,
                    category: 'STAFF',
                    actionLabel: 'Adjust',
                    resourceId: s.id
                });
            }
        });
    }

    // 4. Clinical Notifications (Missing Notes)
    sessions.forEach(s => {
        if (s.status === 'COMPLETED' && !s.notes && new Date(s.startTime) < new Date()) {
             notifications.push({
                id: `sess_note_${s.id}`,
                type: 'WARNING',
                title: 'Missing Session Note',
                message: `Note missing for ${s.clientName} on ${new Date(s.startTime).toLocaleDateString()}.`,
                timestamp: new Date().toISOString(),
                isRead: false,
                category: 'CLINICAL',
                actionLabel: 'Write',
                resourceId: s.id
            });
        }
    });

    return notifications.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
};
