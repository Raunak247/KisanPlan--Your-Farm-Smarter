import type { SupportedLanguage } from "../i18n/translations";
import type { AnomalyReport } from "../logic/anomalyLogic";
import type { FarmPlan } from "../logic/plannerLogic";
import type { SustainabilityResult } from "../logic/sustainabilityLogic";
import type { WaterOptimizationResult } from "../logic/waterLogic";
import type { CropScan } from "./predictService";
import { grokApiKey } from "./grokService";

export type AssistantMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  source: "groq" | "local";
};

export type AssistantContext = {
  placeLabel: string;
  cropName: string;
  stageName: string;
  moisture: number | null;
  moistureSource: string;
  plan: FarmPlan | null;
  water: WaterOptimizationResult | null;
  anomaly: AnomalyReport | null;
  sustainability: SustainabilityResult | null;
  scan: CropScan | null;
};

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const DEFAULT_MODEL = "qwen/qwen3.8-27b";

function langName(lang: SupportedLanguage): string {
  if (lang === "hi") return "Hindi (Devanagari script)";
  if (lang === "mr") return "Marathi (Devanagari script)";
  return "simple farmer-friendly English";
}

function buildLocalAnswer(
  question: string,
  lang: SupportedLanguage,
  ctx: AssistantContext,
): string {
  const q = question.toLowerCase();
  const today = ctx.plan?.days[0];
  const mText = ctx.moisture != null ? `${ctx.moisture}%` : "offline";
  const waterL = ctx.water ? `${ctx.water.recommendedLiters.toLocaleString()} L (${ctx.water.recommendedMm} mm)` : "N/A";
  const sprayOk = today?.spray.advice === "SUITABLE";
  const pumpOn = today?.irrigation.motor === "ON";

  const isWaterQ = /water|irrigat|pump|motor|moisture|पाणी|सिंचाई|मोटर|नमी|ओलावा/.test(q);
  const isSprayQ = /spray|wind|rain|pesticide|छिड़काव|फवारणी|हवा|पाऊस|बारिश/.test(q);
  const isLeakQ = /leak|anomaly|fault|sensor|गळती|रिसाव|सेंसर|बिघाड/.test(q);
  const isDiseaseQ = /disease|scan|leaf|fertilizer|रोग|कीड|खत|खाद|स्कैन/.test(q);
  const isScoreQ = /score|sustain|save|बचत|गुण|स्कोर/.test(q);

  if (lang === "mr") {
    if (isSprayQ && today) {
      return sprayOk
        ? `${ctx.cropName} पिकावर आज फवारणी करणे योग्य आहे. वारा ${Math.round(today.windSpeed)} km/h आणि पावसाची शक्यता ${Math.round(today.rainProbability)}% आहे.`
        : `आज फवारणी टाळा. कारण: ${today.spray.reason}`;
    }
    if (isLeakQ && ctx.anomaly) {
      return `सेंसर स्थिती: ${ctx.anomaly.summary}`;
    }
    if (isDiseaseQ && ctx.scan) {
      return `अलीकडील स्कॅन: ${ctx.scan.detected} (${ctx.scan.confidencePct}). उपचार: ${ctx.scan.treatment[0] ?? "तज्ज्ञांचा सल्ला घ्या."}`;
    }
    if (isScoreQ && ctx.sustainability) {
      return `तुमचा टिकाऊपणा गुण ${ctx.sustainability.score}/100 (${ctx.sustainability.grade}) आहे. 3-दिवसांच्या निश्चित वेळापत्रकापेक्षा अंदाजे ${ctx.sustainability.estimatedSavedLiters.toLocaleString()} लिटर पाण्याची बचत झाली आहे.`;
    }
    if (isWaterQ || today) {
      const irrLine = !today?.irrigation.decided
        ? "सेंसर उपलब्ध नसल्याने सिंचनाचा निर्णय अद्याप निश्चित नाही."
        : pumpOn
          ? `आज ${ctx.cropName} (${ctx.stageName}) पिकासाठी सिंचन आवश्यक आहे. अंदाजे शिफारस: ${waterL}.`
          : `आज सिंचनाची गरज नाही. कारण: ${today.irrigation.reason}`;
      return `सध्याची ओलावा: ${mText}. ${irrLine} (अंदाजे पाण्याची गरज: ${waterL}).`;
    }
    return `${ctx.placeLabel} येथे ${ctx.cropName} (${ctx.stageName}) साठी ओलावा ${mText} आहे. सिंचन, फवारणी, पाण्याचे प्रमाण किंवा रोग याबद्दल विचारा.`;
  }

  if (lang === "hi") {
    if (isSprayQ && today) {
      return sprayOk
        ? `${ctx.cropName} पर आज छिड़काव करना सुरक्षित है। हवा ${Math.round(today.windSpeed)} km/h और बारिश की संभावना ${Math.round(today.rainProbability)}% है।`
        : `आज छिड़काव न करें। कारण: ${today.spray.reason}`;
    }
    if (isLeakQ && ctx.anomaly) {
      return `सेंसर विश्लेषण: ${ctx.anomaly.summary}`;
    }
    if (isDiseaseQ && ctx.scan) {
      return `पिछला स्कैन: ${ctx.scan.detected} (${ctx.scan.confidencePct})। सलाह: ${ctx.scan.treatment[0] ?? "कृषि विशेषज्ञ से पुष्टि करें।"}`;
    }
    if (isScoreQ && ctx.sustainability) {
      return `आपका टिकाऊपन स्कोर ${ctx.sustainability.score}/100 है। 3-दिन के तय शेड्यूल की तुलना में अनुमानित ${ctx.sustainability.estimatedSavedLiters.toLocaleString()} लीटर पानी की बचत हुई।`;
    }
    if (isWaterQ || today) {
      const irrLine = !today?.irrigation.decided
        ? "सेंसर रीडिंग उपलब्ध न होने से सिंचाई तय नहीं है।"
        : pumpOn
          ? `आज ${ctx.cropName} (${ctx.stageName}) के लिए सिंचाई जरूरी है। अनुमानित जरूरत: ${waterL}।`
          : `आज सिंचाई की जरूरत नहीं है। कारण: ${today.irrigation.reason}`;
      return `वर्तमान नमी: ${mText}। ${irrLine} (दैनिक जल जरूरत: ${waterL})।`;
    }
    return `${ctx.placeLabel} में ${ctx.cropName} (${ctx.stageName}) के लिए मिट्टी की नमी ${mText} है। सिंचाई, पानी की मात्रा, छिड़काव या फसल रोग के बारे में पूछें।`;
  }

  if (isSprayQ && today) {
    return sprayOk
      ? `Spraying is suitable today for ${ctx.cropName} (wind ${Math.round(today.windSpeed)} km/h, rain chance ${Math.round(today.rainProbability)}%).`
      : `Avoid spraying today: ${today.spray.reason}`;
  }
  if (isLeakQ && ctx.anomaly) {
    return `Sensor anomaly check: ${ctx.anomaly.summary}`;
  }
  if (isDiseaseQ && ctx.scan) {
    return `Latest leaf scan: ${ctx.scan.detected} (${ctx.scan.confidencePct}). Next step: ${ctx.scan.treatment[0] ?? "Confirm with a local agronomist."}`;
  }
  if (isScoreQ && ctx.sustainability) {
    return `Your sustainability score is ${ctx.sustainability.score}/100 (${ctx.sustainability.grade}), with ~${inputSafeLiters(ctx.sustainability.estimatedSavedLiters)} L estimated water saved (${ctx.sustainability.baselineLabel}).`;
  }
  if (isWaterQ && today) {
    return `Moisture is ${mText}. ${today.irrigation.reason} Recommended water today: ${waterL}.`;
  }
  return `${ctx.cropName} (${ctx.stageName}) at ${ctx.placeLabel}: moisture is ${mText}. ${today?.irrigation.reason ?? "Set up your farm for live recommendations."} Today's water target: ${waterL}.`;
}

function inputSafeLiters(val: number): string {
  return Math.max(0, val).toLocaleString();
}

export async function askFarmerAssistant(input: {
  question: string;
  language: SupportedLanguage;
  context: AssistantContext;
}): Promise<{ text: string; source: "groq" | "local" }> {
  const key = grokApiKey();
  if (!key) {
    return {
      text: buildLocalAnswer(input.question, input.language, input.context),
      source: "local",
    };
  }

  const today = input.context.plan?.days[0];
  const systemPrompt = `You are KisanPlan's farmer assistant. Reply ONLY in ${langName(input.language)} using 2 to 4 short, practical sentences.
Use ONLY the live field facts below. Never invent pesticide doses, market prices, or flip the locked irrigation/spray decision.

Field facts:
- Location: ${input.context.placeLabel}
- Crop & stage: ${input.context.cropName} (${input.context.stageName})
- Soil moisture: ${input.context.moisture != null ? `${input.context.moisture}% (${input.context.moistureSource})` : "unavailable"}
- Today's irrigation rule: ${today ? `${today.irrigation.decided ? today.irrigation.motor : "UNDECIDED"} — ${today.irrigation.reason}` : "not available"}
- Today's spray rule: ${today ? `${today.spray.advice} — ${today.spray.reason}` : "not available"}
- Water target today: ${input.context.water ? `${input.context.water.recommendedLiters} L (${input.context.water.recommendedMm} mm)` : "not available"}
- Sensor anomaly status: ${input.context.anomaly ? `${input.context.anomaly.status} — ${input.context.anomaly.summary}` : "not available"}
- Sustainability score: ${input.context.sustainability ? `${input.context.sustainability.score}/100` : "not available"}
- Latest crop scan: ${input.context.scan ? `${input.context.scan.detected} (${input.context.scan.confidencePct})` : "none"}`;

  const model = process.env.EXPO_PUBLIC_GROK_MODEL?.trim() || DEFAULT_MODEL;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(GROQ_URL, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.4,
        max_tokens: 350,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: input.question },
        ],
      }),
    });
    if (!response.ok) {
      throw new Error("Groq error");
    }
    const body = (await response.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const reply = body.choices?.[0]?.message?.content?.trim();
    if (!reply) {
      throw new Error("Empty reply");
    }
    return { text: reply, source: "groq" };
  } catch {
    return {
      text: buildLocalAnswer(input.question, input.language, input.context),
      source: "local",
    };
  } finally {
    clearTimeout(timer);
  }
}
