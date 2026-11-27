import { relativeTime } from "@/lib/format";
import type { LabPriority, LabRequest, LabStatus } from "@/lib/patients/types";

const PRIORITY_RANK: Record<LabPriority, number> = { Emergency: 0, Urgent: 1, Normal: 2 };

/**
 * The requests shown under one tab. Open ones: most urgent first, then
 * whoever has waited longest. Finished ones: newest first.
 */
export function queueFor(requests: LabRequest[], status: LabStatus, query = ""): LabRequest[] {
  const q = query.trim().toLowerCase();
  return requests
    .filter((r) => r.status === status)
    .filter((r) => !q || [r.patientName, r.patientId, r.patientPhone, r.id].some((v) => v?.toLowerCase().includes(q)))
    .sort((a, b) =>
      status === "Completed"
        ? b.requestDate.localeCompare(a.requestDate)
        : PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || a.requestDate.localeCompare(b.requestDate),
    );
}

/** "Waiting 2 hours", or "Just requested" in the first minute. */
export function waitingLabel(requestDate: string): string {
  const since = relativeTime(requestDate);
  return since === "just now" ? "Just requested" : `Waiting ${since.replace(/ ago$/, "")}`;
}
