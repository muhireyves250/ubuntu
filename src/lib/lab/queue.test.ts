import { describe, expect, it } from "vitest";
import type { LabRequest } from "@/lib/patients/types";
import { queueFor } from "./queue";

const req = (id: string, over: Partial<LabRequest>) =>
  ({
    id,
    patientName: id,
    patientId: `ID-${id}`,
    patientPhone: "078",
    status: "Pending",
    priority: "Normal",
    requestDate: "2026-11-27T08:00:00.000Z",
    ...over,
  }) as LabRequest;

describe("queueFor", () => {
  const requests = [
    req("normal-old", { requestDate: "2026-11-27T06:00:00.000Z" }),
    req("normal-new", { requestDate: "2026-11-27T09:00:00.000Z" }),
    req("emergency", { priority: "Emergency", requestDate: "2026-11-27T10:00:00.000Z" }),
    req("urgent", { priority: "Urgent", requestDate: "2026-11-27T11:00:00.000Z" }),
    req("done-old", { status: "Completed", requestDate: "2026-11-20T08:00:00.000Z" }),
    req("done-new", { status: "Completed", requestDate: "2026-11-26T08:00:00.000Z" }),
  ];

  it("puts the most urgent first, then whoever has waited longest", () => {
    expect(queueFor(requests, "Pending").map((r) => r.id)).toEqual(["emergency", "urgent", "normal-old", "normal-new"]);
  });

  it("lists finished requests newest first", () => {
    expect(queueFor(requests, "Completed").map((r) => r.id)).toEqual(["done-new", "done-old"]);
  });

  it("searches name, ID, phone and request number", () => {
    expect(queueFor(requests, "Pending", "id-urgent").map((r) => r.id)).toEqual(["urgent"]);
  });
});
