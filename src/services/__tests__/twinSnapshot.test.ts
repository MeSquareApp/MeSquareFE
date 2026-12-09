// The following file was generated with the assistance of Claude (version Fable 5, Anthropic, 2026).
// Tests for the twin snapshot parser.

import {
  buildPersonalizedStarters,
  buildTwinHighlights,
  parseTwinSnapshot,
} from "../twinSnapshot";

describe("parseTwinSnapshot", () => {
  it("extracts profile, labs, wearables, and risk sections from a snapshot", () => {
    const parsed = parseTwinSnapshot({
      user_id: "u1",
      age: 45,
      sex: "female",
      smoking_status: "never",
      lab_anchors: {
        ldl: 145,
        hdl: 55,
        systolic_bp: 128,
        diastolic_bp: 82,
        hba1c: 5.4,
      },
      wearables_summary: {
        resting_heart_rate_avg_14d: 68,
        step_count_avg_14d: 7200,
        sleep_hours_avg_14d: 7.1,
      },
      risk_profile: {
        aha_prevent_10yr_score: 4.2,
        risk_category: "low",
        nhanes_percentile: 60,
      },
    });

    expect(parsed).not.toBeNull();
    expect(parsed!.hasClinicalData).toBe(true);
    expect(parsed!.profileItems).toEqual([
      { label: "Age", value: "45 yrs" },
      { label: "Sex", value: "Female" },
      { label: "Smoking", value: "never" },
    ]);
    expect(parsed!.labItems).toEqual([
      { label: "LDL", value: "145 mg/dL" },
      { label: "HDL", value: "55 mg/dL" },
      { label: "Blood Pressure", value: "128/82 mmHg" },
      { label: "HbA1c", value: "5.4%" },
    ]);
    expect(parsed!.wearableItems).toHaveLength(3);
    expect(parsed!.riskItems).toHaveLength(3);
  });

  it("returns null for empty input and marks profile-only snapshots as no clinical data", () => {
    expect(parseTwinSnapshot(null)).toBeNull();
    const profileOnly = parseTwinSnapshot({ age: 30, sex: "male" });
    expect(profileOnly?.hasClinicalData).toBe(false);
    expect(profileOnly?.profileItems).toHaveLength(2);
  });
});

describe("buildTwinHighlights and buildPersonalizedStarters", () => {
  it("formats live biomarker highlights and tailors starter prompts", () => {
    const biomarkers = [
      {
        id: "b1",
        biomarker_abbr: "RHR",
        value: 64,
        unit: "bpm",
        measurement_method: "wearable",
        measured_at: "2026-12-01T00:00:00Z",
      },
      {
        id: "b2",
        biomarker_abbr: "ldl",
        value: 142,
        unit: "mg/dL",
        measurement_method: "lab",
        measured_at: "2026-12-01T00:00:00Z",
      },
    ];

    expect(buildTwinHighlights(undefined, biomarkers)).toEqual([
      { label: "Resting HR", value: "64 bpm" },
      { label: "LDL-C", value: "142 mg/dL" },
    ]);

    const starters = buildPersonalizedStarters(biomarkers);
    expect(starters[0].label).toBe("My LDL (142 mg/dL)");
    expect(starters[1].label).toBe("My Resting HR (64 bpm)");
  });
});
