
export enum SessionStatus {
  SCHEDULED = 'SCHEDULED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
  PAUSED = 'PAUSED'
}

export enum CancellationReason {
  CLIENT_SICK = 'CLIENT_SICK',
  CLIENT_NO_SHOW = 'CLIENT_NO_SHOW',
  PROVIDER_SICK = 'PROVIDER_SICK',
  PROVIDER_EMERGENCY = 'PROVIDER_EMERGENCY',
  WEATHER = 'WEATHER',
  OTHER = 'OTHER'
}

export enum TrialResponse {
  CORRECT = 'CORRECT',
  INCORRECT = 'INCORRECT',
  PROMPTED = 'PROMPTED',
  NO_RESPONSE = 'NO_RESPONSE',
  // New Response Types
  OBSERVED = 'OBSERVED', // For Interval
  NOT_OBSERVED = 'NOT_OBSERVED' // For Interval
}

export enum TargetType {
  DTT = 'DTT',
  FLUENCY = 'FLUENCY', // Rate per minute
  DURATION = 'DURATION',
  INTERVAL = 'INTERVAL', // PIR/WIR
  FREQUENCY = 'FREQUENCY'
}

export interface InsurancePolicy {
  id: string;
  payerId: string;
  payerName: string;
  memberId: string;
  groupNumber?: string;
  relationship: 'PRIMARY' | 'SECONDARY' | 'TERTIARY';
  startDate: string;
  endDate?: string;
  status: 'ACTIVE' | 'INACTIVE';
}

export interface Client {
  id: string;
  name: string;
  alias: string; // PHI Safe Name (e.g. L.J. or Client-101)
  dob?: string;
  guardianName?: string;
  phone?: string;
  email?: string;
  address?: string;
  diagnosis: string;
  icd10?: string;
  authorizedHours: number;
  usedHours: number;
  payerName: string; // Legacy support (Primary Payer Name)
  payerId?: string; // Legacy support
  policies: InsurancePolicy[]; // New: Multiple Payers support
  intakeDate?: string;
  status: 'ACTIVE' | 'WAITLIST' | 'ONBOARDING' | 'INACTIVE';
  avatarUrl?: string;
}

export interface ClientDocument {
  id: string;
  clientId: string;
  name: string;
  type: 'INTAKE' | 'INSURANCE' | 'CLINICAL' | 'LEGAL';
  uploadDate: string;
  status: 'VALID' | 'EXPIRED' | 'PENDING_REVIEW';
  url: string;
  contentPreview?: string; // Mock content text
}

export interface MasteryCriteria {
  percentage: number; // e.g., 80
  consecutiveSessions: number; // e.g., 3
  minTrials: number; // e.g., 10
}

export interface TargetConfig {
  durationSeconds?: number; // For Fluency (e.g. 60s)
  intervalSeconds?: number; // For Interval (e.g. 10s)
  intervalType?: 'WHOLE' | 'PARTIAL' | 'MOMENTARY';
}

export interface Target {
  id: string;
  name: string;
  program: string; // The parent program name (Legacy support)
  programId?: string; // Link to parent program
  type: TargetType; // New: Defines the data collection interface
  targetConfig?: TargetConfig; // New: Specific settings
  status: 'IN_PROGRESS' | 'MASTERED' | 'MAINTENANCE' | 'ON_HOLD';
  trials: Trial[];
  instructions?: string;
  masteryCriteria?: MasteryCriteria;
  description?: string;
}

export interface Program {
  id: string;
  clientId: string;
  name: string; // e.g., "Verbal Behavior"
  domain: string; // e.g., "Communication"
  status: 'ACTIVE' | 'COMPLETED' | 'ARCHIVED';
  targets: Target[];
}

export interface Trial {
  id: string;
  timestamp: number;
  response: TrialResponse;
  value?: number; // For Rate/Frequency counts
  duration?: number; // For Duration timing
  observer?: 'PRIMARY' | 'RELIABILITY'; // For IOA
}

// Behavior Tracking Types
export enum BehaviorType {
  FREQUENCY = 'FREQUENCY',
  DURATION = 'DURATION',
  INTENSITY = 'INTENSITY'
}

export interface BehaviorDefinition {
  id: string;
  name: string;
  type: BehaviorType;
  description: string;
}

export interface BehaviorLog {
  id: string;
  behaviorId: string;
  timestamp: number;
  value: number; // Count for Frequency, Seconds for Duration
  intensity?: number; // Tracks intensity (1-10)
  note?: string;
}

export interface SignatureDetails {
  signedByName: string;
  signedAt: string; // ISO Timestamp
  relationship?: string; // For caregiver (Parent, Guardian, etc.)
  location?: {
    latitude: number;
    longitude: number;
    accuracy?: number;
  };
  generalArea?: string; // Reverse geocoded area (e.g. "Los Angeles, CA")
  deviceInfo?: string;
}

export interface Session {
  id: string;
  seriesId?: string; // For recurring sessions
  clientId: string;
  clientName: string;
  staffId: string;
  startTime: string;
  durationMinutes: number;
  status: SessionStatus;
  notes: string;
  targets: Target[];
  behaviors: BehaviorDefinition[]; // Assigned behaviors to track
  behaviorLogs: BehaviorLog[];
  burnoutRiskScore: number; // 0-100
  travelMinutes: number;
  cancellationReason?: CancellationReason;
  // Billing Fields
  serviceCode?: string; // e.g. "97153"
  modifiers?: string[]; // e.g. ["95", "HO"]
  // Supervision Fields
  isSupervised?: boolean;
  signedByBCBA?: boolean;
  paidAmount?: number;
  // Signatures
  signatures?: {
    provider?: SignatureDetails;
    caregiver?: SignatureDetails;
  };
}

export interface Unavailability {
  id: string;
  staffId: string;
  startTime: string;
  endTime: string;
  reason: string;
  type: 'PTO' | 'SICK' | 'ADMIN' | 'LUNCH' | 'OTHER';
}

export interface WaitlistRequest {
  id: string;
  clientId: string;
  clientName: string;
  serviceCode: string;
  preferredDays: string[]; // e.g. ['Mon', 'Wed']
  preferredTime: 'MORNING' | 'AFTERNOON' | 'EVENING';
  notes: string;
  requestDate: string;
}

export interface BillingRuleResult {
  passed: boolean;
  message: string;
  severity: 'low' | 'medium' | 'critical';
}

// Billing Types
export enum ClaimStatus {
  DRAFT = 'DRAFT',
  SCRUBBED = 'SCRUBBED',
  SUBMITTED = 'SUBMITTED',
  PAID = 'PAID',
  PARTIAL = 'PARTIAL',
  DENIED = 'DENIED',
  NEEDS_FIX = 'NEEDS_FIX'
}

export interface DenialPrediction {
  probability: number;
  reason: string;
  suggestedAction: string;
  confidenceScore: number; // 0-100
  rootCauseCategory: 'Coding' | 'Documentation' | 'Authorization' | 'Credentialing';
}

export interface Payment {
  id: string;
  claimId: string;
  amount: number;
  date: string;
  referenceNumber: string; // Check # or EFT Trace
  type: 'ERA' | 'CHECK' | 'PATIENT_PAYMENT';
}

export interface Claim {
  id: string;
  sessionId: string;
  clientName: string;
  dateOfService: string;
  amount: number;
  paidAmount: number; // Track partial payments
  status: ClaimStatus;
  scrubFailures: BillingRuleResult[];
  payer: string;
  cptCode: string;
  submissionDate?: string;
  denialPrediction?: DenialPrediction; // For AI insights on denied claims
  payments?: Payment[];
}

// Payer & Rates
export interface PayerRate {
  code: string; // e.g. "97153"
  contractRate: number; // e.g. 75.00 (The allowed amount)
  billRate: number; // e.g. 120.00 (The billed amount)
  unitSize: number; // e.g. 15 (minutes)
  description?: string;
  allowedModifiers?: string[];
}

export interface Payer {
  id: string;
  name: string;
  type: 'COMMERCIAL' | 'MEDICAID' | 'PRIVATE' | 'SCHOOL';
  claimsAddress?: string;
  payerId?: string; // Electronic ID (e.g., 87726)
  phone?: string;
  filingLimitDays: number;
  rates: PayerRate[];
  website?: string;
  notes?: string;
}

// Compliance & Authorization Types
export interface Authorization {
  id: string;
  authNumber?: string; // The insurance auth # (grouping key)
  clientId: string;
  clientName: string;
  payer: string;
  serviceCode: string;
  totalHours: number;
  usedHours: number;
  startDate: string;
  endDate: string;
  status: 'ACTIVE' | 'WARNING' | 'EXPIRED' | 'EXHAUSTED';
  notes?: string;
}

export interface EVVLog {
  id: string;
  sessionId: string;
  staffName: string;
  clientName: string;
  checkInTime: string;
  checkOutTime: string;
  gpsMatch: boolean;
  signatureCaptured: boolean;
  status: 'COMPLIANT' | 'NON_COMPLIANT' | 'MISSING_DATA';
  locationName: string;
}

// Enhanced Staff & Credentialing
export interface Credential {
  id: string;
  type: string; // e.g. "RBT", "BCBA", "CPR", "Safety Care"
  number: string;
  issueDate?: string;
  expiryDate: string;
  status: 'ACTIVE' | 'EXPIRED' | 'PENDING';
  fileUrl?: string; // URL to uploaded image/pdf
}

export interface Staff {
  id: string;
  name: string;
  role: 'RBT' | 'BCBA' | 'ADMIN';
  burnoutScore: number; // 0-100
  weeklyHours: number;
  cancellationRate: number;
  credentials: Credential[]; // Enhanced structure
  avatarUrl?: string;
  assignedClientIds?: string[];
  
  // New Fields for Compliance
  npi?: string;
  taxonomyCode?: string;
  email?: string;
  phone?: string;
  address?: string;
  hireDate?: string;
  backgroundCheckDate?: string;
}

export interface StalledTarget {
  id: string;
  clientName: string;
  targetName: string;
  daysStuck: number;
  lastProgressDate: string;
  aiRecommendation: string;
}

export interface OutcomeData {
  month: string;
  masteredCount: number;
  inProgressCount: number;
}

export interface PhaseChange {
  targetId: string;
  date: number;
  label: string; // e.g., "Intervention Start"
}

// Settings
export interface SystemSettings {
  rate97153: number;
  rate97155: number;
  otThreshold: number;
  cancellationWindow: number; // Hours
  clinicName: string;
}

// AI Coverage Types
export interface CoverageRecommendation {
  staffId: string;
  staffName: string;
  matchScore: number; // 0-100
  travelDistanceMinutes: number;
  impactOnBurnout: 'LOW' | 'MEDIUM' | 'HIGH';
  reason: string;
}

// Notifications
export interface Notification {
  id: string;
  type: 'ALERT' | 'INFO' | 'WARNING' | 'SUCCESS';
  title: string;
  message: string;
  timestamp: string;
  isRead: boolean;
  actionLabel?: string;
  category: 'BILLING' | 'CLINICAL' | 'SCHEDULING' | 'STAFF';
}

export interface Task {
  id: string;
  title: string;
  dueDate: string;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  type: 'SIGNATURE' | 'REVIEW' | 'BILLING' | 'CLINICAL';
  isCompleted: boolean;
}
