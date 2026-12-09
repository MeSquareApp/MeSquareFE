// The following file was generated with the assistance of Claude (version Fable 5, Anthropic, 2026).
// Parses digital twin snapshots into display items and starter prompts.

import type { Biomarker, PatientProfile } from "@/services/api";

export type TwinMetricItem = {
  label: string;
  value: string;
};

export type ParsedTwinSnapshot = {
  profileItems: TwinMetricItem[];
  labItems: TwinMetricItem[];
  wearableItems: TwinMetricItem[];
  riskItems: TwinMetricItem[];
  hasClinicalData: boolean;
};

export type StarterPrompt = {
  label: string;
  query: string;
};

const DEFAULT_STARTER_PROMPTS: readonly StarterPrompt[] = [
  {
    label: "Lower LDL cholesterol",
    query: "What lifestyle changes can help lower my LDL cholesterol?",
  },
  {
    label: "Resting heart rate",
    query: "How does my resting heart rate affect my heart health?",
  },
  {
    label: "Blood pressure targets",
    query: "What blood pressure targets do AHA/ACC guidelines recommend?",
  },
  {
    label: "Weekly exercise goal",
    query: "How much weekly exercise is recommended for cardiovascular prevention?",
  },
];

function asRecord(value: unknown): Record<string, unknown> | null {
  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return null;
}

function asNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function asString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function formatNum(value: number, decimals = 0): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(decimals);
}

export function parseTwinSnapshot(
  raw: Record<string, unknown> | null | undefined,
): ParsedTwinSnapshot | null {
  const root = asRecord(raw);
  if (!root) return null;

  const profileItems: TwinMetricItem[] = [];
  const age = asNumber(root.age);
  if (age !== null) {
    profileItems.push({ label: "Age", value: `${Math.round(age)} yrs` });
  }
  const sex = asString(root.sex);
  if (sex) {
    profileItems.push({
      label: "Sex",
      value: sex.charAt(0).toUpperCase() + sex.slice(1),
    });
  }
  const smoking = asString(root.smoking_status);
  if (smoking) {
    profileItems.push({ label: "Smoking", value: smoking });
  }

  const labItems: TwinMetricItem[] = [];
  const labs = asRecord(root.lab_anchors);
  if (labs) {
    const ldl = asNumber(labs.ldl);
    if (ldl !== null) {
      labItems.push({ label: "LDL", value: `${formatNum(ldl, 0)} mg/dL` });
    }
    const hdl = asNumber(labs.hdl);
    if (hdl !== null) {
      labItems.push({ label: "HDL", value: `${formatNum(hdl, 0)} mg/dL` });
    }
    const tc = asNumber(labs.total_cholesterol);
    if (tc !== null) {
      labItems.push({ label: "Total Chol", value: `${formatNum(tc, 0)} mg/dL` });
    }
    const sbp = asNumber(labs.systolic_bp);
    const dbp = asNumber(labs.diastolic_bp);
    if (sbp !== null && dbp !== null) {
      labItems.push({
        label: "Blood Pressure",
        value: `${formatNum(sbp, 0)}/${formatNum(dbp, 0)} mmHg`,
      });
    } else if (sbp !== null) {
      labItems.push({ label: "Systolic BP", value: `${formatNum(sbp, 0)} mmHg` });
    }
    const glucose = asNumber(labs.fasting_glucose);
    if (glucose !== null) {
      labItems.push({
        label: "Glucose",
        value: `${formatNum(glucose, 0)} mg/dL`,
      });
    }
    const hba1c = asNumber(labs.hba1c);
    if (hba1c !== null) {
      labItems.push({ label: "HbA1c", value: `${formatNum(hba1c, 1)}%` });
    }
  }

  const wearableItems: TwinMetricItem[] = [];
  const wearables = asRecord(root.wearables_summary);
  if (wearables) {
    const rhr = asNumber(wearables.resting_heart_rate_avg_14d);
    if (rhr !== null) {
      wearableItems.push({
        label: "14d Resting HR",
        value: `${formatNum(rhr, 0)} bpm`,
      });
    }
    const steps = asNumber(wearables.step_count_avg_14d);
    if (steps !== null) {
      wearableItems.push({
        label: "14d Steps",
        value: `${Math.round(steps).toLocaleString()}/day`,
      });
    }
    const sleep = asNumber(wearables.sleep_hours_avg_14d);
    if (sleep !== null) {
      wearableItems.push({
        label: "14d Sleep",
        value: `${formatNum(sleep, 1)} hrs`,
      });
    }
  }

  const riskItems: TwinMetricItem[] = [];
  const risk = asRecord(root.risk_profile);
  if (risk) {
    const preventScore = asNumber(risk.aha_prevent_10yr_score);
    if (preventScore !== null) {
      riskItems.push({
        label: "10-yr PREVENT",
        value: `${formatNum(preventScore, 1)}%`,
      });
    }
    const category = asString(risk.risk_category);
    if (category) {
      riskItems.push({
        label: "Risk Category",
        value: category.charAt(0).toUpperCase() + category.slice(1),
      });
    }
    const percentile = asNumber(risk.nhanes_percentile);
    if (percentile !== null) {
      riskItems.push({
        label: "NHANES Percentile",
        value: `${formatNum(percentile, 0)}th`,
      });
    }
  }

  const hasClinicalData =
    labItems.length > 0 || wearableItems.length > 0 || riskItems.length > 0;

  return {
    profileItems,
    labItems,
    wearableItems,
    riskItems,
    hasClinicalData,
  };
}

export function findLatestBiomarker(
  biomarkers: Biomarker[] | undefined,
  abbrs: readonly string[],
): Biomarker | undefined {
  if (!biomarkers || biomarkers.length === 0) return undefined;
  const targets = new Set(abbrs.map((a) => a.toLowerCase()));
  return biomarkers.find((b) => targets.has(b.biomarker_abbr.toLowerCase()));
}

export function buildTwinHighlights(
  profile: PatientProfile | undefined,
  biomarkers: Biomarker[] | undefined,
): TwinMetricItem[] {
  const items: TwinMetricItem[] = [];

  const rhr = findLatestBiomarker(biomarkers, ["resting_heart_rate", "rhr"]);
  if (rhr) {
    items.push({ label: "Resting HR", value: `${formatNum(rhr.value, 0)} ${rhr.unit || "bpm"}` });
  }

  const sbp = findLatestBiomarker(biomarkers, ["systolic_bp", "sbp"]);
  const dbp = findLatestBiomarker(biomarkers, ["diastolic_bp", "dbp"]);
  if (sbp && dbp) {
    items.push({
      label: "Blood Pressure",
      value: `${formatNum(sbp.value, 0)}/${formatNum(dbp.value, 0)} mmHg`,
    });
  } else if (sbp) {
    items.push({ label: "Systolic BP", value: `${formatNum(sbp.value, 0)} mmHg` });
  }

  const ldl = findLatestBiomarker(biomarkers, ["ldl"]);
  if (ldl) {
    items.push({ label: "LDL-C", value: `${formatNum(ldl.value, 0)} ${ldl.unit || "mg/dL"}` });
  }

  const hba1c = findLatestBiomarker(biomarkers, ["hba1c"]);
  if (hba1c) {
    items.push({ label: "HbA1c", value: `${formatNum(hba1c.value, 1)}%` });
  }

  if (items.length === 0 && profile?.biological_sex) {
    items.push({ label: "Profile", value: profile.biological_sex });
  }

  return items;
}

export function buildPersonalizedStarters(
  biomarkers: Biomarker[] | undefined,
): StarterPrompt[] {
  const ldl = findLatestBiomarker(biomarkers, ["ldl"]);
  const rhr = findLatestBiomarker(biomarkers, ["resting_heart_rate", "rhr"]);
  const sbp = findLatestBiomarker(biomarkers, ["systolic_bp", "sbp"]);

  const starters: StarterPrompt[] = [...DEFAULT_STARTER_PROMPTS];

  if (ldl) {
    starters[0] = {
      label: `My LDL (${formatNum(ldl.value, 0)} ${ldl.unit || "mg/dL"})`,
      query: `Based on my latest LDL cholesterol of ${formatNum(ldl.value, 0)} ${ldl.unit || "mg/dL"}, what lifestyle changes should I prioritize?`,
    };
  }
  if (rhr) {
    starters[1] = {
      label: `My Resting HR (${formatNum(rhr.value, 0)} bpm)`,
      query: `My latest resting heart rate is ${formatNum(rhr.value, 0)} bpm. How does this fit cardiovascular guidelines?`,
    };
  }
  if (sbp) {
    starters[2] = {
      label: `My Systolic BP (${formatNum(sbp.value, 0)} mmHg)`,
      query: `With a systolic blood pressure of ${formatNum(sbp.value, 0)} mmHg, what targets and habits do ACC/AHA guidelines recommend?`,
    };
  }

  return starters;
}
