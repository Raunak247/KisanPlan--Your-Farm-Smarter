import type { MoistureReading, MotorReport, MotorSample } from "../services/sensorService";
import type { FarmAlert } from "./plannerLogic";

export type AnomalySeverity = "learning" | "normal" | "warning" | "critical";

export type AnomalyFinding = {
  id: string;
  severity: "warning" | "critical";
  title: string;
  detail: string;
};

export type AnomalyReport = {
  status: AnomalySeverity;
  sampleCount: number;
  baselineMean: number | null;
  baselineRange: number | null;
  findings: AnomalyFinding[];
  summary: string;
};

/**
 * Self-learning baseline & anomaly detector over recent ESP32 sensor + pump samples.
 * Never fabricates readings when history is missing.
 */
export function analyzeSensorAnomalies(
  moisture: MoistureReading,
  motor: MotorReport | null,
  rainExpectedToday = false,
): AnomalyReport {
  const history: MotorSample[] = motor?.history ?? [];
  const sampleCount = history.length;
  const findings: AnomalyFinding[] = [];

  if (moisture.moisture != null && (moisture.moisture < 0 || moisture.moisture > 100)) {
    findings.push({
      id: "out-of-range",
      severity: "critical",
      title: "Out-of-range sensor reading",
      detail: `Reported ${moisture.moisture}%, outside valid 0–100% range.`,
    });
  }

  if (moisture.source === "unavailable" && sampleCount === 0) {
    return {
      status: findings.length > 0 ? "critical" : "learning",
      sampleCount,
      baselineMean: null,
      baselineRange: null,
      findings,
      summary: "Sensor offline. Connect ESP32 to learn normal field moisture patterns.",
    };
  }

  if (sampleCount < 4) {
    return {
      status: findings.length > 0 ? "critical" : "learning",
      sampleCount,
      baselineMean: moisture.moisture,
      baselineRange: null,
      findings,
      summary: `Learning baseline (${sampleCount}/4 readings collected).`,
    };
  }

  const values = history.map((s) => s.moisture);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const baselineMean = Math.round(values.reduce((acc, v) => acc + v, 0) / values.length);
  const baselineRange = maxVal - minVal;

  // Compute typical consecutive jump magnitude
  const deltas: number[] = [];
  for (let i = 1; i < history.length; i += 1) {
    deltas.push(history[i].moisture - history[i - 1].moisture);
  }
  const avgAbsDelta =
    deltas.length > 0
      ? deltas.reduce((acc, d) => acc + Math.abs(d), 0) / deltas.length
      : 0;
  const spikeThreshold = Math.max(18, Math.round(avgAbsDelta * 3.5));

  // 1. Sudden unmotivated jump compared to learned step variation
  const lastDelta = deltas[deltas.length - 1] ?? 0;
  const latestSample = history[history.length - 1];
  if (Math.abs(lastDelta) >= spikeThreshold && !(lastDelta > 0 && (latestSample.motor === "ON" || rainExpectedToday))) {
    findings.push({
      id: "sudden-jump",
      severity: "warning",
      title: "Unusual moisture spike/drop",
      detail: `Moisture shifted by ${lastDelta > 0 ? "+" : ""}${lastDelta}% vs learned step (~${avgAbsDelta.toFixed(1)}%). Check probe contact.`,
    });
  }

  // 2. Flat-lining while pump is active or over 8+ consecutive points
  const tail = history.slice(-8);
  const tailFlat = tail.length >= 6 && Math.max(...tail.map((s) => s.moisture)) === Math.min(...tail.map((s) => s.moisture));
  const tailHasPumpOn = tail.some((s) => s.motor === "ON");
  if (tailFlat && tailHasPumpOn) {
    findings.push({
      id: "flat-line-pump",
      severity: "critical",
      title: "Sensor flat-lined during irrigation",
      detail: `Reading stayed fixed at ${tail[0].moisture}% across ${tail.length} samples while pump ran.`,
    });
  }

  // 3. Possible leakage or dry-run irrigation failure: pump ON >= 3 samples with zero moisture gain
  const recentOn = history.slice(-6).filter((s) => s.motor === "ON");
  if (recentOn.length >= 3) {
    const netGain = recentOn[recentOn.length - 1].moisture - recentOn[0].moisture;
    if (netGain <= 0) {
      findings.push({
        id: "irrigation-failure",
        severity: "critical",
        title: "Possible leakage or pump dry-run",
        detail: `Pump stayed ON for ${recentOn.length} samples without raising moisture (${recentOn[0].moisture}% → ${recentOn[recentOn.length - 1].moisture}%).`,
      });
    }
  }

  // 4. Rapid post-irrigation drainage / leak (> 12% drop while pump is OFF and no extreme heat)
  if (lastDelta <= -12 && latestSample.motor === "OFF") {
    findings.push({
      id: "rapid-drop",
      severity: "warning",
      title: "Rapid moisture loss detected",
      detail: `Soil moisture dropped ${Math.abs(lastDelta)}% quickly while pump was OFF.`,
    });
  }

  const hasCritical = findings.some((f) => f.severity === "critical");
  const status: AnomalySeverity = hasCritical
    ? "critical"
    : findings.length > 0
      ? "warning"
      : "normal";

  const summary =
    findings.length === 0
      ? `Normal pattern learned across ${sampleCount} readings (avg ${baselineMean}%, spread ${baselineRange}%).`
      : findings[0].detail;

  return {
    status,
    sampleCount,
    baselineMean,
    baselineRange,
    findings,
    summary,
  };
}

export function anomalyToFarmAlert(report: AnomalyReport): FarmAlert | null {
  if (report.findings.length === 0) {
    return null;
  }
  const top = report.findings[0];
  return {
    id: `anomaly-${top.id}`,
    tone: top.severity === "critical" ? "danger" : "warning",
    title: top.title,
    message: top.detail,
  };
}
