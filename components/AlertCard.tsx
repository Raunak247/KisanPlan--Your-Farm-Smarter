import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { FarmAlert } from "../logic/plannerLogic";
import { colors } from "../theme/colors";
import { GlassCard } from "./ui";

const TONE = {
  danger: { bg: colors.dangerSoft, fg: colors.danger, border: "rgba(142, 42, 42, 0.25)", icon: "alert-circle" as const },
  warning: { bg: colors.warningSoft, fg: colors.warning, border: "rgba(138, 90, 0, 0.25)", icon: "warning" as const },
  info: { bg: colors.accentSoft, fg: colors.primary, border: "rgba(72, 161, 77, 0.25)", icon: "information-circle" as const },
  ok: { bg: colors.okSoft, fg: colors.accent, border: "rgba(72, 161, 77, 0.25)", icon: "checkmark-circle" as const },
} as const;

export function AlertCard({ alerts }: { alerts: FarmAlert[] }) {
  const [first, ...rest] = alerts;

  return (
    <GlassCard>
      <View style={styles.headerRow}>
        <Ionicons name="notifications-outline" size={18} color={colors.primary} />
        <Text style={styles.kicker}>Today's Alerts</Text>
      </View>

      {first ? (
        <View
          style={[
            styles.banner,
            { backgroundColor: TONE[first.tone].bg, borderColor: TONE[first.tone].border },
          ]}
        >
          <View style={styles.titleRow}>
            <Ionicons name={TONE[first.tone].icon} size={18} color={TONE[first.tone].fg} />
            <Text style={[styles.title, { color: TONE[first.tone].fg }]}>{first.title}</Text>
          </View>
          <Text style={styles.message}>{first.message}</Text>
        </View>
      ) : (
        <Text style={styles.message}>No alert yet.</Text>
      )}

      {rest.map((alert) => (
        <View
          key={alert.id}
          style={[
            styles.extraCard,
            { backgroundColor: TONE[alert.tone].bg, borderColor: TONE[alert.tone].border },
          ]}
        >
          <View style={styles.titleRow}>
            <Ionicons name={TONE[alert.tone].icon} size={16} color={TONE[alert.tone].fg} />
            <Text style={[styles.extraTitle, { color: TONE[alert.tone].fg }]}>{alert.title}</Text>
          </View>
          <Text style={styles.extraMessage}>{alert.message}</Text>
        </View>
      ))}
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 2,
  },
  kicker: {
    fontSize: 15,
    fontWeight: "800",
    color: colors.primary,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  banner: {
    marginTop: 10,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
  },
  title: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "800",
  },
  message: {
    marginTop: 6,
    fontSize: 15,
    lineHeight: 21,
    color: colors.textPrimary,
  },
  extraCard: {
    marginTop: 10,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
  },
  extraTitle: {
    fontSize: 14,
    fontWeight: "800",
  },
  extraMessage: {
    marginTop: 4,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textPrimary,
  },
});
