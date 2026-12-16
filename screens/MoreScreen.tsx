import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { BOTTOM_NAV_CLEARANCE } from "../components/BottomNavigation";
import { AppHeader, GlassCard, Screen } from "../components/ui";
import { useFarm } from "../context/FarmContext";
import { useLanguage } from "../context/LanguageContext";
import { useRequireSession } from "../hooks/useRequireSession";
import { colors } from "../theme/colors";
import { cropById, stageLabel } from "../types/farm";
import type { RootStackParamList } from "./WelcomeScreen";

type Props = NativeStackScreenProps<RootStackParamList, "More">;

function MenuRow({
  icon,
  label,
  hint,
  onPress,
  accessibilityLabel,
}: {
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  label: string;
  hint?: string;
  onPress: () => void;
  accessibilityLabel?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={onPress}
      style={({ pressed }) => [styles.rowButton, pressed && styles.rowPressed]}
    >
      <View style={styles.rowIconBox}>
        <MaterialCommunityIcons name={icon} size={20} color={colors.primary} />
      </View>
      <View style={styles.rowTextWrap}>
        <Text style={styles.rowButtonText} maxFontSizeMultiplier={1.2}>
          {label}
        </Text>
        {hint ? (
          <Text style={styles.rowHint} maxFontSizeMultiplier={1.2} numberOfLines={1}>
            {hint}
          </Text>
        ) : null}
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
    </Pressable>
  );
}

export function MoreScreen({ navigation }: Props) {
  const { session, profile, demoMode, setDemoMode, signOut } = useFarm();
  const { t } = useLanguage();
  useRequireSession();
  const crop = profile ? cropById(profile.crop) : null;

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <AppHeader title="More" subtitle="Account, tools & modules" />

        <GlassCard>
          <View style={styles.cardHeader}>
            <Ionicons name="person-circle-outline" size={20} color={colors.primary} />
            <Text style={styles.kicker}>Signed in</Text>
          </View>
          <Text style={styles.value}>{session?.contact ?? "Not signed in"}</Text>
        </GlassCard>

        <GlassCard>
          <View style={styles.cardHeader}>
            <MaterialCommunityIcons name="tractor-variant" size={20} color={colors.primary} />
            <Text style={styles.kicker}>Your farm</Text>
          </View>
          {profile && crop ? (
            <Text style={styles.value}>
              {profile.place.label}
              {"\n"}
              {crop.name} · {stageLabel(profile.stage)}
            </Text>
          ) : (
            <Text style={styles.value}>No field selected yet.</Text>
          )}
          <MenuRow
            icon="sprout-outline"
            label="Edit farm"
            hint="Location, crop & growth stage"
            onPress={() => navigation.navigate("FarmSetup")}
          />
          <MenuRow
            icon="camera-iris"
            label="Scan crop"
            hint="Disease classification & fertilizer ML"
            onPress={() => navigation.navigate("ScanCrop")}
          />
          <MenuRow
            icon="map-marker-radius-outline"
            label="Field map"
            hint="OpenStreetMap GPS pin selector"
            onPress={() => navigation.navigate("FieldMap")}
          />
          <MenuRow
            icon="tune-variant"
            label={t("whatIfTitle", "What-If simulator")}
            hint="Simulate temperature, rain delay & moisture"
            onPress={() => navigation.navigate("WhatIf")}
            accessibilityLabel="What-If simulator"
          />
          <MenuRow
            icon="robot-outline"
            label={t("assistantTitle", "AI farmer assistant")}
            hint="Ask questions in your field context"
            onPress={() => navigation.navigate("Assistant")}
            accessibilityLabel="AI farmer assistant"
          />
        </GlassCard>

        <GlassCard>
          <View style={styles.cardHeader}>
            <MaterialCommunityIcons name="view-grid-outline" size={20} color={colors.primary} />
            <Text style={styles.kicker}>{t("moreModulesTitle", "KisanPlan 2.0 modules")}</Text>
          </View>
          <MenuRow
            icon="chart-line"
            label={t("cropProfitTitle", "Crop profitability")}
            hint="Compare suitability, yield & net profit"
            onPress={() => navigation.navigate("CropProfit")}
          />
          <MenuRow
            icon="storefront-outline"
            label={t("mandiTitle", "Smart mandi")}
            hint="Live Agmarknet prices & transport net return"
            onPress={() => navigation.navigate("Mandi")}
          />
          <MenuRow
            icon="weather-lightning-rainy"
            label={t("cropRiskTitle", "Crop risk engine")}
            hint="Rain, heat, drought & spray warnings"
            onPress={() => navigation.navigate("CropRisk")}
          />
          <MenuRow
            icon="file-certificate-outline"
            label={t("schemesTitle", "Schemes & insurance")}
            hint="PM-KISAN, PMFBY, PMKSY & state schemes"
            onPress={() => navigation.navigate("Schemes")}
          />
          <MenuRow
            icon="flask-outline"
            label={t("soilIntelTitle", "Soil & nutrients")}
            hint="Lab / manual N, P, K, pH & FertilizerMLP"
            onPress={() => navigation.navigate("SoilIntelligence")}
          />
          <MenuRow
            icon="cash-multiple"
            label={t("economicsTitle", "Farm economics")}
            hint="Expenses, income & break-even price"
            onPress={() => navigation.navigate("Economics")}
          />
        </GlassCard>

        <Pressable
          accessibilityRole="switch"
          accessibilityLabel="Demo sensor"
          accessibilityState={{ checked: demoMode }}
          onPress={() => setDemoMode(!demoMode)}
          style={styles.toggle}
        >
          <View style={styles.toggleLeft}>
            <View style={styles.rowIconBox}>
              <Ionicons name="hardware-chip-outline" size={20} color={colors.primary} />
            </View>
            <View style={styles.toggleTextWrap}>
              <Text style={styles.toggleTitle}>Demo sensor</Text>
              <Text style={styles.toggleHint}>
                {demoMode
                  ? "On. Uses live ESP32 if connected, or Demo moisture when offline."
                  : "Off. Uses live ESP32 reading only."}
              </Text>
            </View>
          </View>
          <View style={[styles.togglePill, demoMode && styles.togglePillOn]}>
            <Text style={[styles.toggleValue, demoMode && styles.toggleValueOn]}>
              {demoMode ? "On" : "Off"}
            </Text>
          </View>
        </Pressable>

        <Pressable accessibilityRole="button" onPress={signOut} style={styles.logout}>
          <Ionicons name="log-out-outline" size={18} color={colors.textSecondary} />
          <Text style={styles.logoutText}>Log out</Text>
        </Pressable>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 20,
    paddingBottom: BOTTOM_NAV_CLEARANCE,
    gap: 12,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  kicker: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.textSecondary,
  },
  value: {
    marginTop: 6,
    fontSize: 17,
    lineHeight: 24,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  rowButton: {
    marginTop: 10,
    minHeight: 54,
    borderRadius: 14,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  rowPressed: {
    opacity: 0.8,
  },
  rowIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  rowTextWrap: {
    flex: 1,
  },
  rowButtonText: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.primary,
  },
  rowHint: {
    marginTop: 2,
    fontSize: 12,
    color: colors.textSecondary,
  },
  toggle: {
    minHeight: 64,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: colors.glass,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  toggleLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  toggleTextWrap: {
    flex: 1,
  },
  toggleTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  toggleHint: {
    marginTop: 2,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textSecondary,
  },
  togglePill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: colors.accentSoft,
  },
  togglePillOn: {
    backgroundColor: colors.primary,
  },
  toggleValue: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.primary,
  },
  toggleValueOn: {
    color: colors.white,
  },
  logout: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  logoutText: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.textSecondary,
  },
});
