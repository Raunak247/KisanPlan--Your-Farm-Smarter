import { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { BOTTOM_NAV_CLEARANCE } from "../components/BottomNavigation";
import {
  AppHeader,
  ErrorState,
  GlassCard,
  InsightCard,
  LoadingState,
  PrimaryButton,
  SectionHeader,
  Screen,
  SourceBadge,
  type ToneKind,
} from "../components/ui";
import { useFarm } from "../context/FarmContext";
import { useFarmIntelligence } from "../context/FarmIntelligenceContext";
import { useLanguage } from "../context/LanguageContext";
import { usePlan } from "../context/PlanContext";
import { useRequireSession } from "../hooks/useRequireSession";
import {
  buildFertilizerPayload,
  buildNutrientAssessments,
  cropNutrientInsight,
  EMPTY_MANUAL_SOIL,
  validateSoilInputs,
  type SoilInputSource,
} from "../logic/soilIntelligenceLogic";
import {
  getFertilizerRecommendation,
  type FertilizerResult,
} from "../services/fertilizerService";
import { colors } from "../theme/colors";
import { cropById } from "../types/farm";
import type { RootStackParamList } from "./WelcomeScreen";

type Props = NativeStackScreenProps<RootStackParamList, "SoilIntelligence">;

export function SoilIntelligenceScreen({ navigation }: Props) {
  useRequireSession();
  const { profile } = useFarm();
  const { soil, plan, moisture } = usePlan();
  const { t } = useLanguage();
  const { manualSoil, setManualSoil } = useFarmIntelligence();

  const [nText, setNText] = useState(manualSoil.nitrogen != null ? String(manualSoil.nitrogen) : "");
  const [pText, setPText] = useState(manualSoil.phosphorus != null ? String(manualSoil.phosphorus) : "");
  const [kText, setKText] = useState(manualSoil.potassium != null ? String(manualSoil.potassium) : "");
  const [phText, setPhText] = useState(manualSoil.ph != null ? String(manualSoil.ph) : "");
  const [ocText, setOcText] = useState(manualSoil.organicCarbon != null ? String(manualSoil.organicCarbon) : "");
  const [ecText, setEcText] = useState(manualSoil.ec != null ? String(manualSoil.ec) : "");
  const [source, setSource] = useState<SoilInputSource>(manualSoil.source);
  const [formError, setFormError] = useState<string | null>(null);
  const [savedBanner, setSavedBanner] = useState(false);

  const [fertLoading, setFertLoading] = useState(false);
  const [fertError, setFertError] = useState<string | null>(null);
  const [fertResult, setFertResult] = useState<FertilizerResult | null>(null);
  const [defaultBaselineResult, setDefaultBaselineResult] = useState<FertilizerResult | null>(null);
  const [usedDefaults, setUsedDefaults] = useState(true);

  useEffect(() => {
    setNText(manualSoil.nitrogen != null ? String(manualSoil.nitrogen) : "");
    setPText(manualSoil.phosphorus != null ? String(manualSoil.phosphorus) : "");
    setKText(manualSoil.potassium != null ? String(manualSoil.potassium) : "");
    setPhText(manualSoil.ph != null ? String(manualSoil.ph) : "");
    setOcText(manualSoil.organicCarbon != null ? String(manualSoil.organicCarbon) : "");
    setEcText(manualSoil.ec != null ? String(manualSoil.ec) : "");
    setSource(manualSoil.source);
  }, [manualSoil]);

  const assessment = useMemo(() => buildNutrientAssessments(manualSoil), [manualSoil]);
  const crop = profile ? cropById(profile.crop) : null;

  const runFertilizerModel = async (targetSoil = manualSoil) => {
    setFertLoading(true);
    setFertError(null);
    const today = plan?.days[0];
    const common = {
      crop: crop?.name ?? "Wheat",
      stage: profile?.stage ?? "vegetative",
      temperature: today?.temperatureMax ?? 28,
      humidity: today?.humidityMean ?? 65,
      rainfall: today?.rainfallMm ?? 100,
      soilMoisture: moisture.moisture ?? 40,
      soil,
    };

    try {
      const { features, usedDefaults: isDef } = buildFertilizerPayload({
        ...common,
        manual: targetSoil,
      });
      setUsedDefaults(isDef);
      const res = await getFertilizerRecommendation(features);
      setFertResult(res);

      if (!isDef) {
        const baseline = buildFertilizerPayload({ ...common, manual: EMPTY_MANUAL_SOIL });
        const baseRes = await getFertilizerRecommendation(baseline.features);
        setDefaultBaselineResult(baseRes);
      } else {
        setDefaultBaselineResult(null);
      }
    } catch (err) {
      setFertError(err instanceof Error ? err.message : "Could not reach fertilizer server.");
    } finally {
      setFertLoading(false);
    }
  };

  const handleSave = () => {
    setFormError(null);
    setSavedBanner(false);
    const check = validateSoilInputs({
      nitrogen: nText,
      phosphorus: pText,
      potassium: kText,
      ph: phText,
      organicCarbon: ocText,
      ec: ecText,
    });
    if (!check.valid) {
      setFormError(check.error);
      return;
    }
    const next = {
      ...check.parsed,
      source,
      updatedAt: new Date().toISOString(),
    };
    setManualSoil(next);
    setSavedBanner(true);
    void runFertilizerModel(next);
  };

  const handleClear = () => {
    setFormError(null);
    setSavedBanner(false);
    setManualSoil(EMPTY_MANUAL_SOIL);
    setDefaultBaselineResult(null);
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <AppHeader
          title={t("soilIntelTitle", "Soil & nutrients")}
          subtitle={crop ? `${crop.name} · FertilizerMLP + SoilGrids` : "Soil test & fertilizer advisor"}
          onBack={() => navigation.goBack()}
        />

        <GlassCard>
          <View style={styles.rowBetween}>
            <Text style={styles.kicker}>Soil condition summary</Text>
            <SourceBadge
              label={soil?.source === "soilgrids" ? "SoilGrids API" : "Location estimate"}
              tone={soil?.source === "soilgrids" ? "primary" : "warning"}
            />
          </View>
          <Text style={styles.summaryTitle}>
            {soil?.available ? `${soil.soilType} (${soil.drainage} drainage)` : "SoilGrids unavailable"}
          </Text>
          {soil?.available ? (
            <Text style={styles.summarySub}>
              Estimated field capacity: {soil.fieldCapacity}% ·{" "}
              {soil.soilTemperature != null
                ? `Surface temp: ${soil.soilTemperature}°C (Weather API)`
                : "Surface temp unavailable"}
            </Text>
          ) : null}
          {crop ? <Text style={styles.cropNote}>{cropNutrientInsight(crop.id)}</Text> : null}
        </GlassCard>

        <SectionHeader
          title="Nutrient indicators"
          subtitle="Clearly tagged by measured vs. model-default source"
        />

        <View style={styles.grid}>
          {assessment.items.map((item) => {
            const tone: ToneKind =
              item.status === "Optimal"
                ? "ok"
                : item.status === "Low" || item.status === "High"
                  ? "warning"
                  : "neutral";
            return (
              <GlassCard key={item.key} style={styles.nutrientCard}>
                <View style={styles.rowBetween}>
                  <Text style={styles.nutrientLabel}>{item.label}</Text>
                  <SourceBadge label={item.source} tone={item.source === "Model default" ? "neutral" : "ok"} />
                </View>
                <View style={styles.valRow}>
                  <Text style={styles.nutrientVal}>{item.valueText}</Text>
                  <SourceBadge label={item.status} tone={tone} />
                </View>
                <Text style={styles.nutrientInsight}>{item.insight}</Text>
              </GlassCard>
            );
          })}
        </View>

        <InsightCard
          title="Soil test guidance"
          body={assessment.needsLabTestReason}
          tone={assessment.hasMissingMeasured ? "warning" : "ok"}
          badge={assessment.hasMissingMeasured ? "Test recommended" : "Complete"}
        />

        <GlassCard>
          <Text style={styles.kicker}>Enter Soil Health Card / lab test values</Text>
          <View style={styles.sourceRow}>
            <Pressable
              onPress={() => setSource("farmer-entered")}
              style={[styles.srcBtn, source === "farmer-entered" && styles.srcBtnActive]}
            >
              <Text style={[styles.srcText, source === "farmer-entered" && styles.srcTextActive]}>
                Farmer-entered
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setSource("lab")}
              style={[styles.srcBtn, source === "lab" && styles.srcBtnActive]}
            >
              <Text style={[styles.srcText, source === "lab" && styles.srcTextActive]}>
                Lab report
              </Text>
            </Pressable>
          </View>

          <View style={styles.inputRow}>
            <View style={styles.col}>
              <Text style={styles.label}>N (kg/ha)</Text>
              <TextInput value={nText} onChangeText={setNText} keyboardType="numeric" placeholder="e.g. 90" placeholderTextColor={colors.textSecondary} style={styles.input} />
            </View>
            <View style={styles.col}>
              <Text style={styles.label}>P (kg/ha)</Text>
              <TextInput value={pText} onChangeText={setPText} keyboardType="numeric" placeholder="e.g. 42" placeholderTextColor={colors.textSecondary} style={styles.input} />
            </View>
            <View style={styles.col}>
              <Text style={styles.label}>K (kg/ha)</Text>
              <TextInput value={kText} onChangeText={setKText} keyboardType="numeric" placeholder="e.g. 65" placeholderTextColor={colors.textSecondary} style={styles.input} />
            </View>
          </View>

          <View style={styles.inputRow}>
            <View style={styles.col}>
              <Text style={styles.label}>pH (3–10)</Text>
              <TextInput value={phText} onChangeText={setPhText} keyboardType="numeric" placeholder="e.g. 6.8" placeholderTextColor={colors.textSecondary} style={styles.input} />
            </View>
            <View style={styles.col}>
              <Text style={styles.label}>Org. Carbon %</Text>
              <TextInput value={ocText} onChangeText={setOcText} keyboardType="numeric" placeholder="0.8" placeholderTextColor={colors.textSecondary} style={styles.input} />
            </View>
            <View style={styles.col}>
              <Text style={styles.label}>EC (dS/m)</Text>
              <TextInput value={ecText} onChangeText={setEcText} keyboardType="numeric" placeholder="1.2" placeholderTextColor={colors.textSecondary} style={styles.input} />
            </View>
          </View>

          {formError ? <Text style={styles.err}>{formError}</Text> : null}
          {savedBanner ? <Text style={styles.savedOk}>Saved soil values locally.</Text> : null}

          <View style={styles.btnStack}>
            <PrimaryButton label={t("saveSoilBtn", "Save & recommend fertilizer")} onPress={handleSave} />
            <Pressable onPress={handleClear} style={styles.clearBtn}>
              <Text style={styles.clearBtnText}>{t("clearValuesBtn", "Clear manual values")}</Text>
            </Pressable>
          </View>
        </GlassCard>

        {fertLoading ? <LoadingState message="Running FertilizerMLP model..." /> : null}
        {fertError ? (
          <ErrorState
            title="Fertilizer API unavailable"
            message={fertError}
            onRetry={() => void runFertilizerModel()}
          />
        ) : null}

        {fertResult ? (
          <GlassCard>
            <View style={styles.rowBetween}>
              <Text style={styles.kicker}>FertilizerMLP recommendation</Text>
              <SourceBadge
                label={usedDefaults ? "Estimate (uses defaults)" : "Measured soil inputs"}
                tone={usedDefaults ? "warning" : "ok"}
              />
            </View>
            <Text style={styles.fertName}>
              {fertResult.recommended_fertilizer} ({fertResult.confidence_pct})
            </Text>
            <Text style={styles.fertSub}>
              Confidence level: {fertResult.confidence_level} · Weather & IoT moisture included.
            </Text>
            {defaultBaselineResult ? (
              <View style={styles.compareBox}>
                <Text style={styles.compareText}>
                  Before (model defaults): {defaultBaselineResult.recommended_fertilizer} (
                  {defaultBaselineResult.confidence_pct})
                </Text>
                <Text style={styles.compareTextStrong}>
                  After (your soil values): {fertResult.recommended_fertilizer} (
                  {fertResult.confidence_pct})
                </Text>
              </View>
            ) : null}
          </GlassCard>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 20,
    paddingBottom: BOTTOM_NAV_CLEARANCE,
    gap: 12,
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  kicker: {
    flex: 1,
    fontSize: 15,
    fontWeight: "800",
    color: colors.primary,
  },
  summaryTitle: {
    marginTop: 8,
    fontSize: 18,
    fontWeight: "800",
    color: colors.textPrimary,
  },
  summarySub: {
    marginTop: 4,
    fontSize: 13,
    color: colors.textSecondary,
  },
  cropNote: {
    marginTop: 8,
    fontSize: 14,
    lineHeight: 20,
    color: colors.primary,
    fontWeight: "600",
  },
  grid: {
    gap: 10,
  },
  nutrientCard: {
    gap: 6,
  },
  nutrientLabel: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.textPrimary,
  },
  valRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  nutrientVal: {
    fontSize: 20,
    fontWeight: "800",
    color: colors.primary,
  },
  nutrientInsight: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.textSecondary,
  },
  sourceRow: {
    marginTop: 10,
    flexDirection: "row",
    gap: 8,
  },
  srcBtn: {
    flex: 1,
    minHeight: 40,
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  srcBtnActive: {
    backgroundColor: colors.primary,
  },
  srcText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.primary,
  },
  srcTextActive: {
    color: colors.white,
  },
  inputRow: {
    marginTop: 10,
    flexDirection: "row",
    gap: 8,
  },
  col: {
    flex: 1,
  },
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.textSecondary,
    marginBottom: 4,
  },
  input: {
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    paddingHorizontal: 10,
    fontSize: 14,
    color: colors.textPrimary,
  },
  err: {
    marginTop: 8,
    fontSize: 13,
    fontWeight: "700",
    color: colors.danger,
  },
  savedOk: {
    marginTop: 8,
    fontSize: 13,
    fontWeight: "700",
    color: colors.accent,
  },
  btnStack: {
    marginTop: 14,
    gap: 8,
  },
  clearBtn: {
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: colors.dangerSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  clearBtnText: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.danger,
  },
  fertName: {
    marginTop: 8,
    fontSize: 22,
    fontWeight: "800",
    color: colors.primary,
  },
  fertSub: {
    marginTop: 4,
    fontSize: 13,
    color: colors.textSecondary,
  },
  compareBox: {
    marginTop: 10,
    padding: 10,
    borderRadius: 12,
    backgroundColor: colors.accentSoft,
    gap: 4,
  },
  compareText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  compareTextStrong: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.primary,
  },
});
