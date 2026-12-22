# PhoneWatch — Security Intelligence

PhoneWatch is a consent-based, read-only device security assessment project. It contains:
- A Vite web dashboard with a browser-side assessment and local JSON report import/export.
- A native Android Agent that runs explicit, local checks through public Android APIs and exports a JSON report through the Android document picker.
- A schema shared by both reports.

## Web dashboard

Requires Node.js and npm:

\`\`\`sh
npm install
npm run dev
npm run build
\`\`\`

The dashboard is configured for GitHub Pages at \`/-First-Person-3D-World/\`.

## Android Agent

The Android project is in \`android/\`. It targets Android 8.0 (API 26) and compiles against Android 15 (API 35). The app has no network permission and does not enumerate installed apps, read personal content, request dangerous permissions, or send telemetry.

A GitHub Actions workflow builds a debug APK when Android source files change. Find it under **Actions → Android Agent Build**, then download the \`phonewatch-android-debug\` artifact. Install the APK on a device you own or are authorized to assess.

On the phone:
1. Open PhoneWatch Android Agent.
2. Read the scope and tick the explicit consent box.
3. Tap **Run local assessment**.
4. Review the checks and findings.
5. Tap **Export JSON report** and save the file.
6. Open the PhoneWatch website and import that JSON file.

## What the checks can and cannot prove

The Android Agent measures:
- Android release, API level, and the reported security patch date.
- Whether a secure screen lock is configured.
- Whether Android reports USB debugging enabled.
- Storage-encryption status as exposed by the Android device-policy API.
- Available and total memory, free app-data storage, battery health where available, and current thermal status where supported.

Patch age is a posture heuristic only. It does **not** identify a specific CVE or prove exploitability. The Agent does not claim to verify root status, bootloader lock, verified boot state, Play Protect state, installed-app vulnerabilities, or exploitability. Those are reported as not assessable in this version.

The browser assessment checks the current browser context and the current website origin. It cannot inspect Android internals. Missing web response headers are website-hardening findings, not Android OS vulnerabilities.

## Privacy and safety

- Every Android scan requires an explicit action after an on-screen consent acknowledgement.
- The Android Agent has no \`INTERNET\` permission and runs locally.
- JSON export is initiated by the user through the Android system document picker.
- The web dashboard processes an imported report locally; it does not upload it.
- Do not use the scanner on another person's device without their informed permission.

## Development status

This is the first functional assessment foundation, not a certified penetration-testing tool or a guarantee that a device is secure. Findings include evidence, severity, confidence, and remediation advice. Unsupported checks are marked **not assessed** rather than guessed.
