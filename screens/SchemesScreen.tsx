import { useMemo, useState } from "react";
import { Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { BOTTOM_NAV_CLEARANCE } from "../components/BottomNavigation";
import {
  AppHeader,
  EmptyState,
  GlassCard,
  SectionHeader,
  Screen,
  SourceBadge,
} from "../components/ui";
import { useFarmIntelligence } from "../context/FarmIntelligenceContext";
import { useLanguage } from "../context/LanguageContext";
import type { SchemeCategory } from "../data/schemesData";
import { useRequireSession } from "../hooks/useRequireSession";
import { checkPreliminaryMatch, filterSchemes } from "../logic/schemesLogic";
import { colors } from "../theme/colors";
import type { RootStackParamList } from "./WelcomeScreen";

type Props = NativeStackScreenProps<RootStackParamList, "Schemes">;

const CATEGORIES: (SchemeCategory | "All")[] = [
  "All",
  "Income Support",
  "Insurance",
  "Irrigation & Water",
  "Soil & Credit",
  "Maharashtra State",
];

function BoolRow({
  label,
  value,
  onToggle,
}: {
  label: string;
  value: boolean;
  onToggle: () => void;
}) {
  return (
    <Pressable onPress={onToggle} style={styles.boolRow}>
      <Text style={styles.boolLabel}>{label}</Text>
      <View style={[styles.boolPill, value && styles.boolPillOn]}>
        <Text style={[styles.boolText, value && styles.boolTextOn]}>{value ? "Yes" : "No"}</Text>
      </View>
    </Pressable>
  );
}

export function SchemesScreen({ navigation }: Props) {
  useRequireSession();
  const { t } = useLanguage();
  const { schemesState, toggleSchemeBookmark, updateEligibilityAnswers } = useFarmIntelligence();

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<SchemeCategory | "All">("All");
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>("pm-kisan");

  const filtered = useMemo(
    () =>
      filterSchemes({
        query,
        category,
        bookmarkedOnly,
        bookmarkedIds: schemesState.bookmarkedIds,
      }),
    [query, category, bookmarkedOnly, schemesState.bookmarkedIds],
  );

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <AppHeader
          title={t("schemesTitle", "Schemes & insurance")}
          subtitle="Preliminary checklist & official links"
          onBack={() => navigation.goBack()}
        />

        <GlassCard>
          <View style={styles.rowBetween}>
            <Text style={styles.kicker}>Preliminary eligibility profile</Text>
            <SourceBadge label="Guidance only — not approval" tone="warning" />
          </View>
          <BoolRow
            label="Have cultivable land record (7/12 / RoR)?"
            value={schemesState.answers.hasLandRecord}
            onToggle={() => updateEligibilityAnswers({ hasLandRecord: !schemesState.answers.hasLandRecord })}
          />
          <BoolRow
            label="Farming in Maharashtra?"
            value={schemesState.answers.isMaharashtra}
            onToggle={() => updateEligibilityAnswers({ isMaharashtra: !schemesState.answers.isMaharashtra })}
          />
          <BoolRow
            label="Aadhaar-linked bank account active?"
            value={schemesState.answers.hasAadhaarBank}
            onToggle={() => updateEligibilityAnswers({ hasAadhaarBank: !schemesState.answers.hasAadhaarBank })}
          />
          <BoolRow
            label="Interested in crop insurance (PMFBY)?"
            value={schemesState.answers.needsInsurance}
            onToggle={() => updateEligibilityAnswers({ needsInsurance: !schemesState.answers.needsInsurance })}
          />
          <BoolRow
            label="Planning drip / sprinkler / pond?"
            value={schemesState.answers.needsIrrigationSupport}
            onToggle={() =>
              updateEligibilityAnswers({ needsIrrigationSupport: !schemesState.answers.needsIrrigationSupport })
            }
          />
        </GlassCard>

        <GlassCard>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search PM-KISAN, PMFBY, KCC, MahaDBT..."
            placeholderTextColor={colors.textSecondary}
            style={styles.searchInput}
          />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
            <Pressable
              onPress={() => setBookmarkedOnly((v) => !v)}
              style={[styles.chip, bookmarkedOnly && styles.chipActive]}
            >
              <Text style={[styles.chipText, bookmarkedOnly && styles.chipTextActive]}>
                Saved ({schemesState.bookmarkedIds.length})
              </Text>
            </Pressable>
            {CATEGORIES.map((c) => (
              <Pressable
                key={c}
                onPress={() => setCategory(c)}
                style={[styles.chip, category === c && styles.chipActive]}
              >
                <Text style={[styles.chipText, category === c && styles.chipTextActive]}>{c}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </GlassCard>

        <SectionHeader title={`${filtered.length} schemes`} subtitle="Tap a card for documents & official link" />

        {filtered.length === 0 ? (
          <EmptyState
            icon="file-document-outline"
            title="No matching schemes"
            message="Clear the search filter or turn off Saved-only to view all schemes."
          />
        ) : (
          filtered.map((scheme) => {
            const match = checkPreliminaryMatch(scheme, schemesState.answers);
            const saved = schemesState.bookmarkedIds.includes(scheme.id);
            const expanded = expandedId === scheme.id;
            return (
              <GlassCard key={scheme.id}>
                <Pressable onPress={() => setExpandedId(expanded ? null : scheme.id)}>
                  <View style={styles.rowBetween}>
                    <View style={styles.titleBlock}>
                      <Text style={styles.schemeTitle}>{scheme.shortName}</Text>
                      <Text style={styles.schemeScope}>
                        {scheme.scope} · {scheme.category}
                      </Text>
                    </View>
                    <SourceBadge
                      label={match.likelyRelevant ? "Checklist match" : "Check criteria"}
                      tone={match.likelyRelevant ? "ok" : "neutral"}
                    />
                  </View>
                  <Text style={styles.overview}>{scheme.overview}</Text>
                  <Text style={styles.checklistNote}>{match.checklistNote}</Text>
                </Pressable>

                <View style={styles.cardFooter}>
                  <Pressable onPress={() => toggleSchemeBookmark(scheme.id)} style={styles.smallBtn}>
                    <Text style={styles.smallBtnText}>{saved ? "Saved ★" : "Save ☆"}</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setExpandedId(expanded ? null : scheme.id)}
                    style={styles.smallBtn}
                  >
                    <Text style={styles.smallBtnText}>{expanded ? "Hide details" : "Checklist & link"}</Text>
                  </Pressable>
                </View>

                {expanded ? (
                  <View style={styles.details}>
                    <Text style={styles.subHead}>Eligibility requirements</Text>
                    {scheme.eligibilityRules.map((r, i) => (
                      <Text key={`${scheme.id}-e-${i}`} style={styles.bullet}>
                        • {r}
                      </Text>
                    ))}

                    <Text style={styles.subHead}>Required documents</Text>
                    {scheme.documents.map((d, i) => (
                      <Text key={`${scheme.id}-d-${i}`} style={styles.bullet}>
                        ☑ {d}
                      </Text>
                    ))}

                    <Text style={styles.subHead}>How to apply</Text>
                    {scheme.applicationSteps.map((s, i) => (
                      <Text key={`${scheme.id}-s-${i}`} style={styles.bullet}>
                        {i + 1}. {s}
                      </Text>
                    ))}

                    {scheme.insuranceInfo ? (
                      <Text style={styles.insurance}>{scheme.insuranceInfo}</Text>
                    ) : null}

                    <Text style={styles.deadline}>Deadline note: {scheme.deadlineNote}</Text>

                    <Pressable
                      onPress={() => void Linking.openURL(scheme.officialUrl)}
                      style={styles.portalBtn}
                    >
                      <Text style={styles.portalBtnText}>Open official portal</Text>
                    </Pressable>
                  </View>
                ) : null}
              </GlassCard>
            );
          })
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
    alignItems: "flex-start",
    gap: 8,
  },
  kicker: {
    flex: 1,
    fontSize: 15,
    fontWeight: "800",
    color: colors.primary,
  },
  boolRow: {
    marginTop: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
  },
  boolLabel: {
    flex: 1,
    fontSize: 14,
    color: colors.textPrimary,
  },
  boolPill: {
    minWidth: 54,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: colors.dangerSoft,
    alignItems: "center",
  },
  boolPillOn: {
    backgroundColor: colors.okSoft,
  },
  boolText: {
    fontSize: 13,
    fontWeight: "800",
    color: colors.danger,
  },
  boolTextOn: {
    color: colors.primary,
  },
  searchInput: {
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    paddingHorizontal: 12,
    fontSize: 14,
    color: colors.textPrimary,
  },
  chipRow: {
    marginTop: 10,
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
  titleBlock: {
    flex: 1,
  },
  schemeTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: colors.textPrimary,
  },
  schemeScope: {
    marginTop: 2,
    fontSize: 12,
    fontWeight: "700",
    color: colors.textSecondary,
  },
  overview: {
    marginTop: 8,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textPrimary,
  },
  checklistNote: {
    marginTop: 6,
    fontSize: 13,
    fontWeight: "600",
    color: colors.primary,
  },
  cardFooter: {
    marginTop: 12,
    flexDirection: "row",
    gap: 8,
  },
  smallBtn: {
    flex: 1,
    minHeight: 40,
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  smallBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.primary,
  },
  details: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 4,
  },
  subHead: {
    marginTop: 8,
    fontSize: 13,
    fontWeight: "800",
    color: colors.primary,
  },
  bullet: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.textPrimary,
  },
  insurance: {
    marginTop: 8,
    fontSize: 13,
    lineHeight: 19,
    color: colors.primary,
    backgroundColor: colors.accentSoft,
    padding: 10,
    borderRadius: 10,
  },
  deadline: {
    marginTop: 8,
    fontSize: 12,
    fontWeight: "700",
    color: colors.warning,
  },
  portalBtn: {
    marginTop: 10,
    minHeight: 46,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  portalBtnText: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.white,
  },
});
