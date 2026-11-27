"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { RoleGuard } from "@/components/role-guard";
import {
  useLabRequest,
  useLabRequestIsLoading,
  acceptLabRequest,
  submitLabResults,
  LabRequest,
} from "@/lib/patients/lab-requests";
import type { LabTestResult } from "@/lib/patients/types";
import { useClinicalReference } from "@/lib/patients/clinical-reference-api";
import { PriorityBadge, StatusBadge } from "@/components/lab/lab-badges";
import { formatExactDateTime } from "@/lib/format";
import { waitingLabel } from "@/lib/lab/queue";
import { getStoredAuthenticatedUser } from "@/lib/auth/auth-context";
import type { AuthenticatedUser } from "@/lib/auth/auth-context";
import { CriticalAlertModal } from "@/components/dashboard/critical-alert-modal";
import {
  OTHER_OPTION,
  formatPanelResult,
  isAbnormalResult,
  parsePanelResult,
  useLabCatalog,
  useLabCatalogQuery,
} from "@/lib/patients/lab-catalog-api";
import Link from "next/link";

// Typical result units/format for common tests, shown as an input
// placeholder so the lab nurse knows what to enter without guessing.
const RESULT_HINTS: Record<string, string> = {
  "Hemoglobin (Hb)": "e.g. 11.5",
  "Platelets": "e.g. 250",
  "Complete Blood Count (CBC)": "e.g. WBC 6.2, RBC 4.1",
  "Blood Glucose": "e.g. 5.4",
  "Oral Glucose Tolerance Test (OGTT)": "e.g. Fasting 4.8 / 1h 8.2 / 2h 6.9",
  "Blood Group": "e.g. A, B, AB, O",
  "Rh Factor": "e.g. Positive, Negative",
  "Rhesus Antibody Screen (Coombs Test)": "e.g. Negative",
  "HIV Test": "e.g. Negative, Positive",
  "Syphilis (VDRL/RPR)": "e.g. Non-reactive, Reactive",
  "Hepatitis B (HBsAg)": "e.g. Negative, Positive",
  "Hepatitis C (Anti-HCV)": "e.g. Negative, Positive",
  "Malaria (Blood Smear)": "e.g. Negative, Positive",
  "Sickle Cell Test": "e.g. Negative, Positive",
  "Rubella IgG/IgM": "e.g. Immune, Non-immune",
  "Toxoplasmosis (IgG/IgM)": "e.g. Negative, Positive",
  "Liver Function Test (LFT)": "e.g. ALT 22, AST 19",
  "Kidney Function Test (Creatinine/Urea)": "e.g. Creatinine 0.7",
  "Thyroid Function Test (TSH)": "e.g. 2.1",
  "Widal Test (Typhoid)": "e.g. titre 1:160",
  "Urine Protein (Dipstick)": "e.g. Negative, Trace, 1+",
  "Urine Culture & Sensitivity": "e.g. No growth",
  "Urine Glucose": "e.g. Negative",
  "Obstetric Ultrasound": "e.g. Single live fetus, cephalic",
  "Anomaly (Detailed) Ultrasound Scan": "e.g. No anomalies detected",
  "Doppler Study": "e.g. Normal flow",
  "Cardiotocography (CTG)": "e.g. Reactive",
  "Pap Smear": "e.g. Normal, no abnormal cells",
  "COVID-19 Test": "e.g. Negative, Positive",
  "Tuberculosis (TB) Screening": "e.g. Negative, Positive",
};

const FIELD_BASE =
  "w-full rounded-lg border px-3 py-2 text-sm outline-none transition-colors focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10 disabled:opacity-70";
const FIELD_NORMAL =
  "border-zinc-300 bg-zinc-50/50 text-zinc-900 focus:bg-white dark:border-zinc-700 dark:bg-zinc-950/50 dark:text-white dark:focus:bg-zinc-900";
// Out-of-range answers are tinted like the "Abnormal" interpretation.
const FIELD_ABNORMAL =
  "border-orange-300 bg-orange-50 text-orange-900 dark:border-orange-800 dark:bg-orange-950/30 dark:text-orange-300";
const FIELD_CLS = `${FIELD_BASE} ${FIELD_NORMAL}`;

// A dropdown of known answers plus "Other…", which swaps in a text box.
// A saved value that isn't in the list (typed via "Other…") reopens as text.
function AnswerSelect({
  value,
  options,
  normal,
  disabled,
  required,
  onChange,
  ariaLabel,
}: {
  value: string;
  options: string[];
  normal?: string[];
  disabled: boolean;
  required: boolean;
  onChange: (value: string) => void;
  ariaLabel: string;
}) {
  // "Other…" was picked but nothing typed yet — otherwise a value outside the
  // list (typed earlier, or loaded from a saved result) means Other too.
  const [otherPicked, setOtherPicked] = useState(false);
  const isOther = otherPicked || (value !== "" && !options.includes(value));
  const isAbnormal = !!normal && value !== "" && !normal.includes(value);
  return (
    <div className="flex flex-col gap-1.5">
      <select
        aria-label={ariaLabel}
        required={required && !isOther}
        disabled={disabled}
        value={isOther ? OTHER_OPTION : value}
        onChange={(e) => {
          if (e.target.value === OTHER_OPTION) {
            setOtherPicked(true);
            onChange("");
          } else {
            setOtherPicked(false);
            onChange(e.target.value);
          }
        }}
        className={`${FIELD_BASE} ${isAbnormal ? FIELD_ABNORMAL : FIELD_NORMAL}`}
      >
        <option value="" disabled>
          Select…
        </option>
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
        <option value={OTHER_OPTION}>Other…</option>
      </select>
      {isOther && (
        <input
          type="text"
          required={required}
          disabled={disabled}
          autoFocus
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Type the result"
          aria-label={`${ariaLabel} (other)`}
          className={FIELD_CLS}
        />
      )}
    </div>
  );
}

function readSessionUser(): AuthenticatedUser | null {
  if (typeof window === "undefined") return null;
  return getStoredAuthenticatedUser();
}

type ResultForm = { result: string; unit: string; interp: LabTestResult["interpretation"] };

// New rows start with the unit the catalog records the test in (Hb in g/dL…).
function buildInitialForm(request: LabRequest, units: Record<string, string>): Record<string, ResultForm> {
  const initForm: Record<string, ResultForm> = {};
  request.requestedInvestigatonNames.forEach((name) => {
    const existing = request.results.find((r) => r.testName === name);
    initForm[name] = existing
      ? { result: existing.result, unit: existing.unit, interp: existing.interpretation }
      : { result: "", unit: units[name] ?? "", interp: "Normal" };
  });
  return initForm;
}

const INTERPRETATIONS: { value: LabTestResult["interpretation"]; active: string }[] = [
  { value: "Normal", active: "bg-teal-600 text-white border-teal-600" },
  { value: "Abnormal", active: "bg-orange-500 text-white border-orange-500" },
  { value: "Critical", active: "bg-red-600 text-white border-red-600" },
];

function InterpretationPicker({
  value,
  disabled,
  onChange,
  label,
}: {
  value: LabTestResult["interpretation"];
  disabled: boolean;
  onChange: (v: LabTestResult["interpretation"]) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={`${label} interpretation`} className="inline-flex overflow-hidden rounded-lg border border-zinc-300 dark:border-zinc-700">
      {INTERPRETATIONS.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={disabled}
            onClick={() => onChange(opt.value)}
            className={`border-l px-3 py-1.5 text-xs font-semibold first:border-l-0 disabled:opacity-60 ${
              active
                ? opt.active
                : "border-zinc-300 bg-white text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
            }`}
          >
            {opt.value}
          </button>
        );
      })}
    </div>
  );
}

function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1.5 text-sm">
      <span className="text-zinc-500 dark:text-zinc-400">{label}</span>
      <span className="text-right font-medium text-zinc-900 tabular-nums dark:text-zinc-100">{children}</span>
    </div>
  );
}

const CARD = "rounded-xl border border-zinc-300 bg-white p-4 shadow-sm dark:border-zinc-700 dark:bg-zinc-900";
const CARD_TITLE = "mb-2 text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400";

function RequestDetailContent({
  requestId,
  user,
}: {
  requestId: string;
  user: AuthenticatedUser;
}) {
  const router = useRouter();
  const catalog = useLabCatalog();
  const isLoadingCatalog = useLabCatalogQuery().isLoading;
  const { singleAnswers: RESULT_OPTIONS, panels: RESULT_PANELS } = catalog;
  const TEST_TO_CATEGORY = new Map<string, string>(
    catalog.categories.flatMap((group) => group.tests.map((test) => [test, group.category])),
  );
  const fetchedRequest = useLabRequest(requestId);
  const isLoadingRequest = useLabRequestIsLoading(requestId);
  const request = fetchedRequest && fetchedRequest.facility === user.facility ? fetchedRequest : null;

  const [resultsForm, setResultsForm] = useState<Record<string, ResultForm>>({});
  const [labNotes, setLabNotes] = useState("");
  const [alertState, setAlertState] = useState<{ open: boolean; hasCritical: boolean }>({
    open: false,
    hasCritical: false,
  });
  const [error, setError] = useState<string | null>(null);
  const [isAccepting, setIsAccepting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Submitting is two steps: review what will be sent, then send.
  const [reviewing, setReviewing] = useState(false);
  const symptomLabel = new Map(useClinicalReference().symptoms.map((s) => [s.id, s.label]));

  // Re-sync the results form whenever the fetched request's identity or
  // status changes (e.g. right after accept flips Pending -> In Progress),
  // mirroring the old code's synchronous buildInitialForm-on-mount behavior.
  const formSyncKeyRef = useRef<string | null>(null);
  useEffect(() => {
    if (!request) return;
    const key = `${request.id}:${request.status}`;
    if (formSyncKeyRef.current !== key) {
      formSyncKeyRef.current = key;
      setResultsForm(buildInitialForm(request, catalog.units));
    }
  }, [request, catalog.units]);

  // The answer lists come with the catalog; wait for it so the form never
  // flashes free-text boxes in place of dropdowns.
  if (isLoadingRequest || isLoadingCatalog) {
    return <div className="flex flex-col items-center p-6" />;
  }

  if (!request) {
    return (
      <div className="flex flex-col items-center p-6">
        <p>Laboratory Request not found or unauthorized.</p>
        <Link href="/dashboard/lab/requests" className="mt-4 text-teal-700 underline">
          Back to Requests
        </Link>
      </div>
    );
  }

  const groupedTestNames = request
    ? (() => {
        const groups = new Map<string, string[]>();
        for (const testName of request.requestedInvestigatonNames) {
          const category = TEST_TO_CATEGORY.get(testName) ?? "Other / Custom";
          groups.set(category, [...(groups.get(category) ?? []), testName]);
        }
        return Array.from(groups.entries());
      })()
    : [];

  async function handleAccept() {
    if (!request || request.status !== "Pending" || isAccepting) return;
    setError(null);
    setIsAccepting(true);
    try {
      await acceptLabRequest(request.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to accept request. Please try again.");
    } finally {
      setIsAccepting(false);
    }
  }

  function handleResultChange(testName: string, field: keyof ResultForm, value: string) {
    setResultsForm((prev) => {
      const current = prev[testName];
      const next = { ...current, [field]: value };
      // Picking a result suggests the interpretation (Abnormal when a value is
      // out of range); the nurse can still change it, and Critical is kept.
      if (field === "result" && current.interp !== "Critical") {
        const abnormal = isAbnormalResult(catalog, testName, value);
        if (abnormal !== null) next.interp = abnormal ? "Abnormal" : "Normal";
      }
      return { ...prev, [testName]: next };
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!request || isSubmitting) return;
    // First submit (the form's own checks have passed): show the review.
    if (!reviewing) {
      setReviewing(true);
      return;
    }
    setError(null);
    setIsSubmitting(true);
    try {
      const finalResults: LabTestResult[] = request.requestedInvestigatonNames.map((name, idx) => {
        const form = resultsForm[name];
        return {
          id: `res-${Date.now()}-${idx}`,
          labResultId: "", // not yet created — submitLabResultsApi never reads this field
          testName: name,
          result: form.result,
          unit: form.unit,
          interpretation: form.interp,
          referenceRange: "Varies",
          completedAt: new Date().toISOString(),
          completedBy: user.id,
        };
      });

      await submitLabResults(request.id, finalResults, labNotes.trim() || undefined);

      const hasCritical = finalResults.some((r) => r.interpretation === "Critical");
      setAlertState({ open: true, hasCritical });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit results. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  const isLocked = request.status === "Completed";
  const enteredCount = request.requestedInvestigatonNames.filter((n) => (resultsForm[n]?.result ?? "").trim() !== "").length;
  const totalCount = request.requestedInvestigatonNames.length;
  const vitals = request.vitals;
  // "None", "No", "Nil"… recorded in the allergies field mean no allergies.
  const hasAllergies = !!request.allergies && !/^\s*(none|no|nil|n\/a|-)\s*$/i.test(request.allergies);
  const visitLabel =
    request.visitNumber > 0 ? `ANC visit ${request.visitNumber} · ${request.visitType}` : request.visitType;
  const waiting = request.status !== "Completed";

  return (
    <>
      {alertState.open && (
        <CriticalAlertModal
          hasCritical={alertState.hasCritical}
          onClose={() => {
            setAlertState({ open: false, hasCritical: false });
            router.push("/dashboard/lab/requests");
          }}
        />
      )}
      <div className="flex flex-col gap-5">
        {/* Who and what: the patient, the request and how long it has waited */}
        <div className="rounded-xl border border-zinc-300 bg-[#ffeedb] px-5 py-4 shadow-sm dark:border-zinc-700 dark:bg-orange-950/40">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <Link
                href="/dashboard/lab/requests"
                className="text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
              >
                ← Back to requests
              </Link>
              <h1 className="mt-1 text-xl font-bold text-zinc-900 dark:text-zinc-50">{request.patientName}</h1>
              <p className="mt-0.5 text-sm text-zinc-600 tabular-nums dark:text-zinc-400">
                {request.patientId} · {request.patientAge} yrs
                {request.currentGestationWeeks != null && ` · ${request.currentGestationWeeks} weeks pregnant`}
                {request.patientPhone && ` · ${request.patientPhone}`}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <PriorityBadge priority={request.priority} />
              <StatusBadge status={request.status} />
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 border-t border-zinc-300/60 pt-3 text-sm text-zinc-700 dark:border-zinc-700 dark:text-zinc-300">
            <span>
              Requested by <span className="font-semibold">{request.requestingNurseId}</span> ·{" "}
              {formatExactDateTime(request.requestDate)}
            </span>
            {waiting && (
              <span className="font-semibold text-amber-700 dark:text-amber-400">
                {waitingLabel(request.requestDate)}
              </span>
            )}
            {request.acceptedBy && (
              <span>
                Taken by <span className="font-semibold">{request.acceptedBy}</span>
                {request.acceptedAt && ` · ${formatExactDateTime(request.acceptedAt)}`}
              </span>
            )}
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
          {/* Main column: accept, or enter the results */}
          <div className="flex min-w-0 flex-col gap-5">
            {request.status === "Pending" ? (
              <div className={`${CARD} flex flex-col items-center gap-4 px-6 py-8 text-center`}>
                <div>
                  <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-50">Ready to start?</h2>
                  <p className="mx-auto mt-1 max-w-md text-sm text-zinc-600 dark:text-zinc-400">
                    Taking the request assigns it to you, so no one else works on the same samples.
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-1.5">
                  {request.requestedInvestigatonNames.map((t) => (
                    <span
                      key={t}
                      className="rounded-md bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                    >
                      {t}
                    </span>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleAccept}
                  disabled={isAccepting}
                  className="rounded-xl bg-[#0f766e] px-8 py-3 text-sm font-semibold text-white shadow-sm hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isAccepting ? "Taking…" : "Take request & start tests"}
                </button>
                {error && (
                  <p className="rounded-lg border border-red-300 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400">
                    {error}
                  </p>
                )}
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-50">
                    {isLocked ? "Results sent" : "Enter the results"}
                  </h2>
                  {!isLocked && (
                    <span className="text-sm font-medium text-zinc-600 tabular-nums dark:text-zinc-400">
                      {enteredCount} of {totalCount} entered
                    </span>
                  )}
                </div>

                {groupedTestNames.map(([category, testNames]) => (
                  <section key={category} className={CARD}>
                    <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                      {category}
                    </h3>
                    <div className="flex flex-col divide-y divide-zinc-100 dark:divide-zinc-800">
                      {testNames.map((testName) => {
                        const form = resultsForm[testName];
                        const isPanel = !!RESULT_PANELS[testName];
                        const hasOptions = !!RESULT_OPTIONS[testName];
                        return (
                          <div key={testName} className="flex flex-col gap-2.5 py-3 first:pt-0 last:pb-0">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="font-semibold text-zinc-900 dark:text-zinc-100">{testName}</p>
                              <InterpretationPicker
                                label={testName}
                                value={form?.interp ?? "Normal"}
                                disabled={isLocked}
                                onChange={(v) => handleResultChange(testName, "interp", v)}
                              />
                            </div>
                            {isPanel ? (
                              <div className="grid grid-cols-2 gap-x-3 gap-y-2.5 sm:grid-cols-3">
                                {RESULT_PANELS[testName].map((reading) => {
                                  const values = parsePanelResult(form?.result || "");
                                  return (
                                    <label key={reading.label} className="flex flex-col gap-1">
                                      <span className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                                        {reading.label}
                                      </span>
                                      <AnswerSelect
                                        ariaLabel={`${testName} – ${reading.label}`}
                                        value={values[reading.label] ?? ""}
                                        options={reading.options}
                                        normal={reading.normal}
                                        required
                                        disabled={isLocked}
                                        onChange={(value) =>
                                          handleResultChange(
                                            testName,
                                            "result",
                                            formatPanelResult(RESULT_PANELS[testName], { ...values, [reading.label]: value }),
                                          )
                                        }
                                      />
                                    </label>
                                  );
                                })}
                              </div>
                            ) : hasOptions ? (
                              <div className="max-w-sm">
                                <AnswerSelect
                                  ariaLabel={testName}
                                  value={form?.result || ""}
                                  options={RESULT_OPTIONS[testName].options}
                                  normal={RESULT_OPTIONS[testName].normal}
                                  required
                                  disabled={isLocked}
                                  onChange={(value) => handleResultChange(testName, "result", value)}
                                />
                              </div>
                            ) : (
                              <div className="flex max-w-md items-stretch gap-2">
                                <input
                                  type="text"
                                  inputMode="decimal"
                                  required
                                  disabled={isLocked}
                                  aria-label={`${testName} result`}
                                  value={form?.result || ""}
                                  onChange={(e) => handleResultChange(testName, "result", e.target.value)}
                                  className={`${FIELD_CLS} tabular-nums`}
                                  placeholder={RESULT_HINTS[testName] ?? "Result"}
                                />
                                <input
                                  type="text"
                                  disabled={isLocked}
                                  aria-label={`${testName} unit`}
                                  value={form?.unit || ""}
                                  onChange={(e) => handleResultChange(testName, "unit", e.target.value)}
                                  className={`${FIELD_CLS} w-28 shrink-0`}
                                  placeholder="Unit"
                                />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </section>
                ))}

                <label className={`${CARD} flex flex-col gap-1.5 text-sm font-semibold text-zinc-700 dark:text-zinc-300`}>
                  Note to the requesting nurse
                  <textarea
                    rows={2}
                    disabled={isLocked}
                    value={labNotes}
                    onChange={(e) => setLabNotes(e.target.value)}
                    placeholder="Sample quality, delays, a test that could not be done, follow-up needed…"
                    className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm font-normal text-zinc-900 outline-none focus:border-teal-500 disabled:opacity-70 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
                  />
                </label>

                {error && (
                  <p className="rounded-lg border border-red-300 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400">
                    {error}
                  </p>
                )}

                {request.status === "In Progress" &&
                  (reviewing ? (
                    <div className="rounded-xl border-2 border-teal-600 bg-white p-4 shadow-sm dark:bg-zinc-900">
                      <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">Check before sending</h3>
                      <ul className="mt-2 divide-y divide-zinc-100 text-sm dark:divide-zinc-800">
                        {request.requestedInvestigatonNames.map((name) => {
                          const f = resultsForm[name];
                          return (
                            <li key={name} className="flex flex-wrap items-baseline justify-between gap-2 py-1.5">
                              <span className="text-zinc-600 dark:text-zinc-400">{name}</span>
                              <span
                                className={`font-semibold tabular-nums ${
                                  f?.interp === "Critical"
                                    ? "text-red-600"
                                    : f?.interp === "Abnormal"
                                      ? "text-orange-600"
                                      : "text-zinc-900 dark:text-zinc-100"
                                }`}
                              >
                                {f?.result} {f?.unit} · {f?.interp}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                      <div className="mt-3 flex flex-wrap justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setReviewing(false)}
                          className="rounded-xl border border-zinc-300 px-5 py-2.5 text-sm font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300"
                        >
                          Back to edit
                        </button>
                        <button
                          type="submit"
                          disabled={isSubmitting}
                          className="rounded-xl bg-[#0f766e] px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {isSubmitting ? "Sending…" : "Send results to the nurse"}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        className="rounded-xl bg-[#0f766e] px-8 py-3 text-sm font-semibold text-white shadow-sm hover:bg-teal-800"
                      >
                        Review results
                      </button>
                    </div>
                  ))}
              </form>
            )}
          </div>

          {/* Side column: why the tests were asked for, and earlier results */}
          <aside className="flex flex-col gap-5">
            <section className={CARD}>
              <h2 className={CARD_TITLE}>Why these tests</h2>
              <InfoRow label="Visit">{visitLabel}</InfoRow>
              {request.facility && <InfoRow label="Facility">{request.facility}</InfoRow>}
              {(request.clinicalNotes || request.visitNotes) && (
                <p className="mt-2 rounded-lg bg-zinc-50 p-2.5 text-sm text-zinc-700 dark:bg-zinc-950/40 dark:text-zinc-300">
                  {request.clinicalNotes || request.visitNotes}
                </p>
              )}
              {request.symptomTags.length > 0 && (
                <div className="mt-3">
                  <p className="mb-1.5 text-xs font-semibold text-zinc-500 dark:text-zinc-400">Signs at the visit</p>
                  <div className="flex flex-wrap gap-1.5">
                    {request.symptomTags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800 ring-1 ring-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:ring-amber-900"
                      >
                        {symptomLabel.get(tag) ?? tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {vitals && (
                <div className="mt-3 border-t border-zinc-100 pt-2 dark:border-zinc-800">
                  <p className="mb-0.5 text-xs font-semibold text-zinc-500 dark:text-zinc-400">Vitals at the visit</p>
                  {vitals.bpSystolic != null && (
                    <InfoRow label="Blood pressure">
                      {vitals.bpSystolic}/{vitals.bpDiastolic ?? "—"} mmHg
                    </InfoRow>
                  )}
                  {vitals.temperature != null && <InfoRow label="Temperature">{vitals.temperature} °C</InfoRow>}
                  {vitals.pulse != null && <InfoRow label="Pulse">{vitals.pulse} bpm</InfoRow>}
                  {vitals.respiratoryRate != null && <InfoRow label="Breathing">{vitals.respiratoryRate} /min</InfoRow>}
                  {vitals.weight != null && <InfoRow label="Weight">{vitals.weight} kg</InfoRow>}
                  {vitals.fetalHeartRate != null && <InfoRow label="Fetal heart rate">{vitals.fetalHeartRate} bpm</InfoRow>}
                </div>
              )}
              <div className="mt-2 border-t border-zinc-100 pt-2 dark:border-zinc-800">
                <InfoRow label="Blood group">
                  {request.bloodGroup ? `${request.bloodGroup}${request.rhFactor === "positive" ? "+" : request.rhFactor === "negative" ? "−" : ""}` : "Not known"}
                </InfoRow>
              </div>
              {hasAllergies && (
                <p className="mt-2 rounded-lg bg-red-50 px-2.5 py-2 text-sm font-semibold text-red-700 dark:bg-red-950/40 dark:text-red-300">
                  Allergies: {request.allergies}
                </p>
              )}
            </section>

            <section className={CARD}>
              <h2 className={CARD_TITLE}>Previous results</h2>
              {request.previousResults && request.previousResults.results.length > 0 ? (
                <>
                  <p className="mb-1 text-xs text-zinc-500 dark:text-zinc-400">
                    {formatExactDateTime(request.previousResults.date)}
                  </p>
                  {request.previousResults.results.map((r) => (
                    <InfoRow key={r.id} label={r.testName}>
                      <span
                        className={
                          r.interpretation === "Critical"
                            ? "text-red-600"
                            : r.interpretation === "Abnormal"
                              ? "text-orange-600"
                              : undefined
                        }
                      >
                        {r.result} {r.unit}
                      </span>
                    </InfoRow>
                  ))}
                </>
              ) : (
                <p className="text-sm text-zinc-500 dark:text-zinc-400">No earlier results for this patient.</p>
              )}
            </section>
          </aside>
        </div>
      </div>
    </>
  );
}

export default function LabRequestDetailPage() {
  const params = useParams();
  const [user] = useState(readSessionUser);
  const requestId = typeof params.id === "string" ? params.id : "";

  return (
    <RoleGuard roles={["lab_nurse"]}>
      {user && requestId ? (
        <RequestDetailContent key={requestId} requestId={requestId} user={user} />
      ) : (
        <div className="flex flex-col items-center p-6">
          <p>Laboratory Request not found or unauthorized.</p>
          <Link href="/dashboard/lab/requests" className="mt-4 text-teal-700 underline">
            Back to Requests
          </Link>
        </div>
      )}
    </RoleGuard>
  );
}
