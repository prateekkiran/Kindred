
// Settings
export interface NotificationSettings {
  billing_denials: boolean;
  billing_high_value: boolean;
  auth_expiry: boolean;
  auth_low_units: boolean;
  staff_burnout: boolean;
  clinical_stalled: boolean;
}

export type SubscriptionTier = 'STARTER' | 'PROFESSIONAL' | 'ENTERPRISE';
export type SubscriptionStatus = 'ACTIVE' | 'PAST_DUE' | 'TRIALING' | 'CANCELLED';

export interface BillingConfig {
  tier: SubscriptionTier;
  status: SubscriptionStatus;
  seats: number;
  nextBillingDate: string;
  autoRenew: boolean;
}

export interface SystemSettings {
  // CPT Rate defaults
  rate97151?: number; // Assessment
  rate97152?: number; // Supporting Assessment
  rate97153: number; // Adaptive Behavior
  rate97154?: number; // Group
  rate97155: number; // Protocol Mod
  rate97156?: number; // Family Guidance
  rate97157?: number; // Multi-Family
  rate97158?: number; // Group Protocol Mod
  
  otThreshold: number;
  cancellationWindow: number; // Hours
  clinicName: string;
  
  // Theme
  theme?: 'PLAYFUL' | 'CLINICAL' | 'FLAT' | 'EDITORIAL' | 'FLUID';
  
  // Notification Config
  notifications?: NotificationSettings;

  // Billing
  billing?: BillingConfig;
}

export enum SessionStatus {
  SCHEDULED = 'SCHEDULED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED'
}

export enum ClaimStatus {
  DRAFT = 'DRAFT',
  SUBMITTED = 'SUBMITTED',
  DENIED = 'DENIED',
  PAID = 'PAID',
  PARTIAL = 'PARTIAL',
  NEEDS_FIX = 'NEEDS_FIX',
  SCRUBBED = 'SCRUBBED'
}

export enum TrialResponse {
  CORRECT = 'CORRECT',
  INCORRECT = 'INCORRECT',
  PROMPTED = 'PROMPTED',
  OBSERVED = 'OBSERVED',
  NOT_OBSERVED = 'NOT_OBSERVED'
}

export enum BehaviorType {
  FREQUENCY = 'FREQUENCY',
  DURATION = 'DURATION'
}

export enum TargetType {
  DTT = 'DTT',
  FLUENCY = 'FLUENCY',
  INTERVAL = 'INTERVAL',
  FREQUENCY = 'FREQUENCY',
  DURATION = 'DURATION',
  NET = 'NET'
}

export enum AssentStatus {
  GIVEN = 'GIVEN',
  WITHDRAWN = 'WITHDRAWN',
  UNKNOWN = 'UNKNOWN'
}

export enum CancellationReason {
  CLIENT_SICK = 'CLIENT_SICK',
  PROVIDER_SICK = 'PROVIDER_SICK',
  WEATHER = 'WEATHER',
  OTHER = 'OTHER',
  CLIENT_NO_SHOW = 'CLIENT_NO_SHOW',
  PROVIDER_EMERGENCY = 'PROVIDER_EMERGENCY'
}

export interface Office {
  id: string;
  name: string;
  address: string;
  phone: string;
  email: string;
  timezone: string;
  status: 'ACTIVE' | 'INACTIVE';
}

export interface InsurancePolicy {
  id: string;
  payerId: string;
  payerName: string;
  memberId: string;
  relationship: 'PRIMARY' | 'SECONDARY' | 'TERTIARY';
  startDate: string;
  status: 'ACTIVE' | 'INACTIVE' | 'EXPIRED';
}

export interface Client {
  id: string;
  name: string;
  alias: string;
  dob: string;
  guardianName: string;
  guardianRelationship: string;
  phone: string;
  email: string;
  address: string;
  diagnosis: string;
  icd10: string;
  authorizedHours: number;
  usedHours: number;
  payerName: string;
  payerId?: string;
  policies?: InsurancePolicy[];
  intakeDate: string;
  status: 'ACTIVE' | 'WAITLIST' | 'ONBOARDING' | 'INACTIVE';
  avatarUrl?: string;
  officeIds: string[];
}

export interface Credential {
  id: string;
  type: string;
  number: string;
  expiryDate: string;
  status: 'ACTIVE' | 'EXPIRED';
  issueDate?: string;
}

export interface Staff {
  id: string;
  name: string;
  role: 'RBT' | 'BCBA' | 'ADMIN';
  burnoutScore: number;
  weeklyHours: number;
  cancellationRate: number;
  credentials: Credential[];
  avatarUrl?: string;
  npi?: string;
  taxonomyCode?: string;
  hireDate?: string;
  email?: string;
  phone?: string;
  address?: string;
  dob?: string;
  officeUnits?: string[];
  assignedClientIds?: string[];
}

export interface RateOverride {
  officeId: string;
  contractRate: number;
  billRate: number;
}

export interface PayerRate {
  code: string;
  contractRate: number;
  billRate: number;
  unitSize: number;
  allowedModifiers?: string[];
  overrides?: RateOverride[];
  description?: string;
}

export interface Payer {
  id: string;
  name: string;
  type: 'COMMERCIAL' | 'MEDICAID' | 'SCHOOL' | 'PRIVATE';
  payerId?: string;
  filingLimitDays: number;
  rates: PayerRate[];
}

export interface MasteryCriteria {
  percentage: number;
  consecutiveSessions: number;
  minTrials: number;
}

export interface TargetConfig {
  durationSeconds?: number;
  intervalSeconds?: number;
  intervalType?: 'PARTIAL' | 'WHOLE' | 'MOMENTARY';
}

export interface Trial {
  id: string;
  timestamp: number;
  response: TrialResponse;
  value?: number;
}

export interface Target {
  id: string;
  name: string;
  program: string;
  programId: string;
  type: TargetType;
  status: 'IN_PROGRESS' | 'MASTERED' | 'MAINTENANCE' | 'ON_HOLD';
  description?: string;
  instructions?: string;
  masteryCriteria?: MasteryCriteria;
  targetConfig?: TargetConfig;
  trials: Trial[];
}

export interface Program {
  id: string;
  clientId: string;
  name: string;
  domain: string;
  status: 'ACTIVE' | 'ARCHIVED';
  targets: Target[];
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
  value: number;
  intensity?: number;
  note?: string;
}

export interface AssentLog {
  id: string;
  timestamp: string;
  status: AssentStatus;
}

export interface SignatureLocation {
  latitude: number;
  longitude: number;
  accuracy: number;
}

export interface SignatureDetails {
  signedByName: string;
  signedAt: string;
  relationship: string;
  location?: SignatureLocation;
  generalArea?: string;
  deviceInfo?: string;
}

export interface Session {
  id: string;
  clientId: string;
  clientName: string;
  staffId: string;
  startTime: string;
  durationMinutes: number;
  pauseDurationMinutes?: number;
  status: SessionStatus;
  notes: string;
  targets: Target[];
  behaviors: BehaviorDefinition[];
  behaviorLogs: BehaviorLog[];
  burnoutRiskScore: number;
  travelMinutes: number;
  signedByBCBA?: boolean;
  serviceCode?: string;
  modifiers?: string[];
  cancellationReason?: CancellationReason;
  seriesId?: string;
  groupId?: string;
  supervisionAnchorId?: string;
  isSupervised?: boolean;
  assentStatus?: AssentStatus;
  assentLogs?: AssentLog[];
  paidAmount?: number;
}

export interface Authorization {
  id: string;
  authNumber?: string;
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

export interface Payment {
  id: string;
  claimId: string;
  amount: number;
  date: string;
  referenceNumber: string;
  type: 'ERA' | 'CHECK' | 'PATIENT_PAYMENT';
}

export interface BillingRuleResult {
  passed: boolean;
  message: string;
  severity: 'critical' | 'medium' | 'low';
}

export interface DenialPrediction {
  reason: string;
  suggestedAction: string;
  confidenceScore: number;
  rootCauseCategory: string;
}

export interface Claim {
  id: string;
  sessionId: string;
  clientName: string;
  dateOfService: string;
  amount: number;
  paidAmount?: number;
  status: ClaimStatus;
  scrubFailures: BillingRuleResult[];
  payer: string;
  cptCode: string;
  submissionDate?: string;
  denialPrediction?: DenialPrediction;
  payments?: Payment[];
  // NEW: Enterprise RCM AI Fields
  aiRiskScore?: number; // 0-100, where 100 is high risk of denial
  aiRiskReason?: string;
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

export interface WaitlistRequest {
  id: string;
  clientId: string;
  clientName: string;
  serviceCode: string;
  preferredDays: string[];
  preferredTime: 'MORNING' | 'AFTERNOON' | 'EVENING';
  notes: string;
  requestDate: string;
}

export interface Unavailability {
  id: string;
  staffId: string;
  startTime: string;
  endTime: string;
  reason: string;
  type: 'PTO' | 'SICK' | 'ADMIN' | 'LUNCH' | 'OTHER';
}

export interface Task {
  id: string;
  title: string;
  dueDate: string;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  type: 'SIGNATURE' | 'BILLING' | 'REVIEW' | 'OTHER';
  isCompleted: boolean;
}

export interface Notification {
  id: string;
  type: 'WARNING' | 'ALERT' | 'SUCCESS' | 'INFO';
  title: string;
  message: string;
  timestamp: string;
  isRead: boolean;
  category: 'BILLING' | 'STAFF' | 'SCHEDULING' | 'CLINICAL';
  actionLabel?: string;
  resourceId?: string; // Helpful for navigation
}

export interface ClientDocument {
  id: string;
  clientId: string;
  name: string;
  type: 'CLINICAL' | 'INSURANCE' | 'LEGAL' | 'OTHER';
  uploadDate: string;
  status: 'VALID' | 'EXPIRED' | 'PENDING';
  url: string;
  contentPreview?: string;
}

export interface AuditChange {
  field: string;
  oldValue: any;
  newValue: any;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  action: 'CREATE' | 'UPDATE' | 'DELETE' | 'VIEW' | 'LOGIN' | 'LOGOUT';
  resourceType: 'SESSION' | 'CLIENT' | 'CLAIM' | 'STAFF' | 'NOTE';
  resourceId: string;
  details: string;
  changes?: AuditChange[];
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

export interface CoverageRecommendation {
  staffId: string;
  staffName: string;
  matchScore: number;
  travelDistanceMinutes: number;
  impactOnBurnout: 'LOW' | 'MEDIUM' | 'HIGH';
  reason: string;
}
