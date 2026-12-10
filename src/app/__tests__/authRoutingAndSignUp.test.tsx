// The following file was generated with the assistance of Claude (version Fable 5, Anthropic, 2026).
// Tests for auth routing, account gating, and the sign-up flow.

import { cleanup, fireEvent, render, waitFor } from "@testing-library/react-native";
import React from "react";

import Index from "../index";
import UserLayout from "../user/_layout";
import SignUp from "../user/signUp";
import FloatingChatbot from "@/components/FloatingChatbot";
import { ApiError } from "@/services/api";

const mockReplace = jest.fn();
const mockPush = jest.fn();
let mockPathname = "/user/dashboard";

let mockAuth0State: {
  user: Record<string, unknown> | null;
  isLoading: boolean;
  authorize: jest.Mock;
  getApiCredentials: jest.Mock;
  clearSession: jest.Mock;
} = {
  user: null,
  isLoading: false,
  authorize: jest.fn(),
  getApiCredentials: jest.fn(),
  clearSession: jest.fn(),
};

const mockGetCurrentUser = jest.fn();
const mockCreateUserAccount = jest.fn();
const mockUpdatePatientProfile = jest.fn();

jest.mock("react-native-auth0", () => ({
  useAuth0: () => mockAuth0State,
}));

let mockStackContent: React.ReactNode = null;

jest.mock("expo-router", () => {
  function MockStack({ children }: { children?: React.ReactNode }) {
    return mockStackContent ?? children ?? null;
  }
  MockStack.Screen = function MockStackScreen() {
    return null;
  };
  return {
    Stack: MockStack,
    useRouter: () => ({ replace: mockReplace, push: mockPush }),
    usePathname: () => mockPathname,
  };
});

jest.mock("@/services/api", () => {
  const actual = jest.requireActual("@/services/api");
  return {
    ...actual,
    API_AUDIENCE: "https://api.mesquared.test",
    getCurrentUser: (...args: unknown[]) => mockGetCurrentUser(...args),
    createUserAccount: (...args: unknown[]) => mockCreateUserAccount(...args),
    updatePatientProfile: (...args: unknown[]) => mockUpdatePatientProfile(...args),
  };
});

jest.mock("@/components/LogoutConfirmation", () => ({
  useLogoutConfirmation: () => ({ cancelLogout: jest.fn() }),
}));

jest.mock("@/app/pages/landing/landing-page", () => () => null);
jest.mock("../../../lib/supabase", () => ({
  supabase: { from: jest.fn() },
}));
jest.mock("@/components/Chatbot", () => () => null);
jest.mock("react-native-ui-datepicker", () => {
  const { Pressable, Text } = jest.requireActual("react-native");
  return function MockDatePicker({
    onChange,
  }: {
    onChange: (arg: { date: string }) => void;
  }) {
    return (
      <Pressable
        accessibilityLabel="Mock Pick DOB"
        onPress={() => onChange({ date: "1990-01-01T12:00:00Z" })}
      >
        <Text>Pick DOB</Text>
      </Pressable>
    );
  };
});

jest.mock("lucide-react-native", () => {
  const MockIcon = () => null;
  return new Proxy({}, { get: () => MockIcon });
});

beforeEach(() => {
  jest.clearAllMocks();
  mockPathname = "/user/dashboard";
  mockStackContent = null;
  mockAuth0State = {
    user: { sub: "auth0|new-user", email: "new@example.com" },
    isLoading: false,
    authorize: jest.fn(),
    getApiCredentials: jest.fn().mockResolvedValue({ accessToken: "token-123" }),
    clearSession: jest.fn().mockResolvedValue(undefined),
  };
});

afterEach(() => {
  cleanup();
});

describe("Index post-Auth0 routing", () => {
  it("routes an unregistered Auth0 user (404 from /users/me) to /user/signUp", async () => {
    mockGetCurrentUser.mockRejectedValue(
      new ApiError("No MeSquared account is linked to this Auth0 identity.", 404),
    );

    render(<Index />);

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith("/user/signUp");
    });
  });

  it("routes a registered Auth0 user to /user/dashboard", async () => {
    mockGetCurrentUser.mockResolvedValue({
      id: "u1",
      email: "new@example.com",
      first_name: "Ada",
      last_name: "Lovelace",
    });

    render(<Index />);

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith("/user/dashboard");
    });
  });

  it("shows a retry error instead of routing to /user/dashboard when verification fails", async () => {
    mockGetCurrentUser.mockRejectedValue(
      new ApiError("Internal server error", 500),
    );

    const { findByText } = render(<Index />);

    expect(await findByText("Could not verify your account")).toBeTruthy();
    expect(mockReplace).not.toHaveBeenCalledWith("/user/dashboard");
  });
});

describe("FloatingChatbot visibility", () => {
  it("renders nothing when the user is not signed in", () => {
    mockAuth0State.user = null;
    mockPathname = "/user/dashboard";

    const { queryByLabelText } = render(<FloatingChatbot />);
    expect(queryByLabelText("Open Twinny AI health assistant")).toBeNull();
  });

  it("renders nothing on /user/signUp even with an Auth0 session", () => {
    mockPathname = "/user/signUp";

    const { queryByLabelText } = render(<FloatingChatbot />);
    expect(queryByLabelText("Open Twinny AI health assistant")).toBeNull();
  });

  it("renders the assistant launcher when signed in on /user/dashboard", () => {
    mockPathname = "/user/dashboard";

    const { getByLabelText } = render(<FloatingChatbot />);
    expect(getByLabelText("Open Twinny AI health assistant")).toBeTruthy();
  });
});

describe("UserLayout account gate", () => {
  it("hides FloatingChatbot on /user/signUp for unregistered Auth0 users", async () => {
    mockPathname = "/user/signUp";
    mockGetCurrentUser.mockRejectedValue(
      new ApiError("No MeSquared account is linked to this Auth0 identity.", 404),
    );

    const { queryByLabelText } = render(<UserLayout />);

    await waitFor(() => {
      expect(mockGetCurrentUser).toHaveBeenCalledWith("token-123");
    });
    expect(queryByLabelText("Open Twinny AI health assistant")).toBeNull();
    expect(mockReplace).not.toHaveBeenCalledWith("/user/dashboard");
  });

  it("shows FloatingChatbot on /user/dashboard for registered users", async () => {
    mockPathname = "/user/dashboard";
    mockGetCurrentUser.mockResolvedValue({
      id: "u1",
      email: "new@example.com",
      first_name: "Ada",
      last_name: "Lovelace",
    });

    const { findByLabelText } = render(<UserLayout />);
    expect(
      await findByLabelText("Open Twinny AI health assistant"),
    ).toBeTruthy();
  });

  it("blocks protected screens with a retry prompt when account verification errors", async () => {
    mockPathname = "/user/dashboard";
    mockGetCurrentUser.mockRejectedValue(
      new ApiError("Service unavailable", 503),
    );

    const { findByText, queryByLabelText } = render(<UserLayout />);
    expect(await findByText("Could not verify your account")).toBeTruthy();
    expect(queryByLabelText("Open Twinny AI health assistant")).toBeNull();
  });

  it("lets SignUp route a newly created patient to /user/initial-data-form without redirecting to dashboard", async () => {
    mockPathname = "/user/signUp";
    mockStackContent = <SignUp />;
    mockGetCurrentUser.mockRejectedValue(
      new ApiError("No MeSquared account is linked to this Auth0 identity.", 404),
    );
    mockCreateUserAccount.mockResolvedValue({
      id: "u4",
      email: "new@example.com",
      first_name: "Ada",
      last_name: "Lovelace",
      role: "patient",
      created_at: "2026-12-06T00:00:00Z",
    });

    const { findByLabelText, getByLabelText } = render(<UserLayout />);

    await findByLabelText("First Name");
    expect(mockGetCurrentUser).toHaveBeenCalledTimes(1);

    fireEvent.changeText(getByLabelText("First Name"), "Ada");
    fireEvent.changeText(getByLabelText("Last Name"), "Lovelace");
    fireEvent.press(getByLabelText("Patient"));
    fireEvent.press(getByLabelText("Female"));
    fireEvent.press(getByLabelText("Date of Birth"));
    fireEvent.press(getByLabelText("Mock Pick DOB"));
    fireEvent.press(getByLabelText("Create Account"));

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith("/user/initial-data-form");
    });
    expect(mockReplace).not.toHaveBeenCalledWith("/user/dashboard");
    expect(mockGetCurrentUser).toHaveBeenCalledTimes(1);
  });
});

describe("SignUp screen", () => {
  it("validates required fields and hides self-registered Admin option", () => {
    const { getByLabelText, getByText, queryByLabelText } = render(<SignUp />);

    expect(getByText("Complete Your Account")).toBeTruthy();
    expect(queryByLabelText("Admin")).toBeNull();

    fireEvent.press(getByLabelText("Create Account"));
    expect(
      getByText("Enter your first and last name and select an account type."),
    ).toBeTruthy();
  });

  it("creates a physician account and routes to /user/dashboard", async () => {
    mockCreateUserAccount.mockResolvedValue({
      id: "u2",
      email: "doc@example.com",
      first_name: "Grace",
      last_name: "Hopper",
      role: "physician",
      created_at: "2026-12-06T00:00:00Z",
    });

    const { getByLabelText } = render(<SignUp />);

    fireEvent.changeText(getByLabelText("First Name"), "Grace");
    fireEvent.changeText(getByLabelText("Last Name"), "Hopper");
    fireEvent.press(getByLabelText("Medical Professional"));
    fireEvent.press(getByLabelText("Create Account"));

    await waitFor(() => {
      expect(mockCreateUserAccount).toHaveBeenCalledWith("token-123", {
        first_name: "Grace",
        last_name: "Hopper",
        role: "physician",
      });
    });

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith("/user/dashboard");
    });
  });

  it("creates a patient account for an email-only Auth0 user and routes to /user/initial-data-form", async () => {
    mockCreateUserAccount.mockResolvedValue({
      id: "u3",
      email: "new@example.com",
      first_name: "Ada",
      last_name: "Lovelace",
      role: "patient",
      created_at: "2026-12-06T00:00:00Z",
    });

    const { getByLabelText } = render(<SignUp />);

    fireEvent.changeText(getByLabelText("First Name"), "Ada");
    fireEvent.changeText(getByLabelText("Last Name"), "Lovelace");
    fireEvent.press(getByLabelText("Patient"));
    fireEvent.press(getByLabelText("Female"));
    fireEvent.press(getByLabelText("Date of Birth"));
    fireEvent.press(getByLabelText("Mock Pick DOB"));
    fireEvent.press(getByLabelText("Create Account"));

    await waitFor(() => {
      expect(mockCreateUserAccount).toHaveBeenCalledWith("token-123", {
        first_name: "Ada",
        last_name: "Lovelace",
        role: "patient",
        dob: "1990-01-01",
        sex: "Female",
      });
    });

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith("/user/initial-data-form");
    });
  });

  it("routes a patient to /user/initial-data-form when createUserAccount returns 409", async () => {
    mockCreateUserAccount.mockRejectedValue(
      new ApiError("This Auth0 identity is already linked to a MeSquared account.", 409),
    );

    const { getByLabelText } = render(<SignUp />);

    fireEvent.changeText(getByLabelText("First Name"), "Ada");
    fireEvent.changeText(getByLabelText("Last Name"), "Lovelace");
    fireEvent.press(getByLabelText("Patient"));
    fireEvent.press(getByLabelText("Female"));
    fireEvent.press(getByLabelText("Date of Birth"));
    fireEvent.press(getByLabelText("Mock Pick DOB"));
    fireEvent.press(getByLabelText("Create Account"));

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith("/user/initial-data-form");
    });
  });
});
