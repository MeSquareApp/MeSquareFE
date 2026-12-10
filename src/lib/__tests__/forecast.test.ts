// The following file was generated with the assistance of Claude (version Fable 5, Anthropic, 2026).
// Tests for the forecast helpers.

import { BIOMARKER_NAMES, predictionSourceBadge, type Biomarker, type Forecast } from "../forecast";

const ALL_BIOMARKERS: Biomarker[] = ["non_hdl", "hdl", "hba1c", "egfr", "sbp"];

describe("BIOMARKER_NAMES", () => {
  it("provides a distinct non-empty plain-language description for every biomarker", () => {
    const descriptions = ALL_BIOMARKERS.map((biomarker) => {
      const entry = BIOMARKER_NAMES[biomarker];
      expect(entry.full.trim().length).toBeGreaterThan(0);
      expect(entry.short.trim().length).toBeGreaterThan(0);
      expect(entry.description.trim().length).toBeGreaterThan(20);
      return entry.description;
    });

    expect(new Set(descriptions).size).toBe(ALL_BIOMARKERS.length);
  });
});

describe("predictionSourceBadge", () => {
  it.each<[Forecast["basis"], ReturnType<typeof predictionSourceBadge>]>([
    ["population", { kind: "prior", label: "Population prior", shortLabel: "Population prior" }],
    ["lab", { kind: "personalized", label: "Personalized · Lab", shortLabel: "Personalized" }],
    ["population_wearable", { kind: "personalized", label: "Personalized · Wearables", shortLabel: "Personalized" }],
    ["lab_wearable", { kind: "personalized", label: "Personalized · Lab + Wearables", shortLabel: "Personalized" }],
  ])("maps %s to the expected badge metadata", (basis, expected) => {
    expect(predictionSourceBadge(basis)).toEqual(expected);
  });
});
