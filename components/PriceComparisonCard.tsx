import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors } from "../theme/colors";
import { radius, spacing } from "../theme/tokens";
import { GlassCard, SourceBadge } from "./ui";

export type MandiQuoteDisplay = {
  id: string;
  mandiName: string;
  district: string;
  crop: string;
  minPrice: number | null;
  maxPrice: number | null;
  modalPrice: number;
  transportPerQtl: number;
  netPerQtl: number;
  updatedAt: string;
  sourceLabel: string;
  isLive: boolean;
  onDelete?: () => void;
};

export function PriceComparisonCard({
  item,
  isBest,
}: {
  item: MandiQuoteDisplay;
  isBest?: boolean;
}) {
  return (
    <GlassCard style={isBest ? styles.bestCard : undefined}>
      <View style={styles.header}>
        <View style={styles.titleWrap}>
          <Text style={styles.mandiName} maxFontSizeMultiplier={1.2}>
            {item.mandiName}
          </Text>
          <Text style={styles.sub} maxFontSizeMultiplier={1.2}>
            {item.district} · {item.crop}
          </Text>
        </View>
        <View style={styles.badges}>
          {isBest ? <SourceBadge label="Best net return" tone="ok" /> : null}
          <SourceBadge label={item.sourceLabel} tone={item.isLive ? "primary" : "neutral"} />
        </View>
      </View>

      <View style={styles.priceGrid}>
        <View style={styles.priceCell}>
          <Text style={styles.cellLabel}>Modal / qtl</Text>
          <Text style={styles.cellVal}>₹{item.modalPrice.toLocaleString()}</Text>
        </View>
        <View style={styles.priceCell}>
          <Text style={styles.cellLabel}>Min – Max</Text>
          <Text style={styles.cellValSmall}>
            {item.minPrice != null && item.maxPrice != null
              ? `₹${item.minPrice.toLocaleString()}–₹${item.maxPrice.toLocaleString()}`
              : "—"}
          </Text>
        </View>
        <View style={styles.priceCell}>
          <Text style={styles.cellLabel}>Net after ₹{item.transportPerQtl}</Text>
          <Text style={[styles.cellVal, { color: colors.accent }]}>
            ₹{item.netPerQtl.toLocaleString()}
          </Text>
        </View>
      </View>

      <View style={styles.footer}>
        <Text style={styles.updated}>Updated: {item.updatedAt}</Text>
        {item.onDelete ? (
          <Pressable accessibilityRole="button" onPress={item.onDelete} hitSlop={8}>
            <Text style={styles.deleteText}>Remove</Text>
          </Pressable>
        ) : null}
      </View>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  bestCard: {
    borderColor: colors.accent,
    borderWidth: 1.5,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: spacing.sm,
  },
  titleWrap: {
    flex: 1,
  },
  mandiName: {
    fontSize: 16,
    fontWeight: "800",
    color: colors.textPrimary,
  },
  sub: {
    marginTop: 2,
    fontSize: 13,
    color: colors.textSecondary,
  },
  badges: {
    alignItems: "flex-end",
    gap: 4,
  },
  priceGrid: {
    marginTop: spacing.md,
    flexDirection: "row",
    gap: 8,
  },
  priceCell: {
    flex: 1,
    backgroundColor: colors.accentSoft,
    borderRadius: radius.md,
    padding: 10,
  },
  cellLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: "700",
  },
  cellVal: {
    marginTop: 4,
    fontSize: 16,
    fontWeight: "800",
    color: colors.primary,
  },
  cellValSmall: {
    marginTop: 4,
    fontSize: 13,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  footer: {
    marginTop: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  updated: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  deleteText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.danger,
  },
});
