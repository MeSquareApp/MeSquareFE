// The following file was generated with the assistance of Claude (version Fable 5, Anthropic, 2026).
// Typed client for the backend chat API, including SSE stream parsing.

export type SenderType = "user" | "assistant";

export type GuardrailStatus =
  | "emergency"
  | "off_topic"
  | "medication_prohibited";

export type Conversation = {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
};

export type Citation = {
  id: string;
  guideline_source: string;
  section_reference: string | null;
  excerpt: string | null;
};

export type ChatMessage = {
  id: string;
  conversation_id: string;
  sender_type: SenderType;
  content: string;
  twin_snapshot: Record<string, unknown> | null;
  created_at: string;
  citations: Citation[];
};

export type MessagePage = {
  messages: ChatMessage[];
  next_before_id: string | null;
};

export type StreamCitation = {
  chunk_id?: string;
  guideline_title?: string;
  guideline_source?: string;
  section_title?: string;
  section_reference?: string;
  excerpt?: string;
};

export type ChatStreamEvent =
  | { kind: "token"; token: string }
  | { kind: "citations"; citations: Citation[] }
  | { kind: "status"; status: GuardrailStatus | string; outputText: string | null }
  | { kind: "done"; status: string }
  | { kind: "error"; message: string };

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL ?? "";

function getApiBaseUrl(): string {
  if (!API_BASE_URL) {
    throw new Error(
      "Missing EXPO_PUBLIC_API_BASE_URL. Add it to the frontend .env.local file.",
    );
  }
  return API_BASE_URL;
}

async function readErrorDetail(
  response: Response,
  fallback: string,
): Promise<string> {
  try {
    const body: unknown = await response.json();
    if (
      typeof body === "object" &&
      body !== null &&
      "detail" in body &&
      typeof (body as { detail: unknown }).detail === "string"
    ) {
      return (body as { detail: string }).detail;
    }
  } catch {
    // Keep fallback when body is not JSON.
  }
  return fallback;
}

export function normalizeStreamCitations(raw: unknown): Citation[] {
  let items: unknown[] = [];
  if (
    typeof raw === "object" &&
    raw !== null &&
    "citations" in raw &&
    Array.isArray((raw as { citations: unknown }).citations)
  ) {
    items = (raw as { citations: unknown[] }).citations;
  } else if (Array.isArray(raw)) {
    items = raw;
  }

  const normalized: Citation[] = [];
  items.forEach((item, index) => {
    if (typeof item !== "object" || item === null) return;
    const record = item as Record<string, unknown>;
    const source =
      (typeof record.guideline_title === "string" && record.guideline_title) ||
      (typeof record.guideline_source === "string" && record.guideline_source) ||
      (typeof record.source === "string" && record.source) ||
      "";
    if (!source) return;

    const section =
      (typeof record.section_title === "string" && record.section_title) ||
      (typeof record.section_reference === "string" &&
        record.section_reference) ||
      null;

    const excerpt =
      typeof record.excerpt === "string" && record.excerpt
        ? record.excerpt
        : null;

    const id =
      typeof record.chunk_id === "string" && record.chunk_id
        ? record.chunk_id
        : `stream-citation-${index}`;

    normalized.push({
      id,
      guideline_source: source,
      section_reference: section,
      excerpt,
    });
  });

  return normalized;
}

function parseSseEvent(eventName: string, rawData: string): ChatStreamEvent | null {
  let parsed: unknown = rawData;
  if (rawData) {
    try {
      parsed = JSON.parse(rawData);
    } catch {
      parsed = rawData;
    }
  }

  if (eventName === "token") {
    if (typeof parsed === "string") {
      return { kind: "token", token: parsed };
    }
    if (typeof parsed === "object" && parsed !== null) {
      const rec = parsed as Record<string, unknown>;
      for (const key of ["token", "text", "content", "delta"]) {
        if (typeof rec[key] === "string") {
          return { kind: "token", token: rec[key] as string };
        }
      }
    }
    return null;
  }

  if (eventName === "citations" || eventName === "citation") {
    return {
      kind: "citations",
      citations: normalizeStreamCitations(parsed),
    };
  }

  if (eventName === "status") {
    if (typeof parsed === "object" && parsed !== null) {
      const rec = parsed as Record<string, unknown>;
      const status = typeof rec.status === "string" ? rec.status : "unknown";
      const outputText =
        typeof rec.output_text === "string" ? rec.output_text : null;
      return { kind: "status", status, outputText };
    }
    if (typeof parsed === "string") {
      return { kind: "status", status: parsed, outputText: null };
    }
    return null;
  }

  if (eventName === "done") {
    const status =
      typeof parsed === "object" &&
      parsed !== null &&
      typeof (parsed as Record<string, unknown>).status === "string"
        ? ((parsed as Record<string, unknown>).status as string)
        : "success";
    return { kind: "done", status };
  }

  if (eventName === "error") {
    if (typeof parsed === "object" && parsed !== null) {
      const rec = parsed as Record<string, unknown>;
      const message =
        (typeof rec.detail === "string" && rec.detail) ||
        (typeof rec.error === "string" && rec.error) ||
        "An error occurred while streaming.";
      return { kind: "error", message };
    }
    return {
      kind: "error",
      message: typeof parsed === "string" && parsed ? parsed : "Streaming error.",
    };
  }

  return null;
}

/**
 * Parse complete SSE blocks from `buffer`, returning parsed events and any
 * incomplete trailing fragment to carry into the next chunk.
 */
export function parseSseChunk(buffer: string): {
  events: ChatStreamEvent[];
  remainder: string;
} {
  const normalized = buffer.replace(/\r\n/g, "\n");
  const blocks = normalized.split("\n\n");
  const remainder = blocks.pop() ?? "";
  const events: ChatStreamEvent[] = [];

  for (const block of blocks) {
    const trimmed = block.trim();
    if (!trimmed) continue;

    let eventName = "message";
    const dataLines: string[] = [];

    for (const line of trimmed.split("\n")) {
      if (line.startsWith("event:")) {
        eventName = line.slice("event:".length).trim();
      } else if (line.startsWith("data:")) {
        dataLines.push(line.slice("data:".length).trim());
      }
    }

    const parsed = parseSseEvent(eventName, dataLines.join("\n"));
    if (parsed !== null) {
      events.push(parsed);
    }
  }

  return { events, remainder };
}

export async function listConversations(
  accessToken: string,
): Promise<Conversation[]> {
  const response = await fetch(`${getApiBaseUrl()}/api/v1/conversations`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    throw new Error(
      await readErrorDetail(
        response,
        `Failed to load conversations (${response.status}).`,
      ),
    );
  }

  return response.json();
}

export async function createConversation(
  accessToken: string,
  title?: string,
): Promise<Conversation> {
  const response = await fetch(`${getApiBaseUrl()}/api/v1/conversations`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(title ? { title } : {}),
  });

  if (!response.ok) {
    throw new Error(
      await readErrorDetail(
        response,
        `Failed to create conversation (${response.status}).`,
      ),
    );
  }

  return response.json();
}

export async function renameConversation(
  accessToken: string,
  conversationId: string,
  title: string,
): Promise<Conversation> {
  const response = await fetch(
    `${getApiBaseUrl()}/api/v1/conversations/${conversationId}`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ title }),
    },
  );

  if (!response.ok) {
    throw new Error(
      await readErrorDetail(
        response,
        `Failed to rename conversation (${response.status}).`,
      ),
    );
  }

  return response.json();
}

export async function deleteConversation(
  accessToken: string,
  conversationId: string,
): Promise<void> {
  const response = await fetch(
    `${getApiBaseUrl()}/api/v1/conversations/${conversationId}`,
    {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  );

  if (!response.ok) {
    throw new Error(
      await readErrorDetail(
        response,
        `Failed to delete conversation (${response.status}).`,
      ),
    );
  }
}

export async function listMessages(
  accessToken: string,
  conversationId: string,
  params?: { beforeId?: string; limit?: number },
): Promise<MessagePage> {
  const query = new URLSearchParams();
  if (params?.beforeId) {
    query.set("before_id", params.beforeId);
  }
  if (params?.limit) {
    query.set("limit", String(params.limit));
  }
  const qs = query.toString();
  const url = `${getApiBaseUrl()}/api/v1/conversations/${conversationId}/messages${qs ? `?${qs}` : ""}`;

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    throw new Error(
      await readErrorDetail(
        response,
        `Failed to load messages (${response.status}).`,
      ),
    );
  }

  return response.json();
}

export type StreamMessageOptions = {
  accessToken: string;
  conversationId: string;
  query: string;
  clientMessageId?: string;
  signal?: AbortSignal;
  onEvent: (event: ChatStreamEvent) => void;
};

export async function streamMessage({
  accessToken,
  conversationId,
  query,
  clientMessageId,
  signal,
  onEvent,
}: StreamMessageOptions): Promise<void> {
  const response = await fetch(
    `${getApiBaseUrl()}/api/v1/conversations/${conversationId}/messages/stream`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
        Accept: "text/event-stream",
      },
      body: JSON.stringify({
        query,
        ...(clientMessageId ? { client_message_id: clientMessageId } : {}),
      }),
      signal,
    },
  );

  if (!response.ok) {
    if (response.status === 429) {
      throw new Error(
        "You are sending messages too quickly. Please wait a moment and try again.",
      );
    }
    throw new Error(
      await readErrorDetail(
        response,
        `Assistant request failed (${response.status}).`,
      ),
    );
  }

  const reader = response.body?.getReader?.();
  if (reader) {
    const decoder = new TextDecoder();
    let buffer = "";

    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const { events, remainder } = parseSseChunk(buffer);
        buffer = remainder;
        for (const evt of events) {
          onEvent(evt);
        }
      }
      buffer += decoder.decode();
    } finally {
      reader.releaseLock();
    }

    if (buffer.trim()) {
      const { events } = parseSseChunk(`${buffer}\n\n`);
      for (const evt of events) {
        onEvent(evt);
      }
    }
    return;
  }

  // Fallback for runtimes without ReadableStream (e.g. older React Native / Jest).
  const fullText = await response.text();
  const { events } = parseSseChunk(`${fullText}\n\n`);
  for (const evt of events) {
    onEvent(evt);
  }
}
