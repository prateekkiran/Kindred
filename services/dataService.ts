
import { getSupabase } from './supabaseClient';
import { 
  MOCK_CLIENTS, 
  MOCK_STAFF, 
  MOCK_SESSIONS, 
  MOCK_PAYERS, 
  MOCK_OFFICES, 
  MOCK_AUTHORIZATIONS,
  MOCK_PROGRAMS,
  MOCK_CLAIMS,
  MOCK_EVV_LOGS,
  MOCK_BEHAVIOR_LOGS,
  MOCK_UNAVAILABILITY,
  MOCK_WAITLIST,
  MOCK_NOTIFICATIONS
} from '../mockData';
import { Client, Staff, Session, Payer, Office, Authorization, BehaviorType, Program, Claim, EVVLog, BehaviorLog, Unavailability, WaitlistRequest, SystemSettings, Notification } from '../types';

import { seedAnimeOffices } from './officeService';

interface RefData {
  clients: Client[];
  staff: Staff[];
  offices: Office[];
  payers: Payer[];
  authorizations: Authorization[];
  sessions: Session[];
  programs: Program[];
  claims: Claim[];
  evvLogs: EVVLog[];
  behaviorLogs: BehaviorLog[];
  unavailability: Unavailability[];
  waitlist: WaitlistRequest[];
  settings: SystemSettings;
  notifications: Notification[];
  isConnected: boolean;
}

export const fetchRefData = async (): Promise<RefData> => {
  const supabase = getSupabase();

  if (!supabase) {
    console.warn("Supabase client failed to initialize or is not configured. Using MOCK data.");
    return getMockData(false);
  }

  try {
    // Quick connectivity check with a timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);

    try {
      // Ensure Anime Offices are present in the DB (per user request)
      await seedAnimeOffices();
      clearTimeout(timeoutId);
    } catch (e) {
      clearTimeout(timeoutId);
      console.error("Supabase Connection Failed (Initial seed):", e);
      return getMockData(false);
    }

    // Now fetch the definitive list from the DB
    const { data: officesData, error: officeError } = await supabase.from('offices').select('*');
    
    if (officeError) {
      if (officeError.message?.includes('Failed to fetch')) {
        console.error("Supabase Connection Failed: The browser could not reach the Supabase API. Please check if your Supabase project is active and the URL is correct.");
      } else {
        console.error("Supabase Connection Failed (Table check):", officeError.message);
      }
      return getMockData(false);
    }

    if (!officesData || officesData.length === 0) {
        console.warn("No offices found in DB. This might be due to RLS policies blocking access. Please run the SQL script provided.");
    }

    // If we get here, connection is GOOD. Fetch the rest.
    const [
        clientsRes, 
        staffRes, 
        payersRes, 
        authsRes, 
        sessionsRes,
        programsRes,
        claimsRes,
        evvLogsRes,
        behaviorLogsRes,
        unavailabilityRes,
        waitlistRes,
        settingsRes,
        notificationsRes
    ] = await Promise.all([
      supabase.from('clients').select('*'),
      supabase.from('staff').select('*'),
      supabase.from('payers').select('*'),
      supabase.from('authorizations').select('*'),
      supabase.from('sessions').select('*'),
      supabase.from('programs').select('*, targets(*, trials(*))'), // Deep fetch
      supabase.from('claims').select('*'),
      supabase.from('evv_logs').select('*'),
      supabase.from('behavior_logs').select('*'),
      supabase.from('unavailability').select('*'),
      supabase.from('waitlist').select('*'),
      supabase.from('settings').select('*').limit(1),
      supabase.from('notifications').select('*')
    ]);

    // Map DB snake_case to App camelCase
    const authorizations = (authsRes.data || []).map((row: any) => ({
        ...row,
        clientId: row.client_id,
        clientName: 'Unknown', // Will backfill after clients are mapped
        serviceCode: row.service_code,
        totalHours: Number(row.total_hours) || 0,
        usedHours: Number(row.used_hours) || 0,
        startDate: row.start_date,
        endDate: row.end_date,
        authNumber: row.auth_number
    })) as Authorization[];

    const clients = (clientsRes.data || []).map((row: any) => {
        const clientAuths = authorizations.filter(a => a.clientId === row.id);
        const totalAuthHours = clientAuths.reduce((sum, a) => sum + a.totalHours, 0);
        const totalUsedHours = clientAuths.reduce((sum, a) => sum + a.usedHours, 0);

        return {
            ...row,
            payerName: row.payer_name,
            // Use DB value directly, fallback only if absolutely null/empty
            guardianName: row.guardian_name || 'Not Provided',
            authorizedHours: totalAuthHours,
            usedHours: totalUsedHours,
            officeIds: row.office_ids || [], 
            intakeDate: row.intake_date || '2024-01-01',
            guardianRelationship: row.guardian_relationship || 'Parent/Guardian',
            phone: row.phone || '555-555-5555',
            email: row.email || 'parent@example.com',
            address: row.address || '123 Main St',
            policies: Array.isArray(row.policies) ? row.policies : [],
            avatarUrl: row.avatar_url
        };
    }) as Client[];

    // Backfill clientName in authorizations
    authorizations.forEach(auth => {
        auth.clientName = clients.find(c => c.id === auth.clientId)?.name || 'Unknown';
    });

    const staff = (staffRes.data || []).map((row: any) => ({
        ...row,
        burnoutScore: row.burnout_score || 0,
        weeklyHours: row.weekly_hours_cap || 40,
        cancellationRate: row.cancellation_rate || 0,
        credentials: row.credentials || [],
        avatarUrl: row.avatar_url,
        npi: row.npi,
        taxonomyCode: row.taxonomy_code,
        hireDate: row.hire_date,
        phone: row.phone,
        address: row.address,
        dob: row.dob
    })) as Staff[];

    const payers = (payersRes.data || []).map((row: any) => ({
        ...row,
        filingLimitDays: row.filing_limit_days,
        payerId: row.payer_id,
        rates: row.rates || []
    })) as Payer[];

    const sessions = (sessionsRes.data || []).map((row: any) => ({
        ...row,
        clientId: row.client_id,
        staffId: row.staff_id,
        startTime: row.start_time,
        durationMinutes: row.duration_minutes,
        serviceCode: row.service_code,
        clientName: clients.find(c => c.id === row.client_id)?.name || 'Unknown',
        targets: [], // Will be populated by program logic if needed, or separate fetch
        behaviors: [
            { id: 'b1', name: 'Maladaptive Behavior', type: BehaviorType.FREQUENCY, description: 'General tracking' }
        ],
        behaviorLogs: [], // Populated separately or via join if needed
        seriesId: row.series_id,
        groupId: row.group_id,
        supervisionAnchorId: row.supervision_anchor_id,
        isSupervised: row.is_supervised,
        assentStatus: row.assent_status,
        assentLogs: row.assent_logs || [],
        paidAmount: row.paid_amount,
        cancellationReason: row.cancellation_reason
    })) as Session[];

    const programs = (programsRes.data || []).map((row: any) => ({
        ...row,
        clientId: row.client_id,
        targets: (row.targets || []).map((t: any) => ({
            ...t,
            programId: t.program_id,
            masteryCriteria: t.mastery_criteria,
            targetConfig: t.target_config,
            trials: t.trials || []
        }))
    })) as Program[];

    const claims = (claimsRes.data || []).map((row: any) => ({
        ...row,
        sessionId: row.session_id,
        payerName: row.payer_name,
        submittedAt: row.submitted_at,
        scrubFailures: [] // Default empty
    })) as Claim[];

    const evvLogs = (evvLogsRes.data || []).map((row: any) => ({
        ...row,
        sessionId: row.session_id,
        staffName: row.staff_name,
        clientName: row.client_name,
        checkInTime: row.check_in_time,
        checkOutTime: row.check_out_time,
        gpsMatch: row.gps_match,
        signatureCaptured: row.signature_captured,
        locationName: row.location_name
    })) as EVVLog[];

    const behaviorLogs = (behaviorLogsRes.data || []).map((row: any) => ({
        ...row,
        sessionId: row.session_id,
        behaviorId: row.behavior_id,
        loggedBy: row.logged_by
    })) as BehaviorLog[];

    const unavailability = (unavailabilityRes.data || []).map((row: any) => ({
        ...row,
        staffId: row.staff_id,
        startTime: row.start_time,
        endTime: row.end_time
    })) as Unavailability[];

    const waitlist = (waitlistRes.data || []).map((row: any) => ({
        ...row,
        clientId: row.client_id,
        clientName: row.client_name,
        serviceCode: row.service_code,
        preferredDays: row.preferred_days,
        preferredTime: row.preferred_time,
        requestDate: row.request_date
    })) as WaitlistRequest[];

    const settingsRow = settingsRes.data?.[0];
    const settings: SystemSettings = settingsRow ? {
        rate97151: settingsRow.rate_97151,
        rate97152: settingsRow.rate_97152,
        rate97153: settingsRow.rate_97153,
        rate97154: settingsRow.rate_97154,
        rate97155: settingsRow.rate_97155,
        rate97156: settingsRow.rate_97156,
        rate97157: settingsRow.rate_97157,
        rate97158: settingsRow.rate_97158,
        otThreshold: settingsRow.ot_threshold,
        cancellationWindow: settingsRow.cancellation_window,
        clinicName: settingsRow.clinic_name,
        theme: settingsRow.theme
    } : {
        rate97151: 100, rate97152: 70, rate97153: 80, rate97154: 40, 
        rate97155: 120, rate97156: 110, rate97157: 50, rate97158: 60,
        otThreshold: 40, cancellationWindow: 24, clinicName: 'Bright Future ABA', theme: 'EDITORIAL'
    };

    const notifications = (notificationsRes.data || []).map((row: any) => ({
        ...row,
        isRead: row.is_read,
        actionLabel: row.action_label
    })) as Notification[];

    return {
      clients: (clients && clients.length > 0) ? clients : [],
      staff: (staff && staff.length > 0) ? staff : [],
      offices: (officesData || []) as Office[],
      payers: (payers && payers.length > 0) ? payers : [],
      authorizations: authorizations,
      sessions: sessions.length > 0 ? sessions : MOCK_SESSIONS,
      programs: programs.length > 0 ? programs : MOCK_PROGRAMS,
      claims: claims.length > 0 ? claims : MOCK_CLAIMS,
      evvLogs: evvLogs.length > 0 ? evvLogs : MOCK_EVV_LOGS,
      behaviorLogs: behaviorLogs.length > 0 ? behaviorLogs : MOCK_BEHAVIOR_LOGS,
      unavailability: unavailability.length > 0 ? unavailability : MOCK_UNAVAILABILITY,
      waitlist: waitlist.length > 0 ? waitlist : MOCK_WAITLIST,
      settings,
      notifications: notificationsRes.data ? notifications : getMockNotifications(),
      isConnected: true
    };

  } catch (error) {
    console.error("Critical Data Fetch Error:", error);
    return getMockData(false);
  }
};

const getMockNotifications = (): Notification[] => {
    try {
        const stored = localStorage.getItem('mock_notifications');
        if (stored) {
            return JSON.parse(stored);
        }
    } catch (e) {}
    return MOCK_NOTIFICATIONS;
};

export const saveAuthorization = async (auth: Authorization): Promise<boolean> => {
  const supabase = getSupabase();
  if (!supabase) return false;

  console.log("Saving authorization:", auth);

  try {
    const { error } = await supabase.from('authorizations').upsert({
      id: auth.id,
      client_id: auth.clientId,
      payer: auth.payer,
      service_code: auth.serviceCode,
      total_hours: auth.totalHours,
      used_hours: auth.usedHours,
      start_date: auth.startDate,
      end_date: auth.endDate,
      auth_number: auth.authNumber,
      status: auth.status,
      notes: auth.notes
    });

    if (error) {
      console.error("Failed to save authorization:", error);
      return false;
    }
    console.log("Authorization saved successfully");
    return true;
  } catch (error) {
    console.error("Error saving authorization:", error);
    return false;
  }
};

export const deleteAuthorization = async (id: string): Promise<boolean> => {
  const supabase = getSupabase();
  if (!supabase) return false;

  console.log("Deleting authorization with ID:", id);

  try {
    const { error } = await supabase.from('authorizations').delete().eq('id', id);
    if (error) {
      console.error("Failed to delete authorization:", error);
      return false;
    }
    console.log("Authorization deleted successfully from database");
    return true;
  } catch (error) {
    console.error("Error deleting authorization:", error);
    return false;
  }
};

export const saveClient = async (client: Client): Promise<boolean> => {
  const supabase = getSupabase();
  if (!supabase) return false;

  try {
    const { error } = await supabase.from('clients').upsert({
      id: client.id,
      name: client.name,
      alias: client.alias,
      dob: client.dob,
      guardian_name: client.guardianName,
      guardian_relationship: client.guardianRelationship,
      phone: client.phone,
      email: client.email,
      address: client.address,
      diagnosis: client.diagnosis,
      icd10: client.icd10,
      payer_name: client.payerName,
      intake_date: client.intakeDate,
      status: client.status,
      avatar_url: client.avatarUrl,
      office_ids: client.officeIds,
      policies: client.policies
    });

    if (error) {
      console.error("Failed to save client:", error);
      return false;
    }
    return true;
  } catch (error) {
    console.error("Error saving client:", error);
    return false;
  }
};

export const markNotificationAsRead = async (id: string): Promise<boolean> => {
  const supabase = getSupabase();
  if (!supabase) {
      try {
          const stored = localStorage.getItem('mock_notifications');
          if (stored) {
              const current = JSON.parse(stored);
              const updated = current.map((n: any) => n.id === id ? { ...n, isRead: true } : n);
              localStorage.setItem('mock_notifications', JSON.stringify(updated));
          } else {
              const updated = MOCK_NOTIFICATIONS.map((n: any) => n.id === id ? { ...n, isRead: true } : n);
              localStorage.setItem('mock_notifications', JSON.stringify(updated));
          }
      } catch (e) {}
      return true;
  }

  try {
    const { error } = await supabase.from('notifications').update({ is_read: true }).eq('id', id);
    if (error) {
      console.error("Failed to mark notification as read:", error);
      return false;
    }
    return true;
  } catch (error) {
    console.error("Error marking notification as read:", error);
    return false;
  }
};

export const markAllNotificationsAsRead = async (): Promise<boolean> => {
  const supabase = getSupabase();
  if (!supabase) {
      try {
          const stored = localStorage.getItem('mock_notifications');
          if (stored) {
              const current = JSON.parse(stored);
              const updated = current.map((n: any) => ({ ...n, isRead: true }));
              localStorage.setItem('mock_notifications', JSON.stringify(updated));
          } else {
              const updated = MOCK_NOTIFICATIONS.map((n: any) => ({ ...n, isRead: true }));
              localStorage.setItem('mock_notifications', JSON.stringify(updated));
          }
      } catch (e) {}
      return true;
  }

  try {
    const { error } = await supabase.from('notifications').update({ is_read: true }).eq('is_read', false);
    if (error) {
      console.error("Failed to mark all notifications as read:", error);
      return false;
    }
    return true;
  } catch (error) {
    console.error("Error marking all notifications as read:", error);
    return false;
  }
};

export const clearAllNotifications = async (): Promise<boolean> => {
  const supabase = getSupabase();
  if (!supabase) {
      try {
          localStorage.setItem('mock_notifications', JSON.stringify([]));
      } catch (e) {}
      return true;
  }

  try {
    const { error } = await supabase.from('notifications').delete().neq('id', '00000000-0000-0000-0000-000000000000'); // Delete all
    if (error) {
      console.error("Failed to clear all notifications:", error);
      return false;
    }
    return true;
  } catch (error) {
    console.error("Error clearing all notifications:", error);
    return false;
  }
};

export const createNotification = async (notification: Omit<Notification, 'id' | 'timestamp' | 'isRead'>): Promise<Notification | null> => {
  const supabase = getSupabase();
  const newNotification = {
    ...notification,
    id: `n_${Math.random().toString(36).substr(2, 9)}`,
    timestamp: new Date().toISOString(),
    isRead: false
  };

  if (!supabase) {
    // Save to local storage for mock persistence
    try {
        const stored = localStorage.getItem('mock_notifications');
        const current = stored ? JSON.parse(stored) : MOCK_NOTIFICATIONS;
        localStorage.setItem('mock_notifications', JSON.stringify([newNotification, ...current]));
    } catch (e) {}
    return newNotification as Notification;
  }

  try {
    const { data, error } = await supabase.from('notifications').insert([{
      title: newNotification.title,
      message: newNotification.message,
      type: newNotification.type,
      category: newNotification.category,
      is_read: newNotification.isRead,
      timestamp: newNotification.timestamp,
      action_label: newNotification.actionLabel,
      action_url: newNotification.actionUrl
    }]).select().single();

    if (error) {
      console.error("Failed to create notification:", error);
      return newNotification as Notification; // Return local copy if DB fails
    }

    return {
      id: data.id,
      title: data.title,
      message: data.message,
      type: data.type,
      category: data.category,
      isRead: data.is_read,
      timestamp: data.timestamp,
      actionLabel: data.action_label,
      actionUrl: data.action_url
    } as Notification;
  } catch (error) {
    console.error("Error creating notification:", error);
    return newNotification as Notification;
  }
};

const getMockData = (isConnected: boolean): RefData => ({
  clients: MOCK_CLIENTS,
  staff: MOCK_STAFF,
  offices: MOCK_OFFICES,
  payers: MOCK_PAYERS,
  authorizations: MOCK_AUTHORIZATIONS,
  sessions: MOCK_SESSIONS,
  programs: MOCK_PROGRAMS,
  claims: MOCK_CLAIMS,
  evvLogs: MOCK_EVV_LOGS,
  behaviorLogs: MOCK_BEHAVIOR_LOGS,
  unavailability: MOCK_UNAVAILABILITY,
  waitlist: MOCK_WAITLIST,
  settings: {
      rate97151: 100, rate97152: 70, rate97153: 80, rate97154: 40, 
      rate97155: 120, rate97156: 110, rate97157: 50, rate97158: 60,
      otThreshold: 40, cancellationWindow: 24, clinicName: 'Bright Future ABA', theme: 'EDITORIAL'
  },
  notifications: getMockNotifications(),
  isConnected
});
