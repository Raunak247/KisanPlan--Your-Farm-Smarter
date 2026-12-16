import { StyleSheet, Text, View } from "react-native";
import { colors } from "../theme/colors";
import { radius, spacing } from "../theme/tokens";
import { GlassCard, SourceBadge, type ToneKind } from "./ui";

export type ChartBarItem = {
  label: string;
  value: number;
  valueLabel: string;
  tone?: ToneKind;
};

const BAR_COLOR: Record<ToneKind, string> = {
  primary: colors.primary,
  ok: colors.accent,
  warning: colors.warning,
  danger: colors.danger,
  neutral: colors.primarySoil,
};

export function ChartCard({
  title,
  subtitle,
  badgeText,
  badgeTone = "neutral",
  bars,
  footer,
}: {
  title: string;
  subtitle?: string;
  badgeText?: string;
  badgeTone?: ToneKind;
  bars: ChartBarItem[];
  footer?: string;
}) {
  const maxVal = Math.max(1, ...bars.map((b) => Math.abs(b.value)));

  return (
    <GlassCard>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.title} maxFontSizeMultiplier={1.2}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={styles.subtitle} maxFontSizeMultiplier={1.2}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {badgeText ? <SourceBadge label={badgeText} tone={badgeTone} /> : null}
      </View>

      <View style={styles.list}>
        {bars.map((bar, idx) => {
          const widthPct = Math.max(6, Math.min(100, Math.round((Math.abs(bar.value) / maxVal) * 100)));
          const barColor = BAR_COLOR[bar.tone ?? "ok"];
          return (
            <View key={`${bar.label}-${idx}`} style={styles.row}>
              <View style={styles.rowLabels}>
                <Text style={styles.barLabel} maxFontSizeMultiplier={1.2} numberOfLines={1}>
                  {bar.label}
                </Text>
                <Text style={styles.barValue} maxFontSizeMultiplier={1.2}>
                  {bar.valueLabel}
                </Text>
              </View>
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${widthPct}%`, backgroundColor: barColor }]} />
              </View>
            </View>
          );
        })}
      </View>

      {footer ? (
        <Text style={styles.footer} maxFontSizeMultiplier={1.2}>
          {footer}
        </Text>
      ) : null}
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: "800",
    color: colors.textPrimary,
  },
  subtitle: {
    marginTop: 2,
    fontSize: 13,
    color: colors.textSecondary,
  },
  list: {
    marginTop: spacing.md,
    gap: 10,
  },
  row: {
    gap: 5,
  },
  rowLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  barLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: colors.textPrimary,
  },
  barValue: {
    fontSize: 13,
    fontWeight: "800",
    color: colors.primary,
  },
  track: {
    height: 10,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    overflow: "hidden",
  },
  fill: {
    height: 10,
    borderRadius: radius.pill,
  },
  footer: {
    marginTop: spacing.md,
    fontSize: 12,
    color: colors.textSecondary,
  },
});
