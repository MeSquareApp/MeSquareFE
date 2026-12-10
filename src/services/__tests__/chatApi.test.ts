// The following file was generated with the assistance of Claude (version Fable 5, Anthropic, 2026).
// Tests for the chat API client (conversations and SSE parsing).

import {
  createConversation,
  deleteConversation,
  listConversations,
  listMessages,
  normalizeStreamCitations,
  parseSseChunk,
  renameConversation,
  streamMessage,
  type ChatStreamEvent,
} from "../chatApi";

const fetchMock = () => globalThis.fetch as jest.Mock;

beforeEach(() => {
  globalThis.fetch = jest.fn();
});

describe("parseSseChunk", () => {
  it("parses token, citations, status, and done events across partial chunks", () => {
    const part1 =
      'event: token\ndata: {"token":"Hello "}\n\n' +
      'event: citations\ndata: {"citations":[{"chunk_id":"c1","guideline_title":"2026 ACC/AHA","section_title":"4.1","excerpt":"Eat vegetables."}]}\n\n' +
      'event: status\ndata: {"status":"off_topic","output_text"';

    const first = parseSseChunk(part1);
    expect(first.events).toEqual([
      { kind: "token", token: "Hello " },
      {
        kind: "citations",
        citations: [
          {
            id: "c1",
            guideline_source: "2026 ACC/AHA",
            section_reference: "4.1",
            excerpt: "Eat vegetables.",
          },
        ],
      },
    ]);
    expect(first.remainder).toContain("event: status");

    const part2 = `${first.remainder}:"Cardio only."}\n\nevent: done\ndata: {"status":"off_topic"}\n\n`;
    const second = parseSseChunk(part2);
    expect(second.events).toEqual([
      {
        kind: "status",
        status: "off_topic",
        outputText: "Cardio only.",
      },
      { kind: "done", status: "off_topic" },
    ]);
    expect(second.remainder).toBe("");
  });
});

describe("normalizeStreamCitations", () => {
  it("drops invalid entries and normalizes guideline fields", () => {
    const result = normalizeStreamCitations({
      citations: [
        {
          chunk_id: "c-10",
          guideline_title: "AHA Lifestyle",
          section_title: "2.1",
          excerpt: "Walk 150 min/week.",
        },
        { invalid: true },
      ],
    });

    expect(result).toEqual([
      {
        id: "c-10",
        guideline_source: "AHA Lifestyle",
        section_reference: "2.1",
        excerpt: "Walk 150 min/week.",
      },
    ]);
  });
});

describe("chat REST endpoints", () => {
  it("lists and creates conversations with Bearer auth", async () => {
    const conv = {
      id: "conv-1",
      title: "LDL help",
      created_at: "2026-12-01T00:00:00Z",
      updated_at: "2026-12-01T00:00:00Z",
    };
    fetchMock().mockResolvedValueOnce({
      ok: true,
      json: async () => [conv],
    });
    expect(await listConversations("tok-1")).toEqual([conv]);

    fetchMock().mockResolvedValueOnce({
      ok: true,
      json: async () => conv,
    });
    expect(await createConversation("tok-1", "LDL help")).toEqual(conv);
    expect(fetchMock()).toHaveBeenLastCalledWith(
      `${process.env.EXPO_PUBLIC_API_BASE_URL}/api/v1/conversations`,
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ title: "LDL help" }),
      }),
    );

    const renamed = { ...conv, title: "Updated Title" };
    fetchMock().mockResolvedValueOnce({
      ok: true,
      json: async () => renamed,
    });
    expect(await renameConversation("tok-1", "conv-1", "Updated Title")).toEqual(
      renamed,
    );
    expect(fetchMock()).toHaveBeenLastCalledWith(
      `${process.env.EXPO_PUBLIC_API_BASE_URL}/api/v1/conversations/conv-1`,
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({ title: "Updated Title" }),
      }),
    );

    fetchMock().mockResolvedValueOnce({ ok: true });
    await deleteConversation("tok-1", "conv-1");
    expect(fetchMock()).toHaveBeenLastCalledWith(
      `${process.env.EXPO_PUBLIC_API_BASE_URL}/api/v1/conversations/conv-1`,
      expect.objectContaining({ method: "DELETE" }),
    );
  });

  it("passes cursor query params to listMessages", async () => {
    const page = { messages: [], next_before_id: null };
    fetchMock().mockResolvedValueOnce({
      ok: true,
      json: async () => page,
    });

    await listMessages("tok-1", "conv-1", { beforeId: "msg-9", limit: 25 });
    expect(fetchMock()).toHaveBeenCalledWith(
      `${process.env.EXPO_PUBLIC_API_BASE_URL}/api/v1/conversations/conv-1/messages?before_id=msg-9&limit=25`,
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: "Bearer tok-1" }),
      }),
    );
  });

  it("streams SSE events via fallback text reader and surfaces 429 rate limits", async () => {
    const events: ChatStreamEvent[] = [];
    fetchMock().mockResolvedValueOnce({
      ok: true,
      text: async () =>
        'event: token\ndata: {"token":"Hi"}\n\nevent: done\ndata: {"status":"success"}\n\n',
    });

    await streamMessage({
      accessToken: "tok-1",
      conversationId: "conv-1",
      query: "Hello",
      clientMessageId: "client-1",
      onEvent: (e) => events.push(e),
    });

    expect(events).toEqual([
      { kind: "token", token: "Hi" },
      { kind: "done", status: "success" },
    ]);

    fetchMock().mockResolvedValueOnce({
      ok: false,
      status: 429,
      json: async () => ({ detail: "Rate limit" }),
    });

    await expect(
      streamMessage({
        accessToken: "tok-1",
        conversationId: "conv-1",
        query: "Again",
        onEvent: jest.fn(),
      }),
    ).rejects.toThrow("too quickly");
  });
});
