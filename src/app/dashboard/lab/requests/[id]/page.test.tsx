import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import { API_URL, envelope, server } from "@/test/server";

vi.mock("next/navigation", () => ({
  useParams: () => ({ id: "lr1" }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));
vi.mock("@/components/role-guard", () => ({
  RoleGuard: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
vi.mock("@/lib/auth/auth-context", async (orig) => ({
  ...(await orig<object>()),
  getStoredAuthenticatedUser: () => ({ id: "lab1", facility: "Kabusunzu Health Centre", role: "lab_nurse" }),
  getStoredAccessToken: () => "token",
}));

import LabRequestDetailPage from "./page";

const labRequest = (status: "IN_PROGRESS" | "PENDING") => ({
  id: "lr1",
  priority: "NORMAL",
  status,
  requestedTests: ["Hemoglobin (Hb)"],
  notes: "Pale, tired",
  acceptedAt: null,
  createdAt: "2026-11-27T10:00:00.000Z",
  results: [],
  symptomTags: ["headache"],
  currentGestationWeeks: 30,
  previousResults: {
    date: "2026-11-17T10:00:00.000Z",
    results: [
      {
        id: "x-0",
        labResultId: "x",
        testName: "Hemoglobin (Hb)",
        result: "11",
        unit: "g/dL",
        referenceRange: "Varies",
        interpretation: "NORMAL",
        completedAt: "2026-11-17T10:00:00.000Z",
        comments: [],
      },
    ],
  },
  visit: {
    id: "v1",
    visitType: "SCHEDULED",
    gestationalWeek: 12,
    ancNumber: null,
    notes: null,
    vitalSigns: { systolic: 120, diastolic: 80, temperature: 36.5, pulse: 80, respiratoryRate: null, weight: null, fetalHeartRate: null },
    pregnancy: {
      id: "p1",
      pregnancyNumber: 1,
      patient: {
        id: "pt1",
        firstName: "Speciose",
        lastName: "Nyiramajambere",
        nationalId: "1198280108329070",
        dateOfBirth: "1982-01-01",
        age: 44,
        phone: "0788",
        allergies: "Penicillin",
        bloodGroup: "O",
        rhFactor: "positive",
      },
    },
  },
  requestedBy: { id: "n1", firstName: "Diane", lastName: "Uwase", role: "NURSE" },
  assignedTo: null,
  facility: { id: "f1", name: "Kabusunzu Health Centre" },
  labResults: [],
});

function serve(status: "IN_PROGRESS" | "PENDING") {
  server.use(
    http.get(`${API_URL}/lab-requests/lr1`, () => HttpResponse.json(envelope(labRequest(status)))),
    http.get(`${API_URL}/lab-catalog`, () =>
      HttpResponse.json(
        envelope({
          categories: [{ category: "Blood Test", tests: ["Hemoglobin (Hb)"] }],
          singleAnswers: {},
          panels: {},
          units: { "Hemoglobin (Hb)": "g/dL" },
        }),
      ),
    ),
    http.get(`${API_URL}/clinical-reference`, () =>
      HttpResponse.json(
        envelope({ symptoms: [{ id: "headache", label: "Headache", severity: "yellow" }], dangerSigns: [], dangerSignThresholds: {}, chwSigns: [] }),
      ),
    ),
  );
}

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <LabRequestDetailPage />
    </QueryClientProvider>,
  );
}

describe("Lab request page", () => {
  it("shows why the tests were asked for and the earlier results", async () => {
    serve("IN_PROGRESS");
    setup();
    expect(await screen.findByRole("heading", { name: "Speciose Nyiramajambere" })).toBeInTheDocument();
    expect(screen.getByText(/30 weeks pregnant/)).toBeInTheDocument();
    expect(screen.getByText("Headache")).toBeInTheDocument();
    expect(screen.getByText("120/80 mmHg")).toBeInTheDocument();
    expect(screen.getByText("Allergies: Penicillin")).toBeInTheDocument();
    expect(screen.getByText("O+")).toBeInTheDocument();
    expect(screen.getByText("11 g/dL")).toBeInTheDocument();
    // "V0" no longer shows for a visit without an ANC number
    expect(screen.getByText("Scheduled ANC")).toBeInTheDocument();
  });

  it("starts a measured test in its catalog unit and reviews before sending", async () => {
    serve("IN_PROGRESS");
    setup();
    expect(await screen.findByLabelText("Hemoglobin (Hb) unit")).toHaveValue("g/dL");
    await userEvent.type(screen.getByLabelText("Hemoglobin (Hb) result"), "9.5");
    expect(screen.getByText("1 of 1 entered")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("radio", { name: "Abnormal" }));
    await userEvent.click(screen.getByRole("button", { name: "Review results" }));
    expect(screen.getByText("Check before sending")).toBeInTheDocument();
    expect(screen.getByText("9.5 g/dL · Abnormal")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Send results to the nurse" })).toBeInTheDocument();
  });

  it("does not warn about allergies recorded as none", async () => {
    const body = labRequest("IN_PROGRESS");
    body.visit.pregnancy.patient.allergies = "None";
    serve("IN_PROGRESS");
    server.use(http.get(`${API_URL}/lab-requests/lr1`, () => HttpResponse.json(envelope(body))));
    setup();
    await screen.findByRole("heading", { name: "Speciose Nyiramajambere" });
    expect(screen.queryByText(/Allergies:/)).not.toBeInTheDocument();
  });

  it("offers to take a waiting request", async () => {
    serve("PENDING");
    setup();
    expect(await screen.findByRole("button", { name: "Take request & start tests" })).toBeInTheDocument();
  });
});
