import { StyleSheet, Text, View } from "react-native";
import { colors } from "../theme/colors";
import { radius, spacing } from "../theme/tokens";
import { GlassCard, SourceBadge, type ToneKind } from "./ui";

export function ProfitSummaryCard({
  title,
  badgeText,
  badgeTone = "neutral",
  income,
  expenses,
  net,
  extraLeftLabel,
  extraLeftValue,
  extraRightLabel,
  extraRightValue,
  footnote,
}: {
  title: string;
  badgeText?: string;
  badgeTone?: ToneKind;
  income: number;
  expenses: number;
  net: number;
  extraLeftLabel?: string;
  extraLeftValue?: string;
  extraRightLabel?: string;
  extraRightValue?: string;
  footnote?: string;
}) {
  const isProfit = net >= 0;

  return (
    <GlassCard>
      <View style={styles.header}>
        <Text style={styles.title} maxFontSizeMultiplier={1.2}>
          {title}
        </Text>
        {badgeText ? <SourceBadge label={badgeText} tone={badgeTone} /> : null}
      </View>

      <View style={[styles.netBox, { backgroundColor: isProfit ? colors.okSoft : colors.dangerSoft }]}>
        <Text style={styles.netLabel}>{isProfit ? "Net profit" : "Net loss"}</Text>
        <Text style={[styles.netValue, { color: isProfit ? colors.primary : colors.danger }]}>
          {net < 0 ? `-₹${Math.abs(Math.round(net)).toLocaleString()}` : `₹${Math.round(net).toLocaleString()}`}
        </Text>
      </View>

      <View style={styles.splitRow}>
        <View style={styles.splitCell}>
          <Text style={styles.cellLabel}>Total income</Text>
          <Text style={[styles.cellValue, { color: colors.accent }]}>
            ₹{Math.round(income).toLocaleString()}
          </Text>
        </View>
        <View style={styles.splitCell}>
          <Text style={styles.cellLabel}>Total expenses</Text>
          <Text style={[styles.cellValue, { color: colors.danger }]}>
            ₹{Math.round(expenses).toLocaleString()}
          </Text>
        </View>
      </View>

      {extraLeftLabel && extraLeftValue ? (
        <View style={styles.splitRow}>
          <View style={styles.splitCell}>
            <Text style={styles.cellLabel}>{extraLeftLabel}</Text>
            <Text style={styles.cellValueSmall}>{extraLeftValue}</Text>
          </View>
          {extraRightLabel && extraRightValue ? (
            <View style={styles.splitCell}>
              <Text style={styles.cellLabel}>{extraRightLabel}</Text>
              <Text style={styles.cellValueSmall}>{extraRightValue}</Text>
            </View>
          ) : null}
        </View>
      ) : null}

      {footnote ? <Text style={styles.footnote}>{footnote}</Text> : null}
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.sm,
  },
  title: {
    flex: 1,
    fontSize: 16,
    fontWeight: "800",
    color: colors.textPrimary,
  },
  netBox: {
    marginTop: spacing.md,
    borderRadius: radius.lg,
    padding: spacing.md,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  netLabel: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  netValue: {
    fontSize: 22,
    fontWeight: "800",
  },
  splitRow: {
    marginTop: 10,
    flexDirection: "row",
    gap: 10,
  },
  splitCell: {
    flex: 1,
    backgroundColor: colors.accentSoft,
    borderRadius: radius.md,
    padding: 10,
  },
  cellLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.textSecondary,
  },
  cellValue: {
    marginTop: 4,
    fontSize: 17,
    fontWeight: "800",
  },
  cellValueSmall: {
    marginTop: 4,
    fontSize: 15,
    fontWeight: "800",
    color: colors.textPrimary,
  },
  footnote: {
    marginTop: 10,
    fontSize: 12,
    color: colors.textSecondary,
  },
});
