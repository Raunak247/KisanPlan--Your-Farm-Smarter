import { GOV_SCHEMES, type GovScheme, type SchemeCategory } from "../data/schemesData";
import { readStored, writeStored } from "../utils/storage";

const SCHEMES_STATE_KEY = "kisanplan:schemes_state";

export type EligibilityAnswers = {
  hasLandRecord: boolean;
  isMaharashtra: boolean;
  hasAadhaarBank: boolean;
  needsInsurance: boolean;
  needsIrrigationSupport: boolean;
};

export type PersistedSchemesState = {
  bookmarkedIds: string[];
  answers: EligibilityAnswers;
};

export const DEFAULT_ELIGIBILITY_ANSWERS: EligibilityAnswers = {
  hasLandRecord: true,
  isMaharashtra: true,
  hasAadhaarBank: true,
  needsInsurance: true,
  needsIrrigationSupport: false,
};

export function checkPreliminaryMatch(scheme: GovScheme, answers: EligibilityAnswers): {
  likelyRelevant: boolean;
  checklistNote: string;
} {
  if (scheme.scope === "Maharashtra" && !answers.isMaharashtra) {
    return {
      likelyRelevant: false,
      checklistNote: "For Maharashtra farmers only (switch location/state toggle if applicable).",
    };
  }
  if ((scheme.id === "pm-kisan" || scheme.id === "namo-shetkari") && (!answers.hasLandRecord || !answers.hasAadhaarBank)) {
    return {
      likelyRelevant: false,
      checklistNote: "Requires cultivable land record and Aadhaar-seeded bank account.",
    };
  }
  if (scheme.id === "pmfby" && !answers.needsInsurance) {
    return {
      likelyRelevant: true,
      checklistNote: "Optional crop insurance — review cutoff dates before sowing.",
    };
  }
  if (scheme.id === "pmksy" && !answers.needsIrrigationSupport) {
    return {
      likelyRelevant: true,
      checklistNote: "Useful if planning drip or sprinkler installation.",
    };
  }
  return {
    likelyRelevant: true,
    checklistNote: "Preliminary checklist matches — verify final eligibility on the official portal.",
  };
}

export function filterSchemes(options: {
  query: string;
  category: SchemeCategory | "All";
  bookmarkedOnly: boolean;
  bookmarkedIds: string[];
}): GovScheme[] {
  const q = options.query.trim().toLowerCase();
  return GOV_SCHEMES.filter((s) => {
    if (options.bookmarkedOnly && !options.bookmarkedIds.includes(s.id)) return false;
    if (options.category !== "All" && s.category !== options.category) return false;
    if (!q) return true;
    return (
      s.name.toLowerCase().includes(q) ||
      s.shortName.toLowerCase().includes(q) ||
      s.overview.toLowerCase().includes(q)
    );
  });
}

export async function readSchemesState(): Promise<PersistedSchemesState> {
  const saved = await readStored<PersistedSchemesState>(SCHEMES_STATE_KEY);
  return (
    saved ?? {
      bookmarkedIds: [],
      answers: DEFAULT_ELIGIBILITY_ANSWERS,
    }
  );
}

export async function saveSchemesState(state: PersistedSchemesState): Promise<void> {
  await writeStored(SCHEMES_STATE_KEY, state);
}
