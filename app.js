import { runBrowserAudit, validateAndroidReport } from "./src/browser-audit.js";

const $ = (id) => document.getElementById(id);
let reports = [];
let activeReport = null;

function showNotice(message, isError) {
  const node = $("notice");
  node.textContent = message;
  node.hidden = !message;
  node.classList.toggle("notice-error", Boolean(isError));
}

function safeText(value, fallback) {
  return typeof value === "string" && value.trim() ? value : (fallback || "—");
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function severityClass(value) {
  const level = String(value || "info").toLowerCase();
  return ["critical", "high", "medium", "low", "info"].includes(level) ? level : "info";
}

function countSeverity(findings, severity) {
  return findings.filter((item) => severityClass(item.severity) === severity).length;
}

function render(report) {
  activeReport = report;
  const findings = Array.isArray(report.findings) ? report.findings : [];
  const counts = {
    critical: countSeverity(findings, "critical"),
    high: countSeverity(findings, "high"),
    medium: countSeverity(findings, "medium")
  };

  $("criticalCount").textContent = String(counts.critical);
  $("highCount").textContent = String(counts.high);
  $("mediumCount").textContent = String(counts.medium);
  $("assessmentCount").textContent = String(reports.length);
  $("findingTotal").textContent = findings.length + " items";
  $("lastRun").textContent = report.generatedAt ? new Date(report.generatedAt).toLocaleString() : "Time unavailable";
  $("exportReport").disabled = false;

  const meta = $("reportMeta");
  meta.replaceChildren();
  const device = report.device || {};
  const metaGrid = element("div", "meta-grid");
  const values = [
    ["SOURCE", report.source === "android-agent" ? "Android Agent" : "Browser"],
    ["DEVICE", safeText(device.model || device.platform, "Unknown device")],
    ["ANDROID / PLATFORM", safeText(device.androidRelease || device.platform, "Not reported")],
    ["CHECKS", String((report.checks || []).length)]
  ];
  for (const pair of values) {
    const card = element("div", "meta-item");
    card.append(element("small", "", pair[0]), element("b", "", pair[1]));
    metaGrid.append(card);
  }
  meta.append(metaGrid);

  const list = $("findingList");
  list.replaceChildren();
  if (findings.length === 0) {
    list.append(element("div", "empty-inline", "No findings were returned by this assessment."));
  } else {
    for (const finding of findings) {
      const row = element("article", "finding-card");
      const top = element("div", "finding-top");
      top.append(element("span", "severity severity-" + severityClass(finding.severity), severityClass(finding.severity).toUpperCase()));
      top.append(element("span", "finding-category", safeText(finding.category, "General")));
      row.append(top);
      row.append(element("h3", "", safeText(finding.title, "Untitled finding")));
      row.append(element("p", "finding-description", safeText(finding.description, "No description supplied.")));
      if (finding.evidence) {
        const evidence = element("div", "evidence");
        evidence.append(element("small", "", "EVIDENCE"), element("span", "", String(finding.evidence)));
        row.append(evidence);
      }
      if (finding.recommendation) {
        const fix = element("p", "recommendation", "Recommendation: " + finding.recommendation);
        row.append(fix);
      }
      const foot = element("small", "finding-foot", "Confidence: " + safeText(finding.confidence, "not specified") + " · " + safeText(finding.status, "Observed"));
      row.append(foot);
      list.append(row);
    }
  }

  const coverage = $("coverageList");
  coverage.replaceChildren();
  const checks = Array.isArray(report.checks) ? report.checks : [];
  if (checks.length === 0) {
    coverage.append(element("div", "empty-inline", "No checks were included in this report."));
  } else {
    for (const check of checks) {
      const item = element("div", "coverage-item");
      const status = safeText(check.status, "not-assessed").toLowerCase();
      item.append(element("span", "coverage-dot coverage-" + status, ""));
      const copy = element("div", "coverage-copy");
      copy.append(element("b", "", safeText(check.name, "Unnamed check")));
      copy.append(element("small", "", safeText(check.details, status)));
      item.append(copy);
      coverage.append(item);
    }
  }
}

async function runWebScan() {
  $("runBrowserAudit").disabled = true;
  $("runBrowserAudit").textContent = "Assessing…";
  showNotice("Running browser-side checks. No permissions are requested.");
  try {
    const report = await runBrowserAudit();
    reports.unshift(report);
    reports = reports.slice(0, 10);
    render(report);
    showNotice("Browser assessment completed. Review the evidence and coverage limits below.");
  } catch (error) {
    showNotice("Assessment failed: " + (error && error.message ? error.message : "unexpected error"), true);
  } finally {
    $("runBrowserAudit").disabled = false;
    $("runBrowserAudit").textContent = "Run browser assessment →";
  }
}

async function importAndroidFile(file) {
  if (!file) return;
  if (file.size > 1024 * 1024) {
    showNotice("The report is larger than 1 MB. Choose a smaller JSON report.", true);
    return;
  }
  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    const report = validateAndroidReport(parsed);
    reports.unshift(report);
    reports = reports.slice(0, 10);
    render(report);
    showNotice("Android report imported locally. Check its timestamp and evidence before relying on it.");
  } catch (error) {
    showNotice("Report rejected: " + (error && error.message ? error.message : "invalid JSON"), true);
  } finally {
    $("androidReportFile").value = "";
  }
}

function exportActiveReport() {
  if (!activeReport) return;
  const blob = new Blob([JSON.stringify(activeReport, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "phonewatch-report-" + new Date().toISOString().replace(/[:.]/g, "-") + ".json";
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

$("runBrowserAudit").addEventListener("click", runWebScan);
$("androidReportFile").addEventListener("change", (event) => importAndroidFile(event.target.files && event.target.files[0]));
$("exportReport").addEventListener("click", exportActiveReport);

showNotice("Ready. Start a browser assessment or import a report from the Android Agent.");
