
import { getSupabase, isSupabaseConfigured } from './supabaseClient';
import { 
  MOCK_CLIENTS, 
  MOCK_STAFF, 
  MOCK_SESSIONS, 
  MOCK_PAYERS, 
  MOCK_OFFICES, 
  MOCK_AUTHORIZATIONS 
} from '../mockData';
import { Client, Staff, Session, Payer, Office, Authorization } from '../types';

interface RefData {
  clients: Client[];
  staff: Staff[];
  offices: Office[];
  payers: Payer[];
  authorizations: Authorization[];
  sessions: Session[];
  isConnected: boolean;
}

export const fetchRefData = async (): Promise<RefData> => {
  const supabase = getSupabase();

  if (!supabase) {
    console.warn("Supabase client failed to initialize. Using MOCK data.");
    return getMockData(false);
  }

  try {
    // Attempt to fetch Offices first as a connection test
    const { data: officesData, error: officeError } = await supabase.from('offices').select('*');
    
    if (officeError) {
      console.error("Supabase Connection Failed (Table check):", officeError.message);
      return getMockData(false);
    }

    // If we get here, connection is GOOD. Fetch the rest.
    const [clientsRes, staffRes, payersRes, authsRes, sessionsRes] = await Promise.all([
      supabase.from('clients').select('*'),
      supabase.from('staff').select('*'),
      supabase.from('payers').select('*'),
      supabase.from('authorizations').select('*'),
      supabase.from('sessions').select('*')
    ]);

    // Map DB snake_case to App camelCase
    const clients = (clientsRes.data || []).map((row: any) => ({
        ...row,
        payerName: row.payer_name, // Map snake_case
        guardianName: row.guardian_name,
        authorizedHours: row.authorized_hours,
        usedHours: row.used_hours,
        officeIds: row.office_ids || [], 
        intakeDate: row.intake_date || '2024-01-01',
        guardianRelationship: 'Parent', // Default
        phone: '555-555-5555',
        email: 'parent@example.com',
        address: '123 Main St'
    })) as Client[];

    const staff = (staffRes.data || []).map((row: any) => ({
        ...row,
        burnoutScore: row.burnout_score || 0,
        weeklyHours: row.weekly_hours_cap || 40,
        cancellationRate: row.cancellation_rate || 0,
        credentials: []
    })) as Staff[];

    const payers = (payersRes.data || []).map((row: any) => ({
        ...row,
        filingLimitDays: row.filing_limit_days,
        payerId: row.payer_id,
        rates: row.rates || []
    })) as Payer[];

    const authorizations = (authsRes.data || []).map((row: any) => ({
        ...row,
        clientId: row.client_id,
        clientName: clients.find(c => c.id === row.client_id)?.name || 'Unknown',
        serviceCode: row.service_code,
        totalHours: row.total_hours,
        usedHours: row.used_hours,
        startDate: row.start_date,
        endDate: row.end_date,
        authNumber: row.auth_number
    })) as Authorization[];

    const sessions = (sessionsRes.data || []).map((row: any) => ({
        ...row,
        clientId: row.client_id,
        staffId: row.staff_id,
        startTime: row.start_time,
        durationMinutes: row.duration_minutes,
        serviceCode: row.service_code,
        clientName: clients.find(c => c.id === row.client_id)?.name || 'Unknown',
        targets: [],
        behaviors: [],
        behaviorLogs: []
    })) as Session[];

    return {
      clients: clients.length > 0 ? clients : MOCK_CLIENTS,
      staff: staff.length > 0 ? staff : MOCK_STAFF,
      offices: (officesData || []) as Office[],
      payers: payers.length > 0 ? payers : MOCK_PAYERS,
      authorizations: authorizations.length > 0 ? authorizations : MOCK_AUTHORIZATIONS,
      sessions: sessions.length > 0 ? sessions : MOCK_SESSIONS,
      isConnected: true
    };

  } catch (error) {
    console.error("Critical Data Fetch Error:", error);
    return getMockData(false);
  }
};

const getMockData = (isConnected: boolean): RefData => ({
  clients: MOCK_CLIENTS,
  staff: MOCK_STAFF,
  offices: MOCK_OFFICES,
  payers: MOCK_PAYERS,
  authorizations: MOCK_AUTHORIZATIONS,
  sessions: MOCK_SESSIONS,
  isConnected
});
