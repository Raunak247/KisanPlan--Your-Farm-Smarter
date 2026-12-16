import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  evaluateCropProfitability,
  inferCurrentSeason,
  type CropProfitEvaluation,
  type SeasonName,
  type WaterAvailability,
} from "../logic/cropProfitLogic";
import {
  appendRiskHistory,
  evaluateCropRisks,
  readRiskHistory,
  type CropRiskItem,
  type RiskHistoryEntry,
} from "../logic/cropRiskLogic";
import {
  readEconomicsEntries,
  saveEconomicsEntries,
  summarizeEconomics,
  type EconomicsEntry,
  type EconomicsSummary,
} from "../logic/economicsLogic";
import {
  DEFAULT_ELIGIBILITY_ANSWERS,
  readSchemesState,
  saveSchemesState,
  type EligibilityAnswers,
  type PersistedSchemesState,
} from "../logic/schemesLogic";
import {
  EMPTY_MANUAL_SOIL,
  readManualSoilProfile,
  saveManualSoilProfile,
  type ManualSoilProfile,
} from "../logic/soilIntelligenceLogic";
import {
  fetchMandiPrices,
  readFarmerMandiQuotes,
  saveFarmerMandiQuotes,
  type FarmerMandiQuote,
  type MandiFetchResult,
} from "../services/mandiService";
import type { FertilizerResult } from "../services/fertilizerService";
import { cropById, type CropId } from "../types/farm";
import { readStored, writeStored } from "../utils/storage";
import { useFarm } from "./FarmContext";
import { usePlan } from "./PlanContext";

const WATER_CONFIG_KEY = "kisanplan:water_config";
const MANDI_TRANSPORT_KEY = "kisanplan:mandi_transport";
const LAST_FERTILIZER_KEY = "kisanplan:last_fertilizer";

export type SavedFertilizer = {
  result: FertilizerResult;
  usedDefaults: boolean;
  soilUpdatedAt: string | null;
};

export type WaterConfig = {
  areaAcres: number;
  pumpFlowLpm: number;
};

const DEFAULT_WATER_CONFIG: WaterConfig = {
  areaAcres: 1.0,
  pumpFlowLpm: 120,
};

const PROFIT_PREFS_KEY = "kisanplan:profit_prefs";

export type ProfitPreferences = {
  budgetInr: number;
  season: SeasonName;
  waterAvailability: WaterAvailability;
  preferredCrops: CropId[];
  priceOverrides: Partial<Record<CropId, number>>;
  costOverrides: Partial<Record<CropId, number>>;
};

const DEFAULT_PROFIT_PREFS: ProfitPreferences = {
  budgetInr: 40000,
  season: inferCurrentSeason(),
  waterAvailability: "medium",
  preferredCrops: [],
  priceOverrides: {},
  costOverrides: {},
};

type FarmIntelligenceContextValue = {
  hydrated: boolean;
  // Shared Water & Field Config
  waterConfig: WaterConfig;
  updateWaterConfig: (patch: Partial<WaterConfig>) => void;
  // Soil Intelligence
  manualSoil: ManualSoilProfile;
  setManualSoil: (next: ManualSoilProfile) => void;
  // Economics
  economics: EconomicsEntry[];
  economicsSummary: EconomicsSummary;
  addOrUpdateEconomics: (entry: EconomicsEntry) => void;
  deleteEconomics: (id: string) => void;
  // Mandi
  farmerQuotes: FarmerMandiQuote[];
  addFarmerQuote: (quote: FarmerMandiQuote) => void;
  deleteFarmerQuote: (id: string) => void;
  mandiTransport: number;
  setMandiTransport: (val: number) => void;
  lastFertilizer: SavedFertilizer | null;
  setLastFertilizer: (val: SavedFertilizer | null) => void;
  liveMandi: MandiFetchResult | null;
  mandiLoading: boolean;
  refreshLiveMandi: (crop?: string, stateName?: string, district?: string) => Promise<void>;
  // Crop Profitability
  profitPrefs: ProfitPreferences;
  updateProfitPrefs: (patch: Partial<ProfitPreferences>) => void;
  profitRanking: CropProfitEvaluation[];
  // Crop Risk
  cropRisks: CropRiskItem[];
  riskHistory: RiskHistoryEntry[];
  // Schemes
  schemesState: PersistedSchemesState;
  toggleSchemeBookmark: (id: string) => void;
  updateEligibilityAnswers: (patch: Partial<EligibilityAnswers>) => void;
};

const FarmIntelligenceContext = createContext<FarmIntelligenceContextValue | null>(null);

export function FarmIntelligenceProvider({ children }: { children: ReactNode }) {
  const { profile } = useFarm();
  const { weather, soil, moisture } = usePlan();

  const [waterConfig, setWaterConfig] = useState<WaterConfig>(DEFAULT_WATER_CONFIG);
  const [hydrated, setHydrated] = useState(false);
  const [manualSoil, setManualSoilState] = useState<ManualSoilProfile>(EMPTY_MANUAL_SOIL);
  const [economics, setEconomics] = useState<EconomicsEntry[]>([]);
  const [farmerQuotes, setFarmerQuotes] = useState<FarmerMandiQuote[]>([]);
  const [mandiTransport, setMandiTransportState] = useState<number>(80);
  const [lastFertilizer, setLastFertilizerState] = useState<SavedFertilizer | null>(null);
  const [liveMandi, setLiveMandi] = useState<MandiFetchResult | null>(null);
  const [mandiLoading, setMandiLoading] = useState(false);
  const [profitPrefs, setProfitPrefs] = useState<ProfitPreferences>(DEFAULT_PROFIT_PREFS);
  const [riskHistory, setRiskHistory] = useState<RiskHistoryEntry[]>([]);
  const [schemesState, setSchemesState] = useState<PersistedSchemesState>({
    bookmarkedIds: [],
    answers: DEFAULT_ELIGIBILITY_ANSWERS,
  });

  useEffect(() => {
    void Promise.all([
      readManualSoilProfile(),
      readEconomicsEntries(),
      readFarmerMandiQuotes(),
      readStored<ProfitPreferences>(PROFIT_PREFS_KEY),
      readRiskHistory(),
      readSchemesState(),
      readStored<WaterConfig>(WATER_CONFIG_KEY),
      readStored<number>(MANDI_TRANSPORT_KEY),
      readStored<SavedFertilizer>(LAST_FERTILIZER_KEY),
    ]).then(([s, e, q, p, r, sc, wc, mt, lf]) => {
      setManualSoilState(s);
      setEconomics(e);
      setFarmerQuotes(q);
      if (p) setProfitPrefs({ ...DEFAULT_PROFIT_PREFS, ...p });
      setRiskHistory(r);
      setSchemesState(sc);
      if (wc && typeof wc.areaAcres === "number" && typeof wc.pumpFlowLpm === "number") {
        setWaterConfig({
          areaAcres: Math.max(0.5, Math.min(20, wc.areaAcres)),
          pumpFlowLpm: Math.max(20, Math.min(500, wc.pumpFlowLpm)),
        });
      }
      if (typeof mt === "number" && Number.isFinite(mt) && mt >= 0) {
        setMandiTransportState(Math.round(mt));
      }
      if (lf && lf.result) {
        setLastFertilizerState(lf);
      }
      setHydrated(true);
    });
  }, []);

  const updateWaterConfig = useCallback((patch: Partial<WaterConfig>) => {
    setWaterConfig((prev) => {
      const next: WaterConfig = {
        areaAcres: Number(Math.max(0.5, Math.min(20, patch.areaAcres ?? prev.areaAcres)).toFixed(1)),
        pumpFlowLpm: Math.round(Math.max(20, Math.min(500, patch.pumpFlowLpm ?? prev.pumpFlowLpm))),
      };
      void writeStored(WATER_CONFIG_KEY, next);
      return next;
    });
  }, []);

  const setManualSoil = useCallback((next: ManualSoilProfile) => {
    setManualSoilState(next);
    void saveManualSoilProfile(next);
  }, []);

  const addOrUpdateEconomics = useCallback((entry: EconomicsEntry) => {
    setEconomics((prev) => {
      const idx = prev.findIndex((item) => item.id === entry.id);
      const next = idx >= 0 ? prev.map((item) => (item.id === entry.id ? entry : item)) : [entry, ...prev];
      void saveEconomicsEntries(next);
      return next;
    });
  }, []);

  const deleteEconomics = useCallback((id: string) => {
    setEconomics((prev) => {
      const next = prev.filter((item) => item.id !== id);
      void saveEconomicsEntries(next);
      return next;
    });
  }, []);

  const addFarmerQuote = useCallback((quote: FarmerMandiQuote) => {
    setFarmerQuotes((prev) => {
      const next = [quote, ...prev];
      void saveFarmerMandiQuotes(next);
      return next;
    });
  }, []);

  const deleteFarmerQuote = useCallback((id: string) => {
    setFarmerQuotes((prev) => {
      const next = prev.filter((q) => q.id !== id);
      void saveFarmerMandiQuotes(next);
      return next;
    });
  }, []);

  const setMandiTransport = useCallback((val: number) => {
    const clean = Math.max(0, Math.round(val));
    setMandiTransportState(clean);
    void writeStored(MANDI_TRANSPORT_KEY, clean);
  }, []);

  const setLastFertilizer = useCallback((val: SavedFertilizer | null) => {
    setLastFertilizerState(val);
    void writeStored(LAST_FERTILIZER_KEY, val);
  }, []);

  const refreshLiveMandi = useCallback(async (crop?: string, stateName?: string, district?: string) => {
    setMandiLoading(true);
    try {
      const res = await fetchMandiPrices({ crop, state: stateName, district });
      setLiveMandi(res);
    } finally {
      setMandiLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!hydrated || !profile?.crop) return;
    const cropName = cropById(profile.crop).name;
    void refreshLiveMandi(cropName);
  }, [hydrated, profile?.crop, refreshLiveMandi]);

  const updateProfitPrefs = useCallback((patch: Partial<ProfitPreferences>) => {
    setProfitPrefs((prev) => {
      const next = { ...prev, ...patch };
      void writeStored(PROFIT_PREFS_KEY, next);
      return next;
    });
  }, []);

  const toggleSchemeBookmark = useCallback((id: string) => {
    setSchemesState((prev) => {
      const exists = prev.bookmarkedIds.includes(id);
      const bookmarkedIds = exists
        ? prev.bookmarkedIds.filter((b) => b !== id)
        : [...prev.bookmarkedIds, id];
      const next = { ...prev, bookmarkedIds };
      void saveSchemesState(next);
      return next;
    });
  }, []);

  const updateEligibilityAnswers = useCallback((patch: Partial<EligibilityAnswers>) => {
    setSchemesState((prev) => {
      const next = { ...prev, answers: { ...prev.answers, ...patch } };
      void saveSchemesState(next);
      return next;
    });
  }, []);

  const economicsSummary = useMemo(
    () => summarizeEconomics(economics, waterConfig.areaAcres),
    [economics, waterConfig.areaAcres],
  );

  // Merge farmer mandi quotes into profit priceOverrides when not explicitly overridden
  const mergedPriceOverrides = useMemo(() => {
    const out: Partial<Record<CropId, number>> = { ...profitPrefs.priceOverrides };
    for (const q of farmerQuotes) {
      const c = q.crop.toLowerCase() as CropId;
      if (!out[c] && q.modalPrice > 0) {
        out[c] = q.modalPrice;
      }
    }
    return out;
  }, [profitPrefs.priceOverrides, farmerQuotes]);

  const profitRanking = useMemo(
    () =>
      evaluateCropProfitability({
        areaAcres: waterConfig.areaAcres,
        budgetInr: profitPrefs.budgetInr,
        season: profitPrefs.season,
        waterAvailability: profitPrefs.waterAvailability,
        preferredCrops: profitPrefs.preferredCrops,
        soil,
        manualSoil,
        weather,
        priceOverrides: mergedPriceOverrides,
        costOverrides: profitPrefs.costOverrides,
      }),
    [waterConfig.areaAcres, profitPrefs, soil, manualSoil, weather, mergedPriceOverrides],
  );

  const cropRisks = useMemo(() => {
    if (!profile || !weather) return [];
    return evaluateCropRisks({
      weather,
      soil,
      moisture,
      crop: profile.crop,
      stage: profile.stage,
    });
  }, [profile, weather, soil, moisture]);

  useEffect(() => {
    if (!profile || cropRisks.length === 0) return;
    const top = cropRisks[0];
    if (top.severity === "LOW") return;
    void appendRiskHistory({
      id: `rh-${top.id}`,
      timestamp: top.updatedAt,
      crop: profile.crop,
      topSeverity: top.severity,
      summary: `${top.category}: ${top.reason}`,
    }).then(setRiskHistory);
  }, [profile, cropRisks]);

  const value = useMemo<FarmIntelligenceContextValue>(
    () => ({
      hydrated,
      waterConfig,
      updateWaterConfig,
      manualSoil,
      setManualSoil,
      economics,
      economicsSummary,
      addOrUpdateEconomics,
      deleteEconomics,
      farmerQuotes,
      addFarmerQuote,
      deleteFarmerQuote,
      mandiTransport,
      setMandiTransport,
      lastFertilizer,
      setLastFertilizer,
      liveMandi,
      mandiLoading,
      refreshLiveMandi,
      profitPrefs,
      updateProfitPrefs,
      profitRanking,
      cropRisks,
      riskHistory,
      schemesState,
      toggleSchemeBookmark,
      updateEligibilityAnswers,
    }),
    [
      hydrated,
      waterConfig,
      updateWaterConfig,
      manualSoil,
      setManualSoil,
      economics,
      economicsSummary,
      addOrUpdateEconomics,
      deleteEconomics,
      farmerQuotes,
      addFarmerQuote,
      deleteFarmerQuote,
      mandiTransport,
      setMandiTransport,
      lastFertilizer,
      setLastFertilizer,
      liveMandi,
      mandiLoading,
      refreshLiveMandi,
      profitPrefs,
      updateProfitPrefs,
      profitRanking,
      cropRisks,
      riskHistory,
      schemesState,
      toggleSchemeBookmark,
      updateEligibilityAnswers,
    ],
  );

  return (
    <FarmIntelligenceContext.Provider value={value}>
      {children}
    </FarmIntelligenceContext.Provider>
  );
}

export function useFarmIntelligence(): FarmIntelligenceContextValue {
  const ctx = useContext(FarmIntelligenceContext);
  if (!ctx) {
    throw new Error("useFarmIntelligence must be used within FarmIntelligenceProvider");
  }
  return ctx;
}
