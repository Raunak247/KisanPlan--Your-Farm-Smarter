import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { BOTTOM_NAV_CLEARANCE } from "../components/BottomNavigation";
import { ChartCard } from "../components/ChartCard";
import { ProfitSummaryCard } from "../components/ProfitSummaryCard";
import {
  AppHeader,
  EmptyState,
  GlassCard,
  PrimaryButton,
  SectionHeader,
  Screen,
  SourceBadge,
} from "../components/ui";
import { useFarm } from "../context/FarmContext";
import { useFarmIntelligence } from "../context/FarmIntelligenceContext";
import { useLanguage } from "../context/LanguageContext";
import { useRequireSession } from "../hooks/useRequireSession";
import { useWaterConfig } from "../hooks/useWaterConfig";
import { inferCurrentSeason, type SeasonName } from "../logic/cropProfitLogic";
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  summarizeEconomics,
  type EconomicsEntry,
} from "../logic/economicsLogic";
import { colors } from "../theme/colors";
import { CROPS, type CropId } from "../types/farm";
import type { RootStackParamList } from "./WelcomeScreen";

type Props = NativeStackScreenProps<RootStackParamList, "Economics">;

const SEASONS: (SeasonName | "all")[] = ["all", "Kharif", "Rabi", "Zaid"];

export function EconomicsScreen({ navigation }: Props) {
  useRequireSession();
  const { profile } = useFarm();
  const { t } = useLanguage();
  const { config: waterConfig } = useWaterConfig();
  const { economics, addOrUpdateEconomics, deleteEconomics } = useFarmIntelligence();

  const [filterCrop, setFilterCrop] = useState<CropId | "all">("all");
  const [filterSeason, setFilterSeason] = useState<SeasonName | "all">("all");

  // Entry form
  const [editingId, setEditingId] = useState<string | null>(null);
  const [entryType, setEntryType] = useState<"expense" | "income">("expense");
  const [category, setCategory] = useState<EconomicsEntry["category"]>("Seeds");
  const [entryCrop, setEntryCrop] = useState<CropId>(profile?.crop ?? "wheat");
  const [entrySeason, setEntrySeason] = useState<SeasonName>(inferCurrentSeason());
  const [amountText, setAmountText] = useState("");
  const [qtyText, setQtyText] = useState("");
  const [priceText, setPriceText] = useState("");
  const [noteText, setNoteText] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const summary = useMemo(
    () => summarizeEconomics(economics, waterConfig.areaAcres, filterCrop, filterSeason),
    [economics, waterConfig.areaAcres, filterCrop, filterSeason],
  );

  const filteredList = useMemo(
    () =>
      economics.filter((e) => {
        if (filterCrop !== "all" && e.crop !== filterCrop) return false;
        if (filterSeason !== "all" && e.season !== filterSeason) return false;
        return true;
      }),
    [economics, filterCrop, filterSeason],
  );

  const resetForm = () => {
    setEditingId(null);
    setAmountText("");
    setQtyText("");
    setPriceText("");
    setNoteText("");
    setFormError(null);
  };

  const handleSave = () => {
    setFormError(null);
    const qty = qtyText.trim() ? Number(qtyText) : undefined;
    const price = priceText.trim() ? Number(priceText) : undefined;
    let amount = Number(amountText);

    if ((!Number.isFinite(amount) || amount <= 0) && entryType === "income" && qty && price) {
      amount = qty * price;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      setFormError("Enter a valid positive amount (₹).");
      return;
    }

    addOrUpdateEconomics({
      id: editingId ?? `tx-${Date.now()}`,
      type: entryType,
      category,
      crop: entryCrop,
      season: entrySeason,
      amountInr: Math.round(amount),
      quantityQtl: qty && Number.isFinite(qty) && qty > 0 ? qty : undefined,
      pricePerQtl: price && Number.isFinite(price) && price > 0 ? price : undefined,
      note: noteText.trim(),
      date: new Date().toISOString().slice(0, 10),
    });
    resetForm();
  };

  const startEdit = (e: EconomicsEntry) => {
    setEditingId(e.id);
    setEntryType(e.type);
    setCategory(e.category);
    setEntryCrop(e.crop);
    setEntrySeason(e.season);
    setAmountText(String(e.amountInr));
    setQtyText(e.quantityQtl != null ? String(e.quantityQtl) : "");
    setPriceText(e.pricePerQtl != null ? String(e.pricePerQtl) : "");
    setNoteText(e.note);
  };

  const categories = entryType === "expense" ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <AppHeader
          title={t("economicsTitle", "Farm economics")}
          subtitle={`Expenses, income & profit · ${waterConfig.areaAcres} ac`}
          onBack={() => navigation.goBack()}
        />

        <ProfitSummaryCard
          title="Financial ledger summary"
          badgeText={`${filteredList.length} records`}
          badgeTone="primary"
          income={summary.totalIncome}
          expenses={summary.totalExpenses}
          net={summary.netProfit}
          extraLeftLabel="Cost / Revenue per acre"
          extraLeftValue={`₹${summary.costPerAcre.toLocaleString()} / ₹${summary.revenuePerAcre.toLocaleString()}`}
          extraRightLabel="Break-even price"
          extraRightValue={
            summary.breakEvenPricePerQtl != null
              ? `₹${summary.breakEvenPricePerQtl.toLocaleString()}/qtl`
              : "Add harvest qtl"
          }
          footnote="Calculated strictly from your recorded expenses and sales."
        />

        <GlassCard>
          <Text style={styles.kicker}>Filter by season & crop</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
            {SEASONS.map((s) => (
              <Pressable
                key={s}
                onPress={() => setFilterSeason(s)}
                style={[styles.chip, filterSeason === s && styles.chipActive]}
              >
                <Text style={[styles.chipText, filterSeason === s && styles.chipTextActive]}>
                  {s === "all" ? "All seasons" : s}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
            <Pressable
              onPress={() => setFilterCrop("all")}
              style={[styles.chip, filterCrop === "all" && styles.chipActive]}
            >
              <Text style={[styles.chipText, filterCrop === "all" && styles.chipTextActive]}>All crops</Text>
            </Pressable>
            {CROPS.map((c) => (
              <Pressable
                key={c.id}
                onPress={() => setFilterCrop(c.id)}
                style={[styles.chip, filterCrop === c.id && styles.chipActive]}
              >
                <Text style={[styles.chipText, filterCrop === c.id && styles.chipTextActive]}>
                  {c.name}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </GlassCard>

        {summary.byCategory.length > 0 ? (
          <ChartCard
            title="Expense breakdown"
            badgeText="Actual records"
            badgeTone="neutral"
            bars={summary.byCategory.map((c) => ({
              label: c.category,
              value: c.amount,
              valueLabel: `₹${c.amount.toLocaleString()}`,
              tone: "danger",
            }))}
          />
        ) : null}

        {summary.byCrop.length > 0 ? (
          <>
            <SectionHeader title="Crop-wise financial cards" />
            {summary.byCrop.map((c) => (
              <GlassCard key={c.crop}>
                <View style={styles.rowBetween}>
                  <Text style={styles.cropCardTitle}>{c.cropName}</Text>
                  <SourceBadge
                    label={c.net >= 0 ? `+₹${c.net.toLocaleString()}` : `-₹${Math.abs(c.net).toLocaleString()}`}
                    tone={c.net >= 0 ? "ok" : "danger"}
                  />
                </View>
                <Text style={styles.cropMeta}>
                  Income ₹{c.income.toLocaleString()} · Expenses ₹{c.expenses.toLocaleString()}
                  {c.breakEvenPricePerQtl != null ? ` · Break-even ₹${c.breakEvenPricePerQtl}/qtl` : ""}
                </Text>
              </GlassCard>
            ))}
          </>
        ) : null}

        <GlassCard>
          <Text style={styles.kicker}>{editingId ? "Edit record" : "Add transaction"}</Text>
          <View style={styles.typeRow}>
            <Pressable
              onPress={() => {
                setEntryType("expense");
                setCategory("Seeds");
              }}
              style={[styles.typeBtn, entryType === "expense" && styles.typeBtnExpense]}
            >
              <Text style={[styles.typeText, entryType === "expense" && styles.typeTextActive]}>
                Expense (−)
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setEntryType("income");
                setCategory("Crop Sale");
              }}
              style={[styles.typeBtn, entryType === "income" && styles.typeBtnIncome]}
            >
              <Text style={[styles.typeText, entryType === "income" && styles.typeTextActive]}>
                Income (+)
              </Text>
            </Pressable>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
            {categories.map((cat) => (
              <Pressable
                key={cat}
                onPress={() => setCategory(cat)}
                style={[styles.chip, category === cat && styles.chipActive]}
              >
                <Text style={[styles.chipText, category === cat && styles.chipTextActive]}>{cat}</Text>
              </Pressable>
            ))}
          </ScrollView>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
            {CROPS.map((c) => (
              <Pressable
                key={c.id}
                onPress={() => setEntryCrop(c.id)}
                style={[styles.chip, entryCrop === c.id && styles.chipActive]}
              >
                <Text style={[styles.chipText, entryCrop === c.id && styles.chipTextActive]}>{c.name}</Text>
              </Pressable>
            ))}
          </ScrollView>

          <View style={styles.seasonRow}>
            {(["Kharif", "Rabi", "Zaid"] as SeasonName[]).map((s) => (
              <Pressable
                key={s}
                onPress={() => setEntrySeason(s)}
                style={[styles.chip, { flex: 1, alignItems: "center" }, entrySeason === s && styles.chipActive]}
              >
                <Text style={[styles.chipText, entrySeason === s && styles.chipTextActive]}>{s}</Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.inputRow}>
            <View style={styles.col}>
              <Text style={styles.label}>Amount (₹) *</Text>
              <TextInput value={amountText} onChangeText={setAmountText} keyboardType="numeric" placeholder="e.g. 4500" placeholderTextColor={colors.textSecondary} style={styles.input} />
            </View>
            {entryType === "income" ? (
              <>
                <View style={styles.col}>
                  <Text style={styles.label}>Qty (qtl)</Text>
                  <TextInput value={qtyText} onChangeText={setQtyText} keyboardType="numeric" placeholder="12" placeholderTextColor={colors.textSecondary} style={styles.input} />
                </View>
                <View style={styles.col}>
                  <Text style={styles.label}>Rate ₹/qtl</Text>
                  <TextInput value={priceText} onChangeText={setPriceText} keyboardType="numeric" placeholder="2300" placeholderTextColor={colors.textSecondary} style={styles.input} />
                </View>
              </>
            ) : null}
          </View>

          <Text style={[styles.label, { marginTop: 8 }]}>Note (optional)</Text>
          <TextInput value={noteText} onChangeText={setNoteText} placeholder="e.g. DAP 2 bags" placeholderTextColor={colors.textSecondary} style={styles.input} />

          {formError ? <Text style={styles.err}>{formError}</Text> : null}

          <View style={styles.formActions}>
            <PrimaryButton label={editingId ? "Update entry" : t("saveEntryBtn", "Save entry")} onPress={handleSave} />
            {editingId ? (
              <Pressable onPress={resetForm} style={styles.cancelBtn}>
                <Text style={styles.cancelText}>Cancel edit</Text>
              </Pressable>
            ) : null}
          </View>
        </GlassCard>

        <SectionHeader title="Transaction history" />
        {filteredList.length === 0 ? (
          <EmptyState
            icon="cash-multiple"
            title="No records yet"
            message="Record seeds, fertilizer, labour expenses, or crop sales above to track net profit and break-even price."
          />
        ) : (
          filteredList.map((e) => (
            <GlassCard key={e.id} style={styles.txCard}>
              <View style={styles.rowBetween}>
                <View style={styles.txLeft}>
                  <Text style={styles.txTitle}>
                    {e.category} · {e.crop.toUpperCase()} ({e.season})
                  </Text>
                  <Text style={styles.txSub}>
                    {e.date}
                    {e.note ? ` · ${e.note}` : ""}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.txAmt,
                    { color: e.type === "income" ? colors.accent : colors.danger },
                  ]}
                >
                  {e.type === "income" ? "+" : "-"}₹{e.amountInr.toLocaleString()}
                </Text>
              </View>
              <View style={styles.txActions}>
                <Pressable onPress={() => startEdit(e)}>
                  <Text style={styles.editLink}>Edit</Text>
                </Pressable>
                <Pressable onPress={() => deleteEconomics(e.id)}>
                  <Text style={styles.deleteLink}>Delete</Text>
                </Pressable>
              </View>
            </GlassCard>
          ))
        )}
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
    marginTop: 10,
    gap: 8,
  },
  seasonRow: {
    marginTop: 10,
    flexDirection: "row",
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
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
  cropCardTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: colors.textPrimary,
  },
  cropMeta: {
    marginTop: 6,
    fontSize: 13,
    color: colors.textSecondary,
  },
  typeRow: {
    marginTop: 10,
    flexDirection: "row",
    gap: 8,
  },
  typeBtn: {
    flex: 1,
    minHeight: 42,
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  typeBtnExpense: {
    backgroundColor: colors.danger,
  },
  typeBtnIncome: {
    backgroundColor: colors.primary,
  },
  typeText: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.primary,
  },
  typeTextActive: {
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
  err: {
    marginTop: 8,
    fontSize: 13,
    fontWeight: "700",
    color: colors.danger,
  },
  formActions: {
    marginTop: 12,
    gap: 8,
  },
  cancelBtn: {
    minHeight: 42,
    borderRadius: 12,
    backgroundColor: colors.dangerSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelText: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.danger,
  },
  txCard: {
    paddingVertical: 12,
  },
  txLeft: {
    flex: 1,
  },
  txTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.textPrimary,
  },
  txSub: {
    marginTop: 2,
    fontSize: 12,
    color: colors.textSecondary,
  },
  txAmt: {
    fontSize: 16,
    fontWeight: "800",
  },
  txActions: {
    marginTop: 8,
    flexDirection: "row",
    gap: 16,
  },
  editLink: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.primary,
  },
  deleteLink: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.danger,
  },
});
