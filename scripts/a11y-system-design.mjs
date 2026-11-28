/* eslint-disable no-console */
/**
 * Automated accessibility audit for the free `system-design` masterclass.
 *
 * Launches headless Chrome through the dependency-free CDP client, injects
 * axe-core from node_modules, and runs the WCAG 2.0/2.1 A+AA + best-practice
 * rules against every page/theme/viewport combination. Alongside axe it checks
 * what axe cannot: horizontal overflow, a single h1, Next.js error text and the
 * presence of a lesson visual.
 *
 * Usage: pnpm a11y:system-design
 * Env:   BASE_URL (default http://localhost:3000), CHROME_BIN (default google-chrome)
 *
 * Exit code 1 on any serious/critical axe violation, horizontal overflow,
 * missing/duplicate h1, page error text or a missing lesson visual.
 * Minor/moderate axe findings are printed for triage but do not fail the run.
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { launchChrome } from "./e2e/chrome-cdp.mjs";

const require = createRequire(import.meta.url);

const BASE_URL = (process.env.BASE_URL ?? "http://localhost:3000").replace(/\/+$/, "");
const CHROME_BIN = process.env.CHROME_BIN ?? "google-chrome";
const AXE_SOURCE = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");

const AXE_OPTIONS = {
  runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"],
};

const THEMES = ["light", "dark"];
const VIEWPORTS = [
  { label: "390x844", width: 390, height: 844 },
  { label: "1440x1000", width: 1440, height: 1000 },
];

const TOPIC_SLUGS = [
  "request-lifecycle",
  "latency-throughput",
  "napkin-math",
  "vertical-horizontal",
  "load-balancing",
  "stateless",
  "caching",
  "content-delivery",
  "sql-nosql",
  "indexes",
  "storage-engines",
  "replication",
  "database-scaling",
  "sharding",
  "consistent-hashing",
  "unique-ids",
  "cap",
  "consensus",
  "transactions",
  "files",
  "apis",
  "async-queues",
  "pubsub",
  "realtime",
  "redundancy",
  "rate-limiting",
  "timeouts-retries",
  "observability",
  "microservices",
  "service-discovery",
  "sagas",
  "batch-stream",
  "authentication",
  "authorization",
  "encryption",
  "testing",
  "cicd",
  "hld-lld",
  "capstone-url-shortener",
  "design-news-feed",
  "design-chat",
];

const PAGES = [
  { name: "learn", path: "/learn", expectSystemVisual: false },
  { name: "system-design", path: "/learn/system-design", expectSystemVisual: true },
  ...TOPIC_SLUGS.map((slug) => ({
    name: `system-design/${slug}`,
    path: `/learn/system-design/${slug}`,
    expectSystemVisual: true,
  })),
];

const BLOCKING_IMPACTS = new Set(["serious", "critical"]);
const MAX_BLOCKING_FINDINGS = 40;
const MAX_NODES_PRINTED = 6;
const MAX_TRIAGE_TARGETS = 6;

/** Visible Next.js failure strings. Keep these specific to avoid matching copy. */
const ERROR_TEXT = [
  "Application error: a client-side exception",
  "Unhandled Runtime Error",
  "Internal Server Error",
  "This page could not be found",
  "Failed to compile",
  "Build Error",
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const totalRuns = PAGES.length * THEMES.length * VIEWPORTS.length;
const blocking = [];
const triage = new Map();
const stats = { runs: 0, passed: 0, sawAxe: 0, incomplete: 0, incompleteNodes: 0, incompleteIds: new Map() };

function targetLabel(target) {
  return Array.isArray(target) ? target.join(" >> ") : String(target);
}

function recordBlocking({ page, theme, viewport, kind, message, detail, severity }) {
  blocking.push({ page, theme, viewport, kind, message, detail, severity });
}

function recordTriage({ violation, theme, viewport }) {
  const impact = violation.impact ?? "minor";
  const key = `${impact}:${violation.id}`;
  if (!triage.has(key)) {
    triage.set(key, { impact, id: violation.id, help: violation.help, runs: 0, targets: new Set() });
  }
  const entry = triage.get(key);
  entry.runs += 1;
  for (const node of violation.nodes) {
    entry.targets.add(`${targetLabel(node.target)} [${theme} ${viewport}]`);
  }
}

async function setTheme(chrome, theme) {
  const stored = await chrome.evaluate(
    `(() => { localStorage.setItem("theme", ${JSON.stringify(theme)}); return localStorage.getItem("theme"); })()`,
  );
  if (stored !== theme) throw new Error(`could not persist theme=${theme} (got ${stored})`);
}

async function injectAxe(chrome) {
  // axe.min.js ends with a sourceMappingURL comment, so start the probe on a new line.
  const version = await chrome.evaluate(`${AXE_SOURCE}\n;typeof axe === "undefined" ? null : axe.version`);
  if (!version) throw new Error("axe-core did not initialise on the page");
  return version;
}

async function runAxe(chrome) {
  const result = await chrome.evaluate(`axe.run(document, ${JSON.stringify(AXE_OPTIONS)}).then((report) => ({
    violations: report.violations.map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      help: violation.help,
      tags: violation.tags,
      nodes: violation.nodes.map((node) => ({
        target: node.target,
        failureSummary: node.failureSummary,
        html: node.html,
      })),
    })),
    incomplete: report.incomplete.length,
    incompleteIds: report.incomplete.map((item) => item.id),
    incompleteNodes: report.incomplete.reduce((sum, item) => sum + item.nodes.length, 0),
  }))`);
  return result;
}

/** Page-level assertions axe does not cover. */
async function pageChecks(chrome) {
  return chrome.evaluate(`(() => {
    const root = document.documentElement;
    const h1s = [...document.querySelectorAll("h1")];
    const text = document.body ? document.body.innerText : "";
    const visuals = [...document.querySelectorAll('figure[data-visual-kind]')];
    const sized = visuals
      .map((element) => element.getBoundingClientRect())
      .filter((rect) => rect.width > 0 && rect.height > 0);
    return {
      scrollWidth: Math.max(root.scrollWidth, document.body ? document.body.scrollWidth : 0),
      viewportWidth: window.innerWidth,
      h1Count: h1s.length,
      h1Text: h1s[0] ? h1s[0].textContent.trim().slice(0, 120) : "",
      h1Texts: h1s.map((element) => element.textContent.trim().slice(0, 60)),
      dark: root.classList.contains("dark"),
      errorText: ${JSON.stringify(ERROR_TEXT)}.find((marker) => text.includes(marker)) ?? null,
      visualCount: visuals.length,
      visual: sized[0] ? { width: Math.round(sized[0].width), height: Math.round(sized[0].height) } : null,
    };
  })()`);
}

/**
 * Dev-mode SSR streams in; for a beat the document can show two h1s (render
 * transition) or a 0×0 lesson column, which would produce phantom failures.
 * Wait for a stable, laid-out snapshot, but never block the run for long: a
 * page that is genuinely broken should fail fast.
 */
const SETTLE_BUDGET_MS = 3_000;

async function waitForSettled(chrome, { expectSystemVisual }) {
  const deadline = Date.now() + SETTLE_BUDGET_MS;
  let previous = null;
  while (Date.now() < deadline) {
    const snap = await chrome.evaluate(`(() => {
      const visuals = [...document.querySelectorAll('figure[data-visual-kind]')]
        .map((element) => element.getBoundingClientRect())
        .filter((rect) => rect.width > 0 && rect.height > 0);
      return {
        h1: document.querySelectorAll("h1").length,
        bodyHeight: Math.round(document.body ? document.body.scrollHeight : 0),
        visual: visuals.length > 0,
      };
    })()`);
    const ready = snap.h1 === 1 && snap.bodyHeight > 0 && (!expectSystemVisual || snap.visual);
    const key = JSON.stringify(snap);
    if (ready && key === previous) return;
    previous = key;
    await sleep(120);
  }
}

async function auditRun(chrome, { page, theme, viewport, index }) {
  const context = `${page.name} [${theme} ${viewport.label}]`;
  const prefix = `${String(index).padStart(2, " ")}/${totalRuns} ${context}`;
  stats.runs += 1;

  await chrome.navigate(`${BASE_URL}${page.path}`);

  // Wait for hydration + webfonts so computed styles are final before axe reads them.
  await chrome.waitFor(
    `document.readyState === "complete" && document.querySelector("h1") !== null`,
    `h1 on ${page.path}`,
    15_000,
  ).catch(() => {});
  await Promise.race([chrome.evaluate("document.fonts.ready.then(() => true)").catch(() => false), sleep(3_000)]);
  await waitForSettled(chrome, { expectSystemVisual: page.expectSystemVisual });
  await sleep(150);

  // Freeze finite/infinite CSS animations before axe samples colours. An
  // `lv-rise` cell at partial opacity would otherwise look like a contrast
  // failure even though the settled UI is AA-compliant.
  await chrome.evaluate(`(() => {
    const style = document.createElement("style");
    style.textContent = "*,*::before,*::after{animation:none!important;transition:none!important}";
    document.head.appendChild(style);
    return true;
  })()`);

  const checks = await pageChecks(chrome);
  const runFindings = [];

  if (checks.dark !== (theme === "dark")) {
    runFindings.push({ kind: "theme", message: `theme ${theme} was not applied (html.dark=${checks.dark})` });
  }
  if (checks.errorText) {
    runFindings.push({ kind: "error-text", message: `page shows an error: "${checks.errorText}"` });
  }
  if (checks.h1Count !== 1) {
    runFindings.push({
      kind: "h1",
      message: `expected exactly one h1, found ${checks.h1Count} (${JSON.stringify(checks.h1Texts)})`,
    });
  } else if (!checks.h1Text) {
    runFindings.push({ kind: "h1", message: "the h1 is empty" });
  }
  if (checks.scrollWidth > checks.viewportWidth + 1) {
    runFindings.push({
      kind: "overflow",
      message: `horizontal overflow: scrollWidth ${checks.scrollWidth}px > viewport ${checks.viewportWidth}px`,
    });
  }
  if (page.expectSystemVisual && !checks.visual) {
    runFindings.push({
      kind: "visual",
      message: `the lesson visual is missing or has zero size (matches: ${checks.visualCount})`,
    });
  }

  let report = null;
  try {
    await injectAxe(chrome);
    stats.sawAxe += 1;
    report = await runAxe(chrome);
    stats.incomplete += report.incomplete ?? 0;
    stats.incompleteNodes += report.incompleteNodes ?? 0;
    for (const id of report.incompleteIds ?? []) stats.incompleteIds.set(id, (stats.incompleteIds.get(id) ?? 0) + 1);
  } catch (error) {
    runFindings.push({ kind: "axe", message: `axe could not run: ${error.message}` });
  }

  const serious = [];
  for (const violation of report?.violations ?? []) {
    if (BLOCKING_IMPACTS.has(violation.impact)) {
      serious.push(violation);
      recordBlocking({
        page: page.path,
        theme,
        viewport: viewport.label,
        kind: "axe",
        severity: violation.impact,
        message: `${violation.id} (${violation.impact}): ${violation.help}`,
        detail: violation.nodes.map((node) => ({
          target: targetLabel(node.target),
          failureSummary: node.failureSummary,
        })),
      });
    } else {
      recordTriage({ violation, theme, viewport: viewport.label });
    }
  }

  for (const finding of runFindings) {
    recordBlocking({ page: page.path, theme, viewport: viewport.label, kind: finding.kind, message: finding.message });
  }

  const failed = runFindings.length > 0 || serious.length > 0;
  if (!failed) {
    stats.passed += 1;
    console.log(`ok   ${prefix}`);
  } else {
    const reasons = [
      ...runFindings.map((finding) => finding.message),
      ...serious.map((violation) => `${violation.id} (${violation.impact}) ×${violation.nodes.length}`),
    ];
    console.log(`FAIL ${prefix} — ${reasons.join("; ")}`);
  }
}

function printSummary() {
  const critical = blocking.filter((item) => item.severity === "critical").length;
  const serious = blocking.filter((item) => item.severity === "serious").length;
  const other = blocking.length - critical - serious;
  const triageFindings = [...triage.values()].reduce((sum, entry) => sum + entry.runs, 0);

  if (blocking.length > 0) {
    console.log(`\nBlocking findings (${blocking.length}) — failing the run:`);
    for (const [index, item] of blocking.slice(0, MAX_BLOCKING_FINDINGS).entries()) {
      console.log(`  ${index + 1}. ${item.message}`);
      console.log(`     page: ${item.page} [${item.theme} ${item.viewport}] (${item.kind})`);
      for (const node of (item.detail ?? []).slice(0, MAX_NODES_PRINTED)) {
        console.log(`     · ${node.target}`);
        if (node.failureSummary) {
          console.log(`       ${node.failureSummary.replace(/\s+/g, " ").slice(0, 220)}`);
        }
      }
      if ((item.detail?.length ?? 0) > MAX_NODES_PRINTED) {
        console.log(`     … ${item.detail.length - MAX_NODES_PRINTED} more node(s)`);
      }
    }
    if (blocking.length > MAX_BLOCKING_FINDINGS) {
      console.log(`  … ${blocking.length - MAX_BLOCKING_FINDINGS} more blocking finding(s) not shown`);
    }
  }

  if (triage.size > 0) {
    console.log("\nTriage only (minor/moderate axe, not failing):");
    for (const entry of [...triage.values()].sort((a, b) => b.runs - a.runs)) {
      console.log(`  • ${entry.id} (${entry.impact}) — ${entry.runs} run(s): ${entry.help}`);
      for (const target of [...entry.targets].slice(0, MAX_TRIAGE_TARGETS)) console.log(`      ${target}`);
      if (entry.targets.size > MAX_TRIAGE_TARGETS) {
        console.log(`      … ${entry.targets.size - MAX_TRIAGE_TARGETS} more target(s)`);
      }
    }
  }

  const failedRuns = totalRuns - stats.passed;
  const incompleteDetail = stats.incompleteIds.size
    ? ` — ${[...stats.incompleteIds].map(([id, count]) => `${id} on ${count}/${stats.runs} runs`).join(", ")}, ${stats.incompleteNodes} unresolved node(s)`
    : "";
  console.log(
    `\nSummary: ${stats.runs}/${totalRuns} runs — ${stats.passed} passed, ${failedRuns} failed; ` +
      `blocking ${blocking.length} (critical ${critical}, serious ${serious}, other ${other}), triage ${triageFindings}` +
      `${stats.incomplete ? `, axe incomplete${incompleteDetail}` : ""}`,
  );
  return blocking.length > 0 ? 1 : 0;
}

async function main() {
  console.log(`a11y:system-design — ${BASE_URL}`);
  console.log(
    `${PAGES.length} pages × ${THEMES.length} themes × ${VIEWPORTS.length} viewports = ${totalRuns} runs ` +
      `(axe-core ${require("axe-core/package.json").version})`,
  );

  try {
    const probe = await fetch(BASE_URL, { redirect: "manual" });
    if (probe.status >= 500) throw new Error(`base URL responded ${probe.status}`);
  } catch (error) {
    console.error(`cannot reach ${BASE_URL}: ${error.message}`);
    console.error("start the dev server first: pnpm dev (or set BASE_URL)");
    return 1;
  }

  let chrome = null;
  try {
    chrome = await launchChrome({ chromeBin: CHROME_BIN, baseUrl: BASE_URL });
    let index = 0;
    for (const viewport of VIEWPORTS) {
      await chrome.setViewport(viewport.width, viewport.height);
      for (const theme of THEMES) {
        // Establish the origin, persist the theme, then reload every page with it.
        await chrome.navigate(`${BASE_URL}/learn`);
        await setTheme(chrome, theme);
        for (const page of PAGES) {
          index += 1;
          try {
            await auditRun(chrome, { page, theme, viewport, index });
          } catch (error) {
            recordBlocking({
              page: page.path,
              theme,
              viewport: viewport.label,
              kind: "run-error",
              message: `audit run failed: ${error.message}`,
            });
            console.log(`FAIL ${String(index).padStart(2, " ")}/${totalRuns} ${page.name} [${theme} ${viewport.label}] — ${error.message}`);
          }
        }
      }
    }
  } finally {
    if (chrome) await chrome.close().catch(() => {});
  }

  if (stats.sawAxe === 0) {
    console.error("axe-core never initialised on any page");
    return 1;
  }
  return printSummary();
}

process.exit(await main());
