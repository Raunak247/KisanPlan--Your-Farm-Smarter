import type { MoistureReading } from "../services/sensorService";
import type { SoilData } from "../services/soilService";
import type { WeatherReport } from "../services/weatherService";
import type { CropId, CropStage } from "../types/farm";
import { readStored, writeStored } from "../utils/storage";
import { cropThresholds, LIMITS } from "./thresholds";

const RISK_HISTORY_KEY = "kisanplan:risk_history";

export type RiskSeverity = "LOW" | "MODERATE" | "HIGH" | "CRITICAL";

export type RiskCategory =
  | "Heavy Rainfall"
  | "Heat Stress"
  | "Drought / Dry Spell"
  | "Waterlogging"
  | "Irrigation Shortage"
  | "Disease-Favorable Weather"
  | "Unsuitable Spraying";

export type CropRiskItem = {
  id: string;
  category: RiskCategory;
  severity: RiskSeverity;
  dayLabel: string;
  reason: string;
  expectedImpact: string;
  preventiveAction: string;
  weatherInfo: string;
  updatedAt: string;
};

export type RiskHistoryEntry = {
  id: string;
  timestamp: string;
  crop: CropId;
  topSeverity: RiskSeverity;
  summary: string;
};

export function evaluateCropRisks(input: {
  weather: WeatherReport;
  soil: SoilData | null;
  moisture: MoistureReading;
  crop: CropId;
  stage: CropStage;
}): CropRiskItem[] {
  const risks: CropRiskItem[] = [];
  const days = input.weather.days;
  const today = days[0];
  const updatedAt = input.weather.fetchedAt || new Date().toISOString();
  const { low } = cropThresholds(input.crop, input.stage);
  const drainage = input.soil?.available ? input.soil.drainage : "moderate";

  // 1. Heavy rainfall & Waterlogging
  for (const day of days.slice(0, 5)) {
    if (day.rainfallMm >= 20 || (day.rainfallMm >= 12 && drainage === "poor")) {
      risks.push({
        id: `heavy-rain-${day.date}`,
        category: drainage === "poor" ? "Waterlogging" : "Heavy Rainfall",
        severity: day.rainfallMm >= 35 ? "CRITICAL" : "HIGH",
        dayLabel: day.weekday,
        reason: `Forecast rainfall is ${day.rainfallMm} mm (${Math.round(day.rainProbability)}% chance) on ${drainage}-draining soil.`,
        expectedImpact: "Root oxygen stress, nutrient leaching, and possible lodging.",
        preventiveAction: "Clear field drainage channels before rain and keep irrigation pump OFF.",
        weatherInfo: `${day.rainfallMm} mm rain · ${Math.round(day.rainProbability)}% prob`,
        updatedAt,
      });
      break;
    }
  }

  // 2. Heat stress
  const hotDay = days.slice(0, 5).find((d) => d.temperatureMax >= 38);
  if (hotDay) {
    risks.push({
      id: `heat-${hotDay.date}`,
      category: "Heat Stress",
      severity: hotDay.temperatureMax >= 41 ? "CRITICAL" : "HIGH",
      dayLabel: hotDay.weekday,
      reason: `Forecast peak temperature reaches ${Math.round(hotDay.temperatureMax)}°C with ${Math.round(hotDay.humidityMean)}% humidity.`,
      expectedImpact:
        input.stage === "flowering" || input.stage === "fruiting"
          ? "Pollen/flower drop risk and rapid moisture loss."
          : "Accelerated evapotranspiration and wilting.",
      preventiveAction: "Irrigate during early morning/evening cool hours; avoid midday spraying.",
      weatherInfo: `Max ${Math.round(hotDay.temperatureMax)}°C · Humidity ${Math.round(hotDay.humidityMean)}%`,
      updatedAt,
    });
  }

  // 3. Drought / dry spell & Irrigation shortage
  const dryStreak = days.filter((d) => d.rainfallMm < 1 && d.rainProbability < 30).length;
  if (input.moisture.moisture != null && input.moisture.moisture < low && dryStreak >= 5) {
    risks.push({
      id: "drought-shortage",
      category: "Irrigation Shortage",
      severity: input.moisture.moisture < low - 8 ? "CRITICAL" : "HIGH",
      dayLabel: "Next 7 days",
      reason: `Soil moisture (${input.moisture.moisture}%) is below the ${low}% ${input.stage} threshold with ${dryStreak} dry days forecast.`,
      expectedImpact: "Moisture deficit can stunt growth or reduce grain/fruit fill.",
      preventiveAction: "Prioritize scheduled light irrigation and check soil moisture daily.",
      weatherInfo: `${dryStreak}/7 dry days · Soil ${input.moisture.moisture}%`,
      updatedAt,
    });
  } else if (dryStreak === days.length && today && today.temperatureMax >= 34) {
    risks.push({
      id: "dry-spell",
      category: "Drought / Dry Spell",
      severity: "MODERATE",
      dayLabel: "7-day window",
      reason: "Zero meaningful rainfall forecast across the full 7-day window.",
      expectedImpact: "Gradual topsoil drying and higher irrigation frequency needed.",
      preventiveAction: "Conserve moisture with mulching where practical and monitor root-zone moisture.",
      weatherInfo: `0 rain days · Max ${Math.round(today.temperatureMax)}°C`,
      updatedAt,
    });
  }

  // 4. Disease-favorable weather (never claims confirmed disease!)
  const humidWarm = days
    .slice(0, 4)
    .find((d) => d.humidityMean >= 80 && d.temperatureMax >= 20 && d.temperatureMax <= 33 && d.rainfallMm >= 2);
  if (humidWarm) {
    risks.push({
      id: `disease-weather-${humidWarm.date}`,
      category: "Disease-Favorable Weather",
      severity: "MODERATE",
      dayLabel: humidWarm.weekday,
      reason: `High humidity (${Math.round(humidWarm.humidityMean)}%), warm temperature (${Math.round(humidWarm.temperatureMax)}°C), and moisture favor fungal/foliar spread.`,
      expectedImpact: "Elevated leaf-disease pressure (weather risk only — does NOT confirm disease).",
      preventiveAction: "Scout leaves closely and run a leaf scan in KisanPlan if spots appear.",
      weatherInfo: `${Math.round(humidWarm.humidityMean)}% RH · ${Math.round(humidWarm.temperatureMax)}°C · ${humidWarm.rainfallMm} mm`,
      updatedAt,
    });
  }

  // 5. Unsuitable spray weather
  if (
    today &&
    (today.windSpeed >= LIMITS.WIND_THRESHOLD_KMH ||
      today.rainProbability >= LIMITS.SPRAY_RAIN_PROBABILITY ||
      today.rainfallMm >= LIMITS.SPRAY_RAIN_MM)
  ) {
    risks.push({
      id: `spray-${today.date}`,
      category: "Unsuitable Spraying",
      severity: today.windSpeed >= 24 || today.rainfallMm >= 5 ? "HIGH" : "MODERATE",
      dayLabel: "Today",
      reason:
        today.windSpeed >= LIMITS.WIND_THRESHOLD_KMH
          ? `Wind speed (${Math.round(today.windSpeed)} km/h) exceeds safe ${LIMITS.WIND_THRESHOLD_KMH} km/h limit.`
          : `Rain (${today.rainfallMm} mm, ${Math.round(today.rainProbability)}% chance) may wash off spray.`,
      expectedImpact: "Chemical drift or reduced spray effectiveness and wasted cost.",
      preventiveAction: "Postpone spraying until wind drops below 18 km/h and rain clears.",
      weatherInfo: `Wind ${Math.round(today.windSpeed)} km/h · Rain ${Math.round(today.rainProbability)}%`,
      updatedAt,
    });
  }

  if (risks.length === 0 && today) {
    risks.push({
      id: "risk-low",
      category: "Irrigation Shortage",
      severity: "LOW",
      dayLabel: "Today",
      reason: "Weather and moisture parameters show no major acute crop stress today.",
      expectedImpact: "Normal field conditions expected.",
      preventiveAction: "Continue routine field scouting and moisture monitoring.",
      weatherInfo: `Max ${Math.round(today.temperatureMax)}°C · Wind ${Math.round(today.windSpeed)} km/h`,
      updatedAt,
    });
  }

  return risks;
}

export async function readRiskHistory(): Promise<RiskHistoryEntry[]> {
  return (await readStored<RiskHistoryEntry[]>(RISK_HISTORY_KEY)) ?? [];
}

export async function appendRiskHistory(entry: RiskHistoryEntry): Promise<RiskHistoryEntry[]> {
  const existing = await readRiskHistory();
  const deduped = existing.filter(
    (item) => !(item.summary === entry.summary && item.timestamp.slice(0, 10) === entry.timestamp.slice(0, 10)),
  );
  const next = [entry, ...deduped].slice(0, 20);
  await writeStored(RISK_HISTORY_KEY, next);
  return next;
}
