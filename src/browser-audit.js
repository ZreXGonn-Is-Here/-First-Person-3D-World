const severityOrder = { critical: 0, high: 1, medium: 2, low: 3, info: 4 };

function finding(category, title, severity, description, evidence, recommendation, confidence) {
  return {
    category,
    title,
    severity,
    description,
    evidence: evidence || "",
    recommendation: recommendation || "",
    confidence: confidence || "high",
    status: "observed"
  };
}

function coverage(name, status, details) {
  return { name, status, details };
}

async function readOriginHeaders() {
  try {
    const response = await fetch(location.href, {
      method: "GET",
      cache: "no-store",
      credentials: "same-origin"
    });
    const headers = response.headers;
    return {
      responseOk: response.ok,
      csp: Boolean(headers.get("content-security-policy")) || Boolean(document.querySelector('meta[http-equiv="Content-Security-Policy" i]')),
      nosniff: (headers.get("x-content-type-options") || "").toLowerCase() === "nosniff",
      referrer: Boolean(headers.get("referrer-policy")),
      permissions: Boolean(headers.get("permissions-policy")),
      hsts: Boolean(headers.get("strict-transport-security"))
    };
  } catch {
    return null;
  }
}

async function readPermissions() {
  const output = [];
  if (!navigator.permissions || typeof navigator.permissions.query !== "function") return output;
  const names = ["camera", "microphone", "geolocation", "notifications"];
  for (const name of names) {
    try {
      const result = await navigator.permissions.query({ name });
      output.push({ name, state: result.state });
    } catch {
      output.push({ name, state: "unsupported" });
    }
  }
  return output;
}

export async function runBrowserAudit() {
  const findings = [];
  const checks = [];
  const url = new URL(location.href);
  const localHost = url.hostname === "localhost" || url.hostname === "127.0.0.1" || url.hostname === "::1";

  if (url.protocol === "https:") {
    checks.push(coverage("Connection transport", "passed", "The current page is served over HTTPS."));
  } else if (localHost && window.isSecureContext) {
    checks.push(coverage("Connection transport", "limited", "Local development origin; this is not a public network deployment."));
    findings.push(finding("Origin security", "Local development connection", "info",
      "The page is using a local development origin. This is acceptable for local testing but does not prove a deployed site uses HTTPS.",
      url.origin, "Use HTTPS when publishing the dashboard.", "high"));
  } else {
    checks.push(coverage("Connection transport", "warning", "The current page is not using HTTPS."));
    findings.push(finding("Origin security", "Page is not using HTTPS", "high",
      "Traffic to this page is not protected by HTTPS. This is an origin configuration issue, not proof that the Android device is compromised.",
      url.origin, "Deploy the site behind HTTPS before importing sensitive reports.", "high"));
  }

  if (window.isSecureContext && globalThis.crypto && globalThis.crypto.subtle) {
    checks.push(coverage("Secure browser context", "passed", "Secure context and Web Crypto API are available."));
  } else {
    checks.push(coverage("Secure browser context", "warning", "Secure context or Web Crypto is unavailable."));
    findings.push(finding("Browser security", "Secure browser APIs unavailable", "medium",
      "The browser does not expose the expected secure-context cryptography API on this page.",
      "isSecureContext=" + String(window.isSecureContext) + "; crypto.subtle=" + String(Boolean(globalThis.crypto && globalThis.crypto.subtle)),
      "Open the site over HTTPS in an up-to-date browser.", "high"));
  }

  let storageOk = false;
  try {
    const key = "phonewatch_storage_probe";
    localStorage.setItem(key, "ok");
    localStorage.removeItem(key);
    storageOk = true;
  } catch {
    storageOk = false;
  }
  checks.push(coverage("Local report storage", storageOk ? "passed" : "warning",
    storageOk ? "The browser allowed a temporary local-storage test." : "The browser blocked local storage; reports cannot be persisted by this site."));
  if (!storageOk) {
    findings.push(finding("Browser configuration", "Local storage is unavailable", "low",
      "The current browser context could not write a temporary local-storage value.",
      "A set/remove test threw an exception.", "Review browser privacy settings or use a browser profile that permits site storage.", "high"));
  }

  const headers = await readOriginHeaders();
  if (headers) {
    const headerChecks = [
      ["Content Security Policy", headers.csp, "medium", "Add a restrictive Content-Security-Policy and test it before enforcement."],
      ["X-Content-Type-Options", headers.nosniff, "low", "Send X-Content-Type-Options: nosniff."],
      ["Referrer-Policy", headers.referrer, "low", "Set a privacy-conscious Referrer-Policy such as strict-origin-when-cross-origin."],
      ["Permissions-Policy", headers.permissions, "low", "Restrict browser features that this site does not need."]
    ];
    for (const item of headerChecks) {
      checks.push(coverage(item[0], item[1] ? "passed" : "warning", item[1] ? "Header is present." : "Header was not visible in the same-origin response."));
      if (!item[1]) {
        findings.push(finding("Website configuration", item[0] + " header missing", item[2],
          "The current website response did not expose this recommended security header. This is a website hardening finding, not an Android OS vulnerability.",
          "Same-origin response header check for " + item[0] + ".", item[3], "high"));
      }
    }
    if (url.protocol === "https:") {
      checks.push(coverage("HTTP Strict Transport Security", headers.hsts ? "passed" : "warning",
        headers.hsts ? "HSTS header is present." : "HSTS was not visible in the same-origin response."));
      if (!headers.hsts) {
        findings.push(finding("Website configuration", "HSTS header not visible", "low",
          "The current response did not expose Strict-Transport-Security. This check only evaluates the site serving this page.",
          "Strict-Transport-Security response header absent.", "Enable HSTS at the hosting or edge layer after confirming HTTPS is configured correctly.", "high"));
      }
    }
  } else {
    checks.push(coverage("Website response headers", "not-assessed", "The page response could not be fetched for a same-origin header review."));
  }

  const permissions = await readPermissions();
  if (permissions.length === 0) {
    checks.push(coverage("Site permission state", "not-assessed", "The Permissions API is unavailable in this browser."));
  } else {
    for (const permission of permissions) {
      const label = permission.name.charAt(0).toUpperCase() + permission.name.slice(1);
      if (permission.state === "granted") {
        checks.push(coverage(label + " permission", "warning", "The browser reports that this site already has this permission."));
        findings.push(finding("Privacy exposure", label + " permission already granted to this site", "low",
          "This origin already has a browser permission. A granted permission is not proof of abuse; it may allow the site to request access without a new prompt.",
          "Permissions API state: granted.", "Revoke the permission in browser site settings if this site does not need it.", "high"));
      } else if (permission.state === "denied") {
        checks.push(coverage(label + " permission", "passed", "Permission is denied for this origin."));
      } else if (permission.state === "prompt") {
        checks.push(coverage(label + " permission", "passed", "The browser will ask before granting this permission."));
      } else {
        checks.push(coverage(label + " permission", "not-assessed", "Permission state is unsupported or unavailable."));
      }
    }
  }

  if (navigator.cookieEnabled === false) {
    checks.push(coverage("Cookie setting", "limited", "Cookies are disabled in this browser."));
  } else {
    checks.push(coverage("Cookie setting", "passed", "The browser reports cookies enabled; this does not mean third-party cookies are enabled."));
  }

  const deviceMemory = typeof navigator.deviceMemory === "number" ? navigator.deviceMemory : null;
  const cores = typeof navigator.hardwareConcurrency === "number" ? navigator.hardwareConcurrency : null;
  const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  checks.push(coverage("Hardware hints", deviceMemory !== null || cores !== null ? "limited" : "not-assessed",
    "The browser exposes approximate hardware hints only; these are not a full hardware inventory."));
  if (deviceMemory !== null || cores !== null) {
    findings.push(finding("Privacy exposure", "Browser exposes device fingerprinting hints", "info",
      "The site can read approximate hardware characteristics exposed by the browser. These hints can contribute to browser fingerprinting when combined with other signals.",
      "deviceMemory=" + String(deviceMemory) + " GB; logical processors=" + String(cores),
      "Limit unnecessary third-party scripts and review browser anti-fingerprinting settings.", "high"));
  }

  checks.push(coverage("Installed applications and Android OS internals", "not-assessed",
    "A browser page cannot enumerate installed apps, inspect Android security patch level, or verify bootloader integrity."));
  checks.push(coverage("Known Android CVEs", "not-assessed",
    "No Android security bulletin or CVE correlation is performed by this browser-only scan."));

  const device = {
    platform: navigator.userAgentData && navigator.userAgentData.platform ? navigator.userAgentData.platform : (navigator.platform || "Unknown"),
    userAgent: navigator.userAgent,
    online: navigator.onLine,
    secureContext: Boolean(window.isSecureContext),
    deviceMemoryGb: deviceMemory,
    logicalProcessors: cores,
    touchPoints: navigator.maxTouchPoints || 0,
    connectionType: connection && connection.effectiveType ? connection.effectiveType : "not-exposed"
  };

  findings.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);
  return {
    schemaVersion: 1,
    reportType: "phonewatch-assessment",
    source: "browser",
    generatedAt: new Date().toISOString(),
    device,
    findings,
    checks,
    limitations: [
      "Browser-only assessment; does not inspect Android system internals.",
      "No exploit attempts, background activity, or permission prompts are performed.",
      "Missing website response headers describe the current website origin, not an Android device vulnerability."
    ]
  };
}

function cleanString(value, maximum) {
  if (typeof value !== "string") return "";
  return value.slice(0, maximum);
}

export function validateAndroidReport(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("Top-level JSON must be an object.");
  if (input.reportType !== "phonewatch-assessment" || input.schemaVersion !== 1 || input.source !== "android-agent") {
    throw new Error("This is not a supported PhoneWatch Android Agent report.");
  }
  if (!input.device || typeof input.device !== "object" || !Array.isArray(input.findings) || !Array.isArray(input.checks)) {
    throw new Error("Required device, findings, or checks data is missing.");
  }
  const allowed = ["critical", "high", "medium", "low", "info"];
  const findings = input.findings.slice(0, 100).map((item) => {
    if (!item || typeof item !== "object" || !allowed.includes(String(item.severity || "").toLowerCase())) {
      throw new Error("A finding has an invalid severity or structure.");
    }
    return {
      category: cleanString(item.category, 80),
      title: cleanString(item.title, 180),
      severity: String(item.severity).toLowerCase(),
      description: cleanString(item.description, 1200),
      evidence: cleanString(item.evidence, 1200),
      recommendation: cleanString(item.recommendation, 1200),
      confidence: cleanString(item.confidence, 40),
      status: cleanString(item.status, 40)
    };
  });
  const checks = input.checks.slice(0, 100).map((item) => {
    if (!item || typeof item !== "object") throw new Error("A check has an invalid structure.");
    const statuses = ["passed", "warning", "limited", "not-assessed"];
    const status = String(item.status || "not-assessed").toLowerCase();
    return {
      name: cleanString(item.name, 120),
      status: statuses.includes(status) ? status : "not-assessed",
      details: cleanString(item.details, 500)
    };
  });
  const device = {};
  for (const key of ["manufacturer", "model", "androidRelease", "sdk", "securityPatch", "totalRamMb", "availableRamMb", "freeStorageMb", "batteryHealth", "thermalStatus"]) {
    const value = input.device[key];
    if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") device[key] = value;
  }
  return {
    schemaVersion: 1,
    reportType: "phonewatch-assessment",
    source: "android-agent",
    generatedAt: cleanString(input.generatedAt, 80) || new Date().toISOString(),
    device,
    findings,
    checks,
    limitations: Array.isArray(input.limitations) ? input.limitations.slice(0, 30).map((item) => cleanString(item, 500)) : []
  };
}
