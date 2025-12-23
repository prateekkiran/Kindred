
import { Session, SessionStatus, TrialResponse, Claim, ClaimStatus, Client, Authorization, EVVLog, Staff, StalledTarget, OutcomeData, BehaviorType, CoverageRecommendation, Program, Notification, ClientDocument, Task, BehaviorLog, Unavailability, WaitlistRequest, TargetType, Payer } from "./types";

// ... (Existing Imports)

export const MOCK_CLIENTS: Client[] = [
  { 
    id: '1', 
    name: 'Liam J.',
    alias: 'L.J.', 
    dob: '2016-05-14',
    guardianName: 'Sarah Jenkins',
    phone: '555-0123',
    email: 'sarah.j@email.com',
    address: '123 Maple Ave, Springfield',
    diagnosis: 'ASD Level 2', 
    icd10: 'F84.0',
    authorizedHours: 20, 
    usedHours: 12, 
    payerName: 'BlueCross', // Legacy ref
    payerId: 'p1', // Legacy ref
    policies: [
        { id: 'pol1', payerId: 'p1', payerName: 'BlueCross BlueShield', memberId: 'XJY123456789', relationship: 'PRIMARY', startDate: '2023-01-01', status: 'ACTIVE' }
    ],
    intakeDate: '2023-01-15',
    status: 'ACTIVE',
    avatarUrl: 'https://i.pravatar.cc/150?u=1' 
  },
  { 
    id: '2', 
    name: 'Emma S.',
    alias: 'E.S.',
    dob: '2018-11-20',
    guardianName: 'Mike Smith',
    phone: '555-0198',
    email: 'mike.s@email.com',
    address: '456 Oak Ln, Springfield',
    diagnosis: 'ASD Level 1', 
    icd10: 'F84.0',
    authorizedHours: 15, 
    usedHours: 14, 
    payerName: 'Medicaid',
    payerId: 'p2', 
    policies: [
        { id: 'pol2', payerId: 'p2', payerName: 'Medicaid', memberId: 'MED987654321', relationship: 'PRIMARY', startDate: '2023-03-01', status: 'ACTIVE' }
    ],
    intakeDate: '2023-03-10',
    status: 'ACTIVE',
    avatarUrl: 'https://i.pravatar.cc/150?u=2' 
  }, 
  { 
    id: '3', 
    name: 'Noah B.',
    alias: 'N.B.',
    dob: '2015-08-30',
    guardianName: 'Emily Brown',
    phone: '555-0144',
    email: 'emily.b@email.com',
    address: '789 Pine St, Springfield',
    diagnosis: 'ASD Level 3', 
    icd10: 'F84.0',
    authorizedHours: 30, 
    usedHours: 10, 
    payerName: 'UnitedHealth',
    payerId: 'p3', 
    policies: [
        { id: 'pol3', payerId: 'p3', payerName: 'UnitedHealth', memberId: 'UHC555666777', relationship: 'PRIMARY', startDate: '2023-06-01', status: 'ACTIVE' }
    ],
    intakeDate: '2023-06-01',
    status: 'ACTIVE',
    avatarUrl: 'https://i.pravatar.cc/150?u=3' 
  },
];

export const MOCK_PAYERS: Payer[] = [
    {
        id: 'p1',
        name: 'BlueCross BlueShield',
        type: 'COMMERCIAL',
        payerId: '00123',
        claimsAddress: 'PO Box 555, Atlanta, GA',
        filingLimitDays: 180,
        rates: [
            { code: '97151', contractRate: 120.00, billRate: 180.00, unitSize: 15, description: 'Assessment', allowedModifiers: ['HO', 'HP'] },
            { code: '97153', contractRate: 75.00, billRate: 120.00, unitSize: 15, description: 'Adaptive Behavior Treatment', allowedModifiers: ['HM'] },
            { code: '97155', contractRate: 110.00, billRate: 165.00, unitSize: 15, description: 'Protocol Modification', allowedModifiers: ['HO', 'HP'] },
            { code: '97156', contractRate: 90.00, billRate: 135.00, unitSize: 15, description: 'Family Guidance' }
        ]
    },
    {
        id: 'p2',
        name: 'Medicaid',
        type: 'MEDICAID',
        payerId: 'MED01',
        filingLimitDays: 365,
        rates: [
            { code: '97153', contractRate: 58.50, billRate: 120.00, unitSize: 15, description: 'Adaptive Behavior Treatment', allowedModifiers: [] },
            { code: '97155', contractRate: 85.00, billRate: 165.00, unitSize: 15, description: 'Protocol Modification', allowedModifiers: [] }
        ]
    },
    {
        id: 'p3',
        name: 'UnitedHealth',
        type: 'COMMERCIAL',
        payerId: '87726',
        filingLimitDays: 90,
        rates: [
            { code: '97153', contractRate: 68.00, billRate: 120.00, unitSize: 15, description: 'Adaptive Behavior Treatment', allowedModifiers: ['HM', '95'] },
            { code: '97155', contractRate: 105.00, billRate: 165.00, unitSize: 15, description: 'Protocol Modification', allowedModifiers: ['HO', '95'] },
            { code: '97151', contractRate: 115.00, billRate: 180.00, unitSize: 15, description: 'Assessment', allowedModifiers: [] }
        ]
    }
];

// ... (Keep existing MOCK_DOCUMENTS, MOCK_TASKS)
export const MOCK_DOCUMENTS: ClientDocument[] = [
  {
    id: 'd1',
    clientId: '1',
    name: 'Diagnostic Assessment.pdf',
    type: 'CLINICAL',
    uploadDate: '2023-01-10',
    status: 'VALID',
    url: '#',
    contentPreview: `
DIAGNOSTIC ASSESSMENT REPORT
Patient: Liam J.
DOB: 05/14/2016
Date of Eval: 01/10/2023

DIAGNOSIS:
F84.0 Autism Spectrum Disorder, Level 2
Requiring substantial support.

CLINICAL SUMMARY:
Liam presents with deficits in social-emotional reciprocity...
[Rest of mock clinical content...]
    `
  },
  {
    id: 'd2',
    clientId: '1',
    name: 'Insurance Card (Front/Back).png',
    type: 'INSURANCE',
    uploadDate: '2023-01-15',
    status: 'VALID',
    url: '#',
    contentPreview: '[IMAGE PLACEHOLDER: BlueCross Card, Member ID XJY123...]'
  },
  {
    id: 'd3',
    clientId: '1',
    name: 'Consent to Treat.pdf',
    type: 'LEGAL',
    uploadDate: '2022-12-20',
    status: 'EXPIRED',
    url: '#',
    contentPreview: 'I, Sarah Jenkins, guardian of Liam J., hereby consent to behavioral health services...'
  },
  {
    id: 'd4',
    clientId: '2',
    name: 'IEP 2024.pdf',
    type: 'CLINICAL',
    uploadDate: '2024-02-01',
    status: 'VALID',
    url: '#',
    contentPreview: 'INDIVIDUALIZED EDUCATION PROGRAM (IEP)\nStudent: Emma S.\nSchool Year: 2024-2025\n\nGOALS:\n1. Communication...'
  }
];

// Tasks linked to specific IDs for interactivity
export const MOCK_TASKS: Task[] = [
  {
    id: 's2', // Linked to Emma's session for note signing
    title: 'Sign Session Note for Emma S.',
    dueDate: new Date().toISOString(),
    priority: 'HIGH',
    type: 'SIGNATURE',
    isCompleted: false
  },
  {
    id: 't2',
    title: 'Review Auth Utilization for Noah B.',
    dueDate: new Date(Date.now() + 86400000).toISOString(),
    priority: 'MEDIUM',
    type: 'REVIEW',
    isCompleted: false
  },
  {
    id: 'c4', // Linked to Denied Claim
    title: 'Fix Denied Claim #C4',
    dueDate: new Date(Date.now() - 86400000).toISOString(),
    priority: 'HIGH',
    type: 'BILLING',
    isCompleted: false
  }
];

export const MOCK_PROGRAMS: Program[] = [
    {
        id: 'prog1',
        clientId: '1',
        name: 'Verbal Behavior - Manding',
        domain: 'Communication',
        status: 'ACTIVE',
        targets: [
            {
                id: 't1',
                name: 'Tact Common Objects',
                program: 'Verbal Behavior - Manding',
                programId: 'prog1',
                type: TargetType.DTT,
                status: 'IN_PROGRESS',
                description: 'Labeling items in the environment',
                instructions: 'Present item. Ask "What is this?". Praise correct response immediately.',
                masteryCriteria: { percentage: 80, consecutiveSessions: 3, minTrials: 10 },
                trials: [
                  { id: 'tr1', timestamp: Date.now() - 3600000, response: TrialResponse.CORRECT },
                  { id: 'tr2', timestamp: Date.now() - 3500000, response: TrialResponse.CORRECT },
                  { id: 'tr3', timestamp: Date.now() - 3400000, response: TrialResponse.INCORRECT },
                  { id: 'tr4', timestamp: Date.now() - 3300000, response: TrialResponse.PROMPTED },
                  { id: 'tr5', timestamp: Date.now() - 3200000, response: TrialResponse.CORRECT },
                  { id: 'tr6', timestamp: Date.now() - 3100000, response: TrialResponse.CORRECT },
                ]
            },
            {
                id: 't_fluency_1',
                name: 'Fast Mapping - Animals',
                program: 'Verbal Behavior - Manding',
                programId: 'prog1',
                type: TargetType.FLUENCY,
                targetConfig: { durationSeconds: 60 },
                status: 'IN_PROGRESS',
                description: 'Rate of labeling animals per minute',
                instructions: 'Start timer. Show cards rapidly. Count correct responses.',
                masteryCriteria: { percentage: 90, consecutiveSessions: 2, minTrials: 1 },
                trials: []
            }
        ]
    },
    {
        id: 'prog2',
        clientId: '1',
        name: 'Social Skills',
        domain: 'Social',
        status: 'ACTIVE',
        targets: [
            {
                id: 't_int_1',
                name: 'Peer Play Interaction',
                program: 'Social Skills',
                programId: 'prog2',
                type: TargetType.INTERVAL,
                targetConfig: { intervalSeconds: 30, intervalType: 'PARTIAL' },
                status: 'IN_PROGRESS',
                description: 'Interacting with peer during play',
                instructions: 'Observe every 30s. Mark + if interaction occurs at any point.',
                masteryCriteria: { percentage: 80, consecutiveSessions: 3, minTrials: 10 },
                trials: []
            }
        ]
    },
    {
        id: 'prog3',
        clientId: '2',
        name: 'Daily Living Skills',
        domain: 'Adaptive',
        status: 'ACTIVE',
        targets: [
            {
                id: 't_handwash',
                name: 'Hand Washing Sequence',
                program: 'Daily Living Skills',
                programId: 'prog3',
                type: TargetType.DTT,
                status: 'IN_PROGRESS',
                description: 'Completes hand washing routine',
                instructions: 'Prompt hierarchy: Verbal > Gestural > Physical.',
                masteryCriteria: { percentage: 90, consecutiveSessions: 3, minTrials: 1 },
                trials: []
            },
            {
                id: 't_shoes',
                name: 'Tying Shoes',
                program: 'Daily Living Skills',
                programId: 'prog3',
                type: TargetType.DTT,
                status: 'IN_PROGRESS',
                description: 'Tying shoe laces independently',
                masteryCriteria: { percentage: 100, consecutiveSessions: 3, minTrials: 1 },
                trials: []
            }
        ]
    },
    {
        id: 'prog4',
        clientId: '3',
        name: 'Early Learner Skills',
        domain: 'School Readiness',
        status: 'ACTIVE',
        targets: [
            {
                id: 't_sit',
                name: 'Sitting Duration (5m)',
                program: 'Early Learner Skills',
                programId: 'prog4',
                type: TargetType.DURATION,
                status: 'IN_PROGRESS',
                description: 'Remains seated during circle time',
                instructions: 'Start timer when circle time begins. Stop if child stands up.',
                masteryCriteria: { percentage: 100, consecutiveSessions: 5, minTrials: 1 },
                trials: []
            },
            {
                id: 't_name',
                name: 'Responds to Name',
                program: 'Early Learner Skills',
                programId: 'prog4',
                type: TargetType.DTT,
                status: 'IN_PROGRESS',
                description: 'Looks when name is called',
                masteryCriteria: { percentage: 90, consecutiveSessions: 2, minTrials: 10 },
                trials: []
            }
        ]
    }
];

// ... (Rest of mock data: Behaviours, Sessions, Claims etc.)
// Historical Behavior Logs for Graphing
const generateBehaviorLogs = (behaviorId: string, days: number): BehaviorLog[] => {
    const logs: BehaviorLog[] = [];
    const now = new Date();
    for (let i = 0; i < days; i++) {
        const date = new Date(now);
        date.setDate(date.getDate() - (days - i));
        // Random value
        const val = Math.floor(Math.random() * 8) + 1;
        logs.push({
            id: `bl_${behaviorId}_${i}`,
            behaviorId,
            timestamp: date.getTime(),
            value: val,
            intensity: Math.floor(Math.random() * 5) + 1, // Add intensity
            note: 'Routine observation'
        });
    }
    return logs;
};

const LiamBehaviors = [
    { id: 'b1', name: 'Tantrum', type: BehaviorType.DURATION, description: 'Crying with floor drop' },
    { id: 'b2', name: 'Aggression', type: BehaviorType.FREQUENCY, description: 'Hitting or kicking others' }
];

const EmmaBehaviors = [
    { id: 'b3', name: 'Non-Compliance', type: BehaviorType.FREQUENCY, description: 'Refusal to follow instruction' }
];

const NoahBehaviors = [
    { id: 'b4', name: 'Elopement', type: BehaviorType.FREQUENCY, description: 'Leaving designated area without permission' },
    { id: 'b5', name: 'Screaming', type: BehaviorType.DURATION, description: 'High pitched vocalization' }
];

export const MOCK_BEHAVIOR_LOGS: BehaviorLog[] = [
    ...generateBehaviorLogs('b1', 14),
    ...generateBehaviorLogs('b2', 14)
];

// Setup timestamps relative to NOW to ensure they appear as "Today" in the schedule
const NOW = new Date();
const ONE_HOUR_FROM_NOW = new Date(NOW.getTime() + 3600000);
const TWO_HOURS_FROM_NOW = new Date(NOW.getTime() + 7200000);

// --- NEW HELPER FOR ANALYTICS ---
export const generateHistoricalSessions = (): Session[] => {
    const sessions: Session[] = [];
    const past30Days = new Date();
    past30Days.setDate(past30Days.getDate() - 30);

    for (let i = 0; i < 30; i++) {
        const currentDate = new Date(past30Days);
        currentDate.setDate(currentDate.getDate() + i);
        
        if (currentDate.getDay() === 0) continue;

        const amSessionDate = new Date(currentDate);
        amSessionDate.setHours(9, 0, 0, 0);
        
        const amLogs: BehaviorLog[] = [];
        const isMonday = amSessionDate.getDay() === 1;
        const behaviorCount = isMonday ? Math.floor(Math.random() * 5) + 3 : Math.floor(Math.random() * 2);
        
        for (let j = 0; j < behaviorCount; j++) {
            amLogs.push({
                id: `gen_bl_${i}_${j}`,
                behaviorId: Math.random() > 0.5 ? 'b1' : 'b2',
                timestamp: amSessionDate.getTime() + (Math.random() * 7200000),
                value: Math.floor(Math.random() * 5) + 1,
                intensity: isMonday ? Math.floor(Math.random() * 4) + 6 : Math.floor(Math.random() * 3) + 1,
                note: 'Generated historical log'
            });
        }

        sessions.push({
            id: `gen_sess_am_${i}`,
            clientId: '1', 
            clientName: 'Liam J.',
            staffId: 'st1', 
            startTime: amSessionDate.toISOString(),
            durationMinutes: 120,
            status: SessionStatus.COMPLETED,
            notes: 'Generated historical session.',
            burnoutRiskScore: 10,
            travelMinutes: 15,
            targets: MOCK_PROGRAMS.filter(p => p.clientId === '1').flatMap(p => p.targets),
            behaviors: LiamBehaviors,
            behaviorLogs: amLogs,
            isSupervised: false,
            signedByBCBA: true,
            paidAmount: 0
        });
    }
    return sessions;
};

export const MOCK_SESSIONS: Session[] = [
  {
    id: 's1',
    clientId: '1',
    clientName: 'Liam J.',
    staffId: 'st1',
    startTime: NOW.toISOString(), 
    durationMinutes: 120,
    status: SessionStatus.IN_PROGRESS,
    notes: 'Client arrived happy. Transitioned well to table time.',
    burnoutRiskScore: 20,
    travelMinutes: 15,
    targets: MOCK_PROGRAMS.filter(p => p.clientId === '1').flatMap(p => p.targets),
    behaviors: LiamBehaviors,
    behaviorLogs: [],
    isSupervised: false,
    signedByBCBA: false,
    paidAmount: 0,
    serviceCode: '97153'
  },
  {
    id: 's2',
    clientId: '2',
    clientName: 'Emma S.',
    staffId: 'st1',
    startTime: ONE_HOUR_FROM_NOW.toISOString(),
    durationMinutes: 90,
    status: SessionStatus.SCHEDULED,
    notes: 'Pending session note...',
    burnoutRiskScore: 85, 
    travelMinutes: 45, 
    targets: MOCK_PROGRAMS.filter(p => p.clientId === '2').flatMap(p => p.targets),
    behaviors: EmmaBehaviors,
    behaviorLogs: [],
    isSupervised: true,
    signedByBCBA: false,
    paidAmount: 0, 
    serviceCode: '97153'
  },
  {
    id: 's3',
    clientId: '3',
    clientName: 'Noah B.',
    staffId: 'st1',
    startTime: TWO_HOURS_FROM_NOW.toISOString(),
    durationMinutes: 60,
    status: SessionStatus.SCHEDULED,
    notes: '',
    burnoutRiskScore: 30,
    travelMinutes: 10,
    targets: MOCK_PROGRAMS.filter(p => p.clientId === '3').flatMap(p => p.targets),
    behaviors: NoahBehaviors,
    behaviorLogs: [],
    isSupervised: false,
    signedByBCBA: false,
    paidAmount: 0, 
    serviceCode: '97155'
  },
  {
      id: 's_prev_1',
      clientId: '1',
      clientName: 'Liam J.',
      staffId: 'st1',
      startTime: new Date(Date.now() - 86400000).toISOString(),
      durationMinutes: 120,
      status: SessionStatus.COMPLETED,
      notes: 'Session completed successfully.',
      burnoutRiskScore: 15,
      travelMinutes: 15,
      targets: MOCK_PROGRAMS.filter(p => p.clientId === '1').flatMap(p => p.targets),
      behaviors: LiamBehaviors,
      behaviorLogs: [],
      isSupervised: true,
      signedByBCBA: true,
      paidAmount: 0
  },
  {
      id: 's_prev_2',
      clientId: '2',
      clientName: 'Emma S.',
      staffId: 'st2',
      startTime: new Date(Date.now() - 86400000 * 2).toISOString(),
      durationMinutes: 90,
      status: SessionStatus.COMPLETED,
      notes: 'RBT Note pending signature.',
      burnoutRiskScore: 40,
      travelMinutes: 30,
      targets: MOCK_PROGRAMS.filter(p => p.clientId === '2').flatMap(p => p.targets),
      behaviors: EmmaBehaviors,
      behaviorLogs: [],
      isSupervised: false,
      signedByBCBA: false,
      paidAmount: 0
  }
];

export const MOCK_CLAIMS: Claim[] = [
  {
    id: 'c1',
    sessionId: 's_old_1',
    clientName: 'Liam J.',
    dateOfService: new Date(Date.now() - 604800000).toISOString(), 
    amount: 180.00,
    paidAmount: 180.00,
    status: ClaimStatus.PAID,
    scrubFailures: [],
    payer: 'BlueCross',
    cptCode: '97153',
    submissionDate: new Date(Date.now() - 500000000).toISOString()
  },
  {
    id: 'c2',
    sessionId: 's_old_2',
    clientName: 'Emma S.',
    dateOfService: new Date(Date.now() - 259200000).toISOString(), 
    amount: 225.50,
    paidAmount: 0,
    status: ClaimStatus.DRAFT,
    scrubFailures: [],
    payer: 'Medicaid',
    cptCode: '97153'
  },
  {
    id: 'c3',
    sessionId: 's_old_3',
    clientName: 'Noah B.',
    dateOfService: new Date(Date.now() - 172800000).toISOString(), 
    amount: 140.00,
    paidAmount: 0,
    status: ClaimStatus.NEEDS_FIX,
    scrubFailures: [
      { passed: false, message: 'Missing Caregiver Signature', severity: 'critical' },
      { passed: false, message: 'Note length insufficient (<200 chars)', severity: 'medium' }
    ],
    payer: 'UnitedHealth',
    cptCode: '97155'
  },
  {
    id: 'c4',
    sessionId: 's_old_4',
    clientName: 'Liam J.',
    dateOfService: new Date(Date.now() - 864000000).toISOString(), 
    amount: 210.00,
    paidAmount: 0,
    status: ClaimStatus.DENIED,
    scrubFailures: [],
    payer: 'BlueCross',
    cptCode: '97153',
    submissionDate: new Date(Date.now() - 764000000).toISOString(),
    denialPrediction: {
        probability: 0.92,
        reason: 'CO-16: Claim lacks information needed for adjudication.',
        suggestedAction: 'Append modifier "HM" to CPT 97153 for RBT services.',
        confidenceScore: 92,
        rootCauseCategory: 'Coding'
    }
  },
  {
    id: 'c5',
    sessionId: 's_old_5',
    clientName: 'Liam J.',
    dateOfService: new Date(Date.now() - 40 * 24 * 60 * 60 * 1000).toISOString(), 
    amount: 195.00,
    paidAmount: 0,
    status: ClaimStatus.SUBMITTED,
    scrubFailures: [],
    payer: 'BlueCross',
    cptCode: '97153',
    submissionDate: new Date(Date.now() - 38 * 24 * 60 * 60 * 1000).toISOString()
  }
];

export const MOCK_AUTHORIZATIONS: Authorization[] = [
  {
    id: 'a1',
    authNumber: 'AUTH-1001',
    clientId: '1',
    clientName: 'Liam J.',
    payer: 'BlueCross',
    serviceCode: '97153',
    totalHours: 200,
    usedHours: 45,
    startDate: '2023-10-01',
    endDate: '2024-04-01',
    status: 'ACTIVE'
  },
  {
    id: 'a1_sup',
    authNumber: 'AUTH-1001',
    clientId: '1',
    clientName: 'Liam J.',
    payer: 'BlueCross',
    serviceCode: '97155',
    totalHours: 40,
    usedHours: 5,
    startDate: '2023-10-01',
    endDate: '2024-04-01',
    status: 'ACTIVE'
  },
  {
    id: 'a2',
    authNumber: 'AUTH-2002',
    clientId: '2',
    clientName: 'Emma S.',
    payer: 'Medicaid',
    serviceCode: '97153',
    totalHours: 100,
    usedHours: 92, // High utilization
    startDate: '2023-09-01',
    endDate: '2024-03-01',
    status: 'WARNING'
  },
  {
    id: 'a3',
    authNumber: 'AUTH-3003',
    clientId: '3',
    clientName: 'Noah B.',
    payer: 'UnitedHealth',
    serviceCode: '97155',
    totalHours: 50,
    usedHours: 10,
    startDate: '2024-01-01',
    endDate: '2024-06-30',
    status: 'ACTIVE'
  }
];

export const MOCK_EVV_LOGS: EVVLog[] = [
  {
    id: 'e1',
    sessionId: 's_old_1',
    staffName: 'Dr. Smith',
    clientName: 'Liam J.',
    checkInTime: '2024-02-10T09:00:00',
    checkOutTime: '2024-02-10T11:00:00',
    gpsMatch: true,
    signatureCaptured: true,
    status: 'COMPLIANT',
    locationName: 'Home'
  },
  {
    id: 'e2',
    sessionId: 's_old_2',
    staffName: 'Dr. Smith',
    clientName: 'Emma S.',
    checkInTime: '2024-02-12T14:00:00',
    checkOutTime: '2024-02-12T15:30:00',
    gpsMatch: false, // GPS issue
    signatureCaptured: true,
    status: 'NON_COMPLIANT',
    locationName: 'School'
  },
  {
    id: 'e3',
    sessionId: 's_old_3',
    staffName: 'Dr. Smith',
    clientName: 'Noah B.',
    checkInTime: '2024-02-14T10:00:00',
    checkOutTime: '2024-02-14T12:00:00',
    gpsMatch: true,
    signatureCaptured: false, // Missing signature
    status: 'MISSING_DATA',
    locationName: 'Clinic'
  }
];

export const MOCK_STAFF: Staff[] = [
  { 
    id: 'st1', 
    name: 'Sarah L.', 
    role: 'RBT', 
    burnoutScore: 25, 
    weeklyHours: 28, 
    cancellationRate: 2, 
    credentials: [
      { id: 'cr1', type: 'RBT', number: 'RBT-12345', expiryDate: '2025-12-31', status: 'ACTIVE', issueDate: '2023-01-01' },
      { id: 'cr2', type: 'BLS', number: 'BLS-999', expiryDate: '2024-06-01', status: 'ACTIVE', issueDate: '2022-06-01' }
    ],
    avatarUrl: 'https://i.pravatar.cc/150?u=st1',
    npi: '1234567890',
    hireDate: '2022-05-15',
    email: 'sarah.l@clinic.com'
  },
  { 
    id: 'st2', 
    name: 'Mike T.', 
    role: 'RBT', 
    burnoutScore: 82, 
    weeklyHours: 42, 
    cancellationRate: 15, 
    credentials: [
      { id: 'cr3', type: 'RBT', number: 'RBT-67890', expiryDate: '2024-03-01', status: 'ACTIVE', issueDate: '2023-03-01' }
    ], 
    avatarUrl: 'https://i.pravatar.cc/150?u=st2',
    npi: '9876543210',
    hireDate: '2021-11-20'
  },
  { 
    id: 'st3', 
    name: 'Jessica R.', 
    role: 'RBT', 
    burnoutScore: 45, 
    weeklyHours: 32, 
    cancellationRate: 5, 
    credentials: [
      { id: 'cr4', type: 'RBT', number: 'RBT-11111', expiryDate: '2025-01-15', status: 'ACTIVE', issueDate: '2024-01-15' },
      { id: 'cr5', type: 'Safety Care', number: 'SC-222', expiryDate: '2024-11-30', status: 'ACTIVE', issueDate: '2023-11-30' }
    ], 
    avatarUrl: 'https://i.pravatar.cc/150?u=st3' 
  },
  { 
    id: 'st4', 
    name: 'David K.', 
    role: 'BCBA', 
    burnoutScore: 60, 
    weeklyHours: 50, 
    cancellationRate: 0, 
    credentials: [
      { id: 'cr6', type: 'BCBA', number: '1-15-12345', expiryDate: '2026-05-30', status: 'ACTIVE', issueDate: '2015-05-30' },
      { id: 'cr7', type: 'LBA', number: 'LBA-555', expiryDate: '2025-08-30', status: 'ACTIVE', issueDate: '2015-08-30' }
    ], 
    avatarUrl: 'https://i.pravatar.cc/150?u=st4',
    npi: '1122334455',
    taxonomyCode: '103K00000X'
  },
  { 
    id: 'st5', 
    name: 'Amanda B.', 
    role: 'RBT', 
    burnoutScore: 15, 
    weeklyHours: 20, 
    cancellationRate: 1, 
    credentials: [
      { id: 'cr8', type: 'RBT', number: 'RBT-33333', expiryDate: '2025-09-01', status: 'ACTIVE', issueDate: '2023-09-01' }
    ], 
    avatarUrl: 'https://i.pravatar.cc/150?u=st5' 
  },
];

export const MOCK_STALLED_TARGETS: StalledTarget[] = [
  { 
    id: 'st1', 
    clientName: 'Liam J.', 
    targetName: 'Mand "Open" (2-word)', 
    daysStuck: 21, 
    lastProgressDate: '2024-01-25',
    aiRecommendation: 'Consider reducing prompt delay or switching to errorless learning.'
  },
  { 
    id: 'st2', 
    clientName: 'Noah B.', 
    targetName: 'Wait 30s', 
    daysStuck: 14, 
    lastProgressDate: '2024-02-01',
    aiRecommendation: 'High rate of maladaptive behavior during wait. Suggest starting with 10s and shaping.'
  },
];

export const MOCK_OUTCOME_TRENDS: OutcomeData[] = [
  { month: 'Sep', masteredCount: 5, inProgressCount: 15 },
  { month: 'Oct', masteredCount: 8, inProgressCount: 18 },
  { month: 'Nov', masteredCount: 12, inProgressCount: 20 },
  { month: 'Dec', masteredCount: 15, inProgressCount: 22 },
  { month: 'Jan', masteredCount: 14, inProgressCount: 25 },
  { month: 'Feb', masteredCount: 18, inProgressCount: 24 },
];

export const MOCK_COVERAGE_RECOMMENDATIONS: CoverageRecommendation[] = [
    {
        staffId: 'st3',
        staffName: 'Jessica R.',
        matchScore: 92,
        travelDistanceMinutes: 12,
        impactOnBurnout: 'LOW',
        reason: 'Optimal route efficiency & high client familiarity.'
    },
    {
        staffId: 'st5',
        staffName: 'Amanda B.',
        matchScore: 78,
        travelDistanceMinutes: 25,
        impactOnBurnout: 'MEDIUM',
        reason: 'Available, but increases travel load slightly.'
    },
    {
        staffId: 'st2',
        staffName: 'Mike T.',
        matchScore: 45,
        travelDistanceMinutes: 40,
        impactOnBurnout: 'HIGH',
        reason: 'Technically available, but high burnout risk.'
    }
];

export const MOCK_NOTIFICATIONS: Notification[] = [
  {
    id: 'n1',
    type: 'WARNING',
    title: 'Authorization Warning',
    message: 'Emma S. has utilized 92% of authorized hours for Code 97153. Renewal recommended.',
    timestamp: new Date().toISOString(),
    isRead: false,
    category: 'BILLING',
    actionLabel: 'Review Auth'
  },
  {
    id: 'n2',
    type: 'ALERT',
    title: 'High Fatigue Detected',
    message: 'Mike T. (RBT) burnout score reached 82. 15% cancellation rate projected.',
    timestamp: new Date(Date.now() - 3600000).toISOString(),
    isRead: false,
    category: 'STAFF',
    actionLabel: 'Adjust Schedule'
  },
  {
    id: 'n3',
    type: 'INFO',
    title: 'Claim Denied',
    message: 'Claim #C4 for Liam J. was denied. AI root cause analysis available.',
    timestamp: new Date(Date.now() - 86400000).toISOString(),
    isRead: true,
    category: 'BILLING',
    actionLabel: 'View Claim'
  }
];

export const MOCK_UNAVAILABILITY: Unavailability[] = [
    {
        id: 'u1',
        staffId: 'st1',
        startTime: new Date(NOW.getTime() + 86400000 * 2).toISOString(), // 2 days from now
        endTime: new Date(NOW.getTime() + 86400000 * 2 + 14400000).toISOString(), // + 4 hours
        reason: 'Dentist Appointment',
        type: 'PTO'
    },
    {
        id: 'u2',
        staffId: 'st2',
        startTime: new Date(NOW.getTime() + 86400000).toISOString(), // Tomorrow
        endTime: new Date(NOW.getTime() + 86400000 + 3600000).toISOString(), // + 1 hour
        reason: 'Weekly Team Meeting',
        type: 'ADMIN'
    }
];

export const MOCK_WAITLIST: WaitlistRequest[] = [
    {
        id: 'w1',
        clientId: '2',
        clientName: 'Emma S.',
        serviceCode: '97153',
        preferredDays: ['Mon', 'Wed', 'Fri'],
        preferredTime: 'AFTERNOON',
        notes: 'Needs 3:30 PM start due to school bus drop-off.',
        requestDate: '2024-02-01'
    },
    {
        id: 'w2',
        clientId: '3',
        clientName: 'Noah B.',
        serviceCode: '97155',
        preferredDays: ['Tue', 'Thu'],
        preferredTime: 'MORNING',
        notes: 'Parent supervision available before 11 AM.',
        requestDate: '2024-02-10'
    }
];
