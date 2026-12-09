// Captures the screenshots used in user-manual/ with headless Chromium.
//
// Usage: pnpm manual:screenshots [--only <name>]
//
// Env: MANUAL_BASE_URL (default http://localhost:3000) and, per role,
// MANUAL_<ROLE>_EMAIL / MANUAL_<ROLE>_PASSWORD for ROLE in NURSE, LAB_NURSE,
// GYNECOLOGIST, PHARMACIST, HOSPITAL_ADMIN, CHW. A role without both
// variables is skipped with a warning.
//
// Read-only: the only click is the login form's sign-in button. Everything
// else is navigation. Never add clicks on submit/save/accept/confirm/close/
// delete controls.
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const BASE_URL = (process.env.MANUAL_BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const OUT_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../user-manual/.gitbook/assets",
);
const DESKTOP = { width: 1280, height: 800 };
const MOBILE = { width: 390, height: 844 };

// Shot fields:
//   name     output file name (without .png)
//   role     null = not signed in, otherwise the env-var prefix (see above)
//   path     route to open
//   waitFor  CSS selector that must be visible before the shot is taken
//   mobile   optional, also write <name>-mobile.png at 390x844; "only" writes
//            just the mobile file
//   before   optional async (page) => void run after the page has loaded, to
//            open a panel. Only click non-submitting controls (bell, avatar,
//            menu, help); closing them discards nothing.
//   mask     optional extra CSS selectors to blur on top of MASK_SELECTORS
//            (use it for any screen that shows patient-identifying text the
//            shared list does not already cover)

// Position of a demo patient with a recorded visit and no lock, in the registry list.
const DEMO_PATIENT = 8;
// Same for the Gynecologist account, whose registry order differs.
const DEMO_PATIENT_GYN = 7;
// Opens the n-th patient from the patient registry by following its link
// (navigation only).
async function openPatient(page, n = 0) {
  const links = page.locator('main a[href^="/dashboard/nurse/patients/"]:visible');
  await links.first().waitFor({ state: "visible", timeout: 30_000 });
  const href = await links.nth(n).getAttribute("href");
  await page.goto(BASE_URL + href, { waitUntil: "networkidle" });
  await page.waitForSelector('button:has-text("Update details")', { state: "visible", timeout: 30_000 });
  await page.addStyleTag({ content: HIDE_DEV_OVERLAY });
}
// Switches a patient-page tab (display only).
async function openTab(page, name) {
  await page.click(`button:text-is("${name}")`);
  await page.waitForTimeout(800);
}
// Folds the risk colour panel to one line to leave room for the tab below
// (display only).
async function foldRiskPanel(page) {
  const hide = page.locator('section[aria-label="Risk colour"] button:text-is("Hide")');
  if (await hide.count()) await hide.click();
}
// Patient-page header and values that carry patient identifiers.
// Patient registry table: the ID and Patient columns.
const REGISTRY_TABLE_MASK = ["main table tbody td:nth-child(2)", "main table tbody td:nth-child(3)"];
// Referral log table: the Patient column.
const REFERRAL_TABLE_MASK = ["main table tbody td:nth-child(1)"];
const PATIENT_HEADER_MASK = [
  "main h2.text-xl.font-bold",
  "main span.font-mono.text-xs",
  "main span.h-12.w-12.rounded-full",
  "main dd",
  "[role=dialog] p.font-medium",
  ".fixed p.font-medium.text-zinc-900",
];

// Opens the first assigned mother from the CHW dashboard by clicking her row
// (navigation only).
async function openChwPatient(page) {
  const row = page.locator("main button:has(p.truncate.font-medium)").first();
  await row.waitFor({ state: "visible", timeout: 30_000 });
  await row.click();
  await page.waitForURL(/\/dashboard\/chw\/patients\//, { timeout: 30_000 });
  await page.waitForSelector("text=Pregnancy", { state: "visible", timeout: 30_000 });
  await page.waitForTimeout(1500);
  await page.addStyleTag({ content: HIDE_DEV_OVERLAY });
}
const CHW_PATIENT_MASK = ["main h2.text-xl.font-bold", "main h2.text-xl.font-bold + p", "main h2.text-xl.font-bold + p + p"];

const SHOTS = [
  { name: "login", role: null, path: "/login", waitFor: "#login-form" },
  { name: "nurse-dashboard", role: "NURSE", path: "/dashboard/nurse", waitFor: "main" },
  { name: "lab-dashboard", role: "LAB_NURSE", path: "/dashboard/lab", waitFor: "main" },
  { name: "gynecologist-dashboard", role: "GYNECOLOGIST", path: "/dashboard/gynecologist", waitFor: "main" },
  { name: "hospital-admin-dashboard", role: "HOSPITAL_ADMIN", path: "/dashboard/hospital-admin", waitFor: "main" },
  { name: "chw-dashboard", role: "CHW", path: "/dashboard/chw", waitFor: "main" },
  { name: "pharmacist-dashboard", role: "PHARMACIST", path: "/dashboard/pharmacy", waitFor: "main" },
  { name: "forgot-password", role: null, path: "/forgot-password", waitFor: "form" },
  {
    name: "notifications-panel",
    role: "NURSE",
    path: "/dashboard/nurse",
    waitFor: "main",
    before: async (page) => {
      await page.click('button[title="Notifications"]');
      await page.waitForSelector("text=/Notifications|No new alerts/", { state: "visible" });
    },
    // Notification messages can name a patient.
    mask: ["button.text-left p"],
  },
  {
    name: "profile-panel",
    role: "NURSE",
    path: "/dashboard/nurse",
    waitFor: "main",
    before: async (page) => {
      await page.click('button[title="Notifications"] + button');
      await page.waitForSelector("text=Your Access in ubuntumed", { state: "visible" });
    },
  },
  {
    name: "settings",
    role: "NURSE",
    path: "/dashboard/settings",
    waitFor: "[role=tablist]",
    // Blur the signed-in staff member's own email and phone.
    before: async (page) => {
      await page.evaluate(() => {
        for (const dt of document.querySelectorAll("dt")) {
          if (/^(email|phone)$/i.test(dt.textContent.trim())) dt.nextElementSibling.style.filter = "blur(7px)";
        }
      });
    },
  },
  {
    name: "help-assistant",
    role: "NURSE",
    path: "/dashboard/nurse",
    waitFor: "main",
    before: async (page) => {
      await page.click("text=Need help?");
      await page.waitForSelector('[role=dialog][aria-label="ubuntumed help"]', { state: "visible" });
    },
  },
  { name: "mobile-navigation", role: "NURSE", path: "/dashboard/nurse", waitFor: "nav[aria-label=Main]", mobile: "only" },
  {
    name: "mobile-menu",
    role: "NURSE",
    path: "/dashboard/nurse",
    waitFor: "main",
    mobile: "only",
    before: async (page) => {
      await page.click('button[title="Menu"]');
      await page.waitForSelector("div.fixed aside nav", { state: "visible" });
    },
  },
  { name: "nurse-patient-registry", role: "NURSE", path: "/dashboard/nurse/patients", waitFor: "main", mask: REGISTRY_TABLE_MASK },
  {
    name: "nurse-register-patient",
    role: "NURSE",
    path: "/dashboard/nurse/patients",
    waitFor: "main",
    before: async (page) => {
      await page.click('button:has-text("+ Add Antenatal Care")');
      await page.waitForSelector("text=Fields marked with an asterisk are required.", { state: "visible" });
    },
  },
  {
    name: "nurse-patient-details",
    role: "NURSE",
    path: "/dashboard/nurse/patients",
    waitFor: "main",
    mask: PATIENT_HEADER_MASK,
    before: async (page) => {
      await openPatient(page, DEMO_PATIENT);
    },
  },
  {
    name: "nurse-patient-visit",
    role: "NURSE",
    path: "/dashboard/nurse/patients",
    waitFor: "main",
    mask: PATIENT_HEADER_MASK,
    before: async (page) => {
      await openPatient(page, DEMO_PATIENT);
      await foldRiskPanel(page);
      await openTab(page, "Visit");
    },
  },
  {
    name: "nurse-patient-pregnancy",
    role: "NURSE",
    path: "/dashboard/nurse/patients",
    waitFor: "main",
    mask: PATIENT_HEADER_MASK,
    before: async (page) => {
      await openPatient(page, DEMO_PATIENT);
      await foldRiskPanel(page);
      await openTab(page, "Pregnancy");
    },
  },
  {
    name: "nurse-assessment-vitals",
    role: "NURSE",
    path: "/dashboard/nurse/patients",
    waitFor: "main",
    mask: PATIENT_HEADER_MASK,
    before: async (page) => {
      await openPatient(page, DEMO_PATIENT);
      await foldRiskPanel(page);
      await openTab(page, "Visit");
      await page.click('button:has-text("Log Unscheduled Visit")'); // opens the wizard, saves nothing
      await page.waitForSelector("text=Systolic BP (mmHg)", { state: "visible" });
    },
  },
  {
    name: "nurse-emergency-triage",
    role: "NURSE",
    path: "/dashboard/nurse/patients",
    waitFor: "main",
    mask: PATIENT_HEADER_MASK,
    before: async (page) => {
      await openPatient(page, DEMO_PATIENT);
      await foldRiskPanel(page);
      await page.click('button:has-text("Emergency Triage")');
      await page.waitForSelector("text=Emergency Danger-Sign Triage", { state: "visible" });
    },
  },
  {
    name: "nurse-actions-menu",
    role: "NURSE",
    path: "/dashboard/nurse/patients",
    waitFor: "main",
    mask: PATIENT_HEADER_MASK,
    before: async (page) => {
      await openPatient(page, DEMO_PATIENT);
      await page.click('button:text-is("Actions")');
      await page.waitForSelector("text=Create referral", { state: "visible" });
    },
  },
  {
    name: "nurse-create-referral",
    role: "NURSE",
    path: "/dashboard/nurse/patients",
    waitFor: "main",
    mask: PATIENT_HEADER_MASK,
    before: async (page) => {
      await openPatient(page, DEMO_PATIENT);
      await page.click('button:text-is("Actions")');
      await page.click("text=Create referral"); // opens the form, sends nothing
      await page.waitForSelector("text=Reason for referral", { state: "visible" });
    },
  },
  {
    name: "nurse-close-pregnancy",
    role: "NURSE",
    path: "/dashboard/nurse/patients",
    waitFor: "main",
    mask: PATIENT_HEADER_MASK,
    before: async (page) => {
      await openPatient(page, DEMO_PATIENT);
      await openTab(page, "Pregnancy");
      await page.click('button:text-is("Close Pregnancy")'); // opens the form, closes nothing
      await page.waitForSelector("text=Delivery outcome", { state: "visible" });
    },
  },
  { name: "nurse-visits", role: "NURSE", path: "/dashboard/nurse/visits", waitFor: "main" },
  { name: "nurse-alerts", role: "NURSE", path: "/dashboard/nurse/alerts", waitFor: "main" },
  { name: "nurse-referral-log", role: "NURSE", path: "/dashboard/nurse/referrals", waitFor: "main", mask: REFERRAL_TABLE_MASK },
  {
    name: "nurse-community-reports",
    role: "NURSE",
    path: "/dashboard/nurse/community-reports",
    waitFor: "main",
    // The patient name is the first line of each report row.
    // The CHW's free-text concerns line is truncated under each name.
    mask: ["main p.font-medium.text-zinc-900", "main button p.truncate"],
  },
  { name: "nurse-inventory", role: "NURSE", path: "/dashboard/nurse/inventory", waitFor: "main" },
  {
    name: "lab-requests",
    role: "LAB_NURSE",
    path: "/dashboard/lab/requests",
    waitFor: "main",
    // Patient names and IDs in the queue cards.
    mask: ["main a[href^='/dashboard/lab/requests/'] p", "main a[href^='/dashboard/lab/requests/'] span.font-mono"],
  },
  {
    name: "lab-request-detail",
    role: "LAB_NURSE",
    path: "/dashboard/lab/requests",
    waitFor: "main",
    mask: ["main h1", "main h1 + p"],
    before: async (page) => {
      const links = page.locator('main a[href^="/dashboard/lab/requests/"]:visible');
      await links.first().waitFor({ state: "visible", timeout: 30_000 });
      const href = await links.first().getAttribute("href");
      await page.goto(BASE_URL + href, { waitUntil: "networkidle" }); // opens the request, takes nothing
      await page.waitForSelector("text=Why these tests", { state: "visible", timeout: 30_000 });
    },
  },
  {
    name: "lab-enter-results",
    role: "LAB_NURSE",
    path: "/dashboard/lab/requests",
    waitFor: "main",
    mask: ["main h1", "main h1 + p"],
    before: async (page) => {
      await page.click('[role=tab]:has-text("In progress")'); // switches the list, changes nothing
      const links = page.locator('main a[href^="/dashboard/lab/requests/"]:visible');
      await links.first().waitFor({ state: "visible", timeout: 30_000 });
      const href = await links.first().getAttribute("href");
      await page.goto(BASE_URL + href, { waitUntil: "networkidle" });
      await page.waitForSelector("text=Enter the results", { state: "visible", timeout: 30_000 });
    },
  },
  {
    name: "lab-history",
    role: "LAB_NURSE",
    path: "/dashboard/lab/history",
    waitFor: "main",
    mask: ["main table tbody td:nth-child(2)"],
  },
  // Pharmacist. Opens the first request in the list by following its link (navigation only).
  {
    name: "pharmacist-requests",
    role: "PHARMACIST",
    path: "/dashboard/pharmacy/requests",
    waitFor: "main",
    // Patient name, ID and phone columns (only the first two columns of a row with several cells).
    mask: ["main table tbody tr:not(:has(td[colspan])) td:nth-child(1)", "main table tbody tr:not(:has(td[colspan])) td:nth-child(2)"],
  },
  {
    name: "pharmacist-request-detail",
    role: "PHARMACIST",
    // The demo data has no open request, so this opens a dispensed one from the history list.
    path: "/dashboard/pharmacy/history",
    waitFor: "main",
    mask: ["main h1", "main .grid p.font-medium"],
    before: async (page) => {
      const links = page.locator('main a[href^="/dashboard/pharmacy/requests/"]:visible');
      await links.first().waitFor({ state: "visible", timeout: 30_000 });
      const href = await links.first().getAttribute("href");
      await page.goto(BASE_URL + href, { waitUntil: "networkidle" }); // opens the request, accepts nothing
      await page.waitForSelector("text=Prescribed Drugs", { state: "visible", timeout: 30_000 });
    },
  },
  {
    name: "pharmacist-history",
    role: "PHARMACIST",
    path: "/dashboard/pharmacy/history",
    waitFor: "main",
    mask: ["main a[href^='/dashboard/pharmacy/requests/'] .min-w-0 > p:nth-child(-n+2)"],
  },
  // Hospital Administrator.
  { name: "admin-staff-management", role: "HOSPITAL_ADMIN", path: "/dashboard/hospital-admin/staff", waitFor: "main table" },
  ...["Maternal Care", "Referral", "Laboratory", "Staff Performance"].map((tab) => ({
    name: `admin-report-${tab.toLowerCase().replace(" ", "-")}`,
    role: "HOSPITAL_ADMIN",
    path: "/dashboard/hospital-admin/reports",
    waitFor: "main",
    before: async (page) => {
      await page.click(`button:text-is("${tab}")`); // switches the report, changes nothing
      await page.waitForTimeout(1500);
    },
  })),
  // Community health worker. Opens the first assigned mother (navigation only).
  {
    name: "chw-patient-view",
    role: "CHW",
    path: "/dashboard/chw",
    waitFor: "main",
    mask: CHW_PATIENT_MASK,
    before: async (page) => {
      await openChwPatient(page);
    },
  },
  {
    name: "chw-home-visit-form",
    role: "CHW",
    path: "/dashboard/chw",
    waitFor: "main",
    mask: CHW_PATIENT_MASK,
    before: async (page) => {
      await openChwPatient(page);
      await page.locator("text=Home Visit Report").first().scrollIntoViewIfNeeded(); // display only
      await page.evaluate(() => {
        const el = [...document.querySelectorAll("p")].find((p) => p.textContent.trim() === "Home Visit Report");
        if (el) el.scrollIntoView({ block: "start" });
      });
    },
  },
  { name: "gynecologist-patient-registry", role: "GYNECOLOGIST", path: "/dashboard/nurse/patients", waitFor: "main", mask: REGISTRY_TABLE_MASK },
  {
    name: "gynecologist-specialist-notes",
    role: "GYNECOLOGIST",
    path: "/dashboard/nurse/patients",
    waitFor: "main",
    mask: PATIENT_HEADER_MASK,
    before: async (page) => {
      await openPatient(page, DEMO_PATIENT_GYN);
      await foldRiskPanel(page);
      await openTab(page, "Specialist Notes");
    },
  },
  { name: "gynecologist-referral-log", role: "GYNECOLOGIST", path: "/dashboard/nurse/referrals", waitFor: "main", mask: REFERRAL_TABLE_MASK },
];

// The screenshots go into a public repo and the dev database holds real-looking
// patient rows, so patient-identifying text is blurred in every shot. These
// selectors match the app's patient rows structurally (initials chip, and the
// first line of a row's text block, which is the patient name), so they keep
// working when the data changes. Staff names, the facility name and the
// "Good day, <staff>" greeting are not patient data and stay readable.
const MASK_SELECTORS = [
  "main span.shrink-0.justify-center.rounded-full.bg-teal-100", // patient initials chip
  "main div.min-w-0 > p.truncate:first-child", // patient name in rows and cards
  "main p.truncate.font-medium", // CHW patient rows
  "main span.block.truncate.font-semibold", // patient name in the phone layout
  "main span.h-10.w-10.shrink-0.rounded-full", // patient initials chip in the phone layout
  "[data-patient-name]",
  "a[href^='tel:']", // phone numbers
];
// Masked text is made invisible by construction (transparent text on a solid
// block, then blurred), so nothing stays legible however strong the blur is.
const MASK_STYLE = (selectors) =>
  `${selectors.join(",")} { color: transparent !important; text-shadow: none !important; background-color: #d4d4d8 !important; border-color: transparent !important; filter: blur(5px) !important; user-select: none !important; }
  ${selectors.map((s) => `${s} *`).join(",")} { color: transparent !important; text-shadow: none !important; }`;

// Hides the Next.js dev indicator without touching app config.
const HIDE_DEV_OVERLAY = `
  nextjs-portal, [data-nextjs-toast], [data-nextjs-dev-tools-button] { display: none !important; }
`;

const onlyIdx = process.argv.indexOf("--only");
const only = onlyIdx >= 0 ? process.argv[onlyIdx + 1] : null;
if (onlyIdx >= 0 && !only) {
  console.error("--only needs a shot name");
  process.exit(1);
}
const shots = only ? SHOTS.filter((s) => s.name === only) : SHOTS;
if (only && shots.length === 0) {
  console.error(`No shot named "${only}". Known: ${SHOTS.map((s) => s.name).join(", ")}`);
  process.exit(1);
}

async function capture(page, shot, viewport, file) {
  await page.setViewportSize(viewport);
  await page.goto(BASE_URL + shot.path, { waitUntil: "networkidle" });
  await page.waitForSelector(shot.waitFor, { state: "visible", timeout: 30_000 });
  await page.addStyleTag({ content: HIDE_DEV_OVERLAY });
  await page.addStyleTag({ content: MASK_STYLE([...MASK_SELECTORS, ...(shot.mask ?? [])]) });
  if (shot.before) await shot.before(page);
  // A hook may navigate (e.g. open a patient), which drops the injected styles.
  await page.addStyleTag({ content: HIDE_DEV_OVERLAY });
  await page.addStyleTag({ content: MASK_STYLE([...MASK_SELECTORS, ...(shot.mask ?? [])]) });
  await page.waitForTimeout(500);
  if (shot.role && /\/login/.test(page.url())) {
    throw new Error(`${shot.name}: redirected to login, session not established`);
  }
  await page.screenshot({ path: path.join(OUT_DIR, file) });
  console.log(`wrote ${file}`);
}

async function signIn(page, role) {
  await page.goto(`${BASE_URL}/login`, { waitUntil: "networkidle" });
  await page.fill("#email-field", process.env[`MANUAL_${role}_EMAIL`]);
  await page.fill("#password-field", process.env[`MANUAL_${role}_PASSWORD`]);
  await page.click("#login-submit-btn"); // the only click this script makes
  await page.waitForURL(/\/dashboard/, { timeout: 30_000 });
}

await mkdir(OUT_DIR, { recursive: true });
const browser = await chromium.launch({ headless: true });
let failed = false;

try {
  const roles = [...new Set(shots.map((s) => s.role))];
  for (const role of roles) {
    if (role && !(process.env[`MANUAL_${role}_EMAIL`] && process.env[`MANUAL_${role}_PASSWORD`])) {
      console.warn(`warning: MANUAL_${role}_EMAIL/PASSWORD not set, skipping ${role} shots`);
      continue;
    }
    const context = await browser.newContext({ viewport: DESKTOP, deviceScaleFactor: 1, reducedMotion: "reduce" });
    const page = await context.newPage();
    try {
      if (role) await signIn(page, role);
      for (const shot of shots.filter((s) => s.role === role)) {
        if (shot.mobile !== "only") await capture(page, shot, DESKTOP, `${shot.name}.png`);
        if (shot.mobile) await capture(page, shot, MOBILE, `${shot.name}-mobile.png`);
      }
    } catch (err) {
      failed = true;
      console.error(`error (${role ?? "anonymous"}): ${err.message}`);
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}
process.exit(failed ? 1 : 0);
