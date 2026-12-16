import type { CropId, CropStage } from "../types/farm";
import type { MoistureReading, MotorReport } from "../services/sensorService";
import type { DayForecast } from "../services/weatherService";
import { cropThresholds } from "./thresholds";

/** 1 mm of water over 1 acre = 4,046.86 liters. */
export const LITERS_PER_MM_PER_ACRE = 4047;

const STAGE_KC: Record<CropStage, number> = {
  germination: 0.45,
  vegetative: 0.78,
  flowering: 1.05,
  fruiting: 0.98,
  maturity: 0.52,
};

const CROP_WATER_FACTOR: Record<CropId, number> = {
  wheat: 0.95,
  rice: 1.25,
  cotton: 1.0,
  tomato: 1.05,
  soybean: 0.92,
  maize: 1.0,
};

export type WaterStatus = "optimal" | "under" | "over" | "awaiting_pump";

export type WaterOptimizationResult = {
  recommendedMm: number;
  recommendedLiters: number;
  appliedLiters: number | null;
  ratioPct: number | null;
  status: WaterStatus;
  hasPumpData: boolean;
  et0Mm: number;
  effectiveRainMm: number;
  reason: string;
};

/**
 * Deterministic daily crop water requirement and actual-vs-recommended comparison.
 * Applied liters use pump ON duration * assumed/farmer-entered flow rate.
 */
export function computeWaterOptimization(input: {
  crop: CropId;
  stage: CropStage;
  today: DayForecast;
  moisture: MoistureReading;
  motor: MotorReport | null;
  areaAcres: number;
  pumpFlowLpm: number;
}): WaterOptimizationResult {
  const area = Math.max(0.25, input.areaAcres);
  const flowLpm = Math.max(10, input.pumpFlowLpm);

  // Reference evapotranspiration proxy from temperature & humidity (mm/day)
  const tempFactor = Math.max(1.8, (input.today.temperatureMax - 8) * 0.22);
  const humidityAdj = input.today.humidityMean >= 75 ? 0.8 : input.today.humidityMean <= 35 ? 1.15 : 1.0;
  const et0Mm = Number((tempFactor * humidityAdj).toFixed(1));

  const kc = STAGE_KC[input.stage] * CROP_WATER_FACTOR[input.crop];
  const grossCropNeedMm = et0Mm * kc;
  const effectiveRainMm = Number((input.today.rainfallMm * 0.75).toFixed(1));

  const { low, high } = cropThresholds(input.crop, input.stage);
  const currentMoisture = input.moisture.moisture;

  // Net irrigation depth (mm) adjusted by soil moisture vs crop thresholds
  let deficitMultiplier = 1.0;
  if (currentMoisture != null) {
    if (currentMoisture >= high) {
      deficitMultiplier = 0;
    } else if (currentMoisture >= low + 6) {
      deficitMultiplier = 0.25;
    } else if (currentMoisture < low) {
      deficitMultiplier = 1.25;
    }
  }

  const rawNeedMm = Math.max(0, (grossCropNeedMm - effectiveRainMm) * deficitMultiplier);
  const recommendedMm = Number(rawNeedMm.toFixed(1));
  const recommendedLiters = Math.round(recommendedMm * LITERS_PER_MM_PER_ACRE * area);

  const onSeconds = input.motor?.statistics?.totalOnSeconds ?? null;
  const hasPumpData = input.motor != null && onSeconds != null && input.motor.status === "live";
  const appliedLiters =
    onSeconds != null && (hasPumpData || onSeconds > 0)
      ? Math.round((onSeconds / 60) * flowLpm)
      : null;

  if (appliedLiters == null) {
    return {
      recommendedMm,
      recommendedLiters,
      appliedLiters: null,
      ratioPct: null,
      status: "awaiting_pump",
      hasPumpData: false,
      et0Mm,
      effectiveRainMm,
      reason:
        recommendedLiters === 0
          ? "No irrigation needed today based on moisture and forecast rain."
          : `Target ~${recommendedLiters.toLocaleString()} L (${recommendedMm} mm) for ${area} ac. Connect ESP32 to compare actual pump flow.`,
    };
  }

  if (recommendedLiters === 0) {
    const over = appliedLiters > 500;
    return {
      recommendedMm,
      recommendedLiters,
      appliedLiters,
      ratioPct: over ? 100 : 0,
      status: over ? "over" : "optimal",
      hasPumpData: true,
      et0Mm,
      effectiveRainMm,
      reason: over
        ? `Applied ${appliedLiters.toLocaleString()} L while moisture/rain already cover today's need.`
        : "Zero irrigation needed today and pump stayed minimal.",
    };
  }

  const ratioPct = Math.round((appliedLiters / recommendedLiters) * 100);
  let status: WaterStatus = "optimal";
  let reason = `Applied water (${ratioPct}% of ${recommendedLiters.toLocaleString()} L target) is on track.`;

  if (ratioPct < 70) {
    status = "under";
    reason = `Applied ${appliedLiters.toLocaleString()} L (${ratioPct}% of target). Remaining need: ${(recommendedLiters - appliedLiters).toLocaleString()} L.`;
  } else if (ratioPct > 125) {
    status = "over";
    reason = `Applied ${appliedLiters.toLocaleString()} L (${ratioPct}% of target) — exceeds estimated crop need.`;
  }

  return {
    recommendedMm,
    recommendedLiters,
    appliedLiters,
    ratioPct,
    status,
    hasPumpData: true,
    et0Mm,
    effectiveRainMm,
    reason,
  };
}
