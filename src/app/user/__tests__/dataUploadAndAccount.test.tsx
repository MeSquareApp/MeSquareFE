// The following file was generated with the assistance of Claude (version Fable 5, Anthropic, 2026).
// Tests for the data upload and account screens.

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react-native";
import React from "react";

import AccountInfo from "../account";
import FileUpload from "../dataUpload";

const createdClients: QueryClient[] = [];

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  createdClients.push(client);
  return render(
    <QueryClientProvider client={client}>{ui}</QueryClientProvider>,
  );
}

const mockGetApiCredentials = jest.fn();

jest.mock("react-native-auth0", () => ({
  useAuth0: () => ({
    user: { sub: "auth0|user-1" },
    getApiCredentials: mockGetApiCredentials,
    clearSession: jest.fn(),
  }),
}));

jest.mock("expo-router", () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
  usePathname: () => "/user/dataUpload",
}));

jest.mock("@/components/Navbar", () => () => null);
jest.mock("@/components/Header", () => () => null);
jest.mock("@/components/Footer", () => () => null);

jest.mock("@react-native-community/slider", () => () => null);
jest.mock("expo-document-picker", () => ({
  getDocumentAsync: jest.fn().mockResolvedValue({ canceled: true }),
}));

jest.mock("lucide-react-native", () => {
  const MockIcon = () => null;
  return new Proxy({}, { get: () => MockIcon });
});

beforeEach(() => {
  jest.clearAllMocks();
  globalThis.fetch = jest.fn();
});

afterEach(() => {
  cleanup();
  while (createdClients.length > 0) {
    createdClients.pop()?.clear();
  }
});

describe("DataUpload page", () => {
  it("shows motivating hero, Coming Soon on Connect Wearable, and clear weight validation error", () => {
    const { getByLabelText, getByPlaceholderText, getByText } = render(
      <FileUpload />,
    );

    expect(getByText("Feed Your Digital Twin")).toBeTruthy();

    fireEvent.press(getByLabelText("Connect Wearable"));
    expect(getByText(/Coming soon: Apple Health/i)).toBeTruthy();

    fireEvent.changeText(getByPlaceholderText("Enter weight (lbs)"), "abc");
    fireEvent.press(getByLabelText("Save Weight"));
    expect(
      getByText("Please enter a valid number for your weight in lbs."),
    ).toBeTruthy();
  });
});

describe("AccountInfo page", () => {
  it("renders loaded profile, saves inline edits via PUT /patients/me/profile, and shows clear error on failure", async () => {
    mockGetApiCredentials.mockResolvedValue({ accessToken: "tok-1" });
    const baseProfile = {
      date_of_birth: "1995-04-10",
      biological_sex: "Female",
      smoking: "never",
      baseline_height_cm: 165,
      baseline_weight_kg: 60,
      allergies: null,
      diagnosed_conditions: [],
      user: {
        id: "u1",
        email: "maya@test.com",
        first_name: "Maya",
        last_name: "Lin",
      },
    };
    (globalThis.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => baseProfile,
    });

    const { getByLabelText, getByText } = renderWithQuery(<AccountInfo />);

    await waitFor(() => {
      expect(getByText("Maya Lin")).toBeTruthy();
    });

    fireEvent.press(getByLabelText("Edit Details"));
    fireEvent.changeText(getByLabelText("Edit allergies"), "Peanuts");

    (globalThis.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ ...baseProfile, allergies: "Peanuts" }),
    });

    fireEvent.press(getByLabelText("Save Profile"));
    await waitFor(() => {
      expect(getByText("Profile details updated.")).toBeTruthy();
    });
    expect(getByText("Peanuts")).toBeTruthy();

    (globalThis.fetch as jest.Mock).mockResolvedValueOnce({
      ok: false,
      status: 500,
    });

    const { getByText: getByTextErr } = renderWithQuery(<AccountInfo />);
    await waitFor(() => {
      expect(
        getByTextErr("Failed to fetch patient profile data: 500"),
      ).toBeTruthy();
    });
    expect(getByTextErr("Retry")).toBeTruthy();
  });
});
