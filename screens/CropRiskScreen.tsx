import { ScrollView, StyleSheet, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { BOTTOM_NAV_CLEARANCE } from "../components/BottomNavigation";
import {
  AppHeader,
  EmptyState,
  GlassCard,
  SectionHeader,
  Screen,
  SourceBadge,
  type ToneKind,
} from "../components/ui";
import { useFarm } from "../context/FarmContext";
import { useFarmIntelligence } from "../context/FarmIntelligenceContext";
import { useLanguage } from "../context/LanguageContext";
import { useRequireSession } from "../hooks/useRequireSession";
import type { RiskSeverity } from "../logic/cropRiskLogic";
import { colors } from "../theme/colors";
import { cropById, stageLabel } from "../types/farm";
import type { RootStackParamList } from "./WelcomeScreen";

type Props = NativeStackScreenProps<RootStackParamList, "CropRisk">;

const SEV_TONE: Record<RiskSeverity, ToneKind> = {
  CRITICAL: "danger",
  HIGH: "danger",
  MODERATE: "warning",
  LOW: "ok",
};

export function CropRiskScreen({ navigation }: Props) {
  useRequireSession();
  const { profile } = useFarm();
  const { t } = useLanguage();
  const { cropRisks, riskHistory } = useFarmIntelligence();

  const crop = profile ? cropById(profile.crop) : null;

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <AppHeader
          title={t("cropRiskTitle", "Crop risk engine")}
          subtitle={crop && profile ? `${crop.name} · ${stageLabel(profile.stage)}` : "Early weather warnings"}
          onBack={() => navigation.goBack()}
        />

        {!profile || cropRisks.length === 0 ? (
          <EmptyState
            icon="shield-alert-outline"
            title="Weather & field needed"
            message="Set up your field location and refresh weather on Home to run predictive crop risk checks."
            actionLabel="Go to Home"
            onAction={() => navigation.navigate("Dashboard")}
          />
        ) : (
          <View style={styles.stack}>
            <SectionHeader title="Active risk timeline" subtitle="Updated from 7-day weather & soil drainage" />

            {cropRisks.map((risk) => {
              const tone = SEV_TONE[risk.severity];
              return (
                <GlassCard key={risk.id}>
                  <View style={styles.headerRow}>
                    <View style={styles.titleBlock}>
                      <Text style={styles.riskCategory}>{risk.category}</Text>
                      <Text style={styles.riskDay}>
                        {risk.dayLabel} · {risk.weatherInfo}
                      </Text>
                    </View>
                    <SourceBadge label={risk.severity} tone={tone} />
                  </View>

                  <Text style={styles.label}>Why flagged</Text>
                  <Text style={styles.body}>{risk.reason}</Text>

                  <Text style={styles.label}>Expected impact</Text>
                  <Text style={styles.body}>{risk.expectedImpact}</Text>

                  <View style={styles.actionBox}>
                    <Text style={styles.actionLabel}>Preventive action</Text>
                    <Text style={styles.actionText}>{risk.preventiveAction}</Text>
                  </View>

                  <Text style={styles.stamp}>Checked: {risk.updatedAt.slice(0, 16).replace("T", " ")}</Text>
                </GlassCard>
              );
            })}

            <SectionHeader title="Recent risk history" subtitle="Stored locally for offline review" />
            {riskHistory.length === 0 ? (
              <GlassCard>
                <Text style={styles.body}>No elevated weather risks recorded recently.</Text>
              </GlassCard>
            ) : (
              riskHistory.slice(0, 8).map((entry) => (
                <GlassCard key={entry.id} style={styles.histCard}>
                  <View style={styles.headerRow}>
                    <Text style={styles.histDate}>{entry.timestamp.slice(0, 10)}</Text>
                    <SourceBadge label={entry.topSeverity} tone={SEV_TONE[entry.topSeverity]} />
                  </View>
                  <Text style={styles.histSummary}>{entry.summary}</Text>
                </GlassCard>
              ))
            )}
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
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 8,
  },
  titleBlock: {
    flex: 1,
  },
  riskCategory: {
    fontSize: 16,
    fontWeight: "800",
    color: colors.textPrimary,
  },
  riskDay: {
    marginTop: 2,
    fontSize: 13,
    fontWeight: "600",
    color: colors.primary,
  },
  label: {
    marginTop: 10,
    fontSize: 12,
    fontWeight: "800",
    color: colors.textSecondary,
    textTransform: "uppercase",
  },
  body: {
    marginTop: 2,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textPrimary,
  },
  actionBox: {
    marginTop: 10,
    backgroundColor: colors.accentSoft,
    borderRadius: 12,
    padding: 10,
  },
  actionLabel: {
    fontSize: 12,
    fontWeight: "800",
    color: colors.primary,
  },
  actionText: {
    marginTop: 2,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "600",
    color: colors.textPrimary,
  },
  stamp: {
    marginTop: 8,
    fontSize: 12,
    color: colors.textSecondary,
  },
  histCard: {
    paddingVertical: 12,
  },
  histDate: {
    fontSize: 13,
    fontWeight: "800",
    color: colors.textSecondary,
  },
  histSummary: {
    marginTop: 6,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textPrimary,
  },
});
