import type { FertilizerFeatures } from "../services/fertilizerService";
import type { SoilData } from "../services/soilService";
import type { CropId } from "../types/farm";
import { readStored, writeStored } from "../utils/storage";

const SOIL_PROFILE_KEY = "kisanplan:soil_profile";

export type SoilInputSource = "farmer-entered" | "lab";

export type ManualSoilProfile = {
  nitrogen: number | null;
  phosphorus: number | null;
  potassium: number | null;
  ph: number | null;
  organicCarbon: number | null;
  ec: number | null;
  source: SoilInputSource;
  updatedAt: string | null;
};

export const EMPTY_MANUAL_SOIL: ManualSoilProfile = {
  nitrogen: null,
  phosphorus: null,
  potassium: null,
  ph: null,
  organicCarbon: null,
  ec: null,
  source: "farmer-entered",
  updatedAt: null,
};

export const MODEL_DEFAULT_SOIL = {
  nitrogen: 80,
  phosphorus: 40,
  potassium: 60,
  ph: 6.5,
  organicCarbon: 0.8,
  ec: 1.2,
} as const;

export type ParameterSourceTag = "Lab report" | "Farmer-entered" | "SoilGrids API" | "Weather API" | "Model default";

export type NutrientAssessment = {
  key: "N" | "P" | "K" | "pH";
  label: string;
  valueText: string;
  status: "Low" | "Optimal" | "High" | "Default";
  source: ParameterSourceTag;
  insight: string;
};

export function validateSoilInputs(draft: {
  nitrogen: string;
  phosphorus: string;
  potassium: string;
  ph: string;
  organicCarbon: string;
  ec: string;
}): { valid: boolean; error: string | null; parsed: Omit<ManualSoilProfile, "source" | "updatedAt"> } {
  const parseOpt = (raw: string, label: string, min: number, max: number): number | null | "ERR" => {
    const t = raw.trim();
    if (!t) return null;
    const n = Number(t);
    if (!Number.isFinite(n) || n < min || n > max) {
      return "ERR";
    }
    return Number(n.toFixed(2));
  };

  const nitrogen = parseOpt(draft.nitrogen, "Nitrogen", 0, 500);
  if (nitrogen === "ERR") return { valid: false, error: "Nitrogen must be between 0 and 500 kg/ha.", parsed: EMPTY_MANUAL_SOIL };

  const phosphorus = parseOpt(draft.phosphorus, "Phosphorus", 0, 300);
  if (phosphorus === "ERR") return { valid: false, error: "Phosphorus must be between 0 and 300 kg/ha.", parsed: EMPTY_MANUAL_SOIL };

  const potassium = parseOpt(draft.potassium, "Potassium", 0, 600);
  if (potassium === "ERR") return { valid: false, error: "Potassium must be between 0 and 600 kg/ha.", parsed: EMPTY_MANUAL_SOIL };

  const ph = parseOpt(draft.ph, "pH", 3.0, 10.0);
  if (ph === "ERR") return { valid: false, error: "Soil pH must be between 3.0 and 10.0.", parsed: EMPTY_MANUAL_SOIL };

  const organicCarbon = parseOpt(draft.organicCarbon, "Organic Carbon", 0, 5.0);
  if (organicCarbon === "ERR") return { valid: false, error: "Organic carbon must be between 0 and 5.0%.", parsed: EMPTY_MANUAL_SOIL };

  const ec = parseOpt(draft.ec, "EC", 0, 10.0);
  if (ec === "ERR") return { valid: false, error: "EC must be between 0 and 10.0 dS/m.", parsed: EMPTY_MANUAL_SOIL };

  return {
    valid: true,
    error: null,
    parsed: { nitrogen, phosphorus, potassium, ph, organicCarbon, ec },
  };
}

export function mapSoilTypeForModel(soil: SoilData | null): string {
  if (!soil?.available) return "Loamy";
  const lower = soil.soilType.toLowerCase();
  if (lower.includes("clay")) return "Clay";
  if (lower.includes("sand")) return "Sandy";
  if (lower.includes("silt")) return "Silt";
  return "Loamy";
}

export function buildNutrientAssessments(manual: ManualSoilProfile): {
  items: NutrientAssessment[];
  hasMissingMeasured: boolean;
  needsLabTestReason: string;
} {
  const srcTag: ParameterSourceTag = manual.source === "lab" ? "Lab report" : "Farmer-entered";

  const makeItem = (
    key: "N" | "P" | "K" | "pH",
    label: string,
    val: number | null,
    defVal: number,
    unit: string,
    lowCut: number,
    highCut: number,
  ): NutrientAssessment => {
    if (val == null) {
      return {
        key,
        label,
        valueText: `${defVal}${unit ? ` ${unit}` : ""}`,
        status: "Default",
        source: "Model default",
        insight: `Not entered — using model default (${defVal}${unit ? ` ${unit}` : ""}). Enter Soil Health Card value for accurate advice.`,
      };
    }
    const status = val < lowCut ? "Low" : val > highCut ? "High" : "Optimal";
    const insight =
      status === "Low"
        ? `Below typical target (${lowCut}–${highCut}${unit ? ` ${unit}` : ""}).`
        : status === "High"
          ? `Above ${highCut}${unit ? ` ${unit}` : ""}; avoid excess dose.`
          : `Within balanced range (${lowCut}–${highCut}${unit ? ` ${unit}` : ""}).`;
    return {
      key,
      label,
      valueText: `${val}${unit ? ` ${unit}` : ""}`,
      status,
      source: srcTag,
      insight,
    };
  };

  const items: NutrientAssessment[] = [
    makeItem("N", "Nitrogen (N)", manual.nitrogen, MODEL_DEFAULT_SOIL.nitrogen, "kg/ha", 60, 140),
    makeItem("P", "Phosphorus (P)", manual.phosphorus, MODEL_DEFAULT_SOIL.phosphorus, "kg/ha", 25, 65),
    makeItem("K", "Potassium (K)", manual.potassium, MODEL_DEFAULT_SOIL.potassium, "kg/ha", 40, 120),
    makeItem("pH", "Soil pH", manual.ph, MODEL_DEFAULT_SOIL.ph, "", 6.0, 7.5),
  ];

  const missingCount = [manual.nitrogen, manual.phosphorus, manual.potassium, manual.ph].filter((v) => v == null).length;
  const hasMissingMeasured = missingCount > 0;
  const needsLabTestReason =
    missingCount === 4
      ? "No soil test values entered yet. A Soil Health Card or local KVK lab test is recommended before buying fertilizer."
      : missingCount > 0
        ? `${missingCount} of 4 key parameters are using model defaults. Complete a soil test to replace remaining defaults.`
        : manual.source === "farmer-entered"
          ? "Using farmer-entered estimates. Confirm with a Soil Health Card lab report once per season."
          : "Using lab-tested soil values.";

  return { items, hasMissingMeasured, needsLabTestReason };
}

export function buildFertilizerPayload(input: {
  crop: string;
  stage: string;
  temperature: number;
  humidity: number;
  rainfall: number;
  soilMoisture: number;
  soil: SoilData | null;
  manual: ManualSoilProfile;
}): { features: FertilizerFeatures; usedDefaults: boolean } {
  const m = new Date().getMonth() + 1;
  const season = m >= 6 && m <= 10 ? "Kharif" : m >= 11 || m <= 3 ? "Rabi" : "Zaid";
  const stageMap: Record<string, string> = {
    germination: "Sowing",
    vegetative: "Vegetative",
    flowering: "Flowering",
    fruiting: "Flowering",
    maturity: "Harvest",
  };
  const cropAlias: Record<string, string> = {
    corn: "Maize",
    maize: "Maize",
    wheat: "Wheat",
    rice: "Rice",
    cotton: "Cotton",
    potato: "Potato",
    tomato: "Tomato",
    sugarcane: "Sugarcane",
  };
  const mappedCrop = cropAlias[input.crop.trim().toLowerCase()] ?? input.crop;
  const usedDefaults =
    input.manual.nitrogen == null ||
    input.manual.phosphorus == null ||
    input.manual.potassium == null ||
    input.manual.ph == null;

  return {
    usedDefaults,
    features: {
      Crop_Type: mappedCrop,
      Crop_Growth_Stage: stageMap[input.stage] ?? "Vegetative",
      Temperature: input.temperature,
      Humidity: input.humidity,
      Rainfall: input.rainfall,
      Soil_Moisture: input.soilMoisture,
      Season: season,
      Soil_pH: input.manual.ph ?? MODEL_DEFAULT_SOIL.ph,
      Organic_Carbon: input.manual.organicCarbon ?? MODEL_DEFAULT_SOIL.organicCarbon,
      Electrical_Conductivity: input.manual.ec ?? MODEL_DEFAULT_SOIL.ec,
      Nitrogen_Level: input.manual.nitrogen ?? MODEL_DEFAULT_SOIL.nitrogen,
      Phosphorus_Level: input.manual.phosphorus ?? MODEL_DEFAULT_SOIL.phosphorus,
      Potassium_Level: input.manual.potassium ?? MODEL_DEFAULT_SOIL.potassium,
      Fertilizer_Used_Last_Season: 150,
      Yield_Last_Season: 4.0,
      Soil_Type: mapSoilTypeForModel(input.soil),
      Irrigation_Type: "Canal",
      Previous_Crop: "Wheat",
      Region: "Central",
    },
  };
}

export function cropNutrientInsight(crop: CropId): string {
  const notes: Record<CropId, string> = {
    wheat: "Wheat needs split Nitrogen (basal + crown root / tillering) and balanced Phosphorus at sowing.",
    rice: "Rice responds strongly to timely Nitrogen splits and Zinc check in flooded/puddled soils.",
    cotton: "Cotton needs balanced NPK and Potassium support during boll development.",
    tomato: "Tomato requires steady Phosphorus at root set and higher Potassium during flowering/fruiting.",
    soybean: "Soybean fixes atmospheric Nitrogen; focus on Phosphorus, Potassium, and Sulphur/Zinc.",
    maize: "Maize is a heavy Nitrogen and Zinc feeder during vegetative growth and tasseling.",
  };
  return notes[crop];
}

export async function readManualSoilProfile(): Promise<ManualSoilProfile> {
  return (await readStored<ManualSoilProfile>(SOIL_PROFILE_KEY)) ?? EMPTY_MANUAL_SOIL;
}

export async function saveManualSoilProfile(profile: ManualSoilProfile): Promise<void> {
  await writeStored(SOIL_PROFILE_KEY, profile);
}
