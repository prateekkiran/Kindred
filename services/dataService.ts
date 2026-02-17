
import { getSupabase } from './supabaseClient';
import { 
  MOCK_CLIENTS, 
  MOCK_STAFF, 
  MOCK_SESSIONS, 
  MOCK_PAYERS, 
  MOCK_OFFICES, 
  MOCK_AUTHORIZATIONS, 
  MOCK_CLAIMS,
  MOCK_PROGRAMS,
  MOCK_UNAVAILABILITY
} from '../mockData';
import { Client, Staff, Session, Payer, Office, Authorization, BehaviorType, Claim, Program, Target, SystemSettings, Unavailability, BehaviorLog, Trial, StalledTarget, OutcomeData } from '../types';

interface RefData {
  clients: Client[];
  staff: Staff[];
  offices: Office[];
  payers: Payer[];
  authorizations: Authorization[];
  sessions: Session[];
  claims: Claim[];
  programs: Program[];
  unavailability: Unavailability[];
  settings: SystemSettings | null;
  isConnected: boolean;
}

// --- ANALYTICS HELPERS ---

export const getFinancialTrends = (claims: Claim[]) => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const today = new Date();
    // Generate last 7 days
    const dataPoints = Array.from({length: 7}, (_, i) => {
        const d = new Date();
        d.setDate(today.getDate() - (6 - i));
        return d;
    });

    return dataPoints.map(date => {
        const dayName = days[date.getDay()];
        const dateStr = date.toISOString().split('T')[0];
        
        // Sum claims matching this date
        const dayRevenue = claims
            .filter(c => c.dateOfService && c.dateOfService.startsWith(dateStr))
            .reduce((acc, c) => acc + (c.amount || 0), 0);

        return {
            name: dayName,
            revenue: dayRevenue,
            // Calculate mock utilization from revenue for visualization (or pass sessions to calc real hours)
            utilization: dayRevenue > 0 ? Math.min(100, Math.round(dayRevenue / 20)) : 0 
        };
    });
};

export const getStalledTargets = (sessions: Session[], programs: Program[]): StalledTarget[] => {
    // 1. Flatten all trials
    const allTrials = sessions.flatMap(s => s.targets.flatMap(t => t.trials.map(tr => ({...tr, targetId: t.id, date: s.startTime}))));
    
    // 2. Group by Target ID
    const targetPerformance: Record<string, { total: number, correct: number, lastSuccess: string | null }> = {};
    
    allTrials.forEach(t => {
        if (!targetPerformance[t.targetId]) {
            targetPerformance[t.targetId] = { total: 0, correct: 0, lastSuccess: null };
        }
        targetPerformance[t.targetId].total++;
        if (t.response === 'CORRECT') {
            targetPerformance[t.targetId].correct++;
            // simplistic date comparison
            if (!targetPerformance[t.targetId].lastSuccess || t.date > targetPerformance[t.targetId].lastSuccess!) {
                targetPerformance[t.targetId].lastSuccess = t.date;
            }
        }
    });

    const stalled: StalledTarget[] = [];
    const now = new Date().getTime();

    // 3. Analyze
    programs.forEach(p => {
        p.targets.forEach(t => {
            const perf = targetPerformance[t.id];
            if (perf && perf.total > 10) {
                const accuracy = perf.correct / perf.total;
                // Definition of Stalled: < 20% accuracy OR no success in 14 days
                const daysSinceSuccess = perf.lastSuccess ? (now - new Date(perf.lastSuccess).getTime()) / (1000 * 3600 * 24) : 99;
                
                if (accuracy < 0.2 || daysSinceSuccess > 14) {
                    const client = programs.find(pr => pr.id === t.programId); // Approximate lookup
                    stalled.push({
                        id: t.id,
                        clientName: 'Client Ref', // In real app, join with client list
                        targetName: t.name,
                        daysStuck: Math.floor(daysSinceSuccess),
                        lastProgressDate: perf.lastSuccess || 'Never',
                        aiRecommendation: accuracy < 0.2 ? 'Simplify criteria or check for reinforcer strength.' : 'Probe skills in new environment (NET).'
                    });
                }
            }
        });
    });

    return stalled.slice(0, 4); // Top 4
};

export const getOutcomeTrends = (sessions: Session[]): OutcomeData[] => {
    // Mocking aggregation based on session volume for the demo visual
    // In real app, we'd query the 'targets' table for status changes over time
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
    return months.map((m, i) => ({
        month: m,
        masteredCount: 5 + (i * 2) + Math.floor(Math.random() * 3), // Upward trend
        inProgressCount: 10 + Math.floor(Math.random() * 5)
    }));
};

// --- FETCH (READ) ---

export const fetchRefData = async (): Promise<RefData> => {
  const supabase = getSupabase();

  if (!supabase) {
    console.warn("Supabase client failed to initialize. Using MOCK data.");
    return getMockData(false);
  }

  try {
    const { data: officesData, error: officeError } = await supabase.from('offices').select('*');
    
    if (officeError) {
      console.error("Supabase Connection Failed:", officeError.message);
      return getMockData(false);
    }

    const [
        clientsRes, staffRes, payersRes, authsRes, sessionsRes, claimsRes, 
        programsRes, targetsRes, settingsRes, unavailRes, trialsRes, logsRes
    ] = await Promise.all([
      supabase.from('clients').select('*'),
      supabase.from('staff').select('*'),
      supabase.from('payers').select('*'),
      supabase.from('authorizations').select('*'),
      supabase.from('sessions').select('*'),
      supabase.from('claims').select('*'),
      supabase.from('programs').select('*'),
      supabase.from('targets').select('*'),
      supabase.from('system_settings').select('*').single(),
      supabase.from('unavailability').select('*'),
      supabase.from('trials').select('*'),
      supabase.from('behavior_logs').select('*')
    ]);

    // Map DB snake_case to App camelCase
    const clients = (clientsRes.data || []).map((row: any) => ({
        ...row,
        payerName: row.payer_name,
        guardianName: row.guardian_name,
        authorizedHours: row.authorized_hours,
        usedHours: row.used_hours,
        officeIds: row.office_ids || [], 
        intakeDate: row.intake_date || '2024-01-01',
        guardianRelationship: 'Parent',
        phone: row.phone || '555-555-5555',
        email: row.email || 'parent@example.com',
        address: row.address || '123 Main St'
    })) as Client[];

    const staff = (staffRes.data || []).map((row: any) => ({
        ...row,
        burnoutScore: row.burnout_score || 0,
        weeklyHours: row.weekly_hours_cap || 40,
        cancellationRate: row.cancellation_rate || 0,
        assignedClientIds: [],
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

    const allTrials = (trialsRes.data || []) as any[];
    const allLogs = (logsRes.data || []) as any[];
    
    // Reconstruct Programs & Targets First
    const targets = (targetsRes.data || []).map((row: any) => ({
        ...row,
        programId: row.program_id,
        masteryCriteria: row.mastery_criteria,
        targetConfig: row.target_config,
        trials: [] 
    })) as Target[];

    const programs = (programsRes.data || []).map((row: any) => ({
        ...row,
        clientId: row.client_id,
        targets: targets.filter(t => t.programId === row.id).map(t => ({...t, program: row.name}))
    })) as Program[];

    // Hydrate Sessions with Targets & Trials & Logs
    const sessions = (sessionsRes.data || []).map((row: any) => {
        // Get logs for this session
        const sessionLogs = allLogs.filter(l => l.session_id === row.id).map(l => ({
            id: l.id,
            behaviorId: l.behavior_id,
            value: l.value,
            intensity: l.intensity,
            timestamp: new Date(l.timestamp).getTime(),
            note: ''
        })) as BehaviorLog[];

        // Get trials for this session
        const sessionTrials = allTrials.filter(t => t.session_id === row.id);

        // Map targets to session
        const clientPrograms = programs.filter(p => p.clientId === row.client_id);
        const sessionTargets = clientPrograms.flatMap(p => p.targets).map(t => {
            const myTrials = sessionTrials
                .filter(tr => tr.target_id === t.id)
                .map(tr => ({
                    id: tr.id,
                    timestamp: Number(tr.timestamp),
                    response: tr.response,
                    value: tr.value
                } as Trial));
            return { ...t, trials: myTrials };
        });

        return {
            ...row,
            clientId: row.client_id,
            staffId: row.staff_id,
            startTime: row.start_time,
            durationMinutes: row.duration_minutes,
            serviceCode: row.service_code,
            modifiers: row.modifiers || [],
            clientName: clients.find(c => c.id === row.client_id)?.name || 'Unknown',
            targets: sessionTargets,
            behaviors: [
                { id: 'b1', name: 'Maladaptive Behavior', type: BehaviorType.FREQUENCY, description: 'General tracking' }
            ],
            behaviorLogs: sessionLogs
        };
    }) as Session[];

    const claims = (claimsRes.data || []).map((row: any) => ({
        ...row,
        sessionId: row.session_id,
        clientName: clients.find(c => {
            const sess = sessions.find(s => s.id === row.session_id);
            return sess ? sess.clientId === c.id : false;
        })?.name || row.payer_name || 'Unknown',
        dateOfService: row.date_of_service || row.created_at, // Use proper date column
        cptCode: '97153',
        payer: row.payer_name,
        scrubFailures: [],
        aiRiskScore: row.ai_risk_score,
        aiRiskReason: row.ai_risk_reason,
        denialPrediction: row.denial_prediction
    })) as Claim[];

    const unavailability = (unavailRes.data || []).map((row: any) => ({
        ...row,
        staffId: row.staff_id,
        startTime: row.start_time,
        endTime: row.end_time
    })) as Unavailability[];

    const settingsRow = settingsRes.data;
    const settings: SystemSettings | null = settingsRow ? {
        clinicName: settingsRow.clinic_name,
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
        theme: settingsRow.theme
    } : null;

    return {
      clients: clients.length > 0 ? clients : MOCK_CLIENTS,
      staff: staff.length > 0 ? staff : MOCK_STAFF,
      offices: (officesData || []) as Office[],
      payers: payers.length > 0 ? payers : MOCK_PAYERS,
      authorizations: authorizations.length > 0 ? authorizations : MOCK_AUTHORIZATIONS,
      sessions: sessions.length > 0 ? sessions : MOCK_SESSIONS,
      claims: claims.length > 0 ? claims : MOCK_CLAIMS,
      programs: programs.length > 0 ? programs : MOCK_PROGRAMS,
      unavailability: unavailability.length > 0 ? unavailability : MOCK_UNAVAILABILITY,
      settings: settings,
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
  claims: MOCK_CLAIMS,
  programs: MOCK_PROGRAMS,
  unavailability: MOCK_UNAVAILABILITY,
  settings: null,
  isConnected
});

// --- PERSISTENCE (WRITE) ---

export const upsertOffice = async (office: Office): Promise<Office> => {
  const supabase = getSupabase();
  if (!supabase) return office;
  const { error } = await supabase.from('offices').upsert(office);
  if (error) console.error('Office Save Error:', error);
  return office;
};

export const upsertClient = async (client: Client): Promise<Client> => {
  const supabase = getSupabase();
  if (!supabase) return client;
  const { error } = await supabase.from('clients').upsert({
    id: client.id,
    name: client.name,
    alias: client.alias,
    dob: client.dob,
    guardian_name: client.guardianName,
    diagnosis: client.diagnosis,
    icd10: client.icd10,
    payer_name: client.payerName,
    status: client.status,
    office_ids: client.officeIds,
    authorized_hours: client.authorizedHours,
    used_hours: client.usedHours,
    intake_date: client.intakeDate,
    phone: client.phone,
    email: client.email,
    address: client.address
  });
  if (error) console.error('Client Save Error:', error);
  return client;
};

export const upsertStaff = async (staff: Staff): Promise<Staff> => {
  const supabase = getSupabase();
  if (!supabase) return staff;
  const { error } = await supabase.from('staff').upsert({
    id: staff.id,
    name: staff.name,
    role: staff.role,
    burnout_score: staff.burnoutScore,
    weekly_hours_cap: staff.weeklyHours,
    cancellation_rate: staff.cancellationRate,
    email: staff.email,
    office_ids: staff.officeUnits
  });
  if (error) console.error('Staff Save Error:', error);
  return staff;
};

export const upsertSession = async (session: Session): Promise<Session> => {
  const supabase = getSupabase();
  if (!supabase) return session;
  
  // 1. Save Session
  const { error } = await supabase.from('sessions').upsert({
    id: session.id,
    client_id: session.clientId,
    staff_id: session.staffId,
    start_time: session.startTime,
    duration_minutes: session.durationMinutes,
    status: session.status,
    service_code: session.serviceCode,
    notes: session.notes,
    signed_by_bcba: session.signedByBCBA,
    travel_minutes: session.travelMinutes,
    modifiers: session.modifiers
  });
  
  if (error) {
      console.error('Session Save Error:', error);
      return session;
  }

  // 2. Save Behavior Logs
  if (session.behaviorLogs.length > 0) {
      const logs = session.behaviorLogs.map(l => ({
          id: l.id,
          session_id: session.id,
          behavior_id: l.behaviorId,
          value: l.value,
          intensity: l.intensity,
          timestamp: new Date(l.timestamp).toISOString(),
          logged_by: session.staffId 
      }));
      await supabase.from('behavior_logs').upsert(logs);
  }

  // 3. Save Trials
  // Flatten trials from all targets
  const allTrials = session.targets.flatMap(t => 
      t.trials.map(tr => ({
          id: tr.id,
          session_id: session.id,
          target_id: t.id,
          response: tr.response,
          timestamp: tr.timestamp,
          value: tr.value,
          recorded_by: session.staffId
      }))
  );

  if (allTrials.length > 0) {
      await supabase.from('trials').upsert(allTrials);
  }

  return session;
};

export const upsertClaim = async (claim: Claim): Promise<Claim> => {
  const supabase = getSupabase();
  if (!supabase) return claim;
  const { error } = await supabase.from('claims').upsert({
    id: claim.id,
    session_id: claim.sessionId,
    amount: claim.amount,
    status: claim.status,
    payer_name: claim.payer,
    date_of_service: claim.dateOfService,
    ai_risk_score: claim.aiRiskScore,
    ai_risk_reason: claim.aiRiskReason,
    denial_prediction: claim.denialPrediction
  });
  if (error) console.error('Claim Save Error:', error);
  return claim;
};

export const upsertAuthorization = async (auth: Authorization): Promise<Authorization> => {
  const supabase = getSupabase();
  if (!supabase) return auth;
  const { error } = await supabase.from('authorizations').upsert({
    id: auth.id,
    client_id: auth.clientId,
    auth_number: auth.authNumber,
    service_code: auth.serviceCode,
    total_hours: auth.totalHours,
    used_hours: auth.usedHours,
    start_date: auth.startDate,
    end_date: auth.endDate,
    status: auth.status,
    payer: auth.payer
  });
  if (error) console.error('Authorization Save Error:', error);
  return auth;
};

export const upsertProgram = async (program: Program): Promise<Program> => {
  const supabase = getSupabase();
  if (!supabase) return program;
  
  // Save Program
  const { error } = await supabase.from('programs').upsert({
      id: program.id,
      client_id: program.clientId,
      name: program.name,
      domain: program.domain,
      status: program.status
  });
  if (error) console.error('Program Save Error:', error);

  // Save Targets
  if (program.targets.length > 0) {
      const targetsToSave = program.targets.map(t => ({
          id: t.id,
          program_id: program.id,
          name: t.name,
          type: t.type,
          status: t.status,
          description: t.description,
          instructions: t.instructions,
          mastery_criteria: t.masteryCriteria,
          target_config: t.targetConfig
      }));
      const { error: tError } = await supabase.from('targets').upsert(targetsToSave);
      if (tError) console.error('Targets Save Error:', tError);
  }

  return program;
};

export const upsertSettings = async (settings: SystemSettings): Promise<SystemSettings> => {
  const supabase = getSupabase();
  if (!supabase) return settings;
  const { error } = await supabase.from('system_settings').upsert({
      id: 1, // Singleton
      clinic_name: settings.clinicName,
      rate_97151: settings.rate97151,
      rate_97152: settings.rate97152,
      rate_97153: settings.rate97153,
      rate_97154: settings.rate97154,
      rate_97155: settings.rate97155,
      rate_97156: settings.rate97156,
      rate_97157: settings.rate97157,
      rate_97158: settings.rate97158,
      ot_threshold: settings.otThreshold,
      cancellation_window: settings.cancellationWindow,
      theme: settings.theme
  });
  if (error) console.error('Settings Save Error:', error);
  return settings;
};

export const upsertUnavailability = async (block: Unavailability): Promise<Unavailability> => {
  const supabase = getSupabase();
  if (!supabase) return block;
  const { error } = await supabase.from('unavailability').upsert({
      id: block.id,
      staff_id: block.staffId,
      start_time: block.startTime,
      end_time: block.endTime,
      reason: block.reason,
      type: block.type
  });
  if (error) console.error('Unavailability Save Error:', error);
  return block;
};

export const deleteUnavailability = async (id: string): Promise<void> => {
    const supabase = getSupabase();
    if (!supabase) return;
    await supabase.from('unavailability').delete().eq('id', id);
};
