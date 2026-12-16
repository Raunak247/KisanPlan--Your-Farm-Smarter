import { readStored, writeStored } from "../utils/storage";
import type { AnomalyReport } from "./anomalyLogic";
import type { FarmPlan } from "./plannerLogic";
import { cropThresholds, LIMITS } from "./thresholds";
import type { CropId, CropStage } from "../types/farm";
import { LITERS_PER_MM_PER_ACRE, type WaterOptimizationResult } from "./waterLogic";

const SUSTAINABILITY_HISTORY_KEY = "kisanplan:sustainability_history";

export type SustainabilitySnapshot = {
  date: string;
  score: number;
};

export type SustainabilityResult = {
  score: number;
  grade: "Strong" | "Fair" | "Needs Attention";
  deltaFromLast: number | null;
  rainSkippedDays: number;
  safeSprayDays: number;
  estimatedSavedLiters: number;
  baselineLabel: string;
  breakdown: { label: string; points: number; maxPoints: number }[];
};

export function computeSustainabilityScore(input: {
  plan: FarmPlan;
  crop: CropId;
  stage: CropStage;
  water: WaterOptimizationResult;
  anomaly: AnomalyReport;
  areaAcres: number;
  previousScore: number | null;
}): SustainabilityResult {
  const days = input.plan.days;
  const { high } = cropThresholds(input.crop, input.stage);

  // 1. Rain-smart irrigation efficiency (up to 40 pts)
  const rainSkippedDays = days.filter((d) => {
    const rainLikely =
      d.rainProbability >= LIMITS.RAIN_PROBABILITY_THRESHOLD ||
      d.rainfallMm >= LIMITS.SIGNIFICANT_RAIN_MM;
    return d.irrigation.decided && d.irrigation.motor === "OFF" && rainLikely;
  }).length;
  const overMoistureDays = days.filter(
    (d) => d.moistureUsed != null && d.moistureUsed > high + 5 && d.irrigation.motor === "ON",
  ).length;
  const rainEfficiencyPts = Math.min(40, 22 + rainSkippedDays * 6 - overMoistureDays * 10);

  // 2. Water-optimization alignment (up to 35 pts)
  let waterBalancePts = 24;
  if (input.water.status === "optimal") {
    waterBalancePts = 35;
  } else if (input.water.status === "under") {
    waterBalancePts = 22;
  } else if (input.water.status === "over") {
    waterBalancePts = 14;
  }
  if (input.anomaly.status === "critical") {
    waterBalancePts = Math.max(8, waterBalancePts - 10);
  }

  // 3. Spray safety compliance across the week (up to 25 pts)
  const safeSprayDays = days.filter((d) => d.spray.advice === "SUITABLE").length;
  const avoidedBadSprayDays = days.length - safeSprayDays;
  const spraySafetyPts = Math.min(25, 16 + avoidedBadSprayDays * 2 + (safeSprayDays > 0 ? 3 : 0));

  const score = Math.max(0, Math.min(100, rainEfficiencyPts + waterBalancePts + spraySafetyPts));
  const grade: SustainabilityResult["grade"] =
    score >= 78 ? "Strong" : score >= 55 ? "Fair" : "Needs Attention";

  // Estimated savings vs a fixed 3-day irrigation schedule (~20 mm per fixed turn)
  const fixedScheduleTurns = 2; // 2 fixed turns in a 7-day window
  const plannedTurns = days.filter((d) => d.irrigation.decided && d.irrigation.motor === "ON").length;
  const avoidedTurns = Math.max(0, fixedScheduleTurns - plannedTurns) + (rainSkippedDays > 0 ? 0.5 : 0);
  const estimatedSavedLiters = Math.round(avoidedTurns * 15 * LITERS_PER_MM_PER_ACRE * Math.max(0.25, input.areaAcres));

  const deltaFromLast =
    input.previousScore != null ? score - input.previousScore : null;

  return {
    score,
    grade,
    deltaFromLast,
    rainSkippedDays,
    safeSprayDays,
    estimatedSavedLiters,
    baselineLabel: "Estimated vs. fixed 3-day schedule",
    breakdown: [
      { label: "Rain-aware irrigation", points: Math.max(0, rainEfficiencyPts), maxPoints: 40 },
      { label: "Water & anomaly health", points: waterBalancePts, maxPoints: 35 },
      { label: "Spray drift & rain safety", points: spraySafetyPts, maxPoints: 25 },
    ],
  };
}

export async function recordSustainabilitySnapshot(score: number): Promise<SustainabilitySnapshot[]> {
  const today = new Date().toISOString().slice(0, 10);
  const existing = (await readStored<SustainabilitySnapshot[]>(SUSTAINABILITY_HISTORY_KEY)) ?? [];
  const filtered = existing.filter((item) => item.date !== today);
  const next = [...filtered, { date: today, score }].slice(-7);
  await writeStored(SUSTAINABILITY_HISTORY_KEY, next);
  return next;
}

export async function readSustainabilityHistory(): Promise<SustainabilitySnapshot[]> {
  return (await readStored<SustainabilitySnapshot[]>(SUSTAINABILITY_HISTORY_KEY)) ?? [];
}
