import { StyleSheet, Text, View } from "react-native";
import { useLanguage } from "../context/LanguageContext";
import type { AnomalyReport, AnomalySeverity } from "../logic/anomalyLogic";
import { colors } from "../theme/colors";
import { GlassCard } from "./ui";

const BADGE_STYLE: Record<AnomalySeverity, { bg: string; fg: string; key: string }> = {
  learning: { bg: colors.primarySoft, fg: colors.primary, key: "anomalyLearning" },
  normal: { bg: colors.okSoft, fg: colors.accent, key: "anomalyNormal" },
  warning: { bg: colors.warningSoft, fg: colors.warning, key: "anomalyWarning" },
  critical: { bg: colors.dangerSoft, fg: colors.danger, key: "anomalyCritical" },
};

export function AnomalyCard({ report }: { report: AnomalyReport }) {
  const { t } = useLanguage();
  const badge = BADGE_STYLE[report.status];

  return (
    <GlassCard>
      <View style={styles.headerRow}>
        <Text style={styles.kicker}>{t("anomalyTitle", "Sensor pattern & anomaly check")}</Text>
        <View style={[styles.badge, { backgroundColor: badge.bg }]}>
          <Text style={[styles.badgeText, { color: badge.fg }]}>{t(badge.key)}</Text>
        </View>
      </View>

      <Text style={styles.summary}>{report.summary}</Text>

      {report.baselineMean != null ? (
        <View style={styles.metaRow}>
          <Text style={styles.metaText}>
            Baseline avg: {report.baselineMean}%
            {report.baselineRange != null ? ` · Spread: ${report.baselineRange}%` : ""}
            {` · ${report.sampleCount} samples`}
          </Text>
        </View>
      ) : null}

      {report.findings.map((finding) => {
        const isCrit = finding.severity === "critical";
        return (
          <View
            key={finding.id}
            style={[
              styles.findingBox,
              {
                backgroundColor: isCrit ? colors.dangerSoft : colors.warningSoft,
                borderColor: isCrit ? "rgba(142, 42, 42, 0.25)" : "rgba(138, 90, 0, 0.25)",
              },
            ]}
          >
            <Text style={[styles.findingTitle, { color: isCrit ? colors.danger : colors.warning }]}>
              {finding.title}
            </Text>
            <Text style={styles.findingDetail}>{finding.detail}</Text>
          </View>
        );
      })}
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
  summary: {
    marginTop: 10,
    fontSize: 15,
    lineHeight: 21,
    color: colors.textPrimary,
    fontWeight: "600",
  },
  metaRow: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  metaText: {
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: "600",
  },
  findingBox: {
    marginTop: 10,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
  },
  findingTitle: {
    fontSize: 14,
    fontWeight: "800",
  },
  findingDetail: {
    marginTop: 4,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textPrimary,
  },
});
