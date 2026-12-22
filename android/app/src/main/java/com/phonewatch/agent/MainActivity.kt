package com.phonewatch.agent

import android.app.Activity
import android.app.ActivityManager
import android.app.AlertDialog
import android.app.KeyguardManager
import android.app.admin.DevicePolicyManager
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.graphics.Color
import android.os.BatteryManager
import android.os.Build
import android.os.Bundle
import android.os.PowerManager
import android.os.StatFs
import android.provider.Settings
import android.view.Gravity
import android.view.ViewGroup
import android.widget.Button
import android.widget.CheckBox
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import org.json.JSONArray
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.concurrent.TimeUnit

class MainActivity : Activity() {
    private lateinit var consent: CheckBox
    private lateinit var runButton: Button
    private lateinit var exportButton: Button
    private lateinit var resultText: TextView
    private var latestReport: JSONObject? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        buildScreen()
    }

    private fun buildScreen() {
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(24, 30, 24, 28)
            setBackgroundColor(Color.rgb(8, 13, 24))
        }
        val scroll = ScrollView(this)
        val content = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(0, 0, 0, 20)
        }

        content.addView(text("PHONEWATCH", 12, Color.rgb(101, 226, 221), true))
        content.addView(text("Android Security Agent", 27, Color.WHITE, true, 14))
        content.addView(text(
            "Read-only device posture checks. The scan runs only after you give consent and tap the button. Results stay on this device until you export them.",
            14, Color.rgb(174, 190, 211), false, 18
        ))
        content.addView(panelText(
            "WHAT THIS APP CHECKS\n" +
                "• Android version and reported security patch date\n" +
                "• Secure screen-lock configuration\n" +
                "• USB debugging setting\n" +
                "• Storage-encryption status exposed by Android\n" +
                "• Available memory, free storage, battery health and thermal status where available\n\n" +
                "It does not inspect messages, photos, files, installed apps, accounts or network traffic."
        ))

        consent = CheckBox(this).apply {
            text = "I own this device or have the owner's informed permission. I understand this is a local, read-only assessment."
            setTextColor(Color.WHITE)
            textSize = 13f
            buttonTintList = android.content.res.ColorStateList.valueOf(Color.rgb(101, 226, 221))
            setPadding(0, 14, 0, 14)
        }
        content.addView(consent)

        runButton = Button(this).apply {
            text = "Run local assessment"
            isEnabled = false
            setOnClickListener {
                if (!consent.isChecked) {
                    Toast.makeText(this@MainActivity, "Consent is required.", Toast.LENGTH_SHORT).show()
                } else {
                    runAssessment()
                }
            }
        }
        content.addView(runButton, matchWrap())

        // Keep the action button synchronized with the user's explicit consent.
        consent.setOnCheckedChangeListener { _, isChecked ->
            runButton.isEnabled = isChecked
        }
        runButton.isEnabled = consent.isChecked

        exportButton = Button(this).apply {
            text = "Export JSON report"
            isEnabled = false
            setOnClickListener { createReportDocument() }
        }
        content.addView(exportButton, matchWrap())

        resultText = text("No assessment has been run yet.", 13, Color.rgb(174, 190, 211), false, 18)
        resultText.setPadding(0, 22, 0, 10)
        content.addView(resultText)

        content.addView(text(
            "LIMITS\nRoot status, bootloader state, verified boot, Play Protect, installed-app CVEs and exploitability cannot be verified by this version. A patch-age warning is not a CVE confirmation.",
            11, Color.rgb(244, 189, 104), false, 10
        ))

        scroll.addView(content)
        root.addView(scroll, LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            ViewGroup.LayoutParams.MATCH_PARENT
        ))
        setContentView(root)
    }

    private fun text(
        value: String,
        size: Int,
        color: Int,
        bold: Boolean,
        topMargin: Int = 0
    ): TextView {
        return TextView(this).apply {
            text = value
            textSize = size.toFloat()
            setTextColor(color)
            if (bold) setTypeface(typeface, android.graphics.Typeface.BOLD)
            if (topMargin > 0) {
                val params = LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT,
                    ViewGroup.LayoutParams.WRAP_CONTENT
                )
                params.topMargin = topMargin
                layoutParams = params
            }
        }
    }

    private fun panelText(value: String): TextView {
        return text(value, 13, Color.rgb(211, 225, 242), false, 22).apply {
            setPadding(16, 16, 16, 16)
            setBackgroundColor(Color.rgb(18, 31, 49))
        }
    }

    private fun matchWrap(): LinearLayout.LayoutParams {
        val params = LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            ViewGroup.LayoutParams.WRAP_CONTENT
        )
        params.topMargin = 12
        return params
    }

    private fun runAssessment() {
        runButton.isEnabled = false
        try {
            latestReport = buildReport()
            val findings = latestReport?.getJSONArray("findings") ?: JSONArray()
            val checks = latestReport?.getJSONArray("checks") ?: JSONArray()
            val highCount = countSeverity(findings, "high") + countSeverity(findings, "critical")
            val mediumCount = countSeverity(findings, "medium")
            resultText.text = "ASSESSMENT COMPLETE\n\n" +
                "Findings: " + findings.length() + "\n" +
                "High / Critical: " + highCount + "\n" +
                "Medium: " + mediumCount + "\n" +
                "Checks recorded: " + checks.length() + "\n\n" +
                "Review the report, then export the JSON file and import it into the PhoneWatch web dashboard."
            exportButton.isEnabled = true
            Toast.makeText(this, "Local assessment completed.", Toast.LENGTH_SHORT).show()
        } catch (error: Exception) {
            resultText.text = "Assessment could not complete: " + (error.message ?: "unknown error")
            Toast.makeText(this, "Assessment error.", Toast.LENGTH_SHORT).show()
        } finally {
            runButton.isEnabled = consent.isChecked
        }
    }

    private fun buildReport(): JSONObject {
        val findings = JSONArray()
        val checks = JSONArray()
        val limitations = JSONArray()
        val device = JSONObject()

        val keyguard = getSystemService(Context.KEYGUARD_SERVICE) as KeyguardManager
        val hasSecureLock = keyguard.isDeviceSecure
        checks.put(check("Secure screen lock", if (hasSecureLock) "passed" else "warning",
            if (hasSecureLock) "Android reports a secure screen lock is configured." else "Android reports no secure screen lock is configured."))
        if (!hasSecureLock) {
            findings.put(finding(
                "android-lock-screen", "No secure screen lock configured", "high",
                "Android reports that this device does not have a secure screen lock configured.",
                "KeyguardManager.isDeviceSecure returned false.",
                "Set a PIN, password or sufficiently strong device screen lock in Android settings.",
                "high"
            ))
        }

        val patch = Build.VERSION.SECURITY_PATCH ?: ""
        val patchAge = patchAgeDays(patch)
        if (patch.isNotBlank() && patchAge != null) {
            val severity = when {
                patchAge > 365 -> "high"
                patchAge > 180 -> "medium"
                patchAge > 90 -> "low"
                else -> "info"
            }
            checks.put(check("Android security patch", if (patchAge > 180) "warning" else "passed",
                "Reported patch date: " + patch + " (" + patchAge + " days old). Age is a posture heuristic, not CVE matching."))
            if (patchAge > 90) {
                findings.put(finding(
                    "android-patch-age", "Android security patch is older than 90 days", severity,
                    "The system-reported Android security patch date is " + patchAge + " days old. This may mean recent fixes are not installed, but does not identify a specific vulnerability.",
                    "Build.VERSION.SECURITY_PATCH=" + patch + "; calculated age=" + patchAge + " days.",
                    "Check the device manufacturer's system update page and install available security updates.",
                    "high"
                ))
            }
        } else {
            checks.put(check("Android security patch", "not-assessed", "The system patch date could not be parsed."))
        }

        val adbEnabled = try {
            Settings.Global.getInt(contentResolver, Settings.Global.ADB_ENABLED, 0) == 1
        } catch (_: Exception) {
            false
        }
        checks.put(check("USB debugging", if (adbEnabled) "warning" else "passed",
            if (adbEnabled) "Android reports USB debugging enabled." else "Android does not report USB debugging enabled."))
        if (adbEnabled) {
            findings.put(finding(
                "android-usb-debugging", "USB debugging is enabled", "low",
                "Android reports USB debugging enabled. This is useful for development but should be disabled when not needed.",
                "Settings.Global.ADB_ENABLED=1.",
                "Turn off USB debugging in Developer options when you are finished with development.",
                "high"
            ))
        }

        val encryption = try {
            val manager = getSystemService(Context.DEVICE_POLICY_SERVICE) as DevicePolicyManager
            manager.storageEncryptionStatus
        } catch (_: Exception) {
            DevicePolicyManager.ENCRYPTION_STATUS_UNSUPPORTED
        }
        val encryptionLabel = when (encryption) {
            DevicePolicyManager.ENCRYPTION_STATUS_ACTIVE -> "active"
            DevicePolicyManager.ENCRYPTION_STATUS_INACTIVE -> "inactive"
            DevicePolicyManager.ENCRYPTION_STATUS_ACTIVATING -> "activating"
            DevicePolicyManager.ENCRYPTION_STATUS_ACTIVE_PER_USER -> "active-per-user"
            else -> "unsupported-or-unavailable"
        }
        checks.put(check("Storage encryption", when (encryption) {
            DevicePolicyManager.ENCRYPTION_STATUS_ACTIVE,
            DevicePolicyManager.ENCRYPTION_STATUS_ACTIVE_PER_USER -> "passed"
            DevicePolicyManager.ENCRYPTION_STATUS_INACTIVE -> "warning"
            else -> "not-assessed"
        }, "Android DevicePolicyManager status: " + encryptionLabel + "."))
        if (encryption == DevicePolicyManager.ENCRYPTION_STATUS_INACTIVE) {
            findings.put(finding(
                "android-storage-encryption", "Storage encryption reported inactive", "high",
                "Android reports that storage encryption is inactive. This status may vary by Android version and device implementation.",
                "DevicePolicyManager.storageEncryptionStatus=" + encryptionLabel + ".",
                "Review the manufacturer's security settings and enable supported device encryption.",
                "medium"
            ))
        }

        val activityManager = getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
        val memory = ActivityManager.MemoryInfo()
        activityManager.getMemoryInfo(memory)
        val totalRamMb = memory.totalMem / (1024L * 1024L)
        val availableRamMb = memory.availMem / (1024L * 1024L)
        checks.put(check("Memory availability", if (availableRamMb < 512) "warning" else "passed",
            "Available memory: " + availableRamMb + " MB of " + totalRamMb + " MB at scan time."))
        if (availableRamMb < 512) {
            findings.put(finding(
                "android-low-memory", "Low available memory at scan time", "low",
                "Android reported less than 512 MB of available memory during this check. This is a temporary performance indicator, not a security vulnerability.",
                "Available RAM=" + availableRamMb + " MB; total RAM=" + totalRamMb + " MB.",
                "Close unused apps and repeat the check after the device has settled.",
                "high"
            ))
        }

        val stat = StatFs(filesDir.absolutePath)
        val freeStorageMb = stat.availableBytes / (1024L * 1024L)
        checks.put(check("App-data storage", if (freeStorageMb < 512) "warning" else "passed",
            "Free space visible to the app: " + freeStorageMb + " MB."))
        if (freeStorageMb < 512) {
            findings.put(finding(
                "android-low-storage", "Low free app-data storage", "low",
                "Less than 512 MB of free app-data storage was available at scan time. This can affect app updates and normal operation.",
                "StatFs availableBytes=" + freeStorageMb + " MB.",
                "Free storage using Android's built-in storage settings, then repeat the check.",
                "high"
            ))
        }

        var batteryHealth = "not-available"
        val batteryIntent = registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
        if (batteryIntent != null) {
            val health = batteryIntent.getIntExtra(BatteryManager.EXTRA_HEALTH, -1)
            batteryHealth = when (health) {
                BatteryManager.BATTERY_HEALTH_GOOD -> "good"
                BatteryManager.BATTERY_HEALTH_OVERHEAT -> "overheat"
                BatteryManager.BATTERY_HEALTH_DEAD -> "dead"
                BatteryManager.BATTERY_HEALTH_OVER_VOLTAGE -> "over-voltage"
                BatteryManager.BATTERY_HEALTH_UNSPECIFIED_FAILURE -> "unspecified-failure"
                else -> "unknown"
            }
        }
        checks.put(check("Battery health", if (batteryHealth == "good") "passed" else "limited",
            "Battery health broadcast status: " + batteryHealth + ". Availability depends on the device."))
        if (batteryHealth == "overheat" || batteryHealth == "dead" || batteryHealth == "over-voltage" || batteryHealth == "unspecified-failure") {
            findings.put(finding(
                "android-battery-health", "Android reports an abnormal battery-health state", "medium",
                "The system battery broadcast reports: " + batteryHealth + ".",
                "BatteryManager.EXTRA_HEALTH=" + batteryHealth + ".",
                "Review the device manufacturer's battery diagnostics or service guidance.",
                "medium"
            ))
        }

        var thermalValue = -1
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            thermalValue = try {
                (getSystemService(Context.POWER_SERVICE) as PowerManager).currentThermalStatus
            } catch (_: Exception) {
                -1
            }
        }
        val thermalLabel = when (thermalValue) {
            0 -> "none"
            1 -> "light"
            2 -> "moderate"
            3 -> "severe"
            4 -> "critical"
            5 -> "emergency"
            6 -> "shutdown"
            else -> "not-available"
        }
        checks.put(check("Thermal status", if (thermalValue in 0..2) "passed" else if (thermalValue >= 3) "warning" else "not-assessed",
            "Current Android thermal status: " + thermalLabel + ". This is a momentary reading."))
        if (thermalValue >= 3) {
            findings.put(finding(
                "android-thermal-status", "Device is reporting elevated thermal status", if (thermalValue >= 4) "high" else "medium",
                "Android reports a severe or higher thermal status during the assessment. This is a temporary device-health warning, not a security vulnerability.",
                "PowerManager.currentThermalStatus=" + thermalLabel + ".",
                "Stop heavy workloads, let the device cool naturally, and repeat the check later.",
                "high"
            ))
        }

        device.put("manufacturer", Build.MANUFACTURER ?: "unknown")
        device.put("model", Build.MODEL ?: "unknown")
        device.put("androidRelease", Build.VERSION.RELEASE ?: "unknown")
        device.put("sdk", Build.VERSION.SDK_INT)
        device.put("securityPatch", patch.ifBlank { "not-reported" })
        device.put("totalRamMb", totalRamMb)
        device.put("availableRamMb", availableRamMb)
        device.put("freeStorageMb", freeStorageMb)
        device.put("batteryHealth", batteryHealth)
        device.put("thermalStatus", thermalLabel)

        limitations.put("No CVE database correlation is performed. Patch age alone does not confirm a CVE.")
        limitations.put("Installed applications are not enumerated or scanned.")
        limitations.put("Bootloader state, verified boot, root status and Play Protect status are not assessed.")
        limitations.put("No exploit attempts, network probing, background monitoring or data collection are performed.")

        return JSONObject()
            .put("schemaVersion", 1)
            .put("reportType", "phonewatch-assessment")
            .put("source", "android-agent")
            .put("generatedAt", java.time.Instant.now().toString())
            .put("device", device)
            .put("findings", findings)
            .put("checks", checks)
            .put("limitations", limitations)
    }

    private fun patchAgeDays(patch: String): Long? {
        return try {
            val parsed = SimpleDateFormat("yyyy-MM-dd", Locale.US).apply { isLenient = false }.parse(patch) ?: return null
            TimeUnit.MILLISECONDS.toDays(System.currentTimeMillis() - parsed.time).coerceAtLeast(0)
        } catch (_: Exception) {
            null
        }
    }

    private fun countSeverity(findings: JSONArray, severity: String): Int {
        var count = 0
        for (index in 0 until findings.length()) {
            if (findings.optJSONObject(index)?.optString("severity") == severity) count++
        }
        return count
    }

    private fun check(name: String, status: String, details: String): JSONObject {
        return JSONObject().put("name", name).put("status", status).put("details", details)
    }

    private fun finding(
        id: String,
        title: String,
        severity: String,
        description: String,
        evidence: String,
        recommendation: String,
        confidence: String
    ): JSONObject {
        return JSONObject()
            .put("id", id)
            .put("category", "Android device posture")
            .put("title", title)
            .put("severity", severity)
            .put("description", description)
            .put("evidence", evidence)
            .put("recommendation", recommendation)
            .put("confidence", confidence)
            .put("status", "observed")
    }

    private fun createReportDocument() {
        if (latestReport == null) {
            Toast.makeText(this, "Run an assessment first.", Toast.LENGTH_SHORT).show()
            return
        }
        val intent = Intent(Intent.ACTION_CREATE_DOCUMENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            type = "application/json"
            putExtra(Intent.EXTRA_TITLE, "phonewatch-android-report.json")
        }
        startActivityForResult(intent, REQUEST_CREATE_REPORT)
    }

    @Deprecated("Uses the system document picker for broad Android compatibility.")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode != REQUEST_CREATE_REPORT || resultCode != RESULT_OK) return
        val uri = data?.data ?: return
        try {
            val output = contentResolver.openOutputStream(uri) ?: throw IllegalStateException("Unable to open selected destination.")
            output.bufferedWriter(Charsets.UTF_8).use { writer ->
                writer.write(latestReport?.toString(2) ?: throw IllegalStateException("No report available."))
            }
            Toast.makeText(this, "JSON report saved.", Toast.LENGTH_LONG).show()
        } catch (error: Exception) {
            Toast.makeText(this, "Export failed: " + (error.message ?: "unknown error"), Toast.LENGTH_LONG).show()
        }
    }

    companion object {
        private const val REQUEST_CREATE_REPORT = 4102
    }
}
