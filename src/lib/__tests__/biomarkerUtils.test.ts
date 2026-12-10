// The following file was generated with the assistance of Claude (version Fable 5, Anthropic, 2026).
// Tests for the biomarker and metric builder helpers.

import {
  BIOMARKER_DESCRIPTIONS,
  buildBloodPressureMetric,
  buildMetric,
  buildWeeklyWearableMetric,
  getBiomarkerDescription,
  type MetricDefinition,
} from "../biomarkerUtils";
import type { Biomarker } from "@/services/api";

const hdlDefinition: MetricDefinition = {
  key: "HDLC",
  label: "HDL Cholesterol",
  unit: "mg/dL",
  aliases: ["HDL-C"],
  direction: "higher",
};
const vo2Definition: MetricDefinition = {
  key: "VO2",
  label: "VO₂ Max",
  unit: "mL/kg/min",
  aliases: ["VO2MAX"],
  direction: "higher",
};

function getMetricStatus(
  definition: MetricDefinition,
  value: number,
  biologicalSex?: string,
  age?: number,
) {
  const biomarker: Biomarker = {
    id: "metric-1",
    biomarker_abbr: definition.key,
    value,
    unit: definition.unit,
    measurement_method: "lab",
    measured_at: "2026-01-01T00:00:00Z",
  };
  return buildMetric([biomarker], definition, biologicalSex, age)?.status;
}

describe("HDL status", () => {
  it("uses the male HDL threshold", () => {
    expect(getMetricStatus(hdlDefinition, 40, "Male")).toBe("normal");
    expect(getMetricStatus(hdlDefinition, 39, "Male")).toBe("warning");
  });

  it("uses the female HDL threshold", () => {
    expect(getMetricStatus(hdlDefinition, 49, "Female")).toBe("warning");
    expect(getMetricStatus(hdlDefinition, 50, "Female")).toBe("normal");
  });

  it("leaves status unset when biological sex is unavailable or unrecognized", () => {
    expect(getMetricStatus(hdlDefinition, 45)).toBeNull();
    expect(getMetricStatus(hdlDefinition, 45, "unknown")).toBeNull();
  });
});

describe("VO2 status", () => {
  it("uses the percentile bands for the user's sex and age group", () => {
    expect(getMetricStatus(vo2Definition, 32, "Male", 29)).toBe("belowAverage");
    expect(getMetricStatus(vo2Definition, 32, "Male", 30)).toBe("fair");
    expect(getMetricStatus(vo2Definition, 40.1, "Male", 20)).toBe("good");
    expect(getMetricStatus(vo2Definition, 48, "Male", 20)).toBe("veryGood");
    expect(getMetricStatus(vo2Definition, 55.2, "Male", 20)).toBe("excellent");
  });

  it("leaves status unset when sex or age is unavailable or outside the chart", () => {
    expect(getMetricStatus(vo2Definition, 30, "Female", 19)).toBeNull();
    expect(getMetricStatus(vo2Definition, 30, "Female", 80)).toBeNull();
    expect(getMetricStatus(vo2Definition, 30, "unknown", 40)).toBeNull();
    expect(getMetricStatus(vo2Definition, 30, "Female")).toBeNull();
  });
});

describe("biomarker descriptions", () => {
  const dashboardKeys = [
    "APOB",
    "LPA",
    "NONHDL",
    "HDLC",
    "TG",
    "HSCRP",
    "VO2",
    "BLOOD_PRESSURE",
    "SBP",
    "DBP",
    "RHR",
    "HRV",
  ];

  it("provides plain-language descriptions for every dashboard biomarker key", () => {
    for (const key of dashboardKeys) {
      const description = BIOMARKER_DESCRIPTIONS[key];
      expect(typeof description).toBe("string");
      expect(description.trim().length).toBeGreaterThan(20);
      expect(getBiomarkerDescription(key)).toBe(description);
    }
  });

  it("resolves normalized abbreviations and returns undefined for unknown keys", () => {
    expect(getBiomarkerDescription("non-hdl")).toBe(BIOMARKER_DESCRIPTIONS.NONHDL);
    expect(getBiomarkerDescription("hs-crp")).toBe(BIOMARKER_DESCRIPTIONS.HSCRP);
    expect(getBiomarkerDescription("UNKNOWN_BIOMARKER")).toBeUndefined();
  });

  it("populates description on built cardiovascular, wearable, and blood pressure metrics", () => {
    const biomarkers: Biomarker[] = [
      {
        id: "b1",
        biomarker_abbr: "HDLC",
        value: 55,
        unit: "mg/dL",
        measurement_method: "lab",
        measured_at: "2026-01-01T00:00:00Z",
      },
      {
        id: "b2",
        biomarker_abbr: "RHR",
        value: 58,
        unit: "bpm",
        measurement_method: "wearable",
        measured_at: "2026-01-02T00:00:00Z",
      },
      {
        id: "b3",
        biomarker_abbr: "SBP",
        value: 116,
        unit: "mmHg",
        measurement_method: "manual",
        measured_at: "2026-01-03T00:00:00Z",
      },
      {
        id: "b4",
        biomarker_abbr: "DBP",
        value: 74,
        unit: "mmHg",
        measurement_method: "manual",
        measured_at: "2026-01-03T00:00:00Z",
      },
    ];

    const hdlMetric = buildMetric(biomarkers, hdlDefinition, "Female");
    const rhrMetric = buildWeeklyWearableMetric(biomarkers, {
      key: "RHR",
      label: "Resting Heart Rate",
      unit: "bpm",
      aliases: ["RHR"],
      direction: "neutral",
    });
    const bpMetric = buildBloodPressureMetric(biomarkers);

    expect(hdlMetric?.description).toBe(BIOMARKER_DESCRIPTIONS.HDLC);
    expect(rhrMetric?.description).toBe(BIOMARKER_DESCRIPTIONS.RHR);
    expect(bpMetric?.description).toBe(BIOMARKER_DESCRIPTIONS.BLOOD_PRESSURE);
  });
});
