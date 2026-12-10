// The following file was generated with the assistance of Claude (version Fable 5, Anthropic, 2026).
// Maps API biomarker records onto forecast history chart points.

import type { Biomarker as ForecastBiomarker, SeriesPoint } from "@/lib/forecast";
import type { Biomarker as ApiBiomarker } from "@/services/api";

const API_BIOMARKER_NAMES: Record<string, ForecastBiomarker> = {
  a1c: "hba1c",
  e_gfr: "egfr",
  egfr: "egfr",
  glycated_hemoglobin: "hba1c",
  glycohemoglobin: "hba1c",
  hba1c: "hba1c",
  hemoglobin_a1c: "hba1c",
  hdl: "hdl",
  hdl_c: "hdl",
  hdl_cholesterol: "hdl",
  non_hdl: "non_hdl",
  non_hdl_c: "non_hdl",
  nonhdl: "non_hdl",
  sbp: "sbp",
  systolic: "sbp",
  systolic_blood_pressure: "sbp",
  systolic_bp: "sbp",
};

type Measurement = Pick<ApiBiomarker, "biomarker_abbr" | "value" | "measured_at">;

export function getBiomarkerHistory(
  measurements: readonly Measurement[],
  biomarker: ForecastBiomarker,
): SeriesPoint[] {
  const latestByDate = new Map<string, { measuredAt: string; value: number }>();

  for (const measurement of measurements) {
    const name = measurement.biomarker_abbr.trim().toLowerCase().replace(/[\s-]+/g, "_");
    if (API_BIOMARKER_NAMES[name] !== biomarker) continue;

    const date = measurement.measured_at.slice(0, 10);
    const existing = latestByDate.get(date);
    if (!existing || measurement.measured_at > existing.measuredAt) {
      latestByDate.set(date, { measuredAt: measurement.measured_at, value: measurement.value });
    }
  }

  return Array.from(latestByDate, ([date, measurement]) => ({
    date,
    value: measurement.value,
  })).sort((a, b) => a.date.localeCompare(b.date));
}
