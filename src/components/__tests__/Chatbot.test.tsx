// The following file was generated with the assistance of Claude (version Fable 5, Anthropic, 2026).
// Tests for the Chatbot component.

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react-native";
import React from "react";

import Chatbot from "../Chatbot";

jest.mock("react-native-auth0", () => ({
  useAuth0: () => ({
    user: { sub: "auth0|user-1" },
    getApiCredentials: jest.fn().mockResolvedValue({ accessToken: "tok-test" }),
  }),
}));

jest.mock("lucide-react-native", () => {
  const MockIcon = () => null;
  return new Proxy(
    {},
    {
      get: () => MockIcon,
    },
  );
});

const fetchMock = () => globalThis.fetch as jest.Mock;

const createdClients: QueryClient[] = [];

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
    },
  });
  createdClients.push(client);
  return render(
    <QueryClientProvider client={client}>{ui}</QueryClientProvider>,
  );
}

beforeEach(() => {
  globalThis.fetch = jest.fn();
});

afterEach(() => {
  cleanup();
  while (createdClients.length > 0) {
    createdClients.pop()?.clear();
  }
});

describe("Chatbot", () => {
  it("renders welcome state with starter prompts and streams a reply with citations", async () => {
    const createdConv = {
      id: "conv-1",
      title: "What lifestyle changes can help lower my LDL cholesterol?",
      created_at: "2026-12-02T00:00:00Z",
      updated_at: "2026-12-02T00:00:00Z",
    };

    const persistedMessages = {
      messages: [
        {
          id: "m1",
          conversation_id: "conv-1",
          sender_type: "user",
          content: "What lifestyle changes can help lower my LDL cholesterol?",
          twin_snapshot: { sex: "female" },
          created_at: "2026-12-02T00:00:01Z",
          citations: [],
        },
        {
          id: "m2",
          conversation_id: "conv-1",
          sender_type: "assistant",
          content: "Increase soluble fiber and reduce saturated fat.",
          twin_snapshot: {
            age: 45,
            sex: "female",
            lab_anchors: { ldl: 145 },
          },
          created_at: "2026-12-02T00:00:02Z",
          citations: [
            {
              id: "c1",
              guideline_source: "2026 ACC/AHA Dyslipidemia Guideline",
              section_reference: "4.1.2 Dietary Approaches",
              excerpt: "Dietary patterns emphasizing vegetables and fiber.",
            },
          ],
        },
      ],
      next_before_id: null,
    };

    let streamed = false;
    let convCreated = false;

    fetchMock().mockImplementation(
      async (url: string, init?: { method?: string }) => {
        const method = init?.method ?? "GET";
        if (url.endsWith("/patients/me/profile") && method === "GET") {
          return {
            ok: true,
            json: async () => ({
              biological_sex: "Female",
              date_of_birth: "1981-05-01",
              user: {
                id: "u1",
                email: "jane@test.com",
                first_name: "Jane",
                last_name: "Doe",
              },
            }),
          };
        }
        if (url.endsWith("/patients/me/biomarkers") && method === "GET") {
          return { ok: true, json: async () => [] };
        }
        if (url.endsWith("/api/v1/conversations") && method === "GET") {
          return {
            ok: true,
            json: async () => (convCreated ? [createdConv] : []),
          };
        }
        if (url.endsWith("/api/v1/conversations") && method === "POST") {
          convCreated = true;
          return { ok: true, json: async () => createdConv };
        }
        if (url.includes("/messages/stream") && method === "POST") {
          streamed = true;
          return {
            ok: true,
            text: async () =>
              'event: token\ndata: {"token":"Increase soluble fiber "}\n\n' +
              'event: citations\ndata: {"citations":[{"chunk_id":"c1","guideline_title":"2026 ACC/AHA Dyslipidemia Guideline","section_title":"4.1.2 Dietary Approaches","excerpt":"Dietary patterns emphasizing vegetables and fiber."}]}\n\n' +
              'event: done\ndata: {"status":"success"}\n\n',
          };
        }
        if (url.includes("/messages") && method === "GET") {
          return {
            ok: true,
            json: async () =>
              streamed
                ? persistedMessages
                : { messages: [], next_before_id: null },
          };
        }
        throw new Error(`Unexpected fetch: ${method} ${url}`);
      },
    );

    const onClose = jest.fn();
    const { getByText, queryByText } = renderWithQuery(
      <Chatbot onClose={onClose} />,
    );

    await waitFor(() => {
      expect(getByText("Lower LDL cholesterol")).toBeTruthy();
    });

    fireEvent.press(getByText("Lower LDL cholesterol"));

    await waitFor(() => {
      expect(
        getByText("Increase soluble fiber and reduce saturated fat."),
      ).toBeTruthy();
    });

    expect(getByText("1 Guideline Source")).toBeTruthy();
    expect(queryByText("2026 ACC/AHA Dyslipidemia Guideline")).toBeNull();

    fireEvent.press(getByText("1 Guideline Source"));
    expect(getByText("2026 ACC/AHA Dyslipidemia Guideline")).toBeTruthy();

    expect(queryByText("145 mg/dL")).toBeNull();
    fireEvent.press(getByText("Digital Twin"));
    expect(getByText("145 mg/dL")).toBeTruthy();
  }, 15000);
});
