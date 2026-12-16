import type { SoilData } from "../services/soilService";
import type { WeatherReport } from "../services/weatherService";
import { CROPS, type CropId, type Drainage } from "../types/farm";
import type { ManualSoilProfile } from "./soilIntelligenceLogic";

export type WaterAvailability = "low" | "medium" | "high";
export type SeasonName = "Kharif" | "Rabi" | "Zaid";

export type CropProfitInput = {
  areaAcres: number;
  budgetInr: number;
  season: SeasonName;
  waterAvailability: WaterAvailability;
  preferredCrops: CropId[];
  soil: SoilData | null;
  manualSoil: ManualSoilProfile | null;
  weather: WeatherReport | null;
  /** Optional custom selling price override (INR / quintal) keyed by crop. */
  priceOverrides?: Partial<Record<CropId, number>>;
  /** Optional custom cost per acre override (INR) keyed by crop. */
  costOverrides?: Partial<Record<CropId, number>>;
};

export type CropProfitEvaluation = {
  crop: CropId;
  cropName: string;
  suitabilityScore: number;
  riskLevel: "Low" | "Moderate" | "High";
  costPerAcre: number;
  totalCost: number;
  yieldRangeQtlPerAcre: [number, number];
  sellingPricePerQtl: number;
  priceSource: "mandi-or-farmer" | "reference-benchmark";
  grossRevenueRange: [number, number];
  profitRange: [number, number];
  waterNeedLevel: WaterAvailability;
  withinBudget: boolean;
  reasons: string[];
};

type CropAgronomyProfile = {
  seasons: SeasonName[];
  preferredDrainage: Drainage[];
  idealTempRange: [number, number];
  phRange: [number, number];
  waterNeed: WaterAvailability;
  benchmarkCostPerAcre: number;
  benchmarkYieldQtlPerAcre: [number, number];
  benchmarkPricePerQtl: number;
};

/**
 * Editable agronomic reference profiles for India (used strictly as starting
 * benchmark assumptions when the farmer has not entered local rates).
 */
export const CROP_PROFILES: Record<CropId, CropAgronomyProfile> = {
  wheat: {
    seasons: ["Rabi"],
    preferredDrainage: ["moderate", "free"],
    idealTempRange: [14, 28],
    phRange: [6.0, 7.8],
    waterNeed: "medium",
    benchmarkCostPerAcre: 16000,
    benchmarkYieldQtlPerAcre: [16, 22],
    benchmarkPricePerQtl: 2275,
  },
  rice: {
    seasons: ["Kharif"],
    preferredDrainage: ["poor", "moderate"],
    idealTempRange: [22, 35],
    phRange: [5.5, 7.2],
    waterNeed: "high",
    benchmarkCostPerAcre: 20000,
    benchmarkYieldQtlPerAcre: [18, 25],
    benchmarkPricePerQtl: 2300,
  },
  cotton: {
    seasons: ["Kharif"],
    preferredDrainage: ["moderate", "free"],
    idealTempRange: [22, 36],
    phRange: [6.0, 8.0],
    waterNeed: "medium",
    benchmarkCostPerAcre: 22000,
    benchmarkYieldQtlPerAcre: [7, 11],
    benchmarkPricePerQtl: 7000,
  },
  tomato: {
    seasons: ["Kharif", "Rabi", "Zaid"],
    preferredDrainage: ["moderate", "free"],
    idealTempRange: [18, 32],
    phRange: [5.8, 7.2],
    waterNeed: "high",
    benchmarkCostPerAcre: 42000,
    benchmarkYieldQtlPerAcre: [85, 130],
    benchmarkPricePerQtl: 1200,
  },
  soybean: {
    seasons: ["Kharif"],
    preferredDrainage: ["moderate", "free"],
    idealTempRange: [20, 33],
    phRange: [6.0, 7.5],
    waterNeed: "low",
    benchmarkCostPerAcre: 14500,
    benchmarkYieldQtlPerAcre: [7, 11],
    benchmarkPricePerQtl: 4800,
  },
  maize: {
    seasons: ["Kharif", "Rabi", "Zaid"],
    preferredDrainage: ["moderate", "free"],
    idealTempRange: [18, 34],
    phRange: [5.8, 7.5],
    waterNeed: "medium",
    benchmarkCostPerAcre: 15500,
    benchmarkYieldQtlPerAcre: [18, 26],
    benchmarkPricePerQtl: 2225,
  },
};

export function inferCurrentSeason(): SeasonName {
  const m = new Date().getMonth() + 1;
  if (m >= 6 && m <= 10) return "Kharif";
  if (m >= 11 || m <= 3) return "Rabi";
  return "Zaid";
}

export function evaluateCropProfitability(input: CropProfitInput): CropProfitEvaluation[] {
  const area = Math.max(0.25, input.areaAcres);
  const avgTemp = input.weather
    ? input.weather.days.reduce((a, d) => a + d.temperatureMax, 0) / Math.max(1, input.weather.days.length)
    : null;
  const drainage = input.soil?.available ? input.soil.drainage : null;
  const ph = input.manualSoil?.ph ?? null;

  const list: CropProfitEvaluation[] = CROPS.map((cropDef) => {
    const prof = CROP_PROFILES[cropDef.id];
    let score = 55;
    let riskPts = 0;
    const reasons: string[] = [];

    if (prof.seasons.includes(input.season)) {
      score += 18;
      reasons.push(`Suited for ${input.season} season.`);
    } else {
      score -= 18;
      riskPts += 2;
      reasons.push(`Off-season for ${input.season}; yield may drop.`);
    }

    if (drainage) {
      if (prof.preferredDrainage.includes(drainage)) {
        score += 10;
        reasons.push(`Matches ${drainage} soil drainage.`);
      } else {
        score -= 10;
        riskPts += 1;
        reasons.push(`${drainage} drainage may stress roots.`);
      }
    }

    if (avgTemp != null) {
      if (avgTemp >= prof.idealTempRange[0] && avgTemp <= prof.idealTempRange[1]) {
        score += 10;
        reasons.push(`7-day forecast (${Math.round(avgTemp)}°C) fits crop range.`);
      } else {
        score -= 12;
        riskPts += 1;
        reasons.push(`Forecast temp (${Math.round(avgTemp)}°C) sits outside ideal ${prof.idealTempRange[0]}–${prof.idealTempRange[1]}°C.`);
      }
    }

    if (ph != null) {
      if (ph >= prof.phRange[0] && ph <= prof.phRange[1]) {
        score += 8;
        reasons.push(`Soil pH ${ph.toFixed(1)} is within ideal band.`);
      } else {
        score -= 8;
        riskPts += 1;
        reasons.push(`Soil pH ${ph.toFixed(1)} is outside ${prof.phRange[0]}–${prof.phRange[1]}.`);
      }
    }

    // Water availability check
    if (input.waterAvailability === "low" && prof.waterNeed === "high") {
      score -= 22;
      riskPts += 2;
      reasons.push("High water need conflicts with low water availability.");
    } else if (input.waterAvailability === "low" && prof.waterNeed === "low") {
      score += 10;
      reasons.push("Low water need fits limited irrigation.");
    } else if (input.waterAvailability === "high" && prof.waterNeed === "high") {
      score += 8;
    }

    if (input.preferredCrops.includes(cropDef.id)) {
      score += 5;
    }

    const costPerAcre = input.costOverrides?.[cropDef.id] ?? prof.benchmarkCostPerAcre;
    const totalCost = Math.round(costPerAcre * area);
    const withinBudget = input.budgetInr <= 0 || totalCost <= input.budgetInr;
    if (!withinBudget) {
      riskPts += 1;
      reasons.push(`Estimated cost ₹${totalCost.toLocaleString()} exceeds budget.`);
    }

    const overridePrice = input.priceOverrides?.[cropDef.id];
    const sellingPricePerQtl = overridePrice ?? prof.benchmarkPricePerQtl;
    const priceSource = overridePrice ? "mandi-or-farmer" : "reference-benchmark";

    const [yMin, yMax] = prof.benchmarkYieldQtlPerAcre;
    const revMin = Math.round(yMin * area * sellingPricePerQtl);
    const revMax = Math.round(yMax * area * sellingPricePerQtl);
    const profMin = revMin - totalCost;
    const profMax = revMax - totalCost;

    const suitabilityScore = Math.max(10, Math.min(98, Math.round(score)));
    const riskLevel: CropProfitEvaluation["riskLevel"] =
      riskPts >= 3 ? "High" : riskPts >= 1 ? "Moderate" : "Low";

    return {
      crop: cropDef.id,
      cropName: cropDef.name,
      suitabilityScore,
      riskLevel,
      costPerAcre,
      totalCost,
      yieldRangeQtlPerAcre: [yMin, yMax],
      sellingPricePerQtl,
      priceSource,
      grossRevenueRange: [revMin, revMax],
      profitRange: [profMin, profMax],
      waterNeedLevel: prof.waterNeed,
      withinBudget,
      reasons,
    };
  });

  return list.sort((a, b) => b.suitabilityScore - a.suitabilityScore);
}
