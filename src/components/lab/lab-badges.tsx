import type { LabPriority, LabStatus } from "@/lib/patients/types";

const PRIORITY_STYLE: Record<LabPriority, string> = {
  Emergency: "bg-red-600 text-white",
  Urgent: "bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-300",
  Normal: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
};

export function PriorityBadge({ priority }: { priority: LabPriority }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${PRIORITY_STYLE[priority]}`}>
      {priority}
    </span>
  );
}

const STATUS_STYLE: Record<LabStatus, { label: string; className: string; dot: string }> = {
  Pending: {
    label: "Waiting to start",
    className: "bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:ring-amber-900",
    dot: "bg-amber-500",
  },
  "In Progress": {
    label: "In progress",
    className: "bg-sky-50 text-sky-800 ring-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:ring-sky-900",
    dot: "bg-sky-500",
  },
  Completed: {
    label: "Results sent",
    className: "bg-teal-50 text-teal-800 ring-teal-200 dark:bg-teal-950/40 dark:text-teal-300 dark:ring-teal-900",
    dot: "bg-teal-500",
  },
};

export function StatusBadge({ status }: { status: LabStatus }) {
  const s = STATUS_STYLE[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${s.className}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  );
}
