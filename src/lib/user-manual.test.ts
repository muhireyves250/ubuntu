import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { isEngineWording } from "../test/engine-wording";

const MANUAL = path.resolve(__dirname, "../../user-manual");
const PRIVATE = /localhost|127\.0\.0\.1|@ubuntumed\.rw|neon\.tech|password\s*[:=]/i;
const CHAPTERS = [
  "what-is-ubuntumed.md",
  "getting-started.md",
  "roles/nurse.md",
  "roles/laboratory-nurse.md",
  "roles/gynecologist.md",
  "roles/pharmacist.md",
  "roles/hospital-administrator.md",
  "roles/community-health-worker.md",
  "patient-journey.md",
  "faq-and-glossary.md",
];

function markdownFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    if (name === ".gitbook") return [];
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return markdownFiles(full);
    return name.endsWith(".md") ? [full] : [];
  });
}

function read(file: string): string {
  return readFileSync(file, "utf8");
}

function links(markdown: string): string[] {
  return [...markdown.matchAll(/\]\(([^)\s]+)[^)]*\)/g)].map((m) => m[1]);
}

const isRelative = (target: string) => !/^([a-z][a-z0-9+.-]*:|#|\/)/i.test(target);

describe("user manual", () => {
  it("lists every chapter in SUMMARY.md and each link resolves", () => {
    const summaryPath = path.join(MANUAL, "SUMMARY.md");
    const summary = read(summaryPath);
    const listed = links(summary).filter((l) => l.endsWith(".md"));
    for (const link of listed) expect(existsSync(path.join(MANUAL, link)), link).toBe(true);
    const onDisk = markdownFiles(MANUAL)
      .map((f) => path.relative(MANUAL, f).split(path.sep).join("/"))
      .filter((f) => f !== "SUMMARY.md");
    for (const file of onDisk) expect(listed, `${file} missing from SUMMARY.md`).toContain(file);
    for (const chapter of CHAPTERS) expect(listed, chapter).toContain(chapter);
  });

  it("has no broken relative links or missing images", () => {
    for (const file of markdownFiles(MANUAL)) {
      for (const target of links(read(file)).filter(isRelative)) {
        const clean = decodeURI(target.split("#")[0]);
        if (!clean) continue;
        expect(existsSync(path.resolve(path.dirname(file), clean)), `${path.relative(MANUAL, file)} -> ${target}`).toBe(true);
      }
    }
  });

  it("never names the AI or the rules", () => {
    const hits: string[] = [];
    for (const file of markdownFiles(MANUAL)) {
      read(file).split("\n").forEach((line, i) => {
        if (isEngineWording(line)) hits.push(`${path.relative(MANUAL, file)}:${i + 1}: ${line.trim().slice(0, 100)}`);
      });
    }
    expect(hits).toEqual([]);
  });

  it("contains nothing private", () => {
    const hits = markdownFiles(MANUAL).filter((file) => PRIVATE.test(read(file))).map((f) => path.relative(MANUAL, f));
    expect(hits).toEqual([]);
  });

  it("detects the problems it guards against", () => {
    expect(PRIVATE.test("login uwase@ubuntumed.rw")).toBe(true);
    expect(isEngineWording("the AI said red")).toBe(true);
  });
});
