import type { MoistureReading } from "../services/sensorService";
import type { SoilData } from "../services/soilService";
import type { DayForecast, WeatherReport } from "../services/weatherService";
import type { CropId, CropStage } from "../types/farm";
import { clamp } from "../utils/number";
import { buildFarmPlan, type FarmPlan } from "./plannerLogic";
import { computeWaterOptimization, type WaterOptimizationResult } from "./waterLogic";

export type WhatIfParams = {
  tempDeltaC: number;
  rainDelayDays: number;
  moistureDeltaPct: number;
};

export type SimulationComparison = {
  baselinePlan: FarmPlan;
  simulatedPlan: FarmPlan;
  baselineWater: WaterOptimizationResult;
  simulatedWater: WaterOptimizationResult;
  baselinePumpDays: number;
  simulatedPumpDays: number;
  baselineSprayDays: number;
  simulatedSprayDays: number;
  baselineDay7Moisture: number | null;
  simulatedDay7Moisture: number | null;
};

/**
 * Pure What-If scenario simulator. Never mutates saved weather, sensor, or farm state.
 */
export function simulateScenario(input: {
  weather: WeatherReport;
  soil: SoilData;
  moisture: MoistureReading;
  crop: CropId;
  stage: CropStage;
  areaAcres: number;
  pumpFlowLpm: number;
  params: WhatIfParams;
}): SimulationComparison {
  const { tempDeltaC, rainDelayDays, moistureDeltaPct } = input.params;
  const days = input.weather.days;

  const shiftedDays: DayForecast[] = days.map((day, idx) => {
    const sourceIdx = idx - rainDelayDays;
    const rainSource = sourceIdx >= 0 && sourceIdx < days.length ? days[sourceIdx] : null;
    return {
      ...day,
      temperatureMax: Math.round(day.temperatureMax + tempDeltaC),
      temperatureMin: Math.round(day.temperatureMin + tempDeltaC),
      rainProbability: rainDelayDays > 0 ? (rainSource ? rainSource.rainProbability : 10) : day.rainProbability,
      rainfallMm: rainDelayDays > 0 ? (rainSource ? rainSource.rainfallMm : 0) : day.rainfallMm,
    };
  });

  const simWeather: WeatherReport = {
    ...input.weather,
    current: {
      ...input.weather.current,
      temperature: Math.round(input.weather.current.temperature + tempDeltaC),
    },
    days: shiftedDays,
  };

  const simMoistureValue =
    input.moisture.moisture != null
      ? clamp(Math.round(input.moisture.moisture + moistureDeltaPct), 5, 95)
      : null;

  const simMoisture: MoistureReading = {
    ...input.moisture,
    moisture: simMoistureValue,
    source: simMoistureValue != null ? "demo" : "unavailable",
    label: "Simulation",
  };

  const baselinePlan = buildFarmPlan({
    weather: input.weather,
    soil: input.soil,
    moisture: input.moisture,
    crop: input.crop,
    stage: input.stage,
  });

  const simulatedPlan = buildFarmPlan({
    weather: simWeather,
    soil: input.soil,
    moisture: simMoisture,
    crop: input.crop,
    stage: input.stage,
  });

  const baselineWater = computeWaterOptimization({
    crop: input.crop,
    stage: input.stage,
    today: input.weather.days[0],
    moisture: input.moisture,
    motor: null,
    areaAcres: input.areaAcres,
    pumpFlowLpm: input.pumpFlowLpm,
  });

  const simulatedWater = computeWaterOptimization({
    crop: input.crop,
    stage: input.stage,
    today: simWeather.days[0],
    moisture: simMoisture,
    motor: null,
    areaAcres: input.areaAcres,
    pumpFlowLpm: input.pumpFlowLpm,
  });

  const countPump = (p: FarmPlan) =>
    p.days.filter((d) => d.irrigation.decided && d.irrigation.motor === "ON").length;
  const countSpray = (p: FarmPlan) =>
    p.days.filter((d) => d.spray.advice === "SUITABLE").length;

  return {
    baselinePlan,
    simulatedPlan,
    baselineWater,
    simulatedWater,
    baselinePumpDays: countPump(baselinePlan),
    simulatedPumpDays: countPump(simulatedPlan),
    baselineSprayDays: countSpray(baselinePlan),
    simulatedSprayDays: countSpray(simulatedPlan),
    baselineDay7Moisture: baselinePlan.days[baselinePlan.days.length - 1]?.moistureUsed ?? null,
    simulatedDay7Moisture: simulatedPlan.days[simulatedPlan.days.length - 1]?.moistureUsed ?? null,
  };
}
