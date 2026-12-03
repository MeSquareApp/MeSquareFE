import type { Biomarker } from "@/services/api";
import type { ChangeTone, MetricStatus } from "@/components/MetricCard";

type Direction = "lower" | "higher" | "neutral";
export type MetricDefinition = {
  key: string;
  label: string;
  unit: string;
  aliases: string[];
  direction: Direction;
};

export type MetricHistoryPoint = {
  value: number;
  measuredAt: number;
  dateLabel: string;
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
const DAY_MS = 24 * 60 * 60 * 1000;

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
    .filter((item) => Number.isFinite(item.value) && Number.isFinite(item.measuredAt))
    .sort((a, b) => b.measuredAt - a.measuredAt);
}

function getStatus(key: string, value: number): MetricStatus | null {
  // Prototype thresholds only. Validate these against the clinical references selected by the team.
  // No universal status is assigned here for HDL-C, RHR, HRV, or VO2.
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
  const daysApart = (latest.measuredAt - previous.measuredAt) / DAY_MS;
  if (daysApart >= 5 && daysApart <= 14) return "from last week";
  if (daysApart >= 20 && daysApart <= 60) return "from last month";
  if (daysApart >= 300 && daysApart <= 430) return "from last year";
  return "since last measurement";
}

function getChange(
  measurements: Measurement[],
  direction: Direction,
): Pick<MetricView, "change" | "changeTone" | "changeLabel"> {
  if (measurements.length < 2) return {};
  const [latest, previous] = measurements;
  if (previous.value === 0) return {};

  const percentage = ((latest.value - previous.value) / Math.abs(previous.value)) * 100;
  if (!Number.isFinite(percentage)) return {};

  const change = `${percentage > 0 ? "+" : percentage < 0 ? "−" : ""}${Math.abs(percentage).toFixed(1)}%`;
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

function formatValue(value: number): string {
  return Number.isInteger(value) ? String(value) : String(Number(value.toFixed(1)));
}

export function getMetricHistory(
  biomarkers: Biomarker[],
  aliases: string[],
): MetricHistoryPoint[] {
  return getMeasurements(biomarkers, aliases)
    .slice()
    .reverse()
    .map((measurement) => ({
      value: measurement.value,
      measuredAt: measurement.measuredAt,
      dateLabel: formatShortDate(measurement.measuredAt) ?? "",
    }));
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
    value: formatValue(latest.value),
    unit: definition.unit,
    status: getStatus(definition.key, latest.value),
    lastMeasuredAt: formatShortDate(latest.measuredAt),
    fullMeasuredAt: formatFullDate(latest.measuredAt),
    trend: measurements.slice(0, 6).reverse().map((measurement) => measurement.value),
    ...getChange(measurements, definition.direction),
  };
}

/**
 * Displays the average of the most recent 7-day window and compares it with
 * the immediately preceding 7-day window. The windows are anchored to the
 * newest wearable record, which also works with historical demo datasets.
 */
export function buildWeeklyWearableMetric(
  biomarkers: Biomarker[],
  definition: MetricDefinition,
): MetricView | null {
  const measurements = getMeasurements(biomarkers, [definition.key, ...definition.aliases]);
  if (measurements.length === 0) return null;

  const newestTimestamp = measurements[0].measuredAt;
  const currentStart = newestTimestamp - 7 * DAY_MS;
  const previousStart = newestTimestamp - 14 * DAY_MS;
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
    value: formatValue(currentAverage),
    unit: definition.unit,
    status: null,
    lastMeasuredAt: formatShortDate(newestTimestamp),
    fullMeasuredAt: formatFullDate(newestTimestamp),
    trend: currentWeek.slice().reverse().map((item) => item.value),
    ...(change ? { change, changeTone: "neutral" as const, changeLabel: "vs. previous week" } : {}),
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
