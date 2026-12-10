// The following file was generated with the assistance of Claude (version Fable 5, Anthropic, 2026).
// React Query hooks for conversations, message history, and streaming chat.

import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";
import { useCallback, useMemo, useRef, useState } from "react";
import { useAuth0 } from "react-native-auth0";

import {
  createConversation,
  deleteConversation,
  listConversations,
  listMessages,
  renameConversation,
  streamMessage,
  type ChatMessage,
  type Citation,
  type Conversation,
  type GuardrailStatus,
  type MessagePage,
} from "@/services/chatApi";
import {
  API_AUDIENCE,
  getBiomarkers,
  getPatientProfile,
  type Biomarker,
  type PatientProfile,
} from "@/services/api";
import {
  buildPersonalizedStarters,
  buildTwinHighlights,
} from "@/services/twinSnapshot";

export const chatKeys = {
  all: ["chat"] as const,
  conversations: () => [...chatKeys.all, "conversations"] as const,
  messages: (conversationId: string) =>
    [...chatKeys.all, "messages", conversationId] as const,
  twinProfile: () => [...chatKeys.all, "twinProfile"] as const,
  twinBiomarkers: () => [...chatKeys.all, "twinBiomarkers"] as const,
};

export type StreamState =
  | { kind: "idle" }
  | { kind: "connecting"; userQuery: string }
  | {
      kind: "streaming";
      userQuery: string;
      assistantText: string;
      citations: Citation[];
      guardrailStatus: GuardrailStatus | string | null;
    }
  | { kind: "error"; message: string; failedQuery: string };

function makeClientMessageId(): string {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function buildConversationTitle(query: string): string {
  const cleaned = query.trim().replace(/\s+/g, " ");
  if (cleaned.length <= 48) return cleaned;
  return `${cleaned.slice(0, 45).trimEnd()}...`;
}

export function useConversations() {
  const { getApiCredentials, user } = useAuth0();

  return useQuery<Conversation[], Error>({
    queryKey: chatKeys.conversations(),
    enabled: Boolean(user),
    queryFn: async () => {
      const { accessToken } = await getApiCredentials(API_AUDIENCE);
      return listConversations(accessToken);
    },
  });
}

export function useCreateConversation() {
  const { getApiCredentials } = useAuth0();
  const queryClient = useQueryClient();

  return useMutation<Conversation, Error, string | undefined>({
    mutationFn: async (title) => {
      const { accessToken } = await getApiCredentials(API_AUDIENCE);
      return createConversation(accessToken, title);
    },
    onSuccess: (created) => {
      queryClient.setQueryData<Conversation[]>(
        chatKeys.conversations(),
        (prev) => (prev ? [created, ...prev] : [created]),
      );
    },
  });
}

export function useRenameConversation() {
  const { getApiCredentials } = useAuth0();
  const queryClient = useQueryClient();

  return useMutation<
    Conversation,
    Error,
    { conversationId: string; title: string }
  >({
    mutationFn: async ({ conversationId, title }) => {
      const { accessToken } = await getApiCredentials(API_AUDIENCE);
      return renameConversation(accessToken, conversationId, title);
    },
    onSuccess: (updated) => {
      queryClient.setQueryData<Conversation[]>(
        chatKeys.conversations(),
        (prev) =>
          prev
            ? prev.map((c) => (c.id === updated.id ? updated : c))
            : [updated],
      );
    },
  });
}

export function useDeleteConversation() {
  const { getApiCredentials } = useAuth0();
  const queryClient = useQueryClient();

  return useMutation<void, Error, string>({
    mutationFn: async (conversationId) => {
      const { accessToken } = await getApiCredentials(API_AUDIENCE);
      return deleteConversation(accessToken, conversationId);
    },
    onSuccess: (_void, conversationId) => {
      queryClient.setQueryData<Conversation[]>(
        chatKeys.conversations(),
        (prev) => (prev ? prev.filter((c) => c.id !== conversationId) : []),
      );
      queryClient.removeQueries({
        queryKey: chatKeys.messages(conversationId),
      });
    },
  });
}

export function useMessages(conversationId: string | null) {
  const { getApiCredentials, user } = useAuth0();

  const query = useInfiniteQuery<
    MessagePage,
    Error,
    InfiniteData<MessagePage, string | undefined>,
    ReturnType<typeof chatKeys.messages>,
    string | undefined
  >({
    queryKey: chatKeys.messages(conversationId ?? "__none__"),
    enabled: Boolean(user && conversationId),
    initialPageParam: undefined,
    queryFn: async ({ pageParam }) => {
      const { accessToken } = await getApiCredentials(API_AUDIENCE);
      return listMessages(accessToken, conversationId!, {
        beforeId: pageParam,
        limit: 30,
      });
    },
    getNextPageParam: (lastPage) => lastPage.next_before_id ?? undefined,
  });

  // Each page is chronological internally, and subsequent pages are older, so
  // reverse the pages array before flattening to preserve chronological order.
  const messages = useMemo<ChatMessage[]>(() => {
    if (!query.data) return [];
    return [...query.data.pages].reverse().flatMap((page) => page.messages);
  }, [query.data]);

  return {
    ...query,
    messages,
  };
}

export function useSendMessageStream(options: {
  conversationId: string | null;
  onConversationCreated?: (conversation: Conversation) => void;
}) {
  const { conversationId, onConversationCreated } = options;
  const { getApiCredentials } = useAuth0();
  const queryClient = useQueryClient();
  const [streamState, setStreamState] = useState<StreamState>({ kind: "idle" });
  const abortRef = useRef<AbortController | null>(null);

  const cancelStream = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setStreamState({ kind: "idle" });
  }, []);

  const clearError = useCallback(() => {
    setStreamState((prev) => (prev.kind === "error" ? { kind: "idle" } : prev));
  }, []);

  const sendMessage = useCallback(
    async (rawQuery: string) => {
      const trimmed = rawQuery.trim();
      if (!trimmed) return;
      if (
        streamState.kind === "connecting" ||
        streamState.kind === "streaming"
      ) {
        return;
      }

      const controller = new AbortController();
      abortRef.current = controller;
      setStreamState({ kind: "connecting", userQuery: trimmed });

      let targetConversationId = conversationId;
      let streamError: string | null = null;

      try {
        const { accessToken } = await getApiCredentials(API_AUDIENCE);

        const isNewConversation = !targetConversationId;
        if (!targetConversationId) {
          const created = await createConversation(
            accessToken,
            buildConversationTitle(trimmed),
          );
          targetConversationId = created.id;
          queryClient.setQueryData<Conversation[]>(
            chatKeys.conversations(),
            (prev) => (prev ? [created, ...prev] : [created]),
          );
        }

        const clientMessageId = makeClientMessageId();
        const optimisticUserMessage: ChatMessage = {
          id: clientMessageId,
          conversation_id: targetConversationId,
          sender_type: "user",
          content: trimmed,
          twin_snapshot: null,
          created_at: new Date().toISOString(),
          citations: [],
        };

        queryClient.setQueryData<
          InfiniteData<MessagePage, string | undefined>
        >(chatKeys.messages(targetConversationId), (prev) => {
          if (!prev) {
            return {
              pages: [{ messages: [optimisticUserMessage], next_before_id: null }],
              pageParams: [undefined],
            };
          }
          const [latestPage, ...olderPages] = prev.pages;
          return {
            ...prev,
            pages: [
              {
                ...latestPage,
                messages: [...latestPage.messages, optimisticUserMessage],
              },
              ...olderPages,
            ],
          };
        });

        if (isNewConversation) {
          const createdConv = queryClient
            .getQueryData<Conversation[]>(chatKeys.conversations())
            ?.find((c) => c.id === targetConversationId);
          if (createdConv) {
            onConversationCreated?.(createdConv);
          }
        }

        setStreamState({
          kind: "streaming",
          userQuery: trimmed,
          assistantText: "",
          citations: [],
          guardrailStatus: null,
        });

        let streamedText = "";
        let streamedCitations: Citation[] = [];

        await streamMessage({
          accessToken,
          conversationId: targetConversationId,
          query: trimmed,
          clientMessageId,
          signal: controller.signal,
          onEvent: (evt) => {
            if (evt.kind === "token") {
              streamedText += evt.token;
              setStreamState((prev) =>
                prev.kind === "streaming"
                  ? { ...prev, assistantText: prev.assistantText + evt.token }
                  : prev,
              );
            } else if (evt.kind === "citations") {
              streamedCitations = evt.citations;
              setStreamState((prev) =>
                prev.kind === "streaming"
                  ? { ...prev, citations: evt.citations }
                  : prev,
              );
            } else if (evt.kind === "status") {
              if (evt.outputText) {
                streamedText += evt.outputText;
              }
              setStreamState((prev) =>
                prev.kind === "streaming"
                  ? {
                      ...prev,
                      guardrailStatus: evt.status,
                      assistantText: evt.outputText
                        ? prev.assistantText + evt.outputText
                        : prev.assistantText,
                    }
                  : prev,
              );
            } else if (evt.kind === "error") {
              streamError = evt.message;
            }
          },
        });

        if (streamError) {
          setStreamState({
            kind: "error",
            message: streamError,
            failedQuery: trimmed,
          });
        } else {
          if (streamedText || streamedCitations.length > 0) {
            const optimisticAssistant: ChatMessage = {
              id: `assistant-${clientMessageId}`,
              conversation_id: targetConversationId,
              sender_type: "assistant",
              content: streamedText,
              twin_snapshot: null,
              created_at: new Date().toISOString(),
              citations: streamedCitations,
            };
            queryClient.setQueryData<
              InfiniteData<MessagePage, string | undefined>
            >(chatKeys.messages(targetConversationId), (prev) => {
              if (!prev) {
                return {
                  pages: [
                    { messages: [optimisticAssistant], next_before_id: null },
                  ],
                  pageParams: [undefined],
                };
              }
              const [latestPage, ...olderPages] = prev.pages;
              return {
                ...prev,
                pages: [
                  {
                    ...latestPage,
                    messages: [...latestPage.messages, optimisticAssistant],
                  },
                  ...olderPages,
                ],
              };
            });
          }
          setStreamState({ kind: "idle" });
        }

        await Promise.all([
          queryClient.invalidateQueries({
            queryKey: chatKeys.messages(targetConversationId),
          }),
          queryClient.invalidateQueries({
            queryKey: chatKeys.conversations(),
          }),
        ]);
      } catch (err) {
        if (controller.signal.aborted) {
          setStreamState({ kind: "idle" });
          return;
        }
        const message =
          err instanceof Error
            ? err.message
            : "Unable to reach Twinny right now. Please try again.";
        setStreamState({
          kind: "error",
          message,
          failedQuery: trimmed,
        });
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
      }
    },
    [
      conversationId,
      getApiCredentials,
      onConversationCreated,
      queryClient,
      streamState.kind,
    ],
  );

  return {
    streamState,
    sendMessage,
    cancelStream,
    clearError,
    isStreaming:
      streamState.kind === "connecting" || streamState.kind === "streaming",
  };
}

export function useTwinContextPreview() {
  const { getApiCredentials, user } = useAuth0();

  const profileQuery = useQuery<PatientProfile, Error>({
    queryKey: chatKeys.twinProfile(),
    enabled: Boolean(user),
    retry: false,
    staleTime: 60_000,
    queryFn: async () => {
      const { accessToken } = await getApiCredentials(API_AUDIENCE);
      return getPatientProfile(accessToken);
    },
  });

  const biomarkersQuery = useQuery<Biomarker[], Error>({
    queryKey: chatKeys.twinBiomarkers(),
    enabled: Boolean(user),
    retry: false,
    staleTime: 60_000,
    queryFn: async () => {
      const { accessToken } = await getApiCredentials(API_AUDIENCE);
      return getBiomarkers(accessToken);
    },
  });

  const highlights = useMemo(
    () => buildTwinHighlights(profileQuery.data, biomarkersQuery.data),
    [profileQuery.data, biomarkersQuery.data],
  );

  const starterPrompts = useMemo(
    () => buildPersonalizedStarters(biomarkersQuery.data),
    [biomarkersQuery.data],
  );

  return {
    firstName: profileQuery.data?.user?.first_name ?? null,
    biomarkerCount: biomarkersQuery.data?.length ?? 0,
    highlights,
    starterPrompts,
    isLoading: profileQuery.isLoading || biomarkersQuery.isLoading,
    isSynced: Boolean(profileQuery.data || biomarkersQuery.data?.length),
  };
}
