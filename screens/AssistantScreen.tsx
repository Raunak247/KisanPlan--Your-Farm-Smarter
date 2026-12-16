import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { BOTTOM_NAV_CLEARANCE } from "../components/BottomNavigation";
import { AppHeader, GlassCard, Screen } from "../components/ui";
import { useFarm } from "../context/FarmContext";
import { useLanguage } from "../context/LanguageContext";
import { usePlan } from "../context/PlanContext";
import { useRequireSession } from "../hooks/useRequireSession";
import { useWaterConfig } from "../hooks/useWaterConfig";
import type { SupportedLanguage } from "../i18n/translations";
import { analyzeSensorAnomalies } from "../logic/anomalyLogic";
import { computeSustainabilityScore } from "../logic/sustainabilityLogic";
import { computeWaterOptimization } from "../logic/waterLogic";
import { askFarmerAssistant, type AssistantMessage } from "../services/assistantService";
import { colors } from "../theme/colors";
import { cropById, stageLabel } from "../types/farm";
import type { RootStackParamList } from "./WelcomeScreen";

type Props = NativeStackScreenProps<RootStackParamList, "Assistant">;

const STARTER_PROMPTS: Record<"en" | "hi" | "mr", string[]> = {
  en: [
    "Should I irrigate today?",
    "How much water does my crop need?",
    "Is today safe for spraying?",
    "Any sensor leakage or anomaly?",
  ],
  hi: [
    "क्या आज सिंचाई करनी चाहिए?",
    "आज फसल को कितना पानी चाहिए?",
    "क्या आज छिड़काव सुरक्षित है?",
    "सेंसर या रिसाव की जांच बताएं",
  ],
  mr: [
    "आज पिकासाठी पाणी द्यावे का?",
    "आज किती लिटर पाण्याची गरज आहे?",
    "आज फवारणी करणे सुरक्षित आहे का?",
    "सेंसर किंवा गळतीची तपासणी सांगा",
  ],
};

function resolveAssistantLang(lang: SupportedLanguage): "en" | "hi" | "mr" {
  if (lang === "hi" || lang === "mr") {
    return lang;
  }
  return "en";
}

export function AssistantScreen({ navigation }: Props) {
  const { profile, scan } = useFarm();
  const { plan, moisture, motor } = usePlan();
  const { language, t } = useLanguage();
  const { config } = useWaterConfig();
  useRequireSession();

  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<AssistantMessage[]>([]);

  const crop = profile ? cropById(profile.crop) : null;
  const activeLang = resolveAssistantLang(language);
  const starters = STARTER_PROMPTS[activeLang];

  const contextData = useMemo(() => {
    const today = plan?.days[0] ?? null;
    const anomaly = analyzeSensorAnomalies(
      moisture,
      motor,
      Boolean(today && (today.rainProbability >= 60 || today.rainfallMm >= 5)),
    );
    const water =
      profile && today
        ? computeWaterOptimization({
            crop: profile.crop,
            stage: profile.stage,
            today,
            moisture,
            motor,
            areaAcres: config.areaAcres,
            pumpFlowLpm: config.pumpFlowLpm,
          })
        : null;
    const sustainability =
      plan && profile && water
        ? computeSustainabilityScore({
            plan,
            crop: profile.crop,
            stage: profile.stage,
            water,
            anomaly,
            areaAcres: config.areaAcres,
            previousScore: null,
          })
        : null;

    return {
      placeLabel: profile?.place.label ?? "Your field",
      cropName: crop?.name ?? "Crop",
      stageName: profile ? stageLabel(profile.stage) : "Unknown",
      moisture: moisture.moisture,
      moistureSource: moisture.label,
      plan,
      water,
      anomaly,
      sustainability,
      scan,
    };
  }, [profile, crop, plan, moisture, motor, config.areaAcres, config.pumpFlowLpm, scan]);

  const sendQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || busy) {
      return;
    }
    const userMsg: AssistantMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: trimmed,
      source: "local",
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setBusy(true);
    try {
      const reply = await askFarmerAssistant({
        question: trimmed,
        language,
        context: contextData,
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: reply.text,
          source: reply.source,
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView contentContainerStyle={styles.content}>
          <AppHeader
            title={t("assistantTitle", "AI farmer assistant")}
            subtitle={t("assistantSubtitle", "Ask in English, Hindi, or Marathi")}
            onBack={() => navigation.goBack()}
          />

          <GlassCard>
            <Text style={styles.contextLine}>
              {contextData.cropName} · {contextData.stageName} · Moisture:{" "}
              {contextData.moisture != null ? `${contextData.moisture}%` : "Offline"}
            </Text>
            <View style={styles.starterWrap}>
              {starters.map((prompt) => (
                <Pressable
                  key={prompt}
                  accessibilityRole="button"
                  onPress={() => void sendQuestion(prompt)}
                  style={styles.starterChip}
                >
                  <Text style={styles.starterText}>{prompt}</Text>
                </Pressable>
              ))}
            </View>
          </GlassCard>

          <View style={styles.chatList}>
            {messages.length === 0 ? (
              <GlassCard>
                <Text style={styles.emptyText}>
                  Tap any quick question above or type below in English, Hindi, or Marathi.
                </Text>
              </GlassCard>
            ) : (
              messages.map((msg) => (
                <View
                  key={msg.id}
                  style={[
                    styles.bubble,
                    msg.role === "user" ? styles.userBubble : styles.assistantBubble,
                  ]}
                >
                  <Text
                    style={[
                      styles.bubbleText,
                      msg.role === "user" ? styles.userBubbleText : styles.assistantBubbleText,
                    ]}
                  >
                    {msg.text}
                  </Text>
                  {msg.role === "assistant" ? (
                    <Text style={styles.sourceTag}>
                      {msg.source === "groq" ? "AI advisor · locked rules" : "Field rules · offline ready"}
                    </Text>
                  ) : null}
                </View>
              ))
            )}
            {busy ? (
              <View style={styles.loadingRow}>
                <ActivityIndicator color={colors.primary} />
              </View>
            ) : null}
          </View>

          <View style={styles.composer}>
            <TextInput
              value={input}
              onChangeText={setInput}
              placeholder={t("assistantPlaceholder", "Ask about irrigation, spray, water, or crop...")}
              placeholderTextColor={colors.textSecondary}
              style={styles.input}
              onSubmitEditing={() => void sendQuestion(input)}
            />
            <Pressable
              accessibilityRole="button"
              onPress={() => void sendQuestion(input)}
              disabled={busy || !input.trim()}
              style={[styles.sendBtn, (!input.trim() || busy) && styles.sendBtnDisabled]}
            >
              <Text style={styles.sendBtnText}>{t("assistantSend", "Ask")}</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: BOTTOM_NAV_CLEARANCE,
    gap: 12,
  },
  contextLine: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.primary,
  },
  starterWrap: {
    marginTop: 10,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  starterChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
  },
  starterText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.primary,
  },
  chatList: {
    gap: 10,
  },
  emptyText: {
    fontSize: 15,
    lineHeight: 21,
    color: colors.textSecondary,
  },
  bubble: {
    borderRadius: 18,
    padding: 14,
    maxWidth: "92%",
  },
  userBubble: {
    alignSelf: "flex-end",
    backgroundColor: colors.primary,
  },
  assistantBubble: {
    alignSelf: "flex-start",
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.border,
  },
  bubbleText: {
    fontSize: 15,
    lineHeight: 22,
  },
  userBubbleText: {
    color: colors.white,
    fontWeight: "600",
  },
  assistantBubbleText: {
    color: colors.textPrimary,
  },
  sourceTag: {
    marginTop: 6,
    fontSize: 12,
    fontWeight: "700",
    color: colors.textSecondary,
  },
  loadingRow: {
    paddingVertical: 8,
  },
  composer: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
  },
  input: {
    flex: 1,
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    paddingHorizontal: 14,
    fontSize: 15,
    color: colors.textPrimary,
  },
  sendBtn: {
    minHeight: 48,
    paddingHorizontal: 18,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  sendBtnDisabled: {
    opacity: 0.5,
  },
  sendBtnText: {
    fontSize: 15,
    fontWeight: "800",
    color: colors.white,
  },
});
