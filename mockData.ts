
import { Session, SessionStatus, TrialResponse, Claim, ClaimStatus, Client, Authorization, EVVLog, Staff, StalledTarget, OutcomeData, BehaviorType, CoverageRecommendation, Program, Notification, ClientDocument, Task, BehaviorLog, Unavailability, WaitlistRequest, TargetType, Payer, Office } from "./types";

export const MOCK_OFFICES: Office[] = [
    {
        id: 'off1',
        name: 'North County Clinic',
        address: '123 Medical Center Dr, Springfield',
        phone: '(555) 123-4567',
        email: 'north@brightfuture.com',
        timezone: 'America/Chicago',
        status: 'ACTIVE'
    },
    {
        id: 'off2',
        name: 'Downtown Center',
        address: '450 Main St, Springfield',
        phone: '(555) 987-6543',
        email: 'downtown@brightfuture.com',
        timezone: 'America/Chicago',
        status: 'ACTIVE'
    },
    {
        id: 'off3',
        name: 'Westside Satellite',
        address: '789 West Pkwy, Springfield',
        phone: '(555) 555-5555',
        email: 'west@brightfuture.com',
        timezone: 'America/Chicago',
        status: 'INACTIVE'
    },
    // Naruto Inspired
    {
        id: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
        name: 'Konoha Leaf Clinic',
        address: '1 Hokage Way, Hidden Leaf Village, Fire Country',
        phone: '555-106-106',
        email: 'hokage@konoha.health',
        timezone: 'Asia/Tokyo',
        status: 'ACTIVE'
    },
    {
        id: 'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380b22',
        name: 'Sunagakure Sand Rehab',
        address: '4 Kazekage Blvd, Hidden Sand, Wind Country',
        phone: '555-999-888',
        email: 'gaara@suna.health',
        timezone: 'Asia/Tokyo',
        status: 'ACTIVE'
    },
    {
        id: 'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380c33',
        name: 'Valley of the End Center',
        address: 'Border of Fire and Sound',
        phone: '555-000-000',
        email: 'admin@valley.health',
        timezone: 'Asia/Tokyo',
        status: 'INACTIVE'
    },
    // JJK Inspired
    {
        id: 'd0eebc99-9c0b-4ef8-bb6d-6bb9bd380d44',
        name: 'Tokyo Jujutsu High',
        address: 'Mount Mushiro, Tokyo, Japan',
        phone: '555-777-777',
        email: 'gojo@jjhigh.edu',
        timezone: 'Asia/Tokyo',
        status: 'ACTIVE'
    },
    {
        id: 'e0eebc99-9c0b-4ef8-bb6d-6bb9bd380e55',
        name: 'Shibuya Incident Command',
        address: 'Shibuya Crossing, Tokyo, Japan',
        phone: '555-666-666',
        email: 'incident@shibuya.gov',
        timezone: 'Asia/Tokyo',
        status: 'ACTIVE'
    },
    {
        id: 'f0eebc99-9c0b-4ef8-bb6d-6bb9bd380f66',
        name: 'Domain Expansion Center',
        address: 'Infinite Void, Cursed Realm',
        phone: '000-000-000',
        email: 'sukuna@curses.net',
        timezone: 'UTC',
        status: 'ACTIVE'
    }
];

export const MOCK_CLIENTS: Client[] = [
  { 
    id: '1', 
    name: 'Liam J.',
    alias: 'L.J.', 
    dob: '2016-05-14',
    guardianName: 'Sarah Jenkins',
    guardianRelationship: 'Mother',
    phone: '555-0123',
    email: 'sarah.j@email.com',
    address: '123 Maple Ave, Springfield',
    diagnosis: 'ASD Level 2', 
    icd10: 'F84.0',
    authorizedHours: 1200, // 1000 + 200
    usedHours: 0, // 0 + 0 (0%)
    payerName: 'BlueCross BlueShield', 
    payerId: 'p1', 
    policies: [
        { id: 'pol1', payerId: 'p1', payerName: 'BlueCross BlueShield', memberId: 'XJY123456789', relationship: 'PRIMARY', startDate: '2023-01-01', status: 'ACTIVE' }
    ],
    intakeDate: '2023-01-15',
    status: 'ACTIVE',
    avatarUrl: undefined,
    officeIds: ['off1'] // North County
  },
  { 
    id: '2', 
    name: 'Emma S.',
    alias: 'E.S.',
    dob: '2018-11-20',
    guardianName: 'Mike Smith',
    guardianRelationship: 'Father',
    phone: '555-0198',
    email: 'mike.s@email.com',
    address: '456 Oak Ln, Springfield',
    diagnosis: 'ASD Level 1', 
    icd10: 'F84.0',
    authorizedHours: 600, 
    usedHours: 300, // 50%
    payerName: 'Medicaid',
    payerId: 'p2', 
    policies: [
        { id: 'pol2', payerId: 'p2', payerName: 'Medicaid', memberId: 'MED987654321', relationship: 'PRIMARY', startDate: '2023-03-01', status: 'ACTIVE' }
    ],
    intakeDate: '2023-03-10',
    status: 'ACTIVE',
    avatarUrl: undefined,
    officeIds: ['off2'] // Downtown
  }, 
  { 
    id: '3', 
    name: 'Noah B.',
    alias: 'N.B.',
    dob: '2015-08-30',
    guardianName: 'Emily Brown',
    guardianRelationship: 'Mother',
    phone: '555-0144',
    email: 'emily.b@email.com',
    address: '789 Pine St, Springfield',
    diagnosis: 'ASD Level 3', 
    icd10: 'F84.0',
    authorizedHours: 800, 
    usedHours: 800, // 100%
    payerName: 'UnitedHealth',
    payerId: 'p3', 
    policies: [
        { id: 'pol3', payerId: 'p3', payerName: 'UnitedHealth', memberId: 'UHC555666777', relationship: 'PRIMARY', startDate: '2023-06-01', status: 'ACTIVE' }
    ],
    intakeDate: '2023-06-01',
    status: 'ACTIVE',
    avatarUrl: undefined,
    officeIds: ['off1', 'off2'] // Both
  },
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
    email: 'sarah.l@clinic.com',
    phone: '555-987-1234',
    address: '456 Elm St, Springfield',
    dob: '1995-04-12',
    officeUnits: ['off1'],
    assignedClientIds: ['1', '3'] // Works with Liam & Noah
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
    hireDate: '2021-11-20',
    email: 'mike.t@clinic.com',
    phone: '555-456-7890',
    address: '789 Oak Ave, Springfield',
    dob: '1990-08-25',
    officeUnits: ['off2'],
    assignedClientIds: ['2'] // Works with Emma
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
    avatarUrl: 'https://i.pravatar.cc/150?u=st3',
    email: 'jessica.r@clinic.com',
    dob: '1998-02-14',
    officeUnits: ['off1', 'off2'], // Roving
    assignedClientIds: ['2', '3'] // Works with Emma & Noah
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
    taxonomyCode: '103K00000X',
    email: 'david.k@clinic.com',
    dob: '1985-11-30',
    officeUnits: ['off1'],
    assignedClientIds: ['1', '2', '3'] // Supervises All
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
    avatarUrl: 'https://i.pravatar.cc/150?u=st5',
    email: 'amanda.b@clinic.com',
    dob: '2000-06-15',
    officeUnits: ['off2'],
    assignedClientIds: ['2']
  },
];

export const MOCK_PAYERS: Payer[] = [
  {
    id: 'p1',
    name: 'BlueCross BlueShield',
    type: 'COMMERCIAL',
    payerId: '87726',
    filingLimitDays: 90,
    rates: [
      { 
          code: '97153', 
          contractRate: 75.00, 
          billRate: 120.00, 
          unitSize: 15, 
          allowedModifiers: [], 
          overrides: [
              { officeId: 'off2', contractRate: 85.00, billRate: 130.00 } // Higher rate in Downtown
          ] 
      },
      { code: '97155', contractRate: 110.00, billRate: 160.00, unitSize: 15, allowedModifiers: ['HO'], overrides: [] }
    ]
  },
  {
    id: 'p2',
    name: 'Medicaid',
    type: 'MEDICAID',
    payerId: 'MED123',
    filingLimitDays: 365,
    rates: [
      { code: '97153', contractRate: 62.50, billRate: 120.00, unitSize: 15, allowedModifiers: ['XP'], overrides: [] }
    ]
  },
  {
    id: 'p3',
    name: 'UnitedHealth',
    type: 'COMMERCIAL',
    payerId: 'UH123',
    filingLimitDays: 180,
    rates: [
      { code: '97153', contractRate: 80.00, billRate: 130.00, unitSize: 15, allowedModifiers: [], overrides: [] }
    ]
  }
];

export const MOCK_PROGRAMS: Program[] = [
  // ... (Programs)
  {
    id: 'prog1_liam',
    clientId: '1',
    name: 'Communication Skills',
    domain: 'Communication',
    status: 'ACTIVE',
    targets: [
      {
        id: 't1_liam',
        name: 'Tact Animals',
        program: 'Communication Skills',
        programId: 'prog1_liam',
        type: TargetType.DTT,
        status: 'IN_PROGRESS',
        trials: [],
        masteryCriteria: { percentage: 90, consecutiveSessions: 3, minTrials: 10 },
        instructions: "Show flashcard. Ask 'What is this?'. Prompt hierarchy: Verbal > Gestural."
      },
      {
        id: 't2_liam',
        name: 'Mand for Missing Item',
        program: 'Communication Skills',
        programId: 'prog1_liam',
        type: TargetType.NET,
        status: 'IN_PROGRESS',
        trials: [],
        masteryCriteria: { percentage: 80, consecutiveSessions: 2, minTrials: 5 },
        instructions: "Contrive situation where needed item is missing. Wait for request."
      }
    ]
  },
  {
    id: 'prog2_liam',
    clientId: '1',
    name: 'Adaptive Skills',
    domain: 'Adaptive',
    status: 'ACTIVE',
    targets: [
        {
            id: 't3_liam',
            name: 'Shoe Tying',
            program: 'Adaptive Skills',
            programId: 'prog2_liam',
            type: TargetType.DTT,
            status: 'IN_PROGRESS',
            trials: [],
            masteryCriteria: { percentage: 100, consecutiveSessions: 3, minTrials: 1 },
            instructions: "Forward chaining. Step 1: Cross laces."
        }
    ]
  },
  // ... other programs
  {
    id: 'prog1_emma',
    clientId: '2',
    name: 'Social Skills',
    domain: 'Social',
    status: 'ACTIVE',
    targets: [
      {
        id: 't1_emma',
        name: 'Peer Play Engagement',
        program: 'Social Skills',
        programId: 'prog1_emma',
        type: TargetType.INTERVAL,
        status: 'IN_PROGRESS',
        trials: [],
        masteryCriteria: { percentage: 80, consecutiveSessions: 3, minTrials: 10 },
        targetConfig: { intervalSeconds: 60, intervalType: 'PARTIAL' },
        instructions: "Observe 10 min play period. Record partial interval if engagement occurs."
      },
      {
        id: 't2_emma',
        name: 'Sustained Attention',
        program: 'Social Skills',
        programId: 'prog1_emma',
        type: TargetType.DURATION,
        status: 'IN_PROGRESS',
        trials: [],
        masteryCriteria: { percentage: 100, consecutiveSessions: 2, minTrials: 1 },
        instructions: "Measure total duration of independent reading."
      }
    ]
  },
  {
    id: 'prog2_emma',
    clientId: '2',
    name: 'Academic Fluency',
    domain: 'Academic',
    status: 'ACTIVE',
    targets: [
        {
            id: 't3_emma',
            name: 'Sight Words List A',
            program: 'Academic Fluency',
            programId: 'prog2_emma',
            type: TargetType.FLUENCY,
            status: 'IN_PROGRESS',
            trials: [],
            masteryCriteria: { percentage: 90, consecutiveSessions: 3, minTrials: 1 },
            targetConfig: { durationSeconds: 60 },
            instructions: "Present cards for 1 minute. Count correct responses."
        }
    ]
  },
  {
    id: 'prog1_noah',
    clientId: '3',
    name: 'Behavior Reduction',
    domain: 'Behavior',
    status: 'ACTIVE',
    targets: [
      {
        id: 't1_noah',
        name: 'Functional Communication (FCR)',
        program: 'Behavior Reduction',
        programId: 'prog1_noah',
        type: TargetType.FREQUENCY,
        status: 'IN_PROGRESS',
        trials: [],
        masteryCriteria: { percentage: 80, consecutiveSessions: 5, minTrials: 1 },
        instructions: "Count every independent request for 'break' instead of aggression."
      }
    ]
  },
  {
    id: 'prog2_noah',
    clientId: '3',
    name: 'Tolerance Training',
    domain: 'Adaptive',
    status: 'ACTIVE',
    targets: [
        {
            id: 't2_noah',
            name: 'Waiting for Reinforcer',
            program: 'Tolerance Training',
            programId: 'prog2_noah',
            type: TargetType.DURATION,
            status: 'IN_PROGRESS',
            trials: [],
            masteryCriteria: { percentage: 80, consecutiveSessions: 3, minTrials: 3 },
            instructions: "Measure wait time after 'wait' command until reinforcement delivered."
        }
    ]
  }
];

export const MOCK_BEHAVIOR_LOGS: BehaviorLog[] = [
  { id: 'bLog1', behaviorId: 'b1', timestamp: Date.now() - 100000, value: 1, intensity: 3, note: 'Transition' },
  { id: 'bLog2', behaviorId: 'b2', timestamp: Date.now() - 200000, value: 5, intensity: 5, note: 'Denied Access' }
];

// --- DYNAMICALLY GENERATED SESSIONS ---
const generateTodaySessions = (): Session[] => {
    const today = new Date();
    const yesterday = new Date(today); yesterday.setDate(today.getDate() - 1);
    const tomorrow = new Date(today); tomorrow.setDate(today.getDate() + 1);

    return [
        {
            id: 's1',
            clientId: '1', // Liam
            clientName: 'Liam J.',
            staffId: 'st1', // Sarah L.
            startTime: new Date(new Date().setHours(8, 30, 0, 0)).toISOString(), // 8:30 AM Today
            durationMinutes: 120,
            status: SessionStatus.COMPLETED, // Done
            notes: 'Client was cooperative. Ran DTT programs for tacting.',
            targets: [MOCK_PROGRAMS[0].targets[0]],
            // FIX: Added behavior definitions so logs can be mapped in analytics
            behaviors: [
                { id: 'b1', name: 'Tantrum', type: BehaviorType.DURATION, description: 'Crying with drop to floor' },
                { id: 'b2', name: 'Aggression', type: BehaviorType.FREQUENCY, description: 'Hitting/Kicking' }
            ],
            behaviorLogs: MOCK_BEHAVIOR_LOGS,
            burnoutRiskScore: 15,
            travelMinutes: 20,
            serviceCode: '97153'
        },
        {
            id: 's2',
            clientId: '1', // Liam
            clientName: 'Liam J.',
            staffId: 'st4', // David K (BCBA)
            startTime: new Date(new Date().setHours(11, 0, 0, 0)).toISOString(), // 11:00 AM Today
            durationMinutes: 60,
            status: SessionStatus.SCHEDULED,
            notes: '',
            targets: [],
            behaviors: [],
            behaviorLogs: [],
            burnoutRiskScore: 10,
            travelMinutes: 0,
            serviceCode: '97155', // Supervision
            modifiers: ['HO']
        },
        {
            id: 's3',
            clientId: '2', // Emma
            clientName: 'Emma S.',
            staffId: 'st2', // Mike T.
            startTime: new Date(new Date().setHours(13, 0, 0, 0)).toISOString(), // 1:00 PM Today
            durationMinutes: 90,
            status: SessionStatus.IN_PROGRESS, // Active
            notes: '',
            targets: [MOCK_PROGRAMS[2].targets[0], MOCK_PROGRAMS[3].targets[0]], // Interval & Fluency
            behaviors: [],
            behaviorLogs: [],
            burnoutRiskScore: 30,
            travelMinutes: 15,
            serviceCode: '97153'
        },
        {
            id: 's4',
            clientId: '3', // Noah
            clientName: 'Noah B.',
            staffId: 'st3', // Jessica R.
            startTime: new Date(new Date().setHours(15, 30, 0, 0)).toISOString(), // 3:30 PM Today
            durationMinutes: 120,
            status: SessionStatus.SCHEDULED,
            notes: '',
            targets: [MOCK_PROGRAMS[4].targets[0]], 
            behaviors: [{ id: 'b3', name: 'Elopement', type: BehaviorType.FREQUENCY, description: 'Running away' }],
            behaviorLogs: [],
            burnoutRiskScore: 20,
            travelMinutes: 25,
            serviceCode: '97153'
        },
        {
            id: 's5',
            clientId: '1', // Liam
            clientName: 'Liam J.',
            staffId: 'st1', // Sarah
            startTime: new Date(tomorrow.setHours(9, 0, 0, 0)).toISOString(), // 9:00 AM Tomorrow
            durationMinutes: 120,
            status: SessionStatus.SCHEDULED,
            notes: '',
            targets: [MOCK_PROGRAMS[0].targets[0]],
            behaviors: [],
            behaviorLogs: [],
            burnoutRiskScore: 10,
            travelMinutes: 20
        },
        {
            id: 's6',
            clientId: '3', // Noah
            clientName: 'Noah B.',
            staffId: 'st3', // Jessica
            startTime: new Date(yesterday.setHours(14, 0, 0, 0)).toISOString(), // Yesterday
            durationMinutes: 120,
            status: SessionStatus.COMPLETED,
            notes: 'High frequency of elopement today. Antecedent intervention ineffective.',
            targets: [MOCK_PROGRAMS[4].targets[0]],
            behaviors: [{ id: 'b3', name: 'Elopement', type: BehaviorType.FREQUENCY, description: 'Running away' }],
            behaviorLogs: [],
            burnoutRiskScore: 45,
            travelMinutes: 30,
            signedByBCBA: false // Needs review
        }
    ];
};

export const MOCK_SESSIONS: Session[] = generateTodaySessions();

export const MOCK_CLAIMS: Claim[] = [
  {
    id: 'c1',
    sessionId: 's6',
    clientName: 'Noah B.',
    dateOfService: new Date(new Date().setDate(new Date().getDate() - 1)).toISOString(),
    amount: 160.00,
    paidAmount: 0,
    status: ClaimStatus.DRAFT,
    scrubFailures: [],
    payer: 'UnitedHealth',
    cptCode: '97153'
  },
];

export const MOCK_AUTHORIZATIONS: Authorization[] = [
  {
    id: 'auth1',
    authNumber: 'AUTH-2023-001',
    clientId: '1',
    clientName: 'Liam J.',
    payer: 'BlueCross BlueShield',
    serviceCode: '97153',
    totalHours: 1000,
    usedHours: 0, // 0%
    startDate: '2023-01-01',
    endDate: new Date(new Date().setDate(new Date().getDate() + 10)).toISOString(),
    status: 'ACTIVE',
    notes: 'New authorization period.'
  },
  {
    id: 'auth2',
    authNumber: 'AUTH-2023-002',
    clientId: '2',
    clientName: 'Emma S.',
    payer: 'Medicaid',
    serviceCode: '97153',
    totalHours: 600,
    usedHours: 300, // 50%
    startDate: '2023-03-01',
    endDate: new Date(new Date().setMonth(new Date().getMonth() + 2)).toISOString(),
    status: 'ACTIVE'
  },
  {
    id: 'auth3',
    authNumber: 'AUTH-2023-003',
    clientId: '3',
    clientName: 'Noah B.',
    payer: 'UnitedHealth',
    serviceCode: '97153',
    totalHours: 800,
    usedHours: 800, // 100%
    startDate: '2023-06-01',
    endDate: new Date(new Date().setDate(new Date().getDate() + 25)).toISOString(),
    status: 'EXHAUSTED'
  },
  {
    id: 'auth4',
    authNumber: 'AUTH-2023-004',
    clientId: '1',
    clientName: 'Liam J.',
    payer: 'BlueCross BlueShield',
    serviceCode: '97155',
    totalHours: 200,
    usedHours: 0, // 0%
    startDate: '2023-01-01',
    endDate: '2024-01-01',
    status: 'ACTIVE'
  }
];

export const MOCK_EVV_LOGS: EVVLog[] = [
  {
    id: 'evv1',
    sessionId: 's6',
    staffName: 'Jessica R.',
    clientName: 'Noah B.',
    checkInTime: new Date(new Date().setDate(new Date().getDate() - 1)).toISOString(),
    checkOutTime: new Date(new Date().setDate(new Date().getDate() - 1)).toISOString(),
    gpsMatch: true,
    signatureCaptured: true,
    status: 'COMPLIANT',
    locationName: 'Home'
  },
  {
    id: 'evv2',
    sessionId: 's_old',
    staffName: 'Mike T.',
    clientName: 'Emma S.',
    checkInTime: new Date(new Date().setDate(new Date().getDate() - 5)).toISOString(),
    checkOutTime: new Date(new Date().setDate(new Date().getDate() - 5)).toISOString(),
    gpsMatch: false,
    signatureCaptured: true,
    status: 'NON_COMPLIANT',
    locationName: 'Park (Unknown)'
  },
  {
    id: 'evv3',
    sessionId: 's_old_2',
    staffName: 'Sarah L.',
    clientName: 'Liam J.',
    checkInTime: new Date(new Date().setDate(new Date().getDate() - 2)).toISOString(),
    checkOutTime: new Date(new Date().setDate(new Date().getDate() - 2)).toISOString(),
    gpsMatch: true,
    signatureCaptured: false,
    status: 'MISSING_DATA',
    locationName: 'Home'
  }
];

export const MOCK_UNAVAILABILITY: Unavailability[] = [
  {
    id: 'u1',
    staffId: 'st2',
    startTime: new Date(new Date().setHours(12, 0, 0, 0)).toISOString(),
    endTime: new Date(new Date().setHours(13, 0, 0, 0)).toISOString(),
    reason: 'Lunch',
    type: 'LUNCH'
  }
];

export const MOCK_WAITLIST: WaitlistRequest[] = [
  {
    id: 'w1',
    clientId: '4',
    clientName: 'New Client A',
    serviceCode: '97153',
    preferredDays: ['Mon', 'Wed', 'Fri'],
    preferredTime: 'AFTERNOON',
    notes: 'Needs after school hours.',
    requestDate: '2023-08-01'
  }
];

export const MOCK_NOTIFICATIONS: Notification[] = [
  {
    id: 'n1',
    type: 'WARNING',
    title: 'Auth Expiring Soon',
    message: 'Authorization for Emma S. is 90% utilized.',
    timestamp: new Date().toISOString(),
    isRead: false,
    category: 'BILLING',
    actionLabel: 'Review'
  },
  {
    id: 'n2',
    type: 'ALERT',
    title: 'Claim Denied',
    message: 'Claim #C2 for Emma S. was denied by Medicaid.',
    timestamp: new Date().toISOString(),
    isRead: false,
    category: 'BILLING',
    actionLabel: 'Fix'
  }
];

export const MOCK_DOCUMENTS: ClientDocument[] = [
  {
    id: 'd1',
    clientId: '1',
    name: 'Intake Assessment',
    type: 'CLINICAL',
    uploadDate: '2023-01-15',
    status: 'VALID',
    url: '#',
    contentPreview: 'Developmental history indicates...'
  },
  {
    id: 'd2',
    clientId: '1',
    name: 'Insurance Card',
    type: 'INSURANCE',
    uploadDate: '2023-01-15',
    status: 'VALID',
    url: '#'
  }
];

export const MOCK_COVERAGE_RECOMMENDATIONS: CoverageRecommendation[] = [
  {
    staffId: 'st3',
    staffName: 'Jessica R.',
    matchScore: 92,
    travelDistanceMinutes: 10,
    impactOnBurnout: 'LOW',
    reason: 'Ideally located and has worked with client before.'
  },
  {
    staffId: 'st5',
    staffName: 'Amanda B.',
    matchScore: 85,
    travelDistanceMinutes: 25,
    impactOnBurnout: 'MEDIUM',
    reason: 'Available but further away.'
  }
];

export const MOCK_STALLED_TARGETS: StalledTarget[] = [
  {
    id: 'st1',
    clientName: 'Liam J.',
    targetName: 'Mand for Water',
    daysStuck: 14,
    lastProgressDate: '2023-09-01',
    aiRecommendation: 'Consider reducing response effort or increasing reinforcement magnitude.'
  },
  {
    id: 'st2',
    clientName: 'Emma S.',
    targetName: 'Eye Contact',
    daysStuck: 21,
    lastProgressDate: '2023-08-20',
    aiRecommendation: 'Switch to a more naturalistic setting (NET) to improve motivation.'
  }
];

export const MOCK_OUTCOME_TRENDS: OutcomeData[] = [
  { month: 'Jan', masteredCount: 2, inProgressCount: 5 },
  { month: 'Feb', masteredCount: 4, inProgressCount: 6 },
  { month: 'Mar', masteredCount: 5, inProgressCount: 7 },
  { month: 'Apr', masteredCount: 8, inProgressCount: 6 },
  { month: 'May', masteredCount: 12, inProgressCount: 8 },
  { month: 'Jun', masteredCount: 15, inProgressCount: 8 }
];

export const generateHistoricalSessions = (): Session[] => {
    const sessions: Session[] = [];
    const now = new Date();
    for(let i=0; i<30; i++) {
        const date = new Date(now);
        date.setDate(date.getDate() - i);
        sessions.push({
            id: `hist_${i}`,
            clientId: '1',
            clientName: 'Liam J.',
            staffId: 'st1',
            startTime: date.toISOString(),
            durationMinutes: 120,
            status: SessionStatus.COMPLETED,
            notes: 'Historical session.',
            targets: [],
            behaviors: [],
            behaviorLogs: [],
            burnoutRiskScore: 10,
            travelMinutes: 15,
            signedByBCBA: true
        });
    }
    return sessions;
};
