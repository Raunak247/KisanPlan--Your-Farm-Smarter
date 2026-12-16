import { useFarmIntelligence } from "../context/FarmIntelligenceContext";
import type { WaterConfig } from "../context/FarmIntelligenceContext";

export type { WaterConfig };

export function useWaterConfig() {
  const { waterConfig, updateWaterConfig } = useFarmIntelligence();
  return { config: waterConfig, updateConfig: updateWaterConfig };
}
