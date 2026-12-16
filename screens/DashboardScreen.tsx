import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { AlertCard } from "../components/AlertCard";
import { AnomalyCard } from "../components/AnomalyCard";
import { CropCheckCard } from "../components/CropCheckCard";
import { DataAvailabilityCard } from "../components/DataAvailabilityCard";
import { BOTTOM_NAV_CLEARANCE } from "../components/BottomNavigation";
import { MotorActivityCard } from "../components/MotorActivityCard";
import { MotorStatsCard } from "../components/MotorStatsCard";
import { MotorStatusCard } from "../components/MotorStatusCard";
import { SevenDayPlanner } from "../components/SevenDayPlanner";
import { SoilMoistureCard } from "../components/SoilMoistureCard";
import { SustainabilityCard } from "../components/SustainabilityCard";
import {
  AppHeader,
  FeatureCard,
  GlassCard,
  MetricCard,
  PrimaryButton,
  Screen,
  SectionHeader,
  type ToneKind,
} from "../components/ui";
import { WaterOptimizationCard } from "../components/WaterOptimizationCard";
import { WeatherCard } from "../components/WeatherCard";
import { useFarm } from "../context/FarmContext";
import { useFarmIntelligence } from "../context/FarmIntelligenceContext";
import { useLanguage } from "../context/LanguageContext";
import { usePlan } from "../context/PlanContext";
import { useRequireSession } from "../hooks/useRequireSession";
import { useWaterConfig } from "../hooks/useWaterConfig";
import { analyzeSensorAnomalies } from "../logic/anomalyLogic";
import {
  computeSustainabilityScore,
  readSustainabilityHistory,
  recordSustainabilitySnapshot,
  type SustainabilitySnapshot,
} from "../logic/sustainabilityLogic";
import { LIMITS } from "../logic/thresholds";
import { computeWaterOptimization } from "../logic/waterLogic";
import { colors } from "../theme/colors";
import { cropById, stageLabel } from "../types/farm";
import { formatCoords } from "../utils/format";
import type { RootStackParamList } from "./WelcomeScreen";

type Props = NativeStackScreenProps<RootStackParamList, "Dashboard">;

export function DashboardScreen({ navigation }: Props) {
  const { session, profile, scan, demoMode, setDemoMode, setDemoMoisture, signOut } = useFarm();
  const { t } = useLanguage();
  const {
    manualSoil,
    economics,
    economicsSummary,
    farmerQuotes,
    liveMandi,
    profitRanking,
    cropRisks,
    schemesState,
  } = useFarmIntelligence();
  const {
    status,
    error,
    weather,
    soil,
    moisture,
    motor,
    plan,
    advisor,
    refresh,
    weatherFreshness,
    soilFreshness,
    weatherSource,
    soilSource,
  } = usePlan();
  useRequireSession();

  const { config: waterConfig, updateConfig: updateWaterConfig } = useWaterConfig();
  const [sustainHistory, setSustainHistory] = useState<SustainabilitySnapshot[]>([]);

  useEffect(() => {
    void readSustainabilityHistory().then(setSustainHistory);
  }, []);

  const today = plan?.days[0];
  const crop = profile ? cropById(profile.crop) : null;
  const blocking = Boolean(profile) && !plan && status !== "error";

  const anomalyReport = useMemo(() => {
    const rainExpected = Boolean(
      today &&
        (today.rainProbability >= LIMITS.RAIN_PROBABILITY_THRESHOLD ||
          today.rainfallMm >= LIMITS.SIGNIFICANT_RAIN_MM),
    );
    return analyzeSensorAnomalies(moisture, motor, rainExpected);
  }, [moisture, motor, today]);

  const waterResult = useMemo(() => {
    if (!profile || !today) {
      return null;
    }
    return computeWaterOptimization({
      crop: profile.crop,
      stage: profile.stage,
      today,
      moisture,
      motor,
      areaAcres: waterConfig.areaAcres,
      pumpFlowLpm: waterConfig.pumpFlowLpm,
    });
  }, [profile, today, moisture, motor, waterConfig.areaAcres, waterConfig.pumpFlowLpm]);

  const sustainabilityResult = useMemo(() => {
    if (!plan || !profile || !waterResult) {
      return null;
    }
    const todayIso = new Date().toISOString().slice(0, 10);
    const prevSnap = sustainHistory.filter((s) => s.date !== todayIso).slice(-1)[0];
    return computeSustainabilityScore({
      plan,
      crop: profile.crop,
      stage: profile.stage,
      water: waterResult,
      anomaly: anomalyReport,
      areaAcres: waterConfig.areaAcres,
      previousScore: prevSnap?.score ?? null,
    });
  }, [plan, profile, waterResult, anomalyReport, waterConfig.areaAcres, sustainHistory]);

  useEffect(() => {
    if (!sustainabilityResult) {
      return;
    }
    void recordSustainabilitySnapshot(sustainabilityResult.score).then(setSustainHistory);
  }, [sustainabilityResult?.score]);

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <AppHeader
          title="Farm assistant"
          subtitle={profile ? profile.place.label : "Choose your field"}
          onRefresh={profile ? () => refresh() : undefined}
          refreshing={status === "loading" && Boolean(plan)}
        />
        {session ? (
          <Text style={styles.signedIn}>Signed in as {session.contact}</Text>
        ) : null}
        {profile ? (
          <Text style={styles.coords}>{formatCoords(profile.place.latitude, profile.place.longitude)}</Text>
        ) : null}

        {!profile ? (
          <GlassCard>
            <Text style={styles.setupTitle}>Set up your farm</Text>
            <Text style={styles.setupBody}>
              Choose a location, a crop, and the crop stage. The plan follows that place.
            </Text>
            <View style={styles.setupButton}>
              <PrimaryButton
                label="Choose location and crop"
                onPress={() => navigation.navigate("FarmSetup")}
              />
            </View>
          </GlassCard>
        ) : null}

        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorTitle}>Weather problem</Text>
            <Text style={styles.errorBody}>{error}</Text>
            <Pressable accessibilityRole="button" onPress={() => refresh()} style={styles.retry}>
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          </View>
        ) : null}

        {blocking ? (
          <GlassCard style={styles.loading}>
            <ActivityIndicator color={colors.primary} />
            <Text style={styles.loadingText}>Loading weather for your field...</Text>
          </GlassCard>
        ) : null}

        {profile && crop && weather && soil && today && plan ? (
          <View style={styles.stack}>
            <WeatherCard weather={weather} today={today} />
            <DataAvailabilityCard
              weatherFreshness={weatherFreshness}
              soilFreshness={soilFreshness}
              weatherSource={weatherSource}
              soilSource={soilSource}
              soilEstimated={soil.mapUnavailable}
              moistureSource={moisture.source}
              moistureStatus={moisture.status}
            />
            <GlassCard>
              <Text style={styles.kicker}>Crop</Text>
              <Text style={styles.cropName}>{crop.name}</Text>
              <Text style={styles.stage}>Stage: {stageLabel(profile.stage)}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Edit farm"
                onPress={() => navigation.navigate("FarmSetup")}
                style={styles.edit}
              >
                <Text style={styles.editText}>Edit farm</Text>
              </Pressable>
            </GlassCard>
            <SoilMoistureCard
              soil={soil}
              moisture={moisture}
              demoMode={demoMode}
              onDemoMode={setDemoMode}
              onDemoMoisture={setDemoMoisture}
            />
            <CropCheckCard
              scan={scan}
              onScan={() => navigation.navigate("ScanCrop")}
              onMap={() => navigation.navigate("FieldMap")}
            />
            <MotorStatusCard report={motor} />
            <MotorActivityCard history={motor?.history ?? []} />
            <MotorStatsCard report={motor} />
            <AnomalyCard report={anomalyReport} />
            {waterResult ? (
              <WaterOptimizationCard
                result={waterResult}
                config={waterConfig}
                onUpdateConfig={updateWaterConfig}
              />
            ) : null}
            {sustainabilityResult ? (
              <SustainabilityCard
                result={sustainabilityResult}
                history={sustainHistory}
                onOpenWhatIf={() => navigation.navigate("WhatIf")}
                onOpenAssistant={() => navigation.navigate("Assistant")}
              />
            ) : null}

            <SectionHeader
              title={t("commandCenterTitle", "Farm command center")}
              subtitle={t("commandCenterSub", "Profit, markets, risks, schemes, soil & ledger")}
            />

            <View style={styles.kpiRow}>
              <MetricCard
                label={t("cropRiskTitle", "Top crop risk")}
                value={cropRisks[0]?.severity ?? "LOW"}
                hint={cropRisks[0]?.category ?? "No acute risk"}
                tone={
                  cropRisks[0]?.severity === "CRITICAL" || cropRisks[0]?.severity === "HIGH"
                    ? "danger"
                    : cropRisks[0]?.severity === "MODERATE"
                      ? "warning"
                      : "ok"
                }
                icon="shield-alert-outline"
              />
              <MetricCard
                label={t("economicsTitle", "Net farm P&L")}
                value={
                  economicsSummary.netProfit < 0
                    ? `-₹${Math.abs(economicsSummary.netProfit).toLocaleString()}`
                    : `₹${economicsSummary.netProfit.toLocaleString()}`
                }
                hint={`${economics.length} entries`}
                tone={economicsSummary.netProfit >= 0 ? "primary" : "danger"}
                icon="cash-multiple"
              />
            </View>

            <FeatureCard
              title={t("cropProfitTitle", "Crop profitability")}
              description={t("cropProfitDesc", "Compare suitable crops, costs & estimated profit")}
              summary={
                profitRanking[0]
                  ? `${profitRanking[0].cropName} (${profitRanking[0].suitabilityScore}%) · ₹${profitRanking[0].profitRange[0].toLocaleString()}–₹${profitRanking[0].profitRange[1].toLocaleString()}`
                  : "6 crops"
              }
              badgeText={profitRanking[0]?.riskLevel ? `${profitRanking[0].riskLevel}` : "Estimate"}
              badgeTone="primary"
              icon="chart-line"
              onPress={() => navigation.navigate("CropProfit")}
            />

            <FeatureCard
              title={t("mandiTitle", "Smart mandi")}
              description={t("mandiDesc", "Agmarknet feed & net return after transport")}
              summary={
                liveMandi?.available && liveMandi.records[0]
                  ? `${liveMandi.records[0].market}: ₹${liveMandi.records[0].modalPrice}/qtl`
                  : farmerQuotes[0]
                    ? `${farmerQuotes[0].mandiName}: ₹${farmerQuotes[0].modalPrice}/qtl`
                    : "Agmarknet / local rate"
              }
              badgeText={liveMandi?.available ? "Agmarknet" : farmerQuotes.length > 0 ? "Farmer" : "Check"}
              badgeTone={liveMandi?.available ? "ok" : "neutral"}
              icon="storefront-outline"
              onPress={() => navigation.navigate("Mandi")}
            />

            <FeatureCard
              title={t("cropRiskTitle", "Crop risk engine")}
              description={t("cropRiskDesc", "Rain, heat, drought, waterlogging & spray risks")}
              summary={
                cropRisks[0]
                  ? `${cropRisks[0].category} (${cropRisks[0].dayLabel})`
                  : "LOW"
              }
              badgeText={cropRisks[0]?.severity ?? "LOW"}
              badgeTone={
                (cropRisks[0]?.severity === "CRITICAL" || cropRisks[0]?.severity === "HIGH"
                  ? "danger"
                  : cropRisks[0]?.severity === "MODERATE"
                    ? "warning"
                    : "ok") as ToneKind
              }
              icon="weather-lightning-rainy"
              onPress={() => navigation.navigate("CropRisk")}
            />

            <FeatureCard
              title={t("soilIntelTitle", "Soil & nutrients")}
              description={t("soilIntelDesc", "Enter N, P, K, pH & FertilizerMLP advice")}
              summary={
                manualSoil.nitrogen != null || manualSoil.ph != null
                  ? `${manualSoil.source === "lab" ? "Lab" : "Farmer"} · ${t("measuredLabel", "Measured")}`
                  : t("defaultLabel", "Default")
              }
              badgeText={manualSoil.nitrogen != null ? t("measuredLabel", "Measured") : t("defaultLabel", "Default")}
              badgeTone={manualSoil.nitrogen != null ? "ok" : "warning"}
              icon="flask-outline"
              onPress={() => navigation.navigate("SoilIntelligence")}
            />

            <FeatureCard
              title={t("schemesTitle", "Schemes & insurance")}
              description={t("schemesDesc", "PM-KISAN, PMFBY, PMKSY, KCC & Maharashtra")}
              summary={`${schemesState.bookmarkedIds.length} saved · PM-KISAN / PMFBY`}
              badgeText={t("offlineReadyLabel", "Offline ready")}
              badgeTone="primary"
              icon="file-certificate-outline"
              onPress={() => navigation.navigate("Schemes")}
            />

            <FeatureCard
              title={t("economicsTitle", "Farm economics")}
              description={t("economicsDesc", "Track expenses, sales, break-even & crop P&L")}
              summary={
                economics.length > 0
                  ? `₹${economicsSummary.totalIncome.toLocaleString()} / ₹${economicsSummary.totalExpenses.toLocaleString()}`
                  : t("offlineReadyLabel", "Offline ready")
              }
              badgeText={economics.length > 0 ? `${economics.length} tx` : t("offlineReadyLabel", "Offline ready")}
              badgeTone={economicsSummary.netProfit >= 0 ? "ok" : "danger"}
              icon="wallet-outline"
              onPress={() => navigation.navigate("Economics")}
            />

            <SevenDayPlanner
              days={plan.days}
              compact
              onOpen={() => navigation.navigate("Planner")}
            />
            <AdvisorNote advisor={advisor} />
            <Text style={styles.rules}>
              Irrigation and spraying use fixed farm rules. They do not come from an AI guess.
            </Text>
          </View>
        ) : session ? (
          <View style={styles.stack}>
            <CropCheckCard
              scan={scan}
              onScan={() => navigation.navigate("ScanCrop")}
              onMap={() => navigation.navigate("FieldMap")}
            />
            <MotorStatusCard report={motor} />
            <MotorActivityCard history={motor?.history ?? []} />
            <MotorStatsCard report={motor} />
            <AnomalyCard report={anomalyReport} />
            <SectionHeader
              title={t("commandCenterTitle", "Farm command center")}
              subtitle={t("commandCenterSub", "Offline tools work without internet")}
            />
            <FeatureCard
              title={t("soilIntelTitle", "Soil & nutrients")}
              description={t("soilIntelDesc", "Enter N, P, K, pH & FertilizerMLP advice")}
              summary={
                manualSoil.nitrogen != null || manualSoil.ph != null
                  ? `${manualSoil.source === "lab" ? "Lab" : "Farmer"} · ${t("measuredLabel", "Measured")}`
                  : t("defaultLabel", "Default")
              }
              badgeText={manualSoil.nitrogen != null ? t("measuredLabel", "Measured") : t("defaultLabel", "Default")}
              badgeTone={manualSoil.nitrogen != null ? "ok" : "warning"}
              icon="flask-outline"
              onPress={() => navigation.navigate("SoilIntelligence")}
            />
            <FeatureCard
              title={t("economicsTitle", "Farm economics")}
              description={t("economicsDesc", "Track expenses, sales, break-even & crop P&L")}
              summary={
                economics.length > 0
                  ? `₹${economicsSummary.netProfit.toLocaleString()} (${economics.length} tx)`
                  : t("offlineReadyLabel", "Offline ready")
              }
              badgeText={economics.length > 0 ? `${economics.length} tx` : t("offlineReadyLabel", "Offline ready")}
              badgeTone={economicsSummary.netProfit >= 0 ? "ok" : "danger"}
              icon="wallet-outline"
              onPress={() => navigation.navigate("Economics")}
            />
            <FeatureCard
              title={t("schemesTitle", "Schemes & insurance")}
              description={t("schemesDesc", "PM-KISAN, PMFBY, PMKSY, KCC & Maharashtra")}
              summary={`${schemesState.bookmarkedIds.length} saved · PM-KISAN / PMFBY`}
              badgeText={t("offlineReadyLabel", "Offline ready")}
              badgeTone="primary"
              icon="file-certificate-outline"
              onPress={() => navigation.navigate("Schemes")}
            />
            <FeatureCard
              title={t("mandiTitle", "Smart mandi")}
              description={t("mandiDesc", "Agmarknet feed & net return after transport")}
              summary={
                farmerQuotes[0]
                  ? `${farmerQuotes[0].mandiName}: ₹${farmerQuotes[0].modalPrice}/qtl`
                  : "Agmarknet / local rate"
              }
              badgeText={farmerQuotes.length > 0 ? "Farmer" : t("offlineReadyLabel", "Offline ready")}
              badgeTone="neutral"
              icon="storefront-outline"
              onPress={() => navigation.navigate("Mandi")}
            />
            <FeatureCard
              title={t("cropProfitTitle", "Crop profitability")}
              description={t("cropProfitDesc", "Compare suitable crops, costs & estimated profit")}
              summary={
                profitRanking[0]
                  ? `${profitRanking[0].cropName} (${profitRanking[0].suitabilityScore}%)`
                  : "6 crops"
              }
              badgeText={t("offlineReadyLabel", "Offline ready")}
              badgeTone="primary"
              icon="chart-line"
              onPress={() => navigation.navigate("CropProfit")}
            />
          </View>
        ) : null}

        <Pressable accessibilityRole="button" onPress={signOut} style={styles.logout}>
          <Text style={styles.logoutText}>Log out</Text>
        </Pressable>
      </ScrollView>
    </Screen>
  );
}

function AdvisorNote({
  advisor,
}: {
  advisor: ReturnType<typeof usePlan>["advisor"];
}) {
  if (advisor.status === "off") {
    return null;
  }
  if (advisor.status === "loading") {
    return <Text style={styles.advisorMuted}>Writing this week's field note...</Text>;
  }
  if (advisor.status === "error") {
    return (
      <Text style={styles.advisorMuted}>
        The week note could not be written. Motor and spray still follow the farm rules.
      </Text>
    );
  }
  return (
    <GlassCard>
      <Text style={styles.kicker}>Week note</Text>
      <Text style={styles.advisorBody}>{advisor.summary}</Text>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 20,
    paddingBottom: BOTTOM_NAV_CLEARANCE,
  },
  signedIn: {
    marginTop: -6,
    marginBottom: 4,
    fontSize: 14,
    color: colors.textSecondary,
  },
  coords: {
    marginBottom: 12,
    fontSize: 14,
    color: colors.textSecondary,
  },
  setupTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  setupBody: {
    marginTop: 8,
    fontSize: 16,
    lineHeight: 22,
    color: colors.textSecondary,
  },
  setupButton: {
    marginTop: 14,
  },
  errorBox: {
    marginBottom: 12,
    borderRadius: 16,
    backgroundColor: colors.dangerSoft,
    padding: 14,
  },
  errorTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: colors.danger,
  },
  errorBody: {
    marginTop: 4,
    fontSize: 16,
    lineHeight: 22,
    color: colors.textPrimary,
  },
  retry: {
    marginTop: 10,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: colors.card,
  },
  retryText: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.danger,
  },
  loading: {
    alignItems: "center",
    gap: 10,
  },
  loadingText: {
    fontSize: 16,
    color: colors.textPrimary,
  },
  stack: {
    gap: 12,
  },
  kpiRow: {
    flexDirection: "row",
    gap: 10,
  },
  kicker: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.textSecondary,
  },
  cropName: {
    marginTop: 4,
    fontSize: 28,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  stage: {
    marginTop: 2,
    fontSize: 17,
    color: colors.textPrimary,
  },
  edit: {
    marginTop: 12,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
  },
  editText: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.primary,
  },
  advisorMuted: {
    fontSize: 15,
    lineHeight: 21,
    color: colors.textSecondary,
  },
  advisorBody: {
    marginTop: 6,
    fontSize: 17,
    lineHeight: 24,
    color: colors.textPrimary,
  },
  rules: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.textSecondary,
  },
  logout: {
    marginTop: 18,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  logoutText: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.textSecondary,
  },
});
