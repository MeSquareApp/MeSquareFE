// The following file was generated with the assistance of Claude (version Fable 5, Anthropic, 2026).
// Tests for the biomarker history mapping.

import { getBiomarkerHistory } from "../forecastHistory";

describe("getBiomarkerHistory", () => {
  it("maps matching records to oldest-first daily chart points", () => {
    const measurements = [
      { biomarker_abbr: "hba1c", value: 5.4, measured_at: "2026-11-01T10:00:00Z" },
      { biomarker_abbr: "HbA1c", value: 5.3, measured_at: "2026-02-03T10:00:00Z" },
      { biomarker_abbr: "non_hdl", value: 118, measured_at: "2026-11-01T10:00:00Z" },
    ];

    expect(getBiomarkerHistory(measurements, "hba1c")).toEqual([
      { date: "2026-02-03", value: 5.3 },
      { date: "2026-11-01", value: 5.4 },
    ]);
  });

  it("maps backend systolic blood pressure names to the forecast biomarker", () => {
    expect(
      getBiomarkerHistory(
        [{ biomarker_abbr: "systolic_bp", value: 124, measured_at: "2026-11-01T10:00:00Z" }],
        "sbp",
      ),
    ).toEqual([{ date: "2026-11-01", value: 124 }]);
  });

  it("uses the latest record when a biomarker has multiple records on one day", () => {
    const measurements = [
      { biomarker_abbr: "hdl", value: 50, measured_at: "2026-11-01T08:00:00Z" },
      { biomarker_abbr: "hdl", value: 52, measured_at: "2026-11-01T12:00:00Z" },
    ];

    expect(getBiomarkerHistory(measurements, "hdl")).toEqual([
      { date: "2026-11-01", value: 52 },
    ]);
  });
});
