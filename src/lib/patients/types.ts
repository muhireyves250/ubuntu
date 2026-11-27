export type RiskLevel = "green" | "yellow" | "orange" | "red";

export interface Patient {
  id: string;
  nationalId: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string; // ISO date "YYYY-MM-DD"
  gender?: string;
  phone?: string;
  altPhone?: string;
  maritalStatus?: string;
  religion?: string;
  address: {
    province: string;
    district: string;
    sector: string;
    cell: string;
    village: string;
    isibo: string;
  };
  emergencyContact: {
    name: string;
    relationship: string;
    phone: string;
  };
  bloodGroup?: string;
  rhFactor?: "positive" | "negative";
  allergies?: string;
  chronicConditions?: string[];
  insuranceType?: string;
  insuranceNumber?: string;
  registeredAt: string; // ISO date
  registeredBy: string;
  registeredById?: string;
  registrationFacility: string;
  assignedChwId?: string;
  assignedChwAt?: string; // ISO datetime — when assignedChwId was last set
  riskOverrideLevel?: RiskLevel;
  /** Current risk colour, computed by the API — the one every screen shows. */
  currentRisk: RiskLevel;
  /** Whole years, from the API. */
  age: number;
  riskOverrideSourceVisitId?: string;
}

export interface VisitLabs {
  bpSystolic?: number;
  bpDiastolic?: number;
  hemoglobin?: number;
  platelets?: number;
  bloodSugar?: number;
  urineProtein?: "negative" | "trace" | "1+" | "2+" | "3+";
  fetalHeartRate?: number;
  temperature?: number;
  pulse?: number;
  respiratoryRate?: number;
  fundalHeight?: number;
  weight?: number;
  height?: number;
  edema?: "none" | "mild" | "moderate" | "severe";
}

export interface LabTestResult {
  id: string; // synthetic per-row id (`${labResultId}-${idx}`) — for React keys only, never send to the API
  labResultId: string; // the real backend LabResult id — use this to post/attribute comments
  testName: string;
  result: string;
  unit: string;
  referenceRange: string;
  interpretation: "Normal" | "Abnormal" | "Critical";
  comments?: string;
  resultComments?: LabResultComment[];
  completedAt?: string;
  completedBy?: string;
}

export type LabPriority = "Normal" | "Urgent" | "Emergency";
export type LabStatus = "Pending" | "In Progress" | "Completed";
export type ResultInterpretation = "Normal" | "Abnormal" | "Critical";

export interface LabRequest {
  id: string; // The LabRequest's own id (was the same as visit.id in the old local-storage model)
  visitId: string;
  patientId: string;
  patientName: string;
  patientPhone: string;
  patientAge: number;
  pregnancyNumber: number;
  visitNumber: number;
  gestationalAge: string;
  requestDate: string;
  requestingNurseId: string;
  requestedById: string;
  visitType: "Scheduled ANC" | "Unscheduled ANC" | "Emergency Visit";
  priority: LabPriority;
  status: LabStatus;
  facility: string;
  requestedInvestigatonNames: string[];
  clinicalNotes: string;
  /** The nurse's notes on the visit the tests were asked for at. */
  visitNotes: string;
  allergies?: string;
  bloodGroup?: string;
  rhFactor?: string;
  /** Symptoms ticked at that visit (checklist tags). */
  symptomTags: string[];
  /** Vitals taken at that visit. */
  vitals?: {
    bpSystolic?: number;
    bpDiastolic?: number;
    temperature?: number;
    pulse?: number;
    respiratoryRate?: number;
    weight?: number;
    fetalHeartRate?: number;
  };
  /** Weeks pregnant today. */
  currentGestationWeeks: number | null;
  /** The patient's latest earlier panel (on a single request only). */
  previousResults?: { date: string; results: LabTestResult[] };
  results: LabTestResult[];
  acceptedBy?: string;
  acceptedAt?: string;
}

export type VisitType = "scheduled" | "unscheduled" | "emergency";

export interface Visit {
  id: string;
  pregnancyId: string;
  date: string;
  type: VisitType;
  ancNumber?: number;
  scheduledWeek?: number;
  hospital: string;
  attendingNurse: string;
  symptomIds: string[];
  riskLevel: RiskLevel;
  notes: string;
  labs?: VisitLabs;
  labResults?: LabTestResult[];
  labStatus?: "pending" | "in_progress" | "completed";
  hasCriticalLabResults?: boolean;
  acceptedByLabNurse?: string;
  labAcceptedAt?: string;
  treatment?: string;
  followUpPlan?: string;
  emergencySummary?: string;
  assessmentFinalized?: boolean;
  createdAt?: string;
}

export type ReferralStatus = "pending" | "accepted" | "closed";
export type ReferralOutcome =
  | "stable"
  | "improved"
  | "recovered"
  | "admitted"
  | "delivered"
  | "referred"
  | "discharged"
  | "maternal_death"
  | "fetal_death";

export type FacilityCapacityStatus = "available" | "nearly_full" | "full";

export interface FacilityCapacity {
  max: number;
  active: number;
  remaining: number;
  status: FacilityCapacityStatus;
  /** False when the facility has no capacity set (no limit). */
  configured: boolean;
}

export interface Referral {
  id: string;
  patientId: string;
  createdAt: string;
  status: ReferralStatus;
  receivingFacility: string;
  reason: string;
  urgency: "routine" | "urgent" | "emergency";
  referredByNurse: string;
  referredByNurseId: string;
  referredByFacility: string;
  acceptedAt?: string;
  acceptedByNurse?: string;
  acceptedByNurseId?: string;
  acceptedByFacility?: string;
  closedAt?: string;
  outcome?: ReferralOutcome;
  outcomeStatement?: string;
}

export type RecommendationStatus = "open" | "responded";

export interface Recommendation {
  id: string;
  patientId: string;
  createdAt: string;
  createdByGynecologist: string;
  createdByFacility: string;
  riskLevelAtCreation: RiskLevel;
  message: string;
  status: RecommendationStatus;
  nurseResponse?: string;
  respondedByNurse?: string;
  respondedAt?: string;
  acknowledgedByGynecologistAt?: string;
}

export type FollowUpReason =
  | "missed_anc"
  | "high_risk_followup"
  | "medication_adherence"
  | "bp_monitoring"
  | "nutrition_counseling"
  | "post_emergency_followup"
  | "general_monitoring";

export const FOLLOW_UP_REASON_LABELS: Record<FollowUpReason, string> = {
  missed_anc: "Missed ANC appointment",
  high_risk_followup: "High-risk pregnancy follow-up",
  medication_adherence: "Medication adherence",
  bp_monitoring: "Blood pressure monitoring",
  nutrition_counseling: "Nutrition counseling",
  post_emergency_followup: "Post-emergency follow-up",
  general_monitoring: "General pregnancy monitoring",
};

export type FollowUpPriority = "routine" | "high";

// "completed" is unreachable in this slice — nothing sets it yet, since the
// visit-completion workflow is a later slice. It's part of the type now so
// that slice doesn't need to touch this file again.
export type FollowUpStatus = "pending" | "completed";

export interface FollowUpAssignment {
  id: string;
  patientId: string;
  createdAt: string; // ISO datetime
  assignedByName: string;
  assignedByRole: "nurse" | "gynecologist";
  facility: string; // the CHW's facility, copied at creation time
  assignedToChwId: string; // DirectoryUser id of the CHW
  reason: FollowUpReason;
  priority: FollowUpPriority;
  dueDate: string; // ISO date "YYYY-MM-DD"
  status: FollowUpStatus;
}

export interface LabResultComment {
  id: string;
  labResultId: string;
  authorId: string;
  authorName: string;
  authorRole: string;
  body: string;
  createdAt: string;
}

export interface CommunityVisit {
  id: string;
  pregnancyId: string;
  patientId: string;
  patientName: string;
  chwId: string;
  chwName: string;
  visitDate: string;
  notes: string;
  systolic?: number;
  diastolic?: number;
  babyWeight?: number;
  feedingStatus?: string;
  concerns?: string;
  checkedSigns: string[];
  riskFlag: boolean;
  riskReasons: string[];
  nurseFlaggedEmergency: boolean;
  ancVisitNumber?: number;
  proposedRiskLevel?: RiskLevel;
  reviewedAt?: string;
  rejected: boolean;
  createdAt: string;
}

export type ScreeningResult = "negative" | "positive" | "unknown";

export interface PregnancyMedicalHistory {
  historySurgicalOrCervicalTrauma?: boolean;
  historyGynecologicalProblem?: boolean;
  currentlyOnMedication?: boolean;
  currentMedicationDetails?: string;
  historyDiabetes?: boolean;
  historyLungDisease?: boolean;
  historyHypertension?: boolean;
  alcoholUse?: boolean;
  mentalIllnessNotes?: string;
  historyKidneyProblems?: boolean;
  tobaccoUse?: boolean;
  hivTestResult?: ScreeningResult;
  historyHeartDisease?: boolean;
  torchScreeningNotes?: string;
  stiScreeningResult?: ScreeningResult;
  historyPretermDelivery?: boolean;
  historyMacrosomia?: boolean;
  historyCongenitalMalformation?: boolean;
  historyMultiplePregnancy?: boolean;
  historyAntepartumBleeding?: boolean;
  recurrentPregnancyLoss?: boolean;
  familyPlanningBeforePregnancy?: boolean;
  familyPlanningMethod?: string;
  familyPlanningDurationMonths?: number;
  historyLowBirthWeightDelivery?: boolean;
  disabilitiesNotes?: string;
}

export interface AncCalendarEntry {
  visitNumber: number;
  dueByWeek: number;
  dueDate: string;
}

export interface ChwScheduleEntry {
  visitNumber: number; // unique across the pregnancy (1..20) — what CommunityVisit.ancVisitNumber stores
  checkpointNumber: number; // the hospital ANC checkpoint (1..10) this home visit leads up to
  weekNumber: number; // this home visit's own gestational week (rounded)
  dueByWeek: number; // the hospital checkpoint's week
  ancDueDate: string; // the hospital checkpoint's date
  chwDueDate: string; // this home visit's date
  homeVisitStatus: "done" | "missed" | "next" | "upcoming";
  checkpointAttended: boolean;
  checkpointDue: boolean;
  checkpointMissed: boolean;
}

// Computed by the API for every pregnancy it returns.
export interface PregnancySchedule {
  effectiveLmpDate: string;
  /** Today, or the delivery date for a pregnancy that has ended. */
  asOf: string;
  gestationalAge: { weeks: number; days: number } | null;
  currentWeek: number | null;
  gestationalAgeAtDelivery: number | null;
  ancCalendar: (AncCalendarEntry & { status: "completed" | "due" | "missed" | "upcoming" })[];
  nextDue: { week: number; overdue: boolean } | null;
  missedWeeks: number[];
  completedCount: number;
  todaysScheduledVisit: AncCalendarEntry | null;
  nextUndoneHomeVisitDate: string | null;
  currentHomeVisitNumber: number | null;
  chwSchedule: ChwScheduleEntry[];
}

export interface Pregnancy extends PregnancyMedicalHistory {
  id: string;
  schedule: PregnancySchedule;
  patientId: string;
  pregnancyNumber: number;
  gravidity: number;
  parity: number;
  termDeliveries?: number;
  prematureDeliveriesCount?: number;
  numberOfAbortions?: number;
  aliveChildren?: number;
  ageOfLastBornYears?: number;
  monthsOfLastBorn?: number;
  previousCS: number;
  previousPPH: boolean;
  previousEclampsia: boolean;
  previousStillbirth: boolean;
  lmpDate: string;
  eddDate: string;
  startDate: string;
  status: "open" | "closed";
  createdAt: string; // ISO datetime
  numberOfBabies: number;
  hadHypertensionDisorder: boolean;
  partnerAccompanied?: boolean;
  delivery?: {
    outcome: "live-birth" | "stillbirth" | "maternal-death";
    date: string;
    method: "vaginal" | "cesarean" | "assisted";
    babyStatus: "alive" | "deceased";
    // Optional — only required in the form when the baby is alive.
    birthWeightKg?: number;
    motherCondition: string;
    summary: string;
    numberOfBabies?: number;
    hadHypertensionDisorder?: boolean;
  };
}
