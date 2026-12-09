// The following file was generated with the assistance of Claude (version Fable 5, Anthropic, 2026).
// Tests for the forecast UI components (tiles, trend card, info tips).

import { fireEvent, render, screen } from "@testing-library/react-native";
import React from "react";
import BiomarkerInfoTip from "../BiomarkerInfoTip";
import BiomarkerTiles from "../BiomarkerTiles";
import ForecastTrendCard from "../ForecastTrendCard";
import { BIOMARKER_NAMES, type Forecast } from "@/lib/forecast";

jest.mock("@react-native-vector-icons/ionicons", () => ({
  Ionicons: () => null,
}));

jest.mock("react-native-svg", () => {
  const Stub = () => null;
  return {
    __esModule: true,
    default: Stub,
    Circle: Stub,
    Defs: Stub,
    Line: Stub,
    LinearGradient: Stub,
    Polygon: Stub,
    Polyline: Stub,
    Rect: Stub,
    Stop: Stub,
    Text: Stub,
  };
});

function makeForecast(overrides: Partial<Forecast> & Pick<Forecast, "id" | "biomarker" | "basis" | "basisLabel">): Forecast {
  return {
    unit: "mg/dL",
    asOf: "2026-11-15",
    p10: 100,
    p50: 115,
    p90: 130,
    labMeasuredAt: overrides.basis === "population" ? null : "2026-11-01",
    history: [],
    normalRange: { low: 70, high: 130 },
    ...overrides,
  };
}

describe("BiomarkerInfoTip", () => {
  it("shows the biomarker description on hover and closes on hover out", () => {
    render(<BiomarkerInfoTip biomarker="hba1c" testID="tip-hba1c" />);

    expect(screen.queryByText(BIOMARKER_NAMES.hba1c.description)).toBeNull();

    const trigger = screen.getByTestId("tip-hba1c");
    fireEvent(trigger, "hoverIn");
    expect(screen.getByText(BIOMARKER_NAMES.hba1c.description)).toBeOnTheScreen();

    fireEvent(trigger, "hoverOut");
    expect(screen.queryByText(BIOMARKER_NAMES.hba1c.description)).toBeNull();
  });

  it("toggles on press and stops event propagation", () => {
    render(<BiomarkerInfoTip biomarker="egfr" testID="tip-egfr" />);
    const stopPropagation = jest.fn();

    const trigger = screen.getByTestId("tip-egfr");
    fireEvent.press(trigger, { stopPropagation });
    expect(stopPropagation).toHaveBeenCalledTimes(1);
    expect(screen.getByText(BIOMARKER_NAMES.egfr.description)).toBeOnTheScreen();

    fireEvent.press(trigger, { stopPropagation });
    expect(screen.queryByText(BIOMARKER_NAMES.egfr.description)).toBeNull();
  });
});

describe("BiomarkerTiles", () => {
  const forecasts: Forecast[] = [
    makeForecast({ id: "egfr", biomarker: "egfr", basis: "population", basisLabel: "Typical for your profile" }),
    makeForecast({ id: "hba1c", biomarker: "hba1c", basis: "lab", basisLabel: "Based on your Nov 1 lab" }),
    makeForecast({ id: "sbp", biomarker: "sbp", basis: "lab_wearable", basisLabel: "Based on your Nov 1 reading and wearables" }),
  ];

  it("shows compact population prior vs personalized badges on tiles", () => {
    render(<BiomarkerTiles forecasts={forecasts} selectedId="egfr" onSelect={jest.fn()} />);

    expect(screen.getByText("Population prior")).toBeOnTheScreen();
    expect(screen.getAllByText("Personalized")).toHaveLength(2);
  });

  it("opens the tile info tooltip without selecting the tile", () => {
    const onSelect = jest.fn();
    render(<BiomarkerTiles forecasts={forecasts} selectedId="egfr" onSelect={onSelect} />);

    fireEvent.press(screen.getByTestId("tile-info-hba1c"), { stopPropagation: jest.fn() });

    expect(screen.getByText(BIOMARKER_NAMES.hba1c.description)).toBeOnTheScreen();
    expect(onSelect).not.toHaveBeenCalled();
  });
});

describe("ForecastTrendCard", () => {
  it("shows the detailed prediction source badge in the subtitle and keeps basisLabel at the bottom", () => {
    const forecasts: Forecast[] = [
      makeForecast({ id: "non_hdl", biomarker: "non_hdl", basis: "lab_wearable", basisLabel: "Based on your Nov 1 lab and wearables" }),
      makeForecast({ id: "egfr", biomarker: "egfr", basis: "population", basisLabel: "Typical for your profile" }),
    ];

    render(
      <ForecastTrendCard
        forecasts={forecasts}
        selectedId="non_hdl"
        onSelect={jest.fn()}
        onUploadLab={jest.fn()}
        historyStatus="idle"
      />,
    );

    expect(screen.getByText("Personalized · Lab + Wearables")).toBeOnTheScreen();
    expect(screen.getByText(/Expected range for your next result/)).toBeOnTheScreen();
    expect(screen.getByText(/Based on your Nov 1 lab and wearables/)).toBeOnTheScreen();
  });

  it("shows population prior badge when basis is population", () => {
    const forecasts: Forecast[] = [
      makeForecast({ id: "egfr", biomarker: "egfr", basis: "population", basisLabel: "Typical for your profile" }),
    ];

    render(
      <ForecastTrendCard
        forecasts={forecasts}
        selectedId="egfr"
        onSelect={jest.fn()}
        onUploadLab={jest.fn()}
        historyStatus="idle"
      />,
    );

    expect(screen.getByText("Population prior")).toBeOnTheScreen();
    expect(screen.getByText("Upload a lab to base this on you")).toBeOnTheScreen();
  });

  it("opens the biomarker info tip without toggling the biomarker dropdown menu", () => {
    const forecasts: Forecast[] = [
      makeForecast({ id: "hdl", biomarker: "hdl", basis: "population_wearable", basisLabel: "Based on your wearables" }),
    ];

    render(
      <ForecastTrendCard
        forecasts={forecasts}
        selectedId="hdl"
        onSelect={jest.fn()}
        onUploadLab={jest.fn()}
        historyStatus="idle"
      />,
    );

    fireEvent.press(screen.getByTestId("trend-card-info"), { stopPropagation: jest.fn() });

    expect(screen.getByText(BIOMARKER_NAMES.hdl.description)).toBeOnTheScreen();
    expect(screen.queryByText("YOUR BIOMARKERS")).toBeNull();
  });
});
