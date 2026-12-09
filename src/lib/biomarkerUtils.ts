// The following file was generated with the assistance of Claude (version Fable 5, Anthropic, 2026).
// Helpers defining metrics and turning biomarker records into dashboard views.

import type { Biomarker } from "@/services/api";
import type { ChangeTone, MetricStatus } from "@/components/MetricCard";

type Direction = "lower" | "higher" | "neutral";  // Indicates whether a higher or lower value is considered favorable for the metric.

export type MetricDefinition = {
  key:       string;
  label:     string;
  unit:      string;
  aliases:   string[];
  direction: Direction;
};

// single data point in the history of a metric
export type MetricHistoryPoint = {
  value:      number;
  measuredAt: number;
  dateLabel:  string;
};

// represents a metric with its current value, status, and historical trend
export type MetricView = {
  key:             string;
  label:           string;
  value:           string;
  unit:            string;
  status:          MetricStatus | null;
  lastMeasuredAt?: string;
  fullMeasuredAt?: string;
  change?:         string;
  changeTone?:     ChangeTone;
  changeLabel?:    string;
  trend:           number[];
  description?:    string;
};

type Measurement = { value: number; measuredAt: number };
const DAY_MS     = 24 * 60 * 60 * 1000; // number of milliseconds in a day

export const BIOMARKER_DESCRIPTIONS: Record<string, string> = {
  APOB: "Measures the number of cholesterol-carrying particles that can build up in artery walls. Tracking it gives a clearer picture of heart disease risk than standard LDL.",
  LPA: "Measures a genetically influenced particle that carries cholesterol in the blood. Higher levels can raise your risk of heart disease and narrowed arteries.",
  NONHDL: "Measures all cholesterol types that can build up in arteries (total cholesterol minus HDL). Lower levels reduce heart disease and stroke risk.",
  HDLC: "Measures protective cholesterol that helps clear excess cholesterol from your bloodstream. Higher levels support better heart health.",
  TG: "Measures a type of fat in your blood that stores extra energy from food. Lower levels help reduce strain on your heart and blood vessels.",
  HSCRP: "Measures low-grade inflammation in the body using a sensitive blood test. Lower levels point to less blood-vessel inflammation and lower heart risk.",
  VO2: "Measures the maximum amount of oxygen your body can use during hard exercise. Higher levels reflect stronger heart and lung fitness and better long-term health.",
  BLOOD_PRESSURE: "Measures the force of blood pushing against artery walls as your heart beats and rests. Keeping it in a healthy range lowers your risk of heart disease and stroke.",
  SBP: "Measures the pressure in your arteries when your heart beats. Keeping it in a healthy range reduces strain on your heart and blood vessels.",
  DBP: "Measures the pressure in your arteries when your heart rests between beats. Keeping it in a healthy range protects your blood vessels and organs.",
  RHR: "Measures how many times your heart beats per minute while you are calm and at rest. A lower, steady rate usually reflects better cardiovascular fitness and recovery.",
  HRV: "Measures the tiny variations in time between heartbeats. Higher values generally signal better recovery, lower stress, and a resilient nervous system.",
};

export function getBiomarkerDescription(key: string): string | undefined {
  return BIOMARKER_DESCRIPTIONS[key] ?? BIOMARKER_DESCRIPTIONS[normalizeAbbreviation(key)];
}

const vo2Percentiles: Record<number, Record<"male" | "female", [number, number, number, number]>> = {
  20: { male: [32.1, 40.1, 48.0, 55.2], female: [23.9, 30.5, 37.6, 44.7] },
  30: { male: [30.2, 35.9, 42.4, 49.2], female: [20.9, 25.3, 30.2, 36.1] },
  40: { male: [26.8, 31.9, 37.8, 45.0], female: [18.8, 22.1, 26.7, 32.4] },
  50: { male: [22.8, 27.1, 32.6, 39.7], female: [17.3, 19.9, 23.4, 27.6] },
  60: { male: [19.8, 23.7, 28.2, 34.5], female: [14.6, 17.2, 20.0, 23.8] },
  70: { male: [17.1, 20.4, 24.4, 30.4], female: [13.6, 15.6, 18.3, 20.8] },
};

/**
 * Normalizes a biomarker abbreviation by converting it to uppercase, 
 * replacing subscript 2 with "2", and removing spaces, underscores, hyphens, and parentheses.
 * @param value - The biomarker abbreviation to normalize.
 * @returns The normalized biomarker abbreviation.
 */
function normalizeAbbreviation(value: string | undefined): string {
  return (value ?? "")
    .toUpperCase()
    .replace(/[₂]/g, "2")
    .replace(/[\s_-]/g, "")
    .replace(/[()]/g, "");
}

/**
 * Formats a timestamp as a short date string.
 * @param timestamp - The timestamp to format.
 * @returns The formatted date string or undefined if the timestamp is invalid.
 */
function formatShortDate(timestamp: number): string | undefined {
  if (!Number.isFinite(timestamp)) return undefined;
  return new Date(timestamp).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

/**
 * Formats a timestamp as a full date string.
 * @param timestamp - The timestamp to format.
 * @returns The formatted date string or undefined if the timestamp is invalid.
 */
function formatFullDate(timestamp: number): string | undefined {
  if (!Number.isFinite(timestamp)) return undefined;
  return new Date(timestamp).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

/**
 * Retrieves the measurements for a list of biomarkers based on their aliases.
 * @param biomarkers 
 * @param aliases 
 * @returns 
 */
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

function getStatus(
  key: string,
  value: number,
  biologicalSex?: string | null,
  age?: number | null,
): MetricStatus | null {
  // No universal status is assigned here for RHR or HRV.
  switch (key) {
    case "APOB":
      if (value < 70) return "optimal"; // acceptable bound for high-risk individuals
      if (value <= 90) return "normal"; // acceptable bound for low-risk individuals
      return "warning";
    case "LPA":
      if (value < 125) return "normal";
      return "warning";
    case "NONHDL":
      if (value < 100) return "optimal";
      if (value <= 130) return "normal";
      return "warning";
    case "HDLC":
      switch (biologicalSex?.trim().toLowerCase()) {
        case "male":
          if (value >= 40) return "normal";
          return "warning";
        case "female":
          if (value >= 50) return "normal";
          return "warning";
        default:
          return null;
      }
    case "TG":
      if (value < 150) return "normal";
      return "warning";
    case "HSCRP":
      if (value < 1) return "optimal";
      if (value <= 3) return "normal";
      return "warning";
    // VO2 max status is determined based on age and biological sex percentiles.
    case "VO2": {
      const sex         = biologicalSex?.trim().toLowerCase();
      const ageBand     = age === null   || age === undefined ? undefined : Math.floor(age / 10) * 10;
      const percentiles = sex === "male" || sex === "female"
        ? vo2Percentiles[ageBand ?? -1]?.[sex]
        : undefined;
      if (!percentiles) return null;

      const [p10, p25, p50, p75] = percentiles;
      if (value < p10) return "belowAverage";
      if (value < p25) return "fair";
      if (value < p50) return "good";
      if (value < p75) return "veryGood";
      return "excellent";
    }
    case "SBP":
      if (value < 120) return "normal";
      return "warning";
    case "DBP":
      if (value < 80) return "normal";
      return "warning";
    default:
      return null;
  }
}

/**
 * Determines the comparison period for change based on the time difference between two measurements.
 * @param latest 
 * @param previous 
 * @returns 
 */
function getComparisonPeriod(latest: Measurement, previous: Measurement): string {
  const daysApart = (latest.measuredAt - previous.measuredAt) / DAY_MS;
  if (daysApart >= 5   && daysApart <= 14)  return "from last week";
  if (daysApart >= 20  && daysApart <= 60)  return "from last month";
  if (daysApart >= 300 && daysApart <= 430) return "from last year";
  return "since last measurement";
}

/**
 * Calculates the change in a metric from the last measurement based on its measurements and direction.
 * @param measurements 
 * @param direction 
 * @returns 
 */
function getChange(
  measurements: Measurement[],
  direction: Direction,
): Pick<MetricView, "change" | "changeTone" | "changeLabel"> {
  if (measurements.length < 2) return {};
  const [latest, previous] = measurements;
  if (previous.value === 0) return {};

  const percentage = ((latest.value - previous.value) / Math.abs(previous.value)) * 100;
  if (!Number.isFinite(percentage)) return {};

  const change      = `${percentage > 0 ? "+" : percentage < 0 ? "−" : ""}${Math.abs(percentage).toFixed(1)}%`;
  const changeLabel = getComparisonPeriod(latest, previous);

  if (Math.abs(percentage) < 0.05 || direction === "neutral") {
    return { change, changeTone: "neutral", changeLabel };
  }

  const favorable =
    (direction === "lower"  && percentage < 0) ||
    (direction === "higher" && percentage > 0);

  return {
    change,
    changeTone: favorable ? "positive" : "negative",
    changeLabel,
  };
}

/**
 * Formats a numeric value as a string, rounding to one decimal place if necessary.
 * @param value - A metric's numeric value to format.
 * @returns 
 */
function formatValue(value: number): string {
  return Number.isInteger(value) ? String(value) : String(Number(value.toFixed(1)));
}

/**
 * Retrieves the historical data for a specific metric based on its biomarkers and aliases.
 * @param biomarkers - An array of biomarker objects.
 * @param aliases - An array of metric aliases.
 * @returns An array of metric history points.
 */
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

/**
 * Builds a metric view object based on its biomarkers and definition.
 * @param biomarkers - An array of biomarker objects.
 * @param definition - The definition of the metric to build.
 * @param biologicalSex - The biological sex of the individual (optional).
 * @param age - The age of the individual (optional).
 * @returns The built metric view object or null if no measurements are available.
 */
export function buildMetric(
  biomarkers: Biomarker[],
  definition: MetricDefinition,
  biologicalSex?: string | null,
  age?: number | null,
): MetricView | null {
  const measurements = getMeasurements(biomarkers, [definition.key, ...definition.aliases]);
  if (measurements.length === 0) return null;

  const latest = measurements[0];
  return {
    key:            definition.key,
    label:          definition.label,
    value:          formatValue(latest.value),
    unit:           definition.unit,
    status:         getStatus(definition.key, latest.value, biologicalSex, age),
    lastMeasuredAt: formatShortDate(latest.measuredAt),
    fullMeasuredAt: formatFullDate(latest.measuredAt),
    trend:          measurements.slice(0, 6).reverse().map((measurement) => measurement.value),
    description:    getBiomarkerDescription(definition.key),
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
  const currentAverage  = average(currentWeek);
  const previousAverage = previousWeek.length > 0 ? average(previousWeek) : null;
  const percentage      =
    previousAverage !== null && previousAverage !== 0
      ? ((currentAverage - previousAverage) / Math.abs(previousAverage)) * 100
      : null;
  const change = percentage === null
    ? undefined
    : `${percentage > 0 ? "+" : percentage < 0 ? "−" : ""}${Math.abs(percentage).toFixed(1)}%`;

  return {
    key:            definition.key,
    label:          definition.label,
    value:          formatValue(currentAverage),
    unit:           definition.unit,
    status:         null,
    lastMeasuredAt: formatShortDate(newestTimestamp),
    fullMeasuredAt: formatFullDate(newestTimestamp),
    trend:          currentWeek.slice().reverse().map((item) => item.value),
    description:    getBiomarkerDescription(definition.key),
    ...(change ? { change, changeTone: "neutral" as const, changeLabel: "vs. previous week" } : {}),
  };
}

/**
 * Combines SBP and DBP for blood pressure measurements display.
 * @param biomarkers 
 * @returns 
 */
export function buildBloodPressureMetric(biomarkers: Biomarker[]): MetricView | null {
  const systolic  = getMeasurements(biomarkers, ["SBP", "SYSTOLIC"])[0];
  const diastolic = getMeasurements(biomarkers, ["DBP", "DIASTOLIC"])[0];
  if (!systolic && !diastolic) return null;

  let status: MetricStatus | null = null;
  if (systolic && diastolic) {
    if      (systolic.value < 120 && diastolic.value < 80) status = "optimal";
    else if (systolic.value < 130 && diastolic.value < 80) status = "normal";
    else     status = "warning";
  }

  const latestTimestamp = Math.max(
    systolic?.measuredAt  ?? Number.NEGATIVE_INFINITY,
    diastolic?.measuredAt ?? Number.NEGATIVE_INFINITY,
  );

  return {
    key:            "BLOOD_PRESSURE",
    label:          "Blood Pressure",
    value:          `${systolic ? Math.round(systolic.value) : "—"}/${diastolic ? Math.round(diastolic.value) : "—"}`,
    unit:           "mmHg",
    status:         status,
    lastMeasuredAt: formatShortDate(latestTimestamp),
    fullMeasuredAt: formatFullDate(latestTimestamp),
    trend:          [],
    description:    getBiomarkerDescription("BLOOD_PRESSURE"),
  };
}
