import { apiFetch, apiFetchAllPages } from "@/lib/api/client";
import { getStoredAccessToken } from "@/lib/auth/auth-context";
import type { LabPriority, LabRequest } from "./types";
import type { LabTestResult } from "./types";

interface BackendLabResultEntry {
  id: string;
  testName: string;
  result: string;
  unit: string | null;
  interpretation: "NORMAL" | "ABNORMAL" | "CRITICAL";
  createdAt: string;
}

interface BackendLabResult {
  id: string;
  hemoglobin: number | null;
  platelets: number | null;
  bloodSugar: number | null;
  urineProtein: string | null;
  bloodGroup: string | null;
  rhFactor: string | null;
  hivStatus: string | null;
  syphilisStatus: string | null;
  malariaTest: string | null;
  isCritical: boolean;
  interpretation: "NORMAL" | "ABNORMAL" | "CRITICAL";
  labNotes: string | null;
  createdAt: string;
  comments: { id: string; body: string; createdAt: string; author: { id: string; firstName: string; lastName: string; role: string } }[];
  entries: BackendLabResultEntry[];
}

interface BackendLabResultRow {
  id: string;
  labResultId: string;
  testName: string;
  result: string;
  unit: string;
  referenceRange: string;
  interpretation: "NORMAL" | "ABNORMAL" | "CRITICAL";
  completedAt: string;
  completedBy?: string;
  comments: BackendLabResult["comments"];
}

interface BackendLabRequest {
  /** The completed panel as display rows (from the API). */
  results: BackendLabResultRow[];
  /** The visit's symptoms as checklist tags. */
  symptomTags: string[];
  /** Weeks pregnant today (not the ANC week the visit was logged at). */
  currentGestationWeeks: number | null;
  /** The patient's latest earlier panel (only on a single request). */
  previousResults?: { date: string; results: BackendLabResultRow[] } | null;
  id: string;
  priority: "NORMAL" | "URGENT" | "EMERGENCY";
  status: "PENDING" | "IN_PROGRESS" | "COMPLETED";
  requestedTests: string[];
  notes: string | null;
  acceptedAt: string | null;
  createdAt: string;
  visit: {
    id: string;
    visitType: "SCHEDULED" | "UNSCHEDULED" | "EMERGENCY";
    gestationalWeek: number | null;
    ancNumber: number | null;
    notes: string | null;
    vitalSigns: {
      systolic: number | null;
      diastolic: number | null;
      temperature: number | null;
      pulse: number | null;
      respiratoryRate: number | null;
      weight: number | null;
      fetalHeartRate: number | null;
    } | null;
    pregnancy: {
      id: string;
      pregnancyNumber: number;
      patient: {
        id: string;
        firstName: string;
        lastName: string;
        nationalId: string;
        dateOfBirth: string;
        age: number;
        phone: string;
        allergies: string | null;
        bloodGroup: string | null;
        rhFactor: string | null;
      };
    };
  };
  requestedBy: { id: string; firstName: string; lastName: string; role: string };
  assignedTo: { id: string; firstName: string; lastName: string } | null;
  facility: { id: string; name: string };
  labResults: BackendLabResult[];
}

const PRIORITY_TO_BACKEND: Record<LabPriority, "NORMAL" | "URGENT" | "EMERGENCY"> = {
  Normal: "NORMAL",
  Urgent: "URGENT",
  Emergency: "EMERGENCY",
};
const PRIORITY_TO_FRONTEND: Record<string, LabPriority> = {
  NORMAL: "Normal",
  URGENT: "Urgent",
  EMERGENCY: "Emergency",
};

const STATUS_TO_FRONTEND: Record<string, LabRequest["status"]> = {
  PENDING: "Pending",
  IN_PROGRESS: "In Progress",
  COMPLETED: "Completed",
};

const VISIT_TYPE_TO_FRONTEND: Record<string, LabRequest["visitType"]> = {
  SCHEDULED: "Scheduled ANC",
  UNSCHEDULED: "Unscheduled ANC",
  EMERGENCY: "Emergency Visit",
};

const INTERPRETATION_TO_FRONTEND: Record<string, LabTestResult["interpretation"]> = {
  NORMAL: "Normal",
  ABNORMAL: "Abnormal",
  CRITICAL: "Critical",
};

// The API sends a completed panel as display rows; the comment thread is
// on the first row only.
function toFrontendRows(rows: BackendLabResultRow[]): LabTestResult[] {
  return rows.map((row) => ({
    id: row.id,
    labResultId: row.labResultId,
    testName: row.testName,
    result: row.result,
    unit: row.unit,
    referenceRange: row.referenceRange,
    interpretation: INTERPRETATION_TO_FRONTEND[row.interpretation],
    completedAt: row.completedAt,
    completedBy: row.completedBy,
    resultComments: row.comments.map((c) => ({
      id: c.id,
      labResultId: row.labResultId,
      authorId: c.author.id,
      authorName: `${c.author.firstName} ${c.author.lastName}`,
      authorRole: c.author.role,
      body: c.body,
      createdAt: c.createdAt,
    })),
  }));
}

function toFrontendLabRequest(r: BackendLabRequest): LabRequest {
  const { patient } = r.visit.pregnancy;
  const results = toFrontendRows(r.results);
  const vitals = r.visit.vitalSigns ?? null;

  return {
    id: r.id,
    visitId: r.visit.id,
    patientId: patient.nationalId || patient.id,
    patientName: `${patient.firstName} ${patient.lastName}`,
    patientPhone: patient.phone,
    patientAge: patient.age,
    pregnancyNumber: r.visit.pregnancy.pregnancyNumber,
    visitNumber: r.visit.ancNumber ?? 0,
    gestationalAge: r.visit.gestationalWeek ? `${r.visit.gestationalWeek} weeks` : "-",
    currentGestationWeeks: r.currentGestationWeeks ?? null,
    requestDate: r.createdAt,
    requestingNurseId: `${r.requestedBy.firstName} ${r.requestedBy.lastName}`,
    requestedById: r.requestedBy.id,
    visitType: VISIT_TYPE_TO_FRONTEND[r.visit.visitType] ?? "Scheduled ANC",
    priority: PRIORITY_TO_FRONTEND[r.priority] ?? "Normal",
    status: STATUS_TO_FRONTEND[r.status] ?? "Pending",
    facility: r.facility.name,
    requestedInvestigatonNames: r.requestedTests,
    clinicalNotes: r.notes ?? "",
    visitNotes: r.visit.notes ?? "",
    allergies: patient.allergies ?? undefined,
    bloodGroup: patient.bloodGroup ?? undefined,
    rhFactor: patient.rhFactor ?? undefined,
    // Older backends don't send these; show nothing rather than break.
    symptomTags: r.symptomTags ?? [],
    vitals: vitals
      ? {
          bpSystolic: vitals.systolic ?? undefined,
          bpDiastolic: vitals.diastolic ?? undefined,
          temperature: vitals.temperature ?? undefined,
          pulse: vitals.pulse ?? undefined,
          respiratoryRate: vitals.respiratoryRate ?? undefined,
          weight: vitals.weight ?? undefined,
          fetalHeartRate: vitals.fetalHeartRate ?? undefined,
        }
      : undefined,
    previousResults: r.previousResults
      ? { date: r.previousResults.date, results: toFrontendRows(r.previousResults.results) }
      : undefined,
    results,
    acceptedBy: r.assignedTo ? `${r.assignedTo.firstName} ${r.assignedTo.lastName}` : undefined,
    acceptedAt: r.acceptedAt ?? undefined,
  };
}

export async function fetchLabRequests(): Promise<LabRequest[]> {
  const token = getStoredAccessToken();
  // Every page — the list is ordered oldest first, so stopping at 100 would
  // hide the newest requests.
  const rows = await apiFetchAllPages<BackendLabRequest>("/lab-requests", token ?? undefined);
  return rows.map(toFrontendLabRequest);
}

export async function fetchLabRequest(id: string): Promise<LabRequest> {
  const token = getStoredAccessToken();
  const r = await apiFetch<BackendLabRequest>(`/lab-requests/${id}`, { token: token ?? undefined });
  return toFrontendLabRequest(r);
}

export async function createLabRequestApi(
  visitId: string,
  priority: LabPriority,
  notes?: string,
  requestedTests?: string[],
): Promise<LabRequest> {
  const token = getStoredAccessToken();
  const r = await apiFetch<BackendLabRequest>(`/lab-requests/visits/${visitId}`, {
    method: "POST",
    body: {
      priority: PRIORITY_TO_BACKEND[priority],
      notes,
      requestedTests: requestedTests && requestedTests.length > 0 ? requestedTests : undefined,
    },
    token: token ?? undefined,
  });
  return toFrontendLabRequest(r);
}

export async function acceptLabRequestApi(id: string): Promise<LabRequest> {
  const token = getStoredAccessToken();
  const r = await apiFetch<BackendLabRequest>(`/lab-requests/${id}/accept`, {
    method: "PATCH",
    token: token ?? undefined,
  });
  return toFrontendLabRequest(r);
}

const INTERPRETATION_TO_BACKEND: Record<LabTestResult["interpretation"], "NORMAL" | "ABNORMAL" | "CRITICAL"> = {
  Normal: "NORMAL",
  Abnormal: "ABNORMAL",
  Critical: "CRITICAL",
};

export async function submitLabResultsApi(
  id: string,
  results: LabTestResult[],
  labNotes?: string,
): Promise<LabRequest> {
  const token = getStoredAccessToken();
  // The API decides where each answer is stored and the overall verdict.
  const body = {
    results: results.map((res) => ({
      testName: res.testName,
      result: res.result,
      unit: res.unit || undefined,
      interpretation: INTERPRETATION_TO_BACKEND[res.interpretation],
    })),
    labNotes: labNotes || undefined,
  };

  const r = await apiFetch<BackendLabRequest>(`/lab-requests/${id}/submit`, {
    method: "PATCH",
    body,
    token: token ?? undefined,
  });
  return toFrontendLabRequest(r);
}
