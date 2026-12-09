// The following file was generated with the assistance of Claude (version Fable 5, Anthropic, 2026).
// Tests for the MetricCard component.

import { fireEvent, render, screen } from "@testing-library/react-native";
import MetricCard from "../MetricCard";

jest.mock("@react-native-vector-icons/ionicons", () => ({
  Ionicons: () => null,
}));

describe("MetricCard", () => {
  it("renders the label, value, unit and status badge", () => {
    render(
      <MetricCard label="Hemoglobin" value={13.5} unit="g/dL" status="optimal" />,
    );

    expect(screen.getByText("Hemoglobin")).toBeOnTheScreen();
    expect(screen.getByText(/13\.5/)).toBeOnTheScreen();
    expect(screen.getByText(/g\/dL/)).toBeOnTheScreen();
    expect(screen.getByText("Optimal")).toBeOnTheScreen();
  });

  it("shows the change row only when a change is provided", () => {
    const { rerender } = render(
      <MetricCard
        label="Ferritin"
        value={44}
        status="warning"
        change="-12%"
        changeLabel="vs last month"
      />,
    );

    expect(screen.getByText(/-12%/)).toBeOnTheScreen();
    expect(screen.getByText(/vs last month/)).toBeOnTheScreen();

    rerender(<MetricCard label="Ferritin" value={44} status="warning" />);

    expect(screen.queryByText("vs last month")).toBeNull();
  });

  it("renders no info trigger when description is omitted", () => {
    render(<MetricCard label="Apolipoprotein B" value={82} unit="mg/dL" />);

    expect(screen.queryByLabelText("About Apolipoprotein B")).toBeNull();
  });

  it("shows the description popover on hover and toggles it on press", () => {
    const description =
      "Measures the number of cholesterol-carrying particles that can build up in artery walls.";

    render(
      <MetricCard
        label="Apolipoprotein B"
        value={82}
        unit="mg/dL"
        description={description}
      />,
    );

    const trigger = screen.getByLabelText("About Apolipoprotein B");
    expect(screen.queryByText(description)).toBeNull();

    fireEvent(trigger, "hoverIn");
    expect(screen.getByText(description)).toBeOnTheScreen();

    fireEvent(trigger, "hoverOut");
    expect(screen.queryByText(description)).toBeNull();

    fireEvent.press(trigger, { stopPropagation: jest.fn() });
    expect(screen.getByText(description)).toBeOnTheScreen();

    fireEvent.press(trigger, { stopPropagation: jest.fn() });
    expect(screen.queryByText(description)).toBeNull();
  });
});
