import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { BOTTOM_NAV_CLEARANCE } from "../components/BottomNavigation";
import { AppHeader, GlassCard, PrimaryButton, Screen } from "../components/ui";
import { useFarm } from "../context/FarmContext";
import { useLanguage } from "../context/LanguageContext";
import { usePlan } from "../context/PlanContext";
import { useRequireSession } from "../hooks/useRequireSession";
import { useWaterConfig } from "../hooks/useWaterConfig";
import { simulateScenario, type WhatIfParams } from "../logic/whatIfLogic";
import { colors } from "../theme/colors";
import { cropById, stageLabel } from "../types/farm";
import type { RootStackParamList } from "./WelcomeScreen";

type Props = NativeStackScreenProps<RootStackParamList, "WhatIf">;

const DEFAULT_PARAMS: WhatIfParams = {
  tempDeltaC: 0,
  rainDelayDays: 0,
  moistureDeltaPct: 0,
};

function ParamRow({
  label,
  valueText,
  onMinus,
  onPlus,
}: {
  label: string;
  valueText: string;
  onMinus: () => void;
  onPlus: () => void;
}) {
  return (
    <View style={styles.paramRow}>
      <Text style={styles.paramLabel}>{label}</Text>
      <View style={styles.stepper}>
        <Pressable accessibilityRole="button" onPress={onMinus} style={styles.stepBtn}>
          <Text style={styles.stepText}>−</Text>
        </Pressable>
        <Text style={styles.paramValue}>{valueText}</Text>
        <Pressable accessibilityRole="button" onPress={onPlus} style={styles.stepBtn}>
          <Text style={styles.stepText}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

export function WhatIfScreen({ navigation }: Props) {
  const { profile } = useFarm();
  const { weather, soil, moisture } = usePlan();
  const { t } = useLanguage();
  const { config } = useWaterConfig();
  useRequireSession();

  const [params, setParams] = useState<WhatIfParams>(DEFAULT_PARAMS);
  const crop = profile ? cropById(profile.crop) : null;

  const comparison = useMemo(() => {
    if (!profile || !weather || !soil) {
      return null;
    }
    return simulateScenario({
      weather,
      soil,
      moisture,
      crop: profile.crop,
      stage: profile.stage,
      areaAcres: config.areaAcres,
      pumpFlowLpm: config.pumpFlowLpm,
      params,
    });
  }, [profile, weather, soil, moisture, config.areaAcres, config.pumpFlowLpm, params]);

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <AppHeader
          title={t("whatIfTitle", "What-If simulator")}
          subtitle={t("whatIfSubtitle", "Test weather or moisture changes")}
          onBack={() => navigation.goBack()}
        />

        {!profile || !crop || !comparison ? (
          <GlassCard>
            <Text style={styles.empty}>
              Set up your field and load weather on Home first to run What-If simulations.
            </Text>
            <View style={styles.actionGap}>
              <PrimaryButton label="Back to dashboard" onPress={() => navigation.navigate("Dashboard")} />
            </View>
          </GlassCard>
        ) : (
          <View style={styles.stack}>
            <GlassCard>
              <View style={styles.simHeader}>
                <Text style={styles.kicker}>
                  {crop.name} · {stageLabel(profile.stage)}
                </Text>
                <View style={styles.simBadge}>
                  <Text style={styles.simBadgeText}>SIMULATION</Text>
                </View>
              </View>

              <View style={styles.presets}>
                <Pressable
                  onPress={() => setParams({ tempDeltaC: 5, rainDelayDays: 0, moistureDeltaPct: 0 })}
                  style={styles.presetChip}
                >
                  <Text style={styles.presetText}>+5°C Heat</Text>
                </Pressable>
                <Pressable
                  onPress={() => setParams({ tempDeltaC: 0, rainDelayDays: 3, moistureDeltaPct: 0 })}
                  style={styles.presetChip}
                >
                  <Text style={styles.presetText}>Rain delayed 3d</Text>
                </Pressable>
                <Pressable
                  onPress={() => setParams({ tempDeltaC: 0, rainDelayDays: 0, moistureDeltaPct: -15 })}
                  style={styles.presetChip}
                >
                  <Text style={styles.presetText}>−15% Moisture</Text>
                </Pressable>
                <Pressable
                  onPress={() => setParams(DEFAULT_PARAMS)}
                  style={styles.resetChip}
                >
                  <Text style={styles.resetText}>{t("whatIfReset", "Reset")}</Text>
                </Pressable>
              </View>

              <ParamRow
                label="Temperature change"
                valueText={`${params.tempDeltaC >= 0 ? "+" : ""}${params.tempDeltaC}°C`}
                onMinus={() => setParams((p) => ({ ...p, tempDeltaC: Math.max(-5, p.tempDeltaC - 1) }))}
                onPlus={() => setParams((p) => ({ ...p, tempDeltaC: Math.min(8, p.tempDeltaC + 1) }))}
              />
              <ParamRow
                label="Rainfall delayed"
                valueText={`${params.rainDelayDays} days`}
                onMinus={() => setParams((p) => ({ ...p, rainDelayDays: Math.max(0, p.rainDelayDays - 1) }))}
                onPlus={() => setParams((p) => ({ ...p, rainDelayDays: Math.min(5, p.rainDelayDays + 1) }))}
              />
              <ParamRow
                label="Soil moisture change"
                valueText={`${params.moistureDeltaPct >= 0 ? "+" : ""}${params.moistureDeltaPct}%`}
                onMinus={() =>
                  setParams((p) => ({ ...p, moistureDeltaPct: Math.max(-25, p.moistureDeltaPct - 5) }))
                }
                onPlus={() =>
                  setParams((p) => ({ ...p, moistureDeltaPct: Math.min(25, p.moistureDeltaPct + 5) }))
                }
              />
            </GlassCard>

            <GlassCard>
              <Text style={styles.kicker}>Current vs. Simulated 7-day impact</Text>

              <View style={styles.compareRow}>
                <Text style={styles.compareLabel}>Irrigation days needed</Text>
                <Text style={styles.compareValue}>
                  {comparison.baselinePumpDays} → {comparison.simulatedPumpDays} days
                </Text>
              </View>
              <View style={styles.compareRow}>
                <Text style={styles.compareLabel}>Today water target</Text>
                <Text style={styles.compareValue}>
                  {comparison.baselineWater.recommendedLiters.toLocaleString()} L →{" "}
                  {comparison.simulatedWater.recommendedLiters.toLocaleString()} L
                </Text>
              </View>
              <View style={styles.compareRow}>
                <Text style={styles.compareLabel}>Day 7 est. moisture</Text>
                <Text style={styles.compareValue}>
                  {comparison.baselineDay7Moisture ?? "—"}% → {comparison.simulatedDay7Moisture ?? "—"}%
                </Text>
              </View>
              <View style={styles.compareRow}>
                <Text style={styles.compareLabel}>Suitable spray days</Text>
                <Text style={styles.compareValue}>
                  {comparison.baselineSprayDays} → {comparison.simulatedSprayDays} days
                </Text>
              </View>
            </GlassCard>

            <GlassCard>
              <Text style={styles.kicker}>Simulated 7-day moisture outlook</Text>
              {comparison.simulatedPlan.days.map((day) => (
                <View key={day.date} style={styles.dayRow}>
                  <Text style={styles.dayName}>{day.weekday.slice(0, 3)}</Text>
                  <View style={styles.dayTrack}>
                    <View
                      style={[
                        styles.dayFill,
                        { width: `${Math.max(5, Math.min(100, day.moistureUsed ?? 0))}%` },
                      ]}
                    />
                  </View>
                  <Text style={styles.dayPct}>
                    {day.moistureUsed != null ? `${day.moistureUsed}%` : "—"}
                  </Text>
                  <View
                    style={[
                      styles.motorTag,
                      {
                        backgroundColor:
                          day.irrigation.motor === "ON" ? colors.warningSoft : colors.okSoft,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.motorTagText,
                        {
                          color: day.irrigation.motor === "ON" ? colors.warning : colors.accent,
                        },
                      ]}
                    >
                      {day.irrigation.decided ? day.irrigation.motor : "—"}
                    </Text>
                  </View>
                </View>
              ))}
              <Text style={styles.note}>
                Simulation only — real farm data and ESP32 settings are never changed.
              </Text>
            </GlassCard>
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 20,
    paddingBottom: BOTTOM_NAV_CLEARANCE,
  },
  stack: {
    gap: 12,
  },
  empty: {
    fontSize: 16,
    lineHeight: 22,
    color: colors.textPrimary,
  },
  actionGap: {
    marginTop: 14,
  },
  simHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  kicker: {
    fontSize: 15,
    fontWeight: "800",
    color: colors.primary,
  },
  simBadge: {
    backgroundColor: colors.warningSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  simBadgeText: {
    fontSize: 12,
    fontWeight: "800",
    color: colors.warning,
  },
  presets: {
    marginTop: 12,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  presetChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
  },
  presetText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.primary,
  },
  resetChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: colors.dangerSoft,
  },
  resetText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.danger,
  },
  paramRow: {
    marginTop: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  paramLabel: {
    flex: 1,
    fontSize: 15,
    fontWeight: "600",
    color: colors.textPrimary,
  },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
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
    fontSize: 19,
    fontWeight: "800",
    color: colors.primary,
  },
  paramValue: {
    minWidth: 68,
    textAlign: "center",
    fontSize: 15,
    fontWeight: "800",
    color: colors.textPrimary,
  },
  compareRow: {
    marginTop: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
  },
  compareLabel: {
    fontSize: 14,
    color: colors.textSecondary,
    flex: 1,
  },
  compareValue: {
    fontSize: 15,
    fontWeight: "800",
    color: colors.textPrimary,
  },
  dayRow: {
    marginTop: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  dayName: {
    width: 34,
    fontSize: 13,
    fontWeight: "700",
    color: colors.textSecondary,
  },
  dayTrack: {
    flex: 1,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.primarySoft,
    overflow: "hidden",
  },
  dayFill: {
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.accent,
  },
  dayPct: {
    width: 40,
    textAlign: "right",
    fontSize: 13,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  motorTag: {
    minWidth: 42,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    alignItems: "center",
  },
  motorTagText: {
    fontSize: 12,
    fontWeight: "800",
  },
  note: {
    marginTop: 12,
    fontSize: 13,
    color: colors.textSecondary,
  },
});
