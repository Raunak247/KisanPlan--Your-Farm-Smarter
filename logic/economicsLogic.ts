import { CROPS, type CropId } from "../types/farm";
import { readStored, writeStored } from "../utils/storage";
import type { SeasonName } from "./cropProfitLogic";

const ECONOMICS_KEY = "kisanplan:economics_entries";

export type ExpenseCategory =
  | "Seeds"
  | "Fertilizers"
  | "Pesticides"
  | "Labour"
  | "Irrigation"
  | "Equipment"
  | "Transportation"
  | "Other";

export type IncomeCategory = "Crop Sale" | "Other Income";

export type EconomicsEntry = {
  id: string;
  type: "expense" | "income";
  category: ExpenseCategory | IncomeCategory;
  crop: CropId;
  season: SeasonName;
  amountInr: number;
  quantityQtl?: number;
  pricePerQtl?: number;
  note: string;
  date: string;
};

export type CropFinancialSummary = {
  crop: CropId;
  cropName: string;
  expenses: number;
  income: number;
  net: number;
  harvestQtl: number;
  breakEvenPricePerQtl: number | null;
};

export type EconomicsSummary = {
  totalExpenses: number;
  totalIncome: number;
  netProfit: number;
  costPerAcre: number;
  revenuePerAcre: number;
  totalHarvestQtl: number;
  breakEvenPricePerQtl: number | null;
  byCategory: { category: string; amount: number }[];
  byCrop: CropFinancialSummary[];
};

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  "Seeds",
  "Fertilizers",
  "Pesticides",
  "Labour",
  "Irrigation",
  "Equipment",
  "Transportation",
  "Other",
];

export const INCOME_CATEGORIES: IncomeCategory[] = ["Crop Sale", "Other Income"];

export function summarizeEconomics(
  entries: EconomicsEntry[],
  areaAcres: number,
  filterCrop: CropId | "all" = "all",
  filterSeason: SeasonName | "all" = "all",
): EconomicsSummary {
  const area = Math.max(0.25, areaAcres);
  const filtered = entries.filter((e) => {
    if (filterCrop !== "all" && e.crop !== filterCrop) return false;
    if (filterSeason !== "all" && e.season !== filterSeason) return false;
    return true;
  });

  let totalExpenses = 0;
  let totalIncome = 0;
  let totalHarvestQtl = 0;
  const catMap = new Map<string, number>();
  const cropMap = new Map<CropId, { expenses: number; income: number; harvestQtl: number }>();

  for (const e of filtered) {
    const slot = cropMap.get(e.crop) ?? { expenses: 0, income: 0, harvestQtl: 0 };
    if (e.type === "expense") {
      totalExpenses += e.amountInr;
      slot.expenses += e.amountInr;
      catMap.set(e.category, (catMap.get(e.category) ?? 0) + e.amountInr);
    } else {
      totalIncome += e.amountInr;
      slot.income += e.amountInr;
      if (e.quantityQtl && e.quantityQtl > 0) {
        totalHarvestQtl += e.quantityQtl;
        slot.harvestQtl += e.quantityQtl;
      }
    }
    cropMap.set(e.crop, slot);
  }

  const byCategory = Array.from(catMap.entries())
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount);

  const byCrop: CropFinancialSummary[] = Array.from(cropMap.entries()).map(([crop, vals]) => {
    const cropDef = CROPS.find((c) => c.id === crop);
    return {
      crop,
      cropName: cropDef?.name ?? crop,
      expenses: vals.expenses,
      income: vals.income,
      net: vals.income - vals.expenses,
      harvestQtl: vals.harvestQtl,
      breakEvenPricePerQtl: vals.harvestQtl > 0 ? Math.round(vals.expenses / vals.harvestQtl) : null,
    };
  });

  return {
    totalExpenses,
    totalIncome,
    netProfit: totalIncome - totalExpenses,
    costPerAcre: Math.round(totalExpenses / area),
    revenuePerAcre: Math.round(totalIncome / area),
    totalHarvestQtl,
    breakEvenPricePerQtl: totalHarvestQtl > 0 ? Math.round(totalExpenses / totalHarvestQtl) : null,
    byCategory,
    byCrop,
  };
}

export async function readEconomicsEntries(): Promise<EconomicsEntry[]> {
  return (await readStored<EconomicsEntry[]>(ECONOMICS_KEY)) ?? [];
}

export async function saveEconomicsEntries(entries: EconomicsEntry[]): Promise<void> {
  await writeStored(ECONOMICS_KEY, entries);
}
