export enum Module {
  Dashboard = "Dashboard",
  AppointmentBook = "Appointment Book",
  FamilyFile = "Family File",
  Ledger = "Ledger",
  OfficeManager = "Office Manager",
  Chart = "Chart",
  TreatmentPlanner = "Treatment Planner",
  DocumentCenter = "Document Center",
  InsuranceVerifications = "Insurance Verifications",
  MedicalRecords = "Medical Records"
}

export interface Insurance {
  company: string;
  plan: string;
  groupNumber: string;
  policyNumber: string;
  subscriberId: string;
  relationship: 'Self' | 'Spouse' | 'Child';
  isActive: boolean;
  policyEffectiveDate: string;
  coverage: number; // Annual maximum benefit
  used: number; // Benefits used to date
  deductible: number;
  met: number; // Deductible met
  coveragePercentage?: number; // e.g., 80 for 80%
}

export interface LedgerEntry {
  id: string;
  date: string;
  code: string;
  description: string;
  charge: number;
  payment: number;
  writeOff: number;
  balance: number;
  paymentType?: 'Credit Card' | 'Check' | 'Cash';
}

export enum ToothStatus {
  Healthy = 'Healthy',
  Completed = 'Completed',
  TreatmentPlanned = 'Treatment Planned',
  Existing = 'Existing',
  Restorative = 'Restorative',
  Missing = 'Missing'
}

export interface ToothState {
  toothNumber: number;
  status: ToothStatus;
  surface?: string;
  notes?: string;
  procedure?: 'Crown' | 'Composite Filling' | 'Amalgam Filling' | 'Bridge Abutment' | string;
  fee?: number;
}

export interface PatientDocument {
  id: string;
  name: string;
  category: 'Consent Forms' | 'X-Rays' | 'Insurance' | 'Identification';
  uploadDate: string;
  previewUrl: string; // URL to a placeholder image
}

export interface Appointment {
  id:string;
  patientId: number;
  startTime: Date;
  duration: number; // in minutes
  operatory: number;
  provider: string;
  treatment: string;
  procedureCode?: string;
  providerCode?: string;
  statusText?: string;
  color: string;
  notes?: string;
  hasNote?: boolean;
  insuranceEligibility?: 'verified' | 'pending' | 'issue';
  primaryInsuranceId?: string; // policyNumber
  secondaryInsuranceId?: string; // policyNumber
  labCase?: 'sent' | 'received';
  isNewPatient?: boolean;
  // New fields for tooltip
  additionalProvider?: string;
  appointmentType?: string; // e.g., 'Fixed'
  scheduleType?: string; // e.g., 'Fixed'
  status?: 'FIRM' | string;
  reason?: 'Initial' | 'Tx' | 'Misc';
  fee?: number;
}

export interface Patient {
  id: number;
  firstName: string;
  lastName: string;
  middleInitial?: string;
  nickname?: string;
  dob: string;
  gender: 'Male' | 'Female' | 'Other';
  address: string;
  phone: string;
  workPhone?: string;
  email: string;
  familyMemberIds: number[];
  medicalHistory: string[];
  medicalAlerts: string[];
  patientAlerts?: string[];
  dentalHistory: string[];
  primaryInsurance?: Insurance;
  secondaryInsurance?: Insurance;
  ledger: LedgerEntry[];
  chart: ToothState[];
  documents: PatientDocument[];
  photoUrl?: string;
  referralSource?: string;
  employer?: string;
  firstVisitDate?: string;
  lastVisitDate?: string;
  // New fields for tooltip
  chartNumber?: string;
  eligibilityStatus?: string;
  eligibilityExpiration?: string;
  referredBy?: string;
}

export type LoggedAction = {
  type: string;
  timestamp: Date;
  details: any;
};

// --- Insurance Verification Types ---
export type VerificationStatus = 'To Verify' | 'In Progress' | 'Approved' | 'Denied' | 'Needs Follow-up' | 'Awaiting Docs';
export type PlanType = 'PPO' | 'HMO' | 'EPO' | 'Indemnity' | 'Medicaid' | 'Medicare' | 'Other';
export type PrimaryOrSecondary = 'Primary' | 'Secondary';
export type RelationshipToSubscriber = 'Self' | 'Spouse' | 'Child' | 'Other';
export type VerificationMethod = 'Portal' | 'Call' | 'Fax' | 'EDI';

export interface AuditEntry {
  action: string;
  user: string;
  timestamp: string;
  changes?: string;
}

export interface VerificationAttachment {
  name: string;
  url: string;
}

export interface InsuranceVerification {
  id: string;
  patientId: number;
  mrn?: string;
  insuranceName: string;
  planType: PlanType;
  primaryOrSecondary: PrimaryOrSecondary;
  memberId: string;
  groupId?: string;
  subscriberName: string;
  relationshipToSubscriber: RelationshipToSubscriber;
  payerPhone?: string;
  payerPortalUrl?: string;
  employer?: string;
  status: VerificationStatus;
  coverageSnapshot?: string;
  verificationMethod: VerificationMethod[];
  verificationDateTime?: string;
  lastAttempt?: string;
  nextFollowUpDate?: string;
  dueDate: string;
  assignedTo: string;
  internalNotes?: string;
  attachments: VerificationAttachment[];
  auditTrail: AuditEntry[];
}

// --- Medical Record Types ---
export type RecordType = 'Progress Note' | 'Lab Result' | 'Imaging Report' | 'Referral' | 'Discharge Summary' | 'Insurance Form' | 'Miscellaneous';
export type RecordStatus = 'Draft' | 'Finalized' | 'Signed' | 'Archived';

export interface MedicalRecordAttachment {
  id: string;
  name: string;
  url: string; // simulated URL
  fileType: string;
  size: number; // in bytes
}

export interface MedicalRecordSignature {
  signedBy: string; // Provider's name
  signedOn: string; // ISO date string
}

export interface MedicalRecordAuditEntry {
  action: string;
  user: string;
  timestamp: string;
  details?: string;
}

export interface MedicalRecord {
  id: string;
  patientId: number;
  mrn?: string; // Chart Number
  recordType: RecordType;
  recordDate: string; // YYYY-MM-DD
  providerName: string;
  department?: string;
  status: RecordStatus;
  isConfidential: boolean;
  summary: string;
  encounterId?: string;
  attachments: MedicalRecordAttachment[];
  relatedInsuranceVerificationId?: string;
  verifiedBy?: string;
  lastUpdated: string; // ISO date string
  lastUpdatedBy: string;
  signature?: MedicalRecordSignature;
  internalNotes?: string;
  auditLog: MedicalRecordAuditEntry[];
}

// --- UI Types ---
export type ToastType = 'success' | 'info' | 'error' | 'warning';

export interface ToastMessage {
  id: string;
  message: string;
  type: ToastType;
}


export interface SimulationState {
  patients: Patient[];
  appointments: Appointment[];
  verifications: InsuranceVerification[];
  medicalRecords: MedicalRecord[];
  selectedPatientId: number | null;
  actions: LoggedAction[];
  history: {
    past: Patient[][];
    future: Patient[][];
  };
  pinboardAppointments: Appointment[];
  dayNotes: Record<string, string>; // Key: YYYY-MM-DD
  toasts: ToastMessage[];
  completedSandboxTasks: Record<number, boolean[]>;
}