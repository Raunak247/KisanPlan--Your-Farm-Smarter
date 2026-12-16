import { readStored, writeStored } from "../utils/storage";
import { iotSensorUrl } from "./sensorService";

const MANDI_QUOTES_KEY = "kisanplan:mandi_quotes";
const MANDI_CACHE_KEY = "kisanplan:mandi_cache";

export type LiveMandiRecord = {
  market: string;
  district: string;
  state: string;
  commodity: string;
  variety: string;
  minPrice: number | null;
  maxPrice: number | null;
  modalPrice: number;
  arrivalDate: string;
  source: string;
};

export type FarmerMandiQuote = {
  id: string;
  mandiName: string;
  district: string;
  crop: string;
  minPrice: number | null;
  maxPrice: number | null;
  modalPrice: number;
  transportPerQtl: number;
  updatedAt: string;
  source: "farmer-entered";
};

export type MandiFetchResult = {
  available: boolean;
  source: string;
  fetchedAt: string | null;
  records: LiveMandiRecord[];
  message: string;
  fromCache: boolean;
};

function apiOrigin(): string {
  if (typeof window !== "undefined" && window?.location?.hostname) {
    return `http://${window.location.hostname}:5001`;
  }
  const configured = process.env.EXPO_PUBLIC_MODEL_URL ?? iotSensorUrl();
  const match = configured?.match(/^(https?:\/\/[^/]+)/);
  return match?.[1] ?? "http://127.0.0.1:5001";
}

export async function fetchMandiPrices(options: {
  crop?: string;
  state?: string;
  district?: string;
}): Promise<MandiFetchResult> {
  const params = new URLSearchParams();
  if (options.crop) params.set("crop", options.crop);
  if (options.state) params.set("state", options.state);
  if (options.district) params.set("district", options.district);
  const clientKey = process.env.EXPO_PUBLIC_DATA_GOV_API_KEY?.trim();
  if (clientKey) params.set("api_key", clientKey);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 16000);

  try {
    const res = await fetch(`${apiOrigin()}/api/mandi?${params.toString()}`, {
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error("Mandi API error");
    }
    const body = (await res.json()) as {
      available?: boolean;
      source?: string;
      fetchedAt?: string;
      records?: LiveMandiRecord[];
      message?: string;
    };
    const records = Array.isArray(body.records) ? body.records : [];
    const result: MandiFetchResult = {
      available: Boolean(body.available && records.length > 0),
      source: body.source ?? "Agmarknet",
      fetchedAt: body.fetchedAt ?? new Date().toISOString(),
      records,
      message:
        body.message ||
        (records.length > 0
          ? ""
          : "No live mandi records found for this filter."),
      fromCache: false,
    };
    if (result.available) {
      await writeStored(MANDI_CACHE_KEY, result);
      return result;
    }
    const cached = await readStored<MandiFetchResult>(MANDI_CACHE_KEY);
    if (cached && cached.records.length > 0) {
      return {
        ...cached,
        fromCache: true,
        message: result.message
          ? `${result.message} Showing last cached Agmarknet snapshot.`
          : "Showing last cached Agmarknet snapshot.",
      };
    }
    return result;
  } catch {
    const cached = await readStored<MandiFetchResult>(MANDI_CACHE_KEY);
    if (cached && cached.records.length > 0) {
      return {
        ...cached,
        fromCache: true,
        message: "Live Agmarknet server unreachable. Showing cached snapshot.",
      };
    }
    return {
      available: false,
      source: "Agmarknet",
      fetchedAt: null,
      records: [],
      message:
        "Live mandi prices unavailable offline or without DATA_GOV_API_KEY. Add your local mandi rate below to compare net returns.",
      fromCache: false,
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function readFarmerMandiQuotes(): Promise<FarmerMandiQuote[]> {
  return (await readStored<FarmerMandiQuote[]>(MANDI_QUOTES_KEY)) ?? [];
}

export async function saveFarmerMandiQuotes(quotes: FarmerMandiQuote[]): Promise<void> {
  await writeStored(MANDI_QUOTES_KEY, quotes);
}
