import { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { BOTTOM_NAV_CLEARANCE } from "../components/BottomNavigation";
import { ChartCard } from "../components/ChartCard";
import { PriceComparisonCard, type MandiQuoteDisplay } from "../components/PriceComparisonCard";
import {
  AppHeader,
  EmptyState,
  GlassCard,
  InsightCard,
  LoadingState,
  PrimaryButton,
  SectionHeader,
  Screen,
  SourceBadge,
} from "../components/ui";
import { useFarm } from "../context/FarmContext";
import { useFarmIntelligence } from "../context/FarmIntelligenceContext";
import { useLanguage } from "../context/LanguageContext";
import { useRequireSession } from "../hooks/useRequireSession";
import { colors } from "../theme/colors";
import { CROPS, cropById } from "../types/farm";
import type { RootStackParamList } from "./WelcomeScreen";

type Props = NativeStackScreenProps<RootStackParamList, "Mandi">;

export function MandiScreen({ navigation }: Props) {
  useRequireSession();
  const { profile } = useFarm();
  const { t } = useLanguage();
  const {
    farmerQuotes,
    addFarmerQuote,
    deleteFarmerQuote,
    mandiTransport,
    setMandiTransport,
    liveMandi,
    mandiLoading,
    refreshLiveMandi,
  } = useFarmIntelligence();

  const defaultCrop = profile ? cropById(profile.crop).name : "Wheat";
  const [cropFilter, setCropFilter] = useState(defaultCrop);
  const [stateFilter, setStateFilter] = useState("");
  const [transportPerQtl, setTransportPerQtl] = useState(String(mandiTransport));

  useEffect(() => {
    setTransportPerQtl(String(mandiTransport));
  }, [mandiTransport]);

  // Local quote entry form
  const [mandiName, setMandiName] = useState("");
  const [district, setDistrict] = useState(profile?.place.name ?? "");
  const [modalInput, setModalInput] = useState("");
  const [minInput, setMinInput] = useState("");
  const [maxInput, setMaxInput] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const transportNum = Math.max(0, Number(transportPerQtl) || 0);

  const combinedQuotes = useMemo<MandiQuoteDisplay[]>(() => {
    const liveList: MandiQuoteDisplay[] = (liveMandi?.records ?? []).map((r, i) => ({
      id: `live-${r.market}-${i}`,
      mandiName: r.market,
      district: `${r.district}${r.state ? `, ${r.state}` : ""}`,
      crop: r.commodity,
      minPrice: r.minPrice,
      maxPrice: r.maxPrice,
      modalPrice: r.modalPrice,
      transportPerQtl: transportNum,
      netPerQtl: Math.max(0, Math.round(r.modalPrice - transportNum)),
      updatedAt: r.arrivalDate || (liveMandi?.fetchedAt?.slice(0, 10) ?? "Cached"),
      sourceLabel: liveMandi?.fromCache ? "Cached Agmarknet" : "Agmarknet Live",
      isLive: !liveMandi?.fromCache,
    }));

    const localList: MandiQuoteDisplay[] = farmerQuotes
      .filter((q) => !cropFilter.trim() || q.crop.toLowerCase().includes(cropFilter.trim().toLowerCase()))
      .map((q) => ({
        id: q.id,
        mandiName: q.mandiName,
        district: q.district,
        crop: q.crop,
        minPrice: q.minPrice,
        maxPrice: q.maxPrice,
        modalPrice: q.modalPrice,
        transportPerQtl: transportNum,
        netPerQtl: Math.max(0, Math.round(q.modalPrice - transportNum)),
        updatedAt: q.updatedAt.slice(0, 10),
        sourceLabel: "Farmer-entered",
        isLive: false,
        onDelete: () => deleteFarmerQuote(q.id),
      }));

    return [...liveList, ...localList].sort((a, b) => b.netPerQtl - a.netPerQtl);
  }, [liveMandi, farmerQuotes, cropFilter, transportNum, deleteFarmerQuote]);

  const handleSaveQuote = () => {
    setFormError(null);
    const modal = Number(modalInput);
    if (!mandiName.trim()) {
      setFormError("Enter the mandi / market name.");
      return;
    }
    if (!Number.isFinite(modal) || modal <= 0) {
      setFormError("Enter a valid modal selling price (₹/quintal).");
      return;
    }
    const minP = minInput.trim() ? Number(minInput) : null;
    const maxP = maxInput.trim() ? Number(maxInput) : null;
    addFarmerQuote({
      id: `q-${Date.now()}`,
      mandiName: mandiName.trim(),
      district: district.trim() || "Local",
      crop: cropFilter.trim() || defaultCrop,
      minPrice: minP != null && Number.isFinite(minP) ? minP : null,
      maxPrice: maxP != null && Number.isFinite(maxP) ? maxP : null,
      modalPrice: Math.round(modal),
      transportPerQtl: transportNum,
      updatedAt: new Date().toISOString(),
      source: "farmer-entered",
    });
    setMandiName("");
    setModalInput("");
    setMinInput("");
    setMaxInput("");
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <AppHeader
          title={t("mandiTitle", "Smart mandi")}
          subtitle="Agmarknet & net selling return"
          onBack={() => navigation.goBack()}
        />

        <GlassCard>
          <View style={styles.rowBetween}>
            <Text style={styles.kicker}>Filter crop & transport</Text>
            <SourceBadge label="No fake prices" tone="primary" />
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
            {CROPS.map((c) => {
              const active = cropFilter.toLowerCase() === c.name.toLowerCase();
              return (
                <Pressable
                  key={c.id}
                  onPress={() => setCropFilter(c.name)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{c.name}</Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={styles.inputRow}>
            <View style={styles.col}>
              <Text style={styles.label}>State (optional)</Text>
              <TextInput
                value={stateFilter}
                onChangeText={setStateFilter}
                placeholder="e.g. Maharashtra"
                placeholderTextColor={colors.textSecondary}
                style={styles.input}
              />
            </View>
            <View style={styles.col}>
              <Text style={styles.label}>Transport ₹/qtl</Text>
              <TextInput
                value={transportPerQtl}
                onChangeText={(txt) => {
                  setTransportPerQtl(txt);
                  const n = Number(txt);
                  if (txt.trim() !== "" && Number.isFinite(n) && n >= 0) {
                    setMandiTransport(n);
                  }
                }}
                keyboardType="numeric"
                style={styles.input}
              />
            </View>
          </View>

          <View style={styles.fetchBtnWrap}>
            <PrimaryButton
              label={mandiLoading ? "..." : t("fetchAgmarknetBtn", "Fetch live Agmarknet")}
              disabled={mandiLoading}
              onPress={() => void refreshLiveMandi(cropFilter, stateFilter)}
            />
          </View>
        </GlassCard>

        {mandiLoading ? <LoadingState message="Checking official Agmarknet feed..." /> : null}

        {liveMandi && !liveMandi.available ? (
          <InsightCard
            title="Live Agmarknet feed status"
            body={liveMandi.message}
            tone="warning"
            badge={liveMandi.fromCache ? "Cached" : "Unavailable"}
          />
        ) : null}

        {combinedQuotes.length > 0 ? (
          <>
            <ChartCard
              title="Net return comparison (₹/quintal)"
              subtitle="Modal price minus transport cost"
              badgeText={`${combinedQuotes.length} quotes`}
              badgeTone="ok"
              bars={combinedQuotes.slice(0, 6).map((q, idx) => ({
                label: q.mandiName,
                value: q.netPerQtl,
                valueLabel: `₹${q.netPerQtl.toLocaleString()}`,
                tone: idx === 0 ? "ok" : "primary",
              }))}
            />
            <SectionHeader title="Mandi breakdown" subtitle="Sorted by highest net return" />
            {combinedQuotes.map((item, idx) => (
              <PriceComparisonCard key={item.id} item={item} isBest={idx === 0} />
            ))}
          </>
        ) : (
          <EmptyState
            icon="storefront-outline"
            title="No mandi rates loaded yet"
            message="Tap Fetch live Agmarknet (requires DATA_GOV_API_KEY) or enter a local mandi rate below to compare net selling returns."
          />
        )}

        <GlassCard>
          <Text style={styles.kicker}>Record local mandi quote (Farmer-entered)</Text>
          <View style={styles.inputRow}>
            <View style={styles.col}>
              <Text style={styles.label}>Mandi name</Text>
              <TextInput
                value={mandiName}
                onChangeText={setMandiName}
                placeholder="e.g. Nashik APMC"
                placeholderTextColor={colors.textSecondary}
                style={styles.input}
              />
            </View>
            <View style={styles.col}>
              <Text style={styles.label}>District</Text>
              <TextInput
                value={district}
                onChangeText={setDistrict}
                placeholder="District"
                placeholderTextColor={colors.textSecondary}
                style={styles.input}
              />
            </View>
          </View>

          <View style={styles.inputRow}>
            <View style={styles.col}>
              <Text style={styles.label}>Modal ₹/qtl *</Text>
              <TextInput value={modalInput} onChangeText={setModalInput} keyboardType="numeric" style={styles.input} />
            </View>
            <View style={styles.col}>
              <Text style={styles.label}>Min ₹</Text>
              <TextInput value={minInput} onChangeText={setMinInput} keyboardType="numeric" style={styles.input} />
            </View>
            <View style={styles.col}>
              <Text style={styles.label}>Max ₹</Text>
              <TextInput value={maxInput} onChangeText={setMaxInput} keyboardType="numeric" style={styles.input} />
            </View>
          </View>

          {formError ? <Text style={styles.err}>{formError}</Text> : null}
          <View style={styles.fetchBtnWrap}>
            <PrimaryButton label={t("saveQuoteBtn", "Save mandi quote")} onPress={handleSaveQuote} />
          </View>
        </GlassCard>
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
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  kicker: {
    fontSize: 15,
    fontWeight: "800",
    color: colors.primary,
  },
  chipRow: {
    marginTop: 12,
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
  },
  chipActive: {
    backgroundColor: colors.primary,
  },
  chipText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.primary,
  },
  chipTextActive: {
    color: colors.white,
  },
  inputRow: {
    marginTop: 10,
    flexDirection: "row",
    gap: 8,
  },
  col: {
    flex: 1,
  },
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.textSecondary,
    marginBottom: 4,
  },
  input: {
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    paddingHorizontal: 10,
    fontSize: 14,
    color: colors.textPrimary,
  },
  fetchBtnWrap: {
    marginTop: 12,
  },
  err: {
    marginTop: 8,
    fontSize: 13,
    fontWeight: "700",
    color: colors.danger,
  },
});
