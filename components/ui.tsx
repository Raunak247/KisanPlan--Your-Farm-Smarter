import type { ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { LanguageSelectorPill } from "./LanguageSelector";
import { colors } from "../theme/colors";
import { radius, spacing, typography } from "../theme/tokens";

export function Screen({ children }: { children: ReactNode }) {
  return (
    <SafeAreaView style={styles.safe}>
      <View pointerEvents="none" style={styles.wash}>
        <View style={styles.blobA} />
        <View style={styles.blobB} />
      </View>
      <View style={styles.body}>{children}</View>
    </SafeAreaView>
  );
}

export function GlassCard({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function PrimaryButton({
  label,
  onPress,
  disabled,
  icon,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: Boolean(disabled) }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        disabled && styles.buttonDisabled,
        pressed && !disabled && styles.pressed,
      ]}
    >
      <Text style={styles.buttonText} maxFontSizeMultiplier={1.2}>
        {label}
      </Text>
      {icon ? <Ionicons name={icon} size={20} color={colors.white} /> : null}
    </Pressable>
  );
}

export function SecondaryButton({
  label,
  onPress,
  disabled,
  icon,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  icon?: keyof typeof MaterialCommunityIcons.glyphMap;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.secondary,
        disabled && styles.buttonDisabled,
        pressed && !disabled && styles.pressed,
      ]}
    >
      {icon ? (
        <MaterialCommunityIcons name={icon} size={20} color={colors.primary} />
      ) : null}
      <Text style={styles.secondaryText} maxFontSizeMultiplier={1.2}>
        {label}
      </Text>
    </Pressable>
  );
}

export function AppHeader({
  title,
  subtitle,
  onBack,
  onRefresh,
  refreshing,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  onRefresh?: () => void;
  refreshing?: boolean;
}) {
  return (
    <View style={styles.header}>
      <View style={styles.headerSide}>
        {onBack ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            onPress={onBack}
            hitSlop={8}
            style={styles.iconButton}
          >
            <Ionicons name="arrow-back" size={22} color={colors.primary} />
          </Pressable>
        ) : (
          <View style={styles.logoMark}>
            <MaterialCommunityIcons name="sprout" size={18} color={colors.white} />
          </View>
        )}
      </View>
      <View style={styles.headerText}>
        <Text style={styles.headerTitle} maxFontSizeMultiplier={1.2} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={styles.headerSubtitle} maxFontSizeMultiplier={1.2} numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <View style={styles.headerRight}>
        <LanguageSelectorPill />
        {onRefresh ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Refresh weather"
            onPress={onRefresh}
            hitSlop={8}
            style={styles.iconButton}
          >
            {refreshing ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              <Ionicons name="refresh" size={20} color={colors.primary} />
            )}
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

export type ToneKind = "primary" | "ok" | "warning" | "danger" | "neutral";

const TONE_MAP: Record<ToneKind, { bg: string; fg: string; border: string }> = {
  primary: { bg: colors.primarySoft, fg: colors.primary, border: "rgba(30, 77, 43, 0.20)" },
  ok: { bg: colors.okSoft, fg: colors.accent, border: "rgba(72, 161, 77, 0.25)" },
  warning: { bg: colors.warningSoft, fg: colors.warning, border: "rgba(138, 90, 0, 0.25)" },
  danger: { bg: colors.dangerSoft, fg: colors.danger, border: "rgba(142, 42, 42, 0.25)" },
  neutral: { bg: colors.accentSoft, fg: colors.textSecondary, border: colors.border },
};

export function SourceBadge({
  label,
  tone = "primary",
}: {
  label: string;
  tone?: ToneKind;
}) {
  const palette = TONE_MAP[tone];
  return (
    <View style={[extStyles.badge, { backgroundColor: palette.bg, borderColor: palette.border }]}>
      <Text style={[extStyles.badgeText, { color: palette.fg }]} maxFontSizeMultiplier={1.2}>
        {label}
      </Text>
    </View>
  );
}

export function SectionHeader({
  title,
  subtitle,
  actionLabel,
  onAction,
}: {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={extStyles.sectionRow}>
      <View style={extStyles.sectionText}>
        <Text style={typography.sectionTitle} maxFontSizeMultiplier={1.2}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={typography.caption} maxFontSizeMultiplier={1.2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {actionLabel && onAction ? (
        <Pressable accessibilityRole="button" onPress={onAction} hitSlop={8}>
          <Text style={extStyles.sectionAction} maxFontSizeMultiplier={1.2}>
            {actionLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function MetricCard({
  label,
  value,
  hint,
  tone = "primary",
  icon,
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: ToneKind;
  icon?: keyof typeof MaterialCommunityIcons.glyphMap;
}) {
  const palette = TONE_MAP[tone];
  return (
    <View style={[extStyles.metricCard, { borderColor: palette.border }]}>
      <View style={extStyles.metricHead}>
        <Text style={extStyles.metricLabel} maxFontSizeMultiplier={1.2} numberOfLines={2}>
          {label}
        </Text>
        {icon ? <MaterialCommunityIcons name={icon} size={18} color={palette.fg} /> : null}
      </View>
      <Text style={[extStyles.metricValue, { color: palette.fg }]} maxFontSizeMultiplier={1.2}>
        {value}
      </Text>
      {hint ? (
        <Text style={extStyles.metricHint} maxFontSizeMultiplier={1.2} numberOfLines={2}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

export function FeatureCard({
  title,
  description,
  summary,
  badgeText,
  badgeTone = "primary",
  icon,
  onPress,
}: {
  title: string;
  description: string;
  summary: string;
  badgeText?: string;
  badgeTone?: ToneKind;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  onPress: () => void;
}) {
  const palette = TONE_MAP[badgeTone];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      style={({ pressed }) => [extStyles.featureCard, pressed && styles.pressed]}
    >
      <View style={extStyles.featureTop}>
        <View style={[extStyles.featureIconBox, { backgroundColor: palette.bg }]}>
          <MaterialCommunityIcons name={icon} size={22} color={palette.fg} />
        </View>
        <View style={extStyles.featureTitleWrap}>
          <Text style={extStyles.featureTitle} maxFontSizeMultiplier={1.2} numberOfLines={1}>
            {title}
          </Text>
          <Text style={extStyles.featureDesc} maxFontSizeMultiplier={1.2} numberOfLines={2}>
            {description}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
      </View>
      <View style={extStyles.featureFooter}>
        <Text style={extStyles.featureSummary} maxFontSizeMultiplier={1.2} numberOfLines={2}>
          {summary}
        </Text>
        {badgeText ? <SourceBadge label={badgeText} tone={badgeTone} /> : null}
      </View>
    </Pressable>
  );
}

export function InsightCard({
  title,
  body,
  tone = "primary",
  badge,
  footer,
}: {
  title: string;
  body: string;
  tone?: ToneKind;
  badge?: string;
  footer?: string;
}) {
  const palette = TONE_MAP[tone];
  return (
    <View style={[extStyles.insight, { backgroundColor: palette.bg, borderColor: palette.border }]}>
      <View style={extStyles.insightHead}>
        <Text style={[extStyles.insightTitle, { color: palette.fg }]} maxFontSizeMultiplier={1.2}>
          {title}
        </Text>
        {badge ? <SourceBadge label={badge} tone={tone} /> : null}
      </View>
      <Text style={extStyles.insightBody} maxFontSizeMultiplier={1.2}>
        {body}
      </Text>
      {footer ? (
        <Text style={extStyles.insightFooter} maxFontSizeMultiplier={1.2}>
          {footer}
        </Text>
      ) : null}
    </View>
  );
}

export function EmptyState({
  icon = "sprout-outline",
  title,
  message,
  actionLabel,
  onAction,
}: {
  icon?: keyof typeof MaterialCommunityIcons.glyphMap;
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <GlassCard style={extStyles.stateCard}>
      <View style={extStyles.stateIconWrap}>
        <MaterialCommunityIcons name={icon} size={28} color={colors.primary} />
      </View>
      <Text style={extStyles.stateTitle} maxFontSizeMultiplier={1.2}>
        {title}
      </Text>
      <Text style={extStyles.stateMessage} maxFontSizeMultiplier={1.2}>
        {message}
      </Text>
      {actionLabel && onAction ? (
        <View style={extStyles.stateAction}>
          <PrimaryButton label={actionLabel} onPress={onAction} />
        </View>
      ) : null}
    </GlassCard>
  );
}

export function LoadingState({ message }: { message: string }) {
  return (
    <GlassCard style={extStyles.loadingCard}>
      <ActivityIndicator color={colors.primary} />
      <Text style={extStyles.loadingText} maxFontSizeMultiplier={1.2}>
        {message}
      </Text>
    </GlassCard>
  );
}

export function ErrorState({
  title,
  message,
  retryLabel = "Try again",
  onRetry,
}: {
  title: string;
  message: string;
  retryLabel?: string;
  onRetry?: () => void;
}) {
  return (
    <View style={extStyles.errorBox}>
      <Text style={extStyles.errorTitle} maxFontSizeMultiplier={1.2}>
        {title}
      </Text>
      <Text style={extStyles.errorMessage} maxFontSizeMultiplier={1.2}>
        {message}
      </Text>
      {onRetry ? (
        <Pressable accessibilityRole="button" onPress={onRetry} style={extStyles.retryBtn}>
          <Text style={extStyles.retryText}>{retryLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  wash: {
    ...StyleSheet.absoluteFill,
  },
  blobA: {
    position: "absolute",
    top: -80,
    right: -60,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: colors.accentSoft,
  },
  blobB: {
    position: "absolute",
    bottom: 40,
    left: -80,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: colors.primarySoft,
  },
  body: {
    flex: 1,
  },
  card: {
    backgroundColor: colors.glass,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    padding: 16,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 3,
  },
  button: {
    minHeight: 54,
    borderRadius: 14,
    backgroundColor: colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 16,
  },
  buttonDisabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.9,
  },
  buttonText: {
    color: colors.white,
    fontSize: 17,
    fontWeight: "700",
  },
  secondary: {
    minHeight: 52,
    borderRadius: 14,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 16,
  },
  secondaryText: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: "700",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 14,
  },
  headerSide: {
    width: 42,
    alignItems: "center",
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  headerText: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  headerSubtitle: {
    marginTop: 2,
    fontSize: 14,
    lineHeight: 18,
    color: colors.textSecondary,
  },
  logoMark: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  iconButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.border,
  },
});

const extStyles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignSelf: "flex-start",
  },
  badgeText: {
    fontSize: 12,
    fontWeight: "800",
  },
  sectionRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  sectionText: {
    flex: 1,
  },
  sectionAction: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.primary,
  },
  metricCard: {
    flex: 1,
    backgroundColor: colors.glass,
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.md,
    gap: 4,
  },
  metricHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 4,
  },
  metricLabel: {
    flex: 1,
    fontSize: 12,
    fontWeight: "700",
    color: colors.textSecondary,
  },
  metricValue: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: "800",
  },
  metricHint: {
    fontSize: 12,
    lineHeight: 16,
    color: colors.textSecondary,
  },
  featureCard: {
    backgroundColor: colors.glass,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    padding: spacing.lg,
    gap: spacing.md,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 2,
  },
  featureTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  featureIconBox: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  featureTitleWrap: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: colors.textPrimary,
  },
  featureDesc: {
    marginTop: 2,
    fontSize: 13,
    lineHeight: 18,
    color: colors.textSecondary,
  },
  featureFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  featureSummary: {
    flex: 1,
    fontSize: 14,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  insight: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.md,
    gap: 6,
  },
  insightHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  insightTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: "800",
  },
  insightBody: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textPrimary,
  },
  insightFooter: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: "600",
  },
  stateCard: {
    alignItems: "center",
    paddingVertical: spacing.xxl,
  },
  stateIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.md,
  },
  stateTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: colors.textPrimary,
    textAlign: "center",
  },
  stateMessage: {
    marginTop: 6,
    fontSize: 15,
    lineHeight: 22,
    color: colors.textSecondary,
    textAlign: "center",
  },
  stateAction: {
    marginTop: spacing.lg,
    width: "100%",
  },
  loadingCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  loadingText: {
    flex: 1,
    fontSize: 15,
    fontWeight: "600",
    color: colors.textPrimary,
  },
  errorBox: {
    backgroundColor: colors.dangerSoft,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: "rgba(142, 42, 42, 0.25)",
    padding: spacing.lg,
    gap: 6,
  },
  errorTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: colors.danger,
  },
  errorMessage: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textPrimary,
  },
  retryBtn: {
    marginTop: 6,
    alignSelf: "flex-start",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radius.md,
    backgroundColor: colors.white,
  },
  retryText: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.danger,
  },
});
