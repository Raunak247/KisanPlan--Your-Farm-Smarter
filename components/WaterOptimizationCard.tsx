import { Pressable, StyleSheet, Text, View } from "react-native";
import { useLanguage } from "../context/LanguageContext";
import type { WaterConfig } from "../hooks/useWaterConfig";
import type { WaterOptimizationResult, WaterStatus } from "../logic/waterLogic";
import { colors } from "../theme/colors";
import { GlassCard } from "./ui";

const STATUS_STYLE: Record<WaterStatus, { bg: string; fg: string; label: string }> = {
  optimal: { bg: colors.okSoft, fg: colors.accent, label: "Optimal" },
  under: { bg: colors.warningSoft, fg: colors.warning, label: "Needs water" },
  over: { bg: colors.dangerSoft, fg: colors.danger, label: "Over-irrigated" },
  awaiting_pump: { bg: colors.primarySoft, fg: colors.primary, label: "Target ready" },
};

function StepControl({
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
    <View style={styles.controlRow}>
      <Text style={styles.controlLabel}>{label}</Text>
      <View style={styles.stepper}>
        <Pressable accessibilityRole="button" onPress={onMinus} style={styles.stepBtn}>
          <Text style={styles.stepBtnText}>−</Text>
        </Pressable>
        <Text style={styles.stepVal}>{valueText}</Text>
        <Pressable accessibilityRole="button" onPress={onPlus} style={styles.stepBtn}>
          <Text style={styles.stepBtnText}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

export function WaterOptimizationCard({
  result,
  config,
  onUpdateConfig,
}: {
  result: WaterOptimizationResult;
  config: WaterConfig;
  onUpdateConfig: (patch: Partial<WaterConfig>) => void;
}) {
  const { t } = useLanguage();
  const badge = STATUS_STYLE[result.status];
  const progressPct = Math.max(0, Math.min(100, result.ratioPct ?? 0));

  return (
    <GlassCard>
      <View style={styles.headerRow}>
        <Text style={styles.kicker}>{t("waterTitle", "Water optimization")}</Text>
        <View style={[styles.badge, { backgroundColor: badge.bg }]}>
          <Text style={[styles.badgeText, { color: badge.fg }]}>{badge.label}</Text>
        </View>
      </View>

      <View style={styles.metricsRow}>
        <View style={styles.metricBox}>
          <Text style={styles.metricLabel}>{t("waterRecommended", "Recommended today")}</Text>
          <Text style={styles.metricValue}>{result.recommendedLiters.toLocaleString()} L</Text>
          <Text style={styles.metricSub}>
            {result.recommendedMm} mm · ET₀ {result.et0Mm} mm
          </Text>
        </View>
        <View style={styles.metricBox}>
          <Text style={styles.metricLabel}>{t("waterApplied", "Estimated applied")}</Text>
          <Text style={styles.metricValue}>
            {result.appliedLiters != null ? `${result.appliedLiters.toLocaleString()} L` : "—"}
          </Text>
          <Text style={styles.metricSub}>
            {result.ratioPct != null ? `${result.ratioPct}% of target` : "ESP32 pump offline"}
          </Text>
        </View>
      </View>

      {result.appliedLiters != null ? (
        <View style={styles.barWrap}>
          <View style={styles.barTrack}>
            <View
              style={[
                styles.barFill,
                {
                  width: `${progressPct}%`,
                  backgroundColor:
                    result.status === "over"
                      ? colors.danger
                      : result.status === "under"
                        ? colors.warning
                        : colors.accent,
                },
              ]}
            />
          </View>
        </View>
      ) : null}

      <Text style={styles.reason}>{result.reason}</Text>

      <View style={styles.divider} />
      <StepControl
        label={t("waterArea", "Field area (acres)")}
        valueText={`${config.areaAcres} ac`}
        onMinus={() => onUpdateConfig({ areaAcres: config.areaAcres - 0.5 })}
        onPlus={() => onUpdateConfig({ areaAcres: config.areaAcres + 0.5 })}
      />
      <StepControl
        label={t("waterFlow", "Pump flow (L/min)")}
        valueText={`${config.pumpFlowLpm} L/m`}
        onMinus={() => onUpdateConfig({ pumpFlowLpm: config.pumpFlowLpm - 20 })}
        onPlus={() => onUpdateConfig({ pumpFlowLpm: config.pumpFlowLpm + 20 })}
      />
      <Text style={styles.footnote}>
        Applied water uses pump ON runtime × entered pump flow rate.
      </Text>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  kicker: {
    flex: 1,
    fontSize: 14,
    fontWeight: "700",
    color: colors.textSecondary,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: "800",
  },
  metricsRow: {
    marginTop: 12,
    flexDirection: "row",
    gap: 10,
  },
  metricBox: {
    flex: 1,
    backgroundColor: colors.accentSoft,
    borderRadius: 14,
    padding: 12,
  },
  metricLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.textSecondary,
  },
  metricValue: {
    marginTop: 4,
    fontSize: 20,
    fontWeight: "800",
    color: colors.primary,
  },
  metricSub: {
    marginTop: 2,
    fontSize: 12,
    color: colors.textSecondary,
  },
  barWrap: {
    marginTop: 10,
  },
  barTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primarySoft,
    overflow: "hidden",
  },
  barFill: {
    height: 8,
    borderRadius: 4,
  },
  reason: {
    marginTop: 10,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textPrimary,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 12,
  },
  controlRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 6,
  },
  controlLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.textSecondary,
  },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  stepBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  stepBtnText: {
    fontSize: 18,
    fontWeight: "800",
    color: colors.primary,
  },
  stepVal: {
    minWidth: 64,
    textAlign: "center",
    fontSize: 14,
    fontWeight: "800",
    color: colors.textPrimary,
  },
  footnote: {
    marginTop: 8,
    fontSize: 12,
    color: colors.textSecondary,
  },
});
