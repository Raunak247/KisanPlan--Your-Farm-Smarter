import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { BOTTOM_NAV_CLEARANCE } from "../components/BottomNavigation";
import { ChartCard } from "../components/ChartCard";
import {
  AppHeader,
  GlassCard,
  SectionHeader,
  Screen,
  SourceBadge,
  type ToneKind,
} from "../components/ui";
import { useFarm } from "../context/FarmContext";
import { useFarmIntelligence } from "../context/FarmIntelligenceContext";
import { useLanguage } from "../context/LanguageContext";
import { useWaterConfig } from "../hooks/useWaterConfig";
import { useRequireSession } from "../hooks/useRequireSession";
import type { SeasonName, WaterAvailability } from "../logic/cropProfitLogic";
import { colors } from "../theme/colors";
import { CROPS, type CropId } from "../types/farm";
import type { RootStackParamList } from "./WelcomeScreen";

type Props = NativeStackScreenProps<RootStackParamList, "CropProfit">;

const SEASONS: SeasonName[] = ["Kharif", "Rabi", "Zaid"];
const WATER_OPTS: WaterAvailability[] = ["low", "medium", "high"];

export function CropProfitScreen({ navigation }: Props) {
  useRequireSession();
  const { profile } = useFarm();
  const { t } = useLanguage();
  const { config: waterConfig, updateConfig: updateWaterConfig } = useWaterConfig();
  const { profitPrefs, updateProfitPrefs, profitRanking } = useFarmIntelligence();

  const [budgetText, setBudgetText] = useState(String(profitPrefs.budgetInr));
  const [selectedCompare, setSelectedCompare] = useState<CropId[]>(() =>
    profitRanking.slice(0, 2).map((item) => item.crop),
  );
  const [editingCrop, setEditingCrop] = useState<CropId | null>(null);
  const [priceText, setPriceText] = useState("");
  const [costText, setCostText] = useState("");

  const toggleCompare = (crop: CropId) => {
    setSelectedCompare((prev) => {
      if (prev.includes(crop)) {
        return prev.length > 1 ? prev.filter((c) => c !== crop) : prev;
      }
      return [...prev.slice(-2), crop];
    });
  };

  const comparedItems = useMemo(
    () => profitRanking.filter((item) => selectedCompare.includes(item.crop)),
    [profitRanking, selectedCompare],
  );

  const profitBars = useMemo(
    () =>
      profitRanking.map((item) => {
        const midProfit = Math.round((item.profitRange[0] + item.profitRange[1]) / 2);
        const tone: ToneKind =
          midProfit <= 0 ? "danger" : item.riskLevel === "Low" ? "ok" : "primary";
        return {
          label: item.cropName,
          value: Math.max(0, midProfit),
          valueLabel: `₹${midProfit.toLocaleString()}`,
          tone,
        };
      }),
    [profitRanking],
  );

  const applyOverride = (crop: CropId) => {
    const p = Number(priceText);
    const c = Number(costText);
    const nextPrices = { ...profitPrefs.priceOverrides };
    const nextCosts = { ...profitPrefs.costOverrides };
    if (Number.isFinite(p) && p > 0) nextPrices[crop] = Math.round(p);
    if (Number.isFinite(c) && c > 0) nextCosts[crop] = Math.round(c);
    updateProfitPrefs({ priceOverrides: nextPrices, costOverrides: nextCosts });
    setEditingCrop(null);
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <AppHeader
          title={t("cropProfitTitle", "Crop profitability")}
          subtitle={profile ? `${profile.place.name} · ${waterConfig.areaAcres} ac` : "Compare suitable crops"}
          onBack={() => navigation.goBack()}
        />

        <GlassCard>
          <View style={styles.rowBetween}>
            <Text style={styles.kicker}>Field & budget inputs</Text>
            <SourceBadge label="Estimates — not guaranteed" tone="warning" />
          </View>

          <View style={styles.inputRow}>
            <View style={styles.fieldCol}>
              <Text style={styles.label}>Land (acres)</Text>
              <View style={styles.stepper}>
                <Pressable
                  onPress={() => updateWaterConfig({ areaAcres: waterConfig.areaAcres - 0.5 })}
                  style={styles.stepBtn}
                >
                  <Text style={styles.stepText}>−</Text>
                </Pressable>
                <Text style={styles.stepVal}>{waterConfig.areaAcres} ac</Text>
                <Pressable
                  onPress={() => updateWaterConfig({ areaAcres: waterConfig.areaAcres + 0.5 })}
                  style={styles.stepBtn}
                >
                  <Text style={styles.stepText}>+</Text>
                </Pressable>
              </View>
            </View>

            <View style={styles.fieldCol}>
              <Text style={styles.label}>Budget (₹)</Text>
              <TextInput
                value={budgetText}
                onChangeText={(txt) => {
                  setBudgetText(txt);
                  const n = Number(txt);
                  if (txt.trim() !== "" && Number.isFinite(n) && n >= 0) {
                    updateProfitPrefs({ budgetInr: Math.round(n) });
                  }
                }}
                keyboardType="numeric"
                style={styles.input}
              />
            </View>
          </View>

          <Text style={[styles.label, { marginTop: 12 }]}>Season</Text>
          <View style={styles.chipRow}>
            {SEASONS.map((s) => (
              <Pressable
                key={s}
                onPress={() => updateProfitPrefs({ season: s })}
                style={[styles.chip, profitPrefs.season === s && styles.chipActive]}
              >
                <Text style={[styles.chipText, profitPrefs.season === s && styles.chipTextActive]}>
                  {s}
                </Text>
              </Pressable>
            ))}
          </View>

          <Text style={[styles.label, { marginTop: 12 }]}>Water availability</Text>
          <View style={styles.chipRow}>
            {WATER_OPTS.map((w) => (
              <Pressable
                key={w}
                onPress={() => updateProfitPrefs({ waterAvailability: w })}
                style={[styles.chip, profitPrefs.waterAvailability === w && styles.chipActive]}
              >
                <Text
                  style={[
                    styles.chipText,
                    profitPrefs.waterAvailability === w && styles.chipTextActive,
                  ]}
                >
                  {w.toUpperCase()}
                </Text>
              </Pressable>
            ))}
          </View>
        </GlassCard>

        <ChartCard
          title="Mid-range estimated net profit"
          subtitle="Based on editable costs, reference yields, & mandi/benchmark prices"
          badgeText="Benchmark"
          badgeTone="neutral"
          bars={profitBars}
          footer="Estimates vary with local input costs, actual rainfall, and market prices."
        />

        <SectionHeader
          title="Side-by-side comparison"
          subtitle="Tap crops below to compare up to 3"
        />

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.compareScroll}>
          {comparedItems.map((item) => (
            <GlassCard key={item.crop} style={styles.compareCard}>
              <View style={styles.rowBetween}>
                <Text style={styles.compareTitle}>{item.cropName}</Text>
                <SourceBadge
                  label={`${item.suitabilityScore}/100`}
                  tone={item.suitabilityScore >= 75 ? "ok" : "primary"}
                />
              </View>
              <Text style={styles.compareLine}>Cost: ₹{item.totalCost.toLocaleString()}</Text>
              <Text style={styles.compareLine}>
                Yield: {(item.yieldRangeQtlPerAcre[0] * waterConfig.areaAcres).toFixed(0)}–
                {(item.yieldRangeQtlPerAcre[1] * waterConfig.areaAcres).toFixed(0)} qtl
              </Text>
              <Text style={styles.compareLine}>
                Price: ₹{item.sellingPricePerQtl.toLocaleString()}/qtl
              </Text>
              <Text style={[styles.compareProfit, { color: item.profitRange[1] >= 0 ? colors.accent : colors.danger }]}>
                Est. profit: ₹{item.profitRange[0].toLocaleString()} – ₹{item.profitRange[1].toLocaleString()}
              </Text>
              <Text style={styles.compareMeta}>
                Water: {item.waterNeedLevel} · Risk: {item.riskLevel}
              </Text>
            </GlassCard>
          ))}
        </ScrollView>

        <SectionHeader title="All evaluated crops" subtitle="Tap to toggle comparison or edit rates" />

        {profitRanking.map((item) => {
          const isCompared = selectedCompare.includes(item.crop);
          const riskTone: ToneKind =
            item.riskLevel === "Low" ? "ok" : item.riskLevel === "Moderate" ? "warning" : "danger";
          return (
            <GlassCard key={item.crop}>
              <View style={styles.rowBetween}>
                <View style={styles.titleBlock}>
                  <Text style={styles.cropTitle}>
                    {item.cropName} · Fit {item.suitabilityScore}%
                  </Text>
                  <Text style={styles.cropSub}>
                    Est. profit ₹{item.profitRange[0].toLocaleString()} to ₹{item.profitRange[1].toLocaleString()}
                  </Text>
                </View>
                <SourceBadge label={`${item.riskLevel} risk`} tone={riskTone} />
              </View>

              <View style={styles.detailGrid}>
                <Text style={styles.detailText}>Cost: ₹{item.totalCost.toLocaleString()}</Text>
                <Text style={styles.detailText}>
                  Rev: ₹{item.grossRevenueRange[0].toLocaleString()}–₹{item.grossRevenueRange[1].toLocaleString()}
                </Text>
                <Text style={styles.detailText}>
                  Rate: ₹{item.sellingPricePerQtl}/qtl (
                  {item.priceSource === "mandi-or-farmer" ? "Mandi/Farmer" : "Benchmark"})
                </Text>
              </View>

              {item.reasons.map((r, i) => (
                <Text key={`${item.crop}-r-${i}`} style={styles.reasonLine}>
                  • {r}
                </Text>
              ))}

              <View style={styles.cardActions}>
                <Pressable
                  onPress={() => toggleCompare(item.crop)}
                  style={[styles.smallBtn, isCompared && styles.smallBtnActive]}
                >
                  <Text style={[styles.smallBtnText, isCompared && styles.smallBtnTextActive]}>
                    {isCompared ? "In comparison" : "Compare"}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setEditingCrop(editingCrop === item.crop ? null : item.crop);
                    setPriceText(String(item.sellingPricePerQtl));
                    setCostText(String(item.costPerAcre));
                  }}
                  style={styles.smallBtn}
                >
                  <Text style={styles.smallBtnText}>Edit cost / price</Text>
                </Pressable>
              </View>

              {editingCrop === item.crop ? (
                <View style={styles.editBox}>
                  <View style={styles.inputRow}>
                    <View style={styles.fieldCol}>
                      <Text style={styles.label}>Cost / acre (₹)</Text>
                      <TextInput value={costText} onChangeText={setCostText} keyboardType="numeric" style={styles.input} />
                    </View>
                    <View style={styles.fieldCol}>
                      <Text style={styles.label}>Price / qtl (₹)</Text>
                      <TextInput value={priceText} onChangeText={setPriceText} keyboardType="numeric" style={styles.input} />
                    </View>
                  </View>
                  <Pressable onPress={() => applyOverride(item.crop)} style={styles.saveBtn}>
                    <Text style={styles.saveBtnText}>Apply local rates</Text>
                  </Pressable>
                </View>
              ) : null}
            </GlassCard>
          );
        })}

        <Text style={styles.disclaimer}>
          Disclaimer: Yields and returns are estimates based on soil/weather suitability and editable reference assumptions, never guaranteed outcomes. {CROPS.length} crops evaluated.
        </Text>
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
    fontSize: 15,
    fontWeight: "800",
    color: colors.primary,
  },
  inputRow: {
    marginTop: 12,
    flexDirection: "row",
    gap: 10,
  },
  fieldCol: {
    flex: 1,
  },
  label: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.textSecondary,
    marginBottom: 6,
  },
  input: {
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    paddingHorizontal: 12,
    fontSize: 15,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 44,
  },
  stepBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  stepText: {
    fontSize: 18,
    fontWeight: "800",
    color: colors.primary,
  },
  stepVal: {
    flex: 1,
    textAlign: "center",
    fontSize: 15,
    fontWeight: "800",
    color: colors.textPrimary,
  },
  chipRow: {
    flexDirection: "row",
    gap: 8,
  },
  chip: {
    flex: 1,
    minHeight: 40,
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  chipActive: {
    backgroundColor: colors.primary,
  },
  chipText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.primary,
  },
  chipTextActive: {
    color: colors.white,
  },
  compareScroll: {
    gap: 10,
    paddingVertical: 2,
  },
  compareCard: {
    width: 240,
    gap: 6,
  },
  compareTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: colors.textPrimary,
  },
  compareLine: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  compareProfit: {
    fontSize: 14,
    fontWeight: "800",
    marginTop: 2,
  },
  compareMeta: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.primary,
  },
  titleBlock: {
    flex: 1,
  },
  cropTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: colors.textPrimary,
  },
  cropSub: {
    marginTop: 2,
    fontSize: 14,
    fontWeight: "700",
    color: colors.primary,
  },
  detailGrid: {
    marginTop: 10,
    backgroundColor: colors.accentSoft,
    borderRadius: 12,
    padding: 10,
    gap: 4,
  },
  detailText: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.textPrimary,
  },
  reasonLine: {
    marginTop: 6,
    fontSize: 13,
    lineHeight: 19,
    color: colors.textSecondary,
  },
  cardActions: {
    marginTop: 12,
    flexDirection: "row",
    gap: 8,
  },
  smallBtn: {
    flex: 1,
    minHeight: 40,
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  smallBtnActive: {
    backgroundColor: colors.primary,
  },
  smallBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.primary,
  },
  smallBtnTextActive: {
    color: colors.white,
  },
  editBox: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 10,
  },
  saveBtn: {
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  saveBtnText: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.white,
  },
  disclaimer: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.textSecondary,
  },
});
