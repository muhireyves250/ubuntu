"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { RoleGuard } from "@/components/role-guard";
import { useLabRequests } from "@/lib/patients/lab-requests";
import { IconSearch } from "@/components/dashboard/icons";
import { PriorityBadge, StatusBadge } from "@/components/lab/lab-badges";
import { formatExactDateTime, getInitials } from "@/lib/format";
import { queueFor, waitingLabel } from "@/lib/lab/queue";
import type { LabPriority, LabRequest, LabStatus } from "@/lib/patients/types";

const TABS: { status: LabStatus; label: string }[] = [
  { status: "Pending", label: "Waiting to start" },
  { status: "In Progress", label: "In progress" },
  { status: "Completed", label: "Results sent" },
];

const CARD_ACCENT: Record<LabPriority, string> = {
  Emergency: "border-l-red-500",
  Urgent: "border-l-orange-400",
  Normal: "border-l-zinc-200 dark:border-l-zinc-700",
};

function RequestCard({ req }: { req: LabRequest }) {
  const tests = req.requestedInvestigatonNames;
  const waiting = req.status !== "Completed";
  return (
    <Link
      href={`/dashboard/lab/requests/${req.id}`}
      className={`group flex flex-col gap-3 rounded-xl border border-l-4 border-zinc-200 bg-white p-4 shadow-sm transition hover:border-teal-300 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900 ${CARD_ACCENT[req.priority]}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-100 text-sm font-semibold text-teal-800 dark:bg-teal-950 dark:text-teal-300">
            {getInitials(req.patientName)}
          </span>
          <div className="min-w-0">
            <p className="truncate text-base font-semibold text-zinc-900 dark:text-zinc-50">{req.patientName}</p>
            <p className="truncate text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
              {req.patientId} · {req.patientAge} yrs
              {req.currentGestationWeeks != null && ` · ${req.currentGestationWeeks} weeks pregnant`}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {req.priority !== "Normal" && <PriorityBadge priority={req.priority} />}
          <StatusBadge status={req.status} />
        </div>
      </div>

      {tests.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {tests.map((t) => (
            <span
              key={t}
              className="rounded-md bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
            >
              {t}
            </span>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-2.5 text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
        <span>
          Requested by <span className="font-medium text-zinc-700 dark:text-zinc-300">{req.requestingNurseId}</span>
          {" · "}
          {formatExactDateTime(req.requestDate)}
        </span>
        <span className={`font-semibold ${waiting ? "text-amber-700 dark:text-amber-400" : "text-zinc-500"}`}>
          {waiting ? waitingLabel(req.requestDate) : req.acceptedBy ? `Done by ${req.acceptedBy}` : "Done"}
        </span>
      </div>
    </Link>
  );
}

export default function LabRequestsPage() {
  const requests = useLabRequests();
  const [tab, setTab] = useState<LabStatus>("Pending");
  const [query, setQuery] = useState("");

  const counts = useMemo(() => {
    const c: Record<LabStatus, number> = { Pending: 0, "In Progress": 0, Completed: 0 };
    for (const r of requests) c[r.status] += 1;
    return c;
  }, [requests]);

  const shown = useMemo(() => queueFor(requests, tab, query), [requests, tab, query]);

  return (
    <RoleGuard roles={["lab_nurse"]}>
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-300 bg-[#ffeedb] px-5 py-4 shadow-sm dark:border-zinc-700 dark:bg-orange-950/40">
          <div>
            <h1 className="text-lg font-bold text-zinc-900 dark:text-zinc-50">Laboratory requests</h1>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Most urgent first, then whoever has waited longest.
            </p>
          </div>
          <div className="flex min-w-56 flex-1 items-center gap-2 rounded-lg border border-zinc-300 bg-white px-3 py-2 sm:max-w-sm dark:border-zinc-700 dark:bg-zinc-900">
            <IconSearch className="h-4 w-4 text-zinc-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, ID, phone or request number"
              aria-label="Search requests"
              className="w-full bg-transparent text-sm text-zinc-900 outline-none placeholder:text-zinc-400 dark:text-zinc-50"
            />
          </div>
        </div>

        <div role="tablist" aria-label="Request status" className="flex flex-wrap gap-2">
          {TABS.map((t) => {
            const active = tab === t.status;
            return (
              <button
                key={t.status}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t.status)}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
                  active
                    ? "bg-[#0f766e] text-white shadow-sm"
                    : "border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                }`}
              >
                {t.label}
                <span
                  className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${active ? "bg-white/20" : "bg-zinc-100 dark:bg-zinc-800"}`}
                >
                  {counts[t.status]}
                </span>
              </button>
            );
          })}
        </div>

        {shown.length === 0 ? (
          <p className="rounded-xl border border-dashed border-zinc-300 bg-white px-4 py-10 text-center text-sm text-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400">
            {query ? "No requests match your search." : "Nothing here right now."}
          </p>
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            {shown.map((req) => (
              <RequestCard key={req.id} req={req} />
            ))}
          </div>
        )}
      </div>
    </RoleGuard>
  );
}
