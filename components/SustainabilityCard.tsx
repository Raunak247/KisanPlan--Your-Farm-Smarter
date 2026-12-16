import { Pressable, StyleSheet, Text, View } from "react-native";
import { useLanguage } from "../context/LanguageContext";
import type { SustainabilityResult, SustainabilitySnapshot } from "../logic/sustainabilityLogic";
import { colors } from "../theme/colors";
import { GlassCard } from "./ui";

export function SustainabilityCard({
  result,
  history,
  onOpenWhatIf,
  onOpenAssistant,
}: {
  result: SustainabilityResult;
  history: SustainabilitySnapshot[];
  onOpenWhatIf: () => void;
  onOpenAssistant: () => void;
}) {
  const { t } = useLanguage();
  const isStrong = result.grade === "Strong";
  const isFair = result.grade === "Fair";
  const badgeBg = isStrong ? colors.okSoft : isFair ? colors.warningSoft : colors.dangerSoft;
  const badgeFg = isStrong ? colors.accent : isFair ? colors.warning : colors.danger;

  return (
    <GlassCard>
      <View style={styles.headerRow}>
        <Text style={styles.kicker}>{t("sustainTitle", "Sustainability score")}</Text>
        <View style={[styles.badge, { backgroundColor: badgeBg }]}>
          <Text style={[styles.badgeText, { color: badgeFg }]}>{result.grade}</Text>
        </View>
      </View>

      <View style={styles.scoreRow}>
        <View style={styles.scoreCircle}>
          <Text style={styles.scoreNum}>{result.score}</Text>
          <Text style={styles.scoreOutOf}>/100</Text>
        </View>
        <View style={styles.scoreDetails}>
          <Text style={styles.savedValue}>
            {t("sustainSaved", "Est. water saved")}: ~{result.estimatedSavedLiters.toLocaleString()} L
          </Text>
          <Text style={styles.baseline}>{result.baselineLabel}</Text>
          {result.deltaFromLast != null ? (
            <Text style={styles.delta}>
              {result.deltaFromLast >= 0 ? `+${result.deltaFromLast}` : result.deltaFromLast} pts vs previous check
            </Text>
          ) : null}
        </View>
      </View>

      <View style={styles.breakdown}>
        {result.breakdown.map((item) => (
          <View key={item.label} style={styles.breakRow}>
            <Text style={styles.breakLabel}>{item.label}</Text>
            <Text style={styles.breakPts}>
              {item.points}/{item.maxPoints}
            </Text>
          </View>
        ))}
      </View>

      {history.length > 1 ? (
        <View style={styles.trendWrap}>
          <Text style={styles.trendLabel}>Recent score trend</Text>
          <View style={styles.trendBars}>
            {history.slice(-5).map((snap) => (
              <View key={snap.date} style={styles.trendCol}>
                <View style={styles.trendTrack}>
                  <View style={[styles.trendFill, { height: `${Math.max(10, snap.score)}%` }]} />
                </View>
                <Text style={styles.trendDate}>{snap.date.slice(5)}</Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      <View style={styles.actions}>
        <Pressable accessibilityRole="button" onPress={onOpenWhatIf} style={styles.actionBtn}>
          <Text style={styles.actionBtnText}>{t("whatIfTitle", "What-If simulator")}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={onOpenAssistant} style={styles.actionBtnPrimary}>
          <Text style={styles.actionBtnPrimaryText}>{t("assistantTitle", "AI farmer assistant")}</Text>
        </Pressable>
      </View>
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
  scoreRow: {
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  scoreCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  scoreNum: {
    fontSize: 24,
    fontWeight: "800",
    color: colors.primary,
  },
  scoreOutOf: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.textSecondary,
  },
  scoreDetails: {
    flex: 1,
  },
  savedValue: {
    fontSize: 15,
    fontWeight: "800",
    color: colors.textPrimary,
  },
  baseline: {
    marginTop: 2,
    fontSize: 13,
    color: colors.textSecondary,
  },
  delta: {
    marginTop: 4,
    fontSize: 13,
    fontWeight: "700",
    color: colors.accent,
  },
  breakdown: {
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 8,
    gap: 6,
  },
  breakRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  breakLabel: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  breakPts: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.textPrimary,
  },
  trendWrap: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  trendLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.textSecondary,
    marginBottom: 8,
  },
  trendBars: {
    flexDirection: "row",
    gap: 10,
    alignItems: "flex-end",
  },
  trendCol: {
    flex: 1,
    alignItems: "center",
  },
  trendTrack: {
    width: 14,
    height: 40,
    borderRadius: 7,
    backgroundColor: colors.primarySoft,
    justifyContent: "flex-end",
    overflow: "hidden",
  },
  trendFill: {
    width: "100%",
    backgroundColor: colors.accent,
    borderRadius: 7,
  },
  trendDate: {
    marginTop: 4,
    fontSize: 12,
    color: colors.textSecondary,
  },
  actions: {
    marginTop: 14,
    flexDirection: "row",
    gap: 10,
  },
  actionBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10,
  },
  actionBtnText: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.primary,
    textAlign: "center",
  },
  actionBtnPrimary: {
    flex: 1,
    minHeight: 46,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10,
  },
  actionBtnPrimaryText: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.white,
    textAlign: "center",
  },
});
