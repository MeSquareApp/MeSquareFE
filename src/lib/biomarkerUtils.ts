import type { Biomarker } from "@/services/api";
import type { ChangeTone, MetricStatus } from "@/components/MetricCard";

type Direction = "lower" | "higher" | "neutral";
type MetricDefinition = {
  key: string;
  label: string;
  unit: string;
  aliases: string[];
  direction: Direction;
};

export type MetricView = {
  key: string;
  label: string;
  value: string;
  unit: string;
  status: MetricStatus | null;
  lastMeasuredAt?: string;
  fullMeasuredAt?: string;
  change?: string;
  changeTone?: ChangeTone;
  changeLabel?: string;
  trend: number[];
};

type Measurement = { value: number; measuredAt: number };

function normalizeAbbreviation(value: string | undefined): string {
  return (value ?? "")
    .toUpperCase()
    .replace(/[₂]/g, "2")
    .replace(/[\s_-]/g, "")
    .replace(/[()]/g, "");
}

function formatShortDate(timestamp: number): string | undefined {
  if (!Number.isFinite(timestamp)) return undefined;
  return new Date(timestamp).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

function formatFullDate(timestamp: number): string | undefined {
  if (!Number.isFinite(timestamp)) return undefined;
  return new Date(timestamp).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function getMeasurements(biomarkers: Biomarker[], aliases: string[]): Measurement[] {
  const accepted = new Set(aliases.map(normalizeAbbreviation));
  return biomarkers
    .filter((item) => accepted.has(normalizeAbbreviation(item.biomarker_abbr)))
    .map((item) => ({
      value: Number(item.value),
      measuredAt: item.measured_at ? new Date(item.measured_at).getTime() : NaN,
    }))
    .filter((item) => Number.isFinite(item.value))
    .sort((a, b) => {
      if (!Number.isFinite(a.measuredAt)) return 1;
      if (!Number.isFinite(b.measuredAt)) return -1;
      return b.measuredAt - a.measuredAt;
    });
}

function getStatus(key: string, value: number): MetricStatus | null {
  // Prototype thresholds only; validate against the team's selected clinical sources.
  // HDL-C, RHR, HRV, and VO2 are not assigned universal statuses without personal context.
  switch (key) {
    case "APOB":
      if (value < 70) return "optimal";
      if (value <= 90) return "normal";
      return "warning";
    case "LPA":
      if (value < 75) return "optimal";
      if (value < 125) return "normal";
      return "warning";
    case "NONHDL":
      if (value < 100) return "optimal";
      if (value <= 130) return "normal";
      return "warning";
    case "TG":
      if (value < 100) return "optimal";
      if (value < 150) return "normal";
      return "warning";
    case "HSCRP":
      if (value < 1) return "optimal";
      if (value <= 3) return "normal";
      return "warning";
    default:
      return null;
  }
}

function getComparisonPeriod(latest: Measurement, previous: Measurement): string {
  const daysApart = Math.abs(latest.measuredAt - previous.measuredAt) / (1000 * 60 * 60 * 24);
  if (daysApart >= 5 && daysApart <= 14) return "from last week";
  if (daysApart >= 20 && daysApart <= 60) return "from last month";
  if (daysApart >= 300 && daysApart <= 430) return "from last year";
  return "from previous measurement";
}

function getChange(
  measurements: Measurement[],
  direction: Direction,
): Pick<MetricView, "change" | "changeTone" | "changeLabel"> {
  if (measurements.length < 2) return {};
  const [latest, previous] = measurements;

  if (
    !Number.isFinite(latest.measuredAt) ||
    !Number.isFinite(previous.measuredAt) ||
    previous.value === 0
  ) return {};

  const percentage = ((latest.value - previous.value) / Math.abs(previous.value)) * 100;
  if (!Number.isFinite(percentage)) return {};

  const sign = percentage > 0 ? "+" : percentage < 0 ? "−" : "";
  const change = `${sign}${Math.abs(percentage).toFixed(1)}%`;
  const changeLabel = getComparisonPeriod(latest, previous);

  if (Math.abs(percentage) < 0.05 || direction === "neutral") {
    return { change, changeTone: "neutral", changeLabel };
  }

  const favorable =
    (direction === "lower" && percentage < 0) ||
    (direction === "higher" && percentage > 0);

  return {
    change,
    changeTone: favorable ? "positive" : "negative",
    changeLabel,
  };
}

export function buildMetric(
  biomarkers: Biomarker[],
  definition: MetricDefinition,
): MetricView | null {
  const measurements = getMeasurements(biomarkers, [definition.key, ...definition.aliases]);
  if (measurements.length === 0) return null;

  const latest = measurements[0];
  return {
    key: definition.key,
    label: definition.label,
    value: Number.isInteger(latest.value)
      ? String(latest.value)
      : String(Number(latest.value.toFixed(1))),
    unit: definition.unit,
    status: getStatus(definition.key, latest.value),
    lastMeasuredAt: formatShortDate(latest.measuredAt),
    fullMeasuredAt: formatFullDate(latest.measuredAt),
    trend: measurements
      .slice(0, 6)
      .reverse()
      .map((measurement) => measurement.value),
    ...getChange(measurements, definition.direction),
  };
}


/**
 * Uses the average of the latest 7 days and compares it with the average
 * of the immediately preceding 7-day window. Requires dated readings in
 * both windows; it never substitutes a single reading for a weekly average.
 */
export function buildWeeklyWearableMetric(
  biomarkers: Biomarker[],
  definition: MetricDefinition,
): MetricView | null {
  const measurements = getMeasurements(biomarkers, [definition.key, ...definition.aliases])
    .filter((item) => Number.isFinite(item.measuredAt));

  if (measurements.length === 0) return null;

  const newestTimestamp = measurements[0].measuredAt;
  const day = 24 * 60 * 60 * 1000;
  const currentStart = newestTimestamp - 7 * day;
  const previousStart = newestTimestamp - 14 * day;

  const currentWeek = measurements.filter(
    (item) => item.measuredAt > currentStart && item.measuredAt <= newestTimestamp,
  );
  const previousWeek = measurements.filter(
    (item) => item.measuredAt > previousStart && item.measuredAt <= currentStart,
  );

  const average = (items: Measurement[]) =>
    items.reduce((sum, item) => sum + item.value, 0) / items.length;

  const currentAverage = average(currentWeek);
  const previousAverage = previousWeek.length > 0 ? average(previousWeek) : null;
  const percentage =
    previousAverage !== null && previousAverage !== 0
      ? ((currentAverage - previousAverage) / Math.abs(previousAverage)) * 100
      : null;

  const change = percentage === null
    ? undefined
    : `${percentage > 0 ? "+" : percentage < 0 ? "−" : ""}${Math.abs(percentage).toFixed(1)}%`;

  return {
    key: definition.key,
    label: definition.label,
    value: Number.isInteger(currentAverage)
      ? String(currentAverage)
      : String(Number(currentAverage.toFixed(1))),
    unit: definition.unit,
    status: null,
    lastMeasuredAt: formatShortDate(newestTimestamp),
    fullMeasuredAt: formatFullDate(newestTimestamp),
    ...(change ? {
      change,
      changeTone: "neutral" as const,
      changeLabel: "vs. previous week",
    } : {}),
    trend: currentWeek.slice(0, 6).reverse().map((item) => item.value),
  };
}

export function buildBloodPressureMetric(biomarkers: Biomarker[]): MetricView | null {
  const systolic = getMeasurements(biomarkers, ["SBP", "SYSTOLIC"])[0];
  const diastolic = getMeasurements(biomarkers, ["DBP", "DIASTOLIC"])[0];
  if (!systolic && !diastolic) return null;

  let status: MetricStatus | null = null;
  if (systolic && diastolic) {
    if (systolic.value < 120 && diastolic.value < 80) status = "optimal";
    else if (systolic.value < 130 && diastolic.value < 80) status = "normal";
    else status = "warning";
  }

  const latestTimestamp = Math.max(
    systolic?.measuredAt ?? Number.NEGATIVE_INFINITY,
    diastolic?.measuredAt ?? Number.NEGATIVE_INFINITY,
  );

  return {
    key: "BLOOD_PRESSURE",
    label: "Blood Pressure",
    value: `${systolic ? Math.round(systolic.value) : "—"}/${diastolic ? Math.round(diastolic.value) : "—"}`,
    unit: "mmHg",
    status,
    lastMeasuredAt: formatShortDate(latestTimestamp),
    fullMeasuredAt: formatFullDate(latestTimestamp),
    trend: [],
  };
}
