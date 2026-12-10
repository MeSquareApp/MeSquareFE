// The following file was generated with the assistance of Claude (version Fable 5, Anthropic, 2026).
// The main chatbot UI: conversation list, history, and streaming messages.

import {
  Activity,
  AlertTriangle,
  BookOpen,
  Bot,
  Check,
  ChevronDown,
  ChevronUp,
  History,
  Info,
  Maximize2,
  MessageSquarePlus,
  MoreHorizontal,
  Pencil,
  Send,
  ShieldAlert,
  Sparkles,
  Square,
  Trash2,
  X,
} from "lucide-react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";

import {
  useConversations,
  useDeleteConversation,
  useMessages,
  useRenameConversation,
  useSendMessageStream,
  useTwinContextPreview,
} from "@/hooks/useChat";
import MarkdownMessage from "@/components/MarkdownMessage";
import {
  parseTwinSnapshot,
  type ParsedTwinSnapshot,
  type TwinMetricItem,
} from "@/services/twinSnapshot";
import type {
  ChatMessage,
  Citation,
  Conversation,
  GuardrailStatus,
} from "@/services/chatApi";
import { colors } from "@/theme/color";
import { fonts } from "@/theme/typography";

type StarterPrompt = {
  label: string;
  query: string;
};

type GuardrailConfig = {
  title: string;
  body: string;
  bgColor: string;
  borderColor: string;
  textColor: string;
  kind: "emergency" | "medication" | "off_topic";
};

const GUARDRAIL_CONFIGS: Record<GuardrailStatus, GuardrailConfig> = {
  emergency: {
    title: "Emergency Guidance",
    body: "If you are experiencing chest pain, shortness of breath, or other severe symptoms, call 911 or seek emergency care immediately.",
    bgColor: "#FEECEC",
    borderColor: colors.error,
    textColor: "#8A1C1C",
    kind: "emergency",
  },
  medication_prohibited: {
    title: "Clinical Boundary",
    body: "Twinny cannot prescribe or adjust medication dosages. Please discuss medication changes with your physician.",
    bgColor: colors.warningSoft,
    borderColor: colors.warning,
    textColor: colors.yellowFg,
    kind: "medication",
  },
  off_topic: {
    title: "Cardiovascular Scope",
    body: "Twinny specializes in cardiovascular health, lifestyle habits, and your digital twin metrics.",
    bgColor: colors.panel,
    borderColor: colors.primaryBorder,
    textColor: colors.primaryDark,
    kind: "off_topic",
  },
};

function GuardrailBanner({ status }: { status: string }) {
  const config =
    status in GUARDRAIL_CONFIGS
      ? GUARDRAIL_CONFIGS[status as GuardrailStatus]
      : null;
  if (!config) return null;

  const Icon =
    config.kind === "emergency"
      ? AlertTriangle
      : config.kind === "medication"
        ? ShieldAlert
        : Info;

  return (
    <View
      style={[
        styles.guardrailBanner,
        { backgroundColor: config.bgColor, borderColor: config.borderColor },
      ]}
    >
      <Icon size={16} color={config.textColor} style={styles.guardrailIcon} />
      <View style={styles.guardrailTextWrap}>
        <Text style={[styles.guardrailTitle, { color: config.textColor }]}>
          {config.title}
        </Text>
        <Text style={[styles.guardrailBody, { color: config.textColor }]}>
          {config.body}
        </Text>
      </View>
    </View>
  );
}

function CitationList({ citations }: { citations: Citation[] }) {
  const [expanded, setExpanded] = useState(false);
  if (citations.length === 0) return null;

  return (
    <View style={styles.citationsWrap}>
      <TouchableOpacity
        style={styles.citationsToggle}
        onPress={() => setExpanded((prev) => !prev)}
        activeOpacity={0.7}
      >
        <BookOpen size={13} color={colors.secondaryDark} />
        <Text style={styles.citationsToggleText}>
          {citations.length === 1
            ? "1 Guideline Source"
            : `${citations.length} Guideline Sources`}
        </Text>
        {expanded ? (
          <ChevronUp size={14} color={colors.secondaryDark} />
        ) : (
          <ChevronDown size={14} color={colors.secondaryDark} />
        )}
      </TouchableOpacity>

      {expanded && (
        <View style={styles.citationsList}>
          {citations.map((citation, idx) => (
            <View key={`${citation.id}-${idx}`} style={styles.citationCard}>
              <Text style={styles.citationSource}>
                {citation.guideline_source}
              </Text>
              {citation.section_reference ? (
                <Text style={styles.citationSection}>
                  {citation.section_reference}
                </Text>
              ) : null}
              {citation.excerpt ? (
                <Text style={styles.citationExcerpt} numberOfLines={3}>
                  {citation.excerpt}
                </Text>
              ) : null}
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const THINKING_STAGES = [
  "Reviewing your Digital Twin...",
  "Searching ACC/AHA guidelines...",
  "Preparing your personalized reply...",
] as const;

function ThinkingIndicator() {
  const [stageIndex, setStageIndex] = useState(0);
  const [dots] = useState(() => [
    new Animated.Value(0.35),
    new Animated.Value(0.35),
    new Animated.Value(0.35),
  ]);

  useEffect(() => {
    const stageTimer = setInterval(() => {
      setStageIndex((prev) => (prev + 1) % THINKING_STAGES.length);
    }, 2200);

    const pulse = (val: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(val, {
            toValue: 1,
            duration: 380,
            useNativeDriver: false,
          }),
          Animated.timing(val, {
            toValue: 0.35,
            duration: 380,
            useNativeDriver: false,
          }),
          Animated.delay(380),
        ]),
      );

    const animations = dots.map((dot, idx) => pulse(dot, idx * 180));
    animations.forEach((anim) => anim.start());

    return () => {
      clearInterval(stageTimer);
      animations.forEach((anim) => anim.stop());
    };
  }, [dots]);

  return (
    <View style={styles.thinkingWrap}>
      <View style={styles.thinkingDotsRow}>
        {dots.map((anim, idx) => (
          <Animated.View
            key={idx}
            style={[
              styles.thinkingDot,
              {
                opacity: anim,
                transform: [
                  {
                    scale: anim.interpolate({
                      inputRange: [0.35, 1],
                      outputRange: [0.85, 1.15],
                    }),
                  },
                ],
              },
            ]}
          />
        ))}
      </View>
      <Text style={styles.thinkingText}>{THINKING_STAGES[stageIndex]}</Text>
    </View>
  );
}

function TwinMetricSection({
  title,
  items,
}: {
  title: string;
  items: TwinMetricItem[];
}) {
  if (items.length === 0) return null;
  return (
    <View style={styles.twinSection}>
      <Text style={styles.twinSectionTitle}>{title}</Text>
      <View style={styles.twinChipRow}>
        {items.map((item) => (
          <View key={`${title}-${item.label}`} style={styles.twinMetricChip}>
            <Text style={styles.twinMetricLabel}>{item.label}: </Text>
            <Text style={styles.twinMetricValue}>{item.value}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function TwinSnapshotDrawer({ snapshot }: { snapshot: ParsedTwinSnapshot }) {
  return (
    <View style={styles.twinSnapshotCard}>
      <TwinMetricSection title="Profile" items={snapshot.profileItems} />
      <TwinMetricSection title="Latest Labs" items={snapshot.labItems} />
      <TwinMetricSection
        title="14-Day Wearables"
        items={snapshot.wearableItems}
      />
      <TwinMetricSection title="Risk Profile" items={snapshot.riskItems} />
      {!snapshot.hasClinicalData && (
        <Text style={styles.twinEmptyNote}>
          Basic profile only. Log labs or wearables for deeper personalization.
        </Text>
      )}
    </View>
  );
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.sender_type === "user";
  const [showTwinDetails, setShowTwinDetails] = useState(false);
  const parsedSnapshot = isUser ? null : parseTwinSnapshot(message.twin_snapshot);

  return (
    <View
      style={[
        styles.messageRow,
        isUser ? styles.userRow : styles.botRow,
      ]}
    >
      <View
        style={[
          styles.bubble,
          isUser ? styles.userBubble : styles.botBubble,
        ]}
      >
        {!isUser && (
          <View style={styles.botBadgeRow}>
            <View style={styles.botMiniAvatar}>
              <Bot size={11} color={colors.white} />
            </View>
            <Text style={styles.botBadgeLabel}>Twinny AI</Text>
            {parsedSnapshot ? (
              <TouchableOpacity
                style={styles.twinTag}
                onPress={() => setShowTwinDetails((prev) => !prev)}
                activeOpacity={0.75}
                accessibilityLabel="Toggle Digital Twin context"
              >
                <Activity size={10} color={colors.secondaryDark} />
                <Text style={styles.twinTagText}>Digital Twin</Text>
                {showTwinDetails ? (
                  <ChevronUp size={11} color={colors.secondaryDark} />
                ) : (
                  <ChevronDown size={11} color={colors.secondaryDark} />
                )}
              </TouchableOpacity>
            ) : null}
          </View>
        )}

        {!isUser && parsedSnapshot && showTwinDetails && (
          <TwinSnapshotDrawer snapshot={parsedSnapshot} />
        )}

        {isUser ? (
          <Text style={styles.userText}>{message.content}</Text>
        ) : (
          <MarkdownMessage content={message.content} />
        )}

        {!isUser && message.citations.length > 0 && (
          <CitationList citations={message.citations} />
        )}
      </View>
    </View>
  );
}

function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

type HistoryAction =
  | { kind: "idle" }
  | { kind: "menu"; conversationId: string }
  | { kind: "renaming"; conversationId: string; draft: string }
  | { kind: "confirmDelete"; conversationId: string };

type ChatbotProps = {
  variant?: "floating" | "page";
  initialConversationId?: string | null;
  onClose?: () => void;
  onExpand?: (conversationId: string | null) => void;
};

export default function Chatbot({
  variant = "floating",
  initialConversationId = null,
  onClose,
  onExpand,
}: ChatbotProps) {
  const { width, height } = useWindowDimensions();
  const isPage = variant === "page";
  const isWideScreen = width >= 768;
  const showSplitSidebar = isPage && width >= 900;

  const [selectedConversationId, setSelectedConversationId] = useState<
    string | "new" | null
  >(initialConversationId);
  const [showHistory, setShowHistory] = useState(false);
  const [historyAction, setHistoryAction] = useState<HistoryAction>({
    kind: "idle",
  });
  const [prompt, setPrompt] = useState("");
  const scrollViewRef = useRef<ScrollView>(null);

  const conversationsQuery = useConversations();
  const renameMutation = useRenameConversation();
  const deleteMutation = useDeleteConversation();
  const twinPreview = useTwinContextPreview();
  const activeConversationId =
    selectedConversationId === "new"
      ? null
      : (selectedConversationId ?? conversationsQuery.data?.[0]?.id ?? null);

  const messagesQuery = useMessages(activeConversationId);

  const handleConversationCreated = useCallback((created: Conversation) => {
    setSelectedConversationId(created.id);
  }, []);

  const { streamState, sendMessage, cancelStream, clearError, isStreaming } =
    useSendMessageStream({
      conversationId: activeConversationId,
      onConversationCreated: handleConversationCreated,
    });

  const handleNewChat = () => {
    cancelStream();
    setSelectedConversationId("new");
    setShowHistory(false);
    clearError();
  };

  const handleSelectConversation = (convId: string) => {
    cancelStream();
    setSelectedConversationId(convId);
    setShowHistory(false);
    setHistoryAction({ kind: "idle" });
    clearError();
  };

  const handleSaveRename = async () => {
    if (historyAction.kind !== "renaming") return;
    const trimmed = historyAction.draft.trim();
    if (!trimmed) return;
    await renameMutation.mutateAsync({
      conversationId: historyAction.conversationId,
      title: trimmed,
    });
    setHistoryAction({ kind: "idle" });
  };

  const handleConfirmDelete = async (conversationId: string) => {
    await deleteMutation.mutateAsync(conversationId);
    if (activeConversationId === conversationId) {
      cancelStream();
      setSelectedConversationId(null);
    }
    setHistoryAction({ kind: "idle" });
  };

  const handleSend = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isStreaming) return;
    setPrompt("");
    setShowHistory(false);
    void sendMessage(trimmed);
  };

  const messages = messagesQuery.messages;
  const isLoadingExistingThread =
    Boolean(activeConversationId) &&
    (messagesQuery.isLoading ||
      (messagesQuery.isFetching && messages.length === 0));
  const isEmptyThread =
    messages.length === 0 &&
    streamState.kind === "idle" &&
    !isLoadingExistingThread;

  const panelStyle = isPage
    ? styles.pageFrame
    : isWideScreen
      ? {
          width: 420,
          height: Math.min(680, Math.max(460, height * 0.82)),
          borderRadius: 24,
        }
      : {
          width: "100%" as const,
          height: Math.min(height * 0.88, 760),
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          borderBottomLeftRadius: 0,
          borderBottomRightRadius: 0,
        };

  const renderHistoryPanel = () => (
    <ScrollView
      style={styles.historyList}
      contentContainerStyle={styles.historyListContent}
    >
      <View style={styles.historyHeaderRow}>
        <Text style={styles.historyHeading}>Conversations</Text>
        <TouchableOpacity style={styles.newChatPill} onPress={handleNewChat}>
          <MessageSquarePlus size={14} color={colors.white} />
          <Text style={styles.newChatPillText}>New</Text>
        </TouchableOpacity>
      </View>

      {conversationsQuery.isLoading ? (
        <ActivityIndicator
          size="small"
          color={colors.secondary}
          style={styles.centerLoader}
        />
      ) : !conversationsQuery.data?.length ? (
        <Text style={styles.emptyHistoryText}>
          No past conversations yet. Start a chat to ask Twinny about your heart
          health.
        </Text>
      ) : (
        conversationsQuery.data.map((conv) => {
          const active = conv.id === activeConversationId;
          const isRenaming =
            historyAction.kind === "renaming" &&
            historyAction.conversationId === conv.id;
          const isConfirmingDelete =
            historyAction.kind === "confirmDelete" &&
            historyAction.conversationId === conv.id;

          if (isRenaming) {
            return (
              <View
                key={conv.id}
                style={[styles.historyItem, active && styles.historyItemActive]}
              >
                <TextInput
                  style={styles.renameInput}
                  value={historyAction.draft}
                  onChangeText={(text) =>
                    setHistoryAction({
                      kind: "renaming",
                      conversationId: conv.id,
                      draft: text,
                    })
                  }
                  maxLength={200}
                  autoFocus
                  onSubmitEditing={() => void handleSaveRename()}
                  accessibilityLabel="Rename conversation title"
                />
                <TouchableOpacity
                  onPress={() => void handleSaveRename()}
                  style={styles.historyActionBtn}
                  disabled={renameMutation.isPending || !historyAction.draft.trim()}
                  accessibilityLabel="Save conversation title"
                >
                  <Check size={15} color={colors.secondaryDark} />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setHistoryAction({ kind: "idle" })}
                  style={styles.historyActionBtn}
                  accessibilityLabel="Cancel rename"
                >
                  <X size={15} color={colors.textMuted} />
                </TouchableOpacity>
              </View>
            );
          }

          if (isConfirmingDelete) {
            return (
              <View
                key={conv.id}
                style={[styles.historyItem, styles.historyItemConfirmDelete]}
              >
                <Text style={styles.deleteConfirmText} numberOfLines={1}>
                  Delete &quot;{conv.title}&quot;?
                </Text>
                <TouchableOpacity
                  onPress={() => void handleConfirmDelete(conv.id)}
                  style={styles.deleteConfirmBtn}
                  disabled={deleteMutation.isPending}
                  accessibilityLabel="Confirm delete conversation"
                >
                  <Text style={styles.deleteConfirmBtnText}>Delete</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setHistoryAction({ kind: "idle" })}
                  style={styles.deleteCancelBtn}
                  accessibilityLabel="Cancel delete"
                >
                  <Text style={styles.deleteCancelBtnText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            );
          }

          const isMenuOpen =
            historyAction.kind === "menu" &&
            historyAction.conversationId === conv.id;

          return (
            <View key={conv.id} style={styles.historyRowWrapper}>
              <View
                style={[
                  styles.historyItem,
                  active && styles.historyItemActive,
                ]}
              >
                <Pressable
                  style={styles.historySelectArea}
                  onPress={() => handleSelectConversation(conv.id)}
                >
                  <Text
                    style={[
                      styles.historyItemTitle,
                      active && styles.historyItemTitleActive,
                    ]}
                    numberOfLines={1}
                  >
                    {conv.title}
                  </Text>
                  <Text style={styles.historyItemDate}>
                    {formatShortDate(conv.updated_at)}
                  </Text>
                </Pressable>
                <TouchableOpacity
                  onPress={() =>
                    setHistoryAction(
                      isMenuOpen
                        ? { kind: "idle" }
                        : { kind: "menu", conversationId: conv.id },
                    )
                  }
                  style={styles.historyActionBtn}
                  accessibilityLabel={`Options for ${conv.title}`}
                >
                  <MoreHorizontal size={16} color={colors.textMuted} />
                </TouchableOpacity>
              </View>

              {isMenuOpen && (
                <View style={styles.historyDropdown}>
                  <TouchableOpacity
                    style={styles.historyDropdownItem}
                    onPress={() =>
                      setHistoryAction({
                        kind: "renaming",
                        conversationId: conv.id,
                        draft: conv.title,
                      })
                    }
                    accessibilityLabel={`Rename ${conv.title}`}
                  >
                    <Pencil size={13} color={colors.textMid} />
                    <Text style={styles.historyDropdownText}>Rename</Text>
                  </TouchableOpacity>
                  <View style={styles.historyDropdownDivider} />
                  <TouchableOpacity
                    style={styles.historyDropdownItem}
                    onPress={() =>
                      setHistoryAction({
                        kind: "confirmDelete",
                        conversationId: conv.id,
                      })
                    }
                    accessibilityLabel={`Delete ${conv.title}`}
                  >
                    <Trash2 size={13} color={colors.error} />
                    <Text style={styles.historyDropdownDeleteText}>Delete</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          );
        })
      )}
    </ScrollView>
  );

  return (
    <KeyboardAvoidingView
      style={[
        styles.keyboardWrapper,
        isPage
          ? styles.wrapperPage
          : isWideScreen
            ? styles.wrapperWide
            : styles.wrapperMobile,
      ]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={[styles.outerFrame, isPage && styles.outerFramePage, panelStyle]}>
        {/* Header */}
        <View style={styles.headerRow}>
          <View style={styles.headerIdentity}>
            <View style={styles.avatarCircle}>
              <Bot size={20} color={colors.white} />
            </View>
            <View>
              <Text style={styles.headerTitle}>Twinny AI</Text>
              <Text style={styles.headerSubtitle}>
                Cardiovascular Health Assistant
              </Text>
            </View>
          </View>

          <View style={styles.headerActions}>
            {!showSplitSidebar && (
              <>
                <TouchableOpacity
                  onPress={() => setShowHistory((prev) => !prev)}
                  style={[
                    styles.iconBtn,
                    showHistory && styles.iconBtnActive,
                  ]}
                  accessibilityLabel="Conversation history"
                >
                  <History size={18} color={colors.white} />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleNewChat}
                  style={styles.iconBtn}
                  accessibilityLabel="New conversation"
                >
                  <MessageSquarePlus size={18} color={colors.white} />
                </TouchableOpacity>
              </>
            )}
            {!isPage && onExpand && (
              <TouchableOpacity
                onPress={() => onExpand(activeConversationId)}
                style={styles.iconBtn}
                accessibilityLabel="Expand to full view"
              >
                <Maximize2 size={16} color={colors.white} />
              </TouchableOpacity>
            )}
            {onClose && (
              <TouchableOpacity
                onPress={onClose}
                style={styles.iconBtn}
                accessibilityLabel="Close assistant"
              >
                <X size={20} color={colors.white} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Main Chat or Split View */}
        <View style={[styles.innerChatArea, showSplitSidebar && styles.splitBody]}>
          {showSplitSidebar && (
            <View style={styles.sidebarPane}>{renderHistoryPanel()}</View>
          )}

          {!showSplitSidebar && showHistory ? (
            renderHistoryPanel()
          ) : (
            <View style={styles.chatPane}>
              <ScrollView
                style={styles.scroll}
                ref={scrollViewRef}
                onContentSizeChange={() =>
                  scrollViewRef.current?.scrollToEnd({ animated: true })
                }
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={true}
              >
                {messagesQuery.hasNextPage && (
                  <TouchableOpacity
                    style={styles.loadOlderButton}
                    onPress={() => void messagesQuery.fetchNextPage()}
                    disabled={messagesQuery.isFetchingNextPage}
                  >
                    <Text style={styles.loadOlderText}>
                      {messagesQuery.isFetchingNextPage
                        ? "Loading earlier messages..."
                        : "Load earlier messages"}
                    </Text>
                  </TouchableOpacity>
                )}

                {isLoadingExistingThread ? (
                  <ActivityIndicator
                    size="small"
                    color={colors.secondary}
                    style={styles.centerLoader}
                  />
                ) : null}

                {isEmptyThread && (
                  <View style={styles.welcomeWrap}>
                    <View style={styles.welcomeCard}>
                      <View style={styles.welcomeBadge}>
                        <Sparkles size={15} color={colors.secondaryDark} />
                        <Text style={styles.welcomeBadgeText}>
                          Powered by ACC/AHA Guidelines & Your Digital Twin
                        </Text>
                      </View>
                      <Text style={styles.welcomeTitle}>
                        {twinPreview.firstName
                          ? `Hi, ${twinPreview.firstName}. I'm Twinny.`
                          : "Hi, I'm Twinny."}
                      </Text>
                      <Text style={styles.welcomeBody}>
                        I combine ACC/AHA clinical guidelines with your personal
                        Digital Twin profile, labs, and wearable trends.
                      </Text>

                      <View style={styles.twinSyncBox}>
                        <View style={styles.twinSyncHeader}>
                          <Activity size={13} color={colors.secondaryDark} />
                          <Text style={styles.twinSyncTitle}>
                            {twinPreview.isSynced
                              ? "Digital Twin Context Synced"
                              : "Digital Twin Ready"}
                          </Text>
                        </View>
                        {twinPreview.highlights.length > 0 ? (
                          <View style={styles.twinChipRow}>
                            {twinPreview.highlights.map((item) => (
                              <View
                                key={item.label}
                                style={styles.twinMetricChip}
                              >
                                <Text style={styles.twinMetricLabel}>
                                  {item.label}:{" "}
                                </Text>
                                <Text style={styles.twinMetricValue}>
                                  {item.value}
                                </Text>
                              </View>
                            ))}
                          </View>
                        ) : (
                          <Text style={styles.twinEmptyNote}>
                            No labs or wearables logged yet. Upload data to
                            personalize Twinny&apos;s guidance.
                          </Text>
                        )}
                      </View>
                    </View>

                    <Text style={styles.starterHeading}>Try asking:</Text>
                    <View style={styles.starterGrid}>
                      {twinPreview.starterPrompts.map((item: StarterPrompt) => (
                        <TouchableOpacity
                          key={item.label}
                          style={styles.starterChip}
                          onPress={() => handleSend(item.query)}
                          activeOpacity={0.75}
                        >
                          <Text style={styles.starterChipLabel}>
                            {item.label}
                          </Text>
                          <Text
                            style={styles.starterChipQuery}
                            numberOfLines={2}
                          >
                            {item.query}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                )}

                {messages.map((msg) => (
                  <MessageBubble key={msg.id} message={msg} />
                ))}

                {streamState.kind === "connecting" && (
                  <View style={[styles.messageRow, styles.botRow]}>
                    <View style={[styles.bubble, styles.botBubble]}>
                      <View style={styles.botBadgeRow}>
                        <View style={styles.botMiniAvatar}>
                          <Bot size={11} color={colors.white} />
                        </View>
                        <Text style={styles.botBadgeLabel}>Twinny AI</Text>
                      </View>
                      <ThinkingIndicator />
                    </View>
                  </View>
                )}

                {streamState.kind === "streaming" && (
                  <View style={[styles.messageRow, styles.botRow]}>
                    <View style={[styles.bubble, styles.botBubble]}>
                      <View style={styles.botBadgeRow}>
                        <View style={styles.botMiniAvatar}>
                          <Bot size={11} color={colors.white} />
                        </View>
                        <Text style={styles.botBadgeLabel}>Twinny AI</Text>
                      </View>

                      {streamState.guardrailStatus ? (
                        <GuardrailBanner status={streamState.guardrailStatus} />
                      ) : null}

                      {streamState.assistantText ? (
                        <MarkdownMessage content={streamState.assistantText} />
                      ) : (
                        <ThinkingIndicator />
                      )}

                      {streamState.citations.length > 0 && (
                        <CitationList citations={streamState.citations} />
                      )}
                    </View>
                  </View>
                )}

                {streamState.kind === "error" && (
                  <View style={styles.errorCard}>
                    <Text style={styles.errorText}>{streamState.message}</Text>
                    <TouchableOpacity
                      style={styles.retryButton}
                      onPress={() => handleSend(streamState.failedQuery)}
                    >
                      <Text style={styles.retryButtonText}>Retry</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </ScrollView>

              {/* Disclaimer + Input Bar */}
              <View style={styles.composerWrap}>
                <Text style={styles.disclaimerNote}>
                  Educational guidance only. Not a substitute for medical care.
                </Text>
                <View style={styles.inputContainer}>
                  <TextInput
                    style={styles.textInput}
                    value={prompt}
                    onChangeText={setPrompt}
                    placeholder="Ask Twinny about your heart health..."
                    placeholderTextColor={colors.gray4}
                    multiline
                    maxLength={4000}
                    editable={!isStreaming}
                    onSubmitEditing={() => handleSend(prompt)}
                  />
                  {isStreaming ? (
                    <TouchableOpacity
                      style={[styles.sendButton, styles.stopButton]}
                      onPress={cancelStream}
                      accessibilityLabel="Stop generating"
                    >
                      <Square size={14} color={colors.white} fill={colors.white} />
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity
                      style={[
                        styles.sendButton,
                        !prompt.trim() && styles.sendButtonDisabled,
                      ]}
                      testID="chatbot-send-button"
                      onPress={() => handleSend(prompt)}
                      disabled={!prompt.trim()}
                      accessibilityLabel="Send message"
                    >
                      <Send size={16} color={colors.white} />
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            </View>
          )}
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardWrapper: {
    justifyContent: "flex-end",
  },
  wrapperWide: {
    alignItems: "flex-end",
  },
  wrapperMobile: {
    width: "100%",
    alignItems: "center",
  },
  wrapperPage: {
    flex: 1,
    width: "100%",
  },
  outerFrame: {
    backgroundColor: colors.navy,
    padding: 12,
    shadowColor: colors.black1,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.28,
    shadowRadius: 18,
    elevation: 12,
    overflow: "hidden",
  },
  outerFramePage: {
    shadowOpacity: 0,
    elevation: 0,
    padding: 12,
  },
  pageFrame: {
    flex: 1,
    width: "100%",
    borderRadius: 16,
  },
  splitBody: {
    flexDirection: "row",
  },
  sidebarPane: {
    width: 260,
    borderRightWidth: 1,
    borderRightColor: colors.divider,
    backgroundColor: colors.white,
  },
  chatPane: {
    flex: 1,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 4,
    paddingBottom: 10,
  },
  headerIdentity: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  avatarCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.secondary,
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: {
    color: colors.white,
    fontSize: 16,
    fontFamily: fonts.bold,
    fontWeight: "700",
  },
  headerSubtitle: {
    color: colors.onDark,
    fontSize: 11,
    fontFamily: fonts.regular,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.12)",
  },
  iconBtnActive: {
    backgroundColor: colors.secondary,
  },
  innerChatArea: {
    flex: 1,
    backgroundColor: colors.bg,
    borderRadius: 18,
    overflow: "hidden",
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 14,
    gap: 12,
    flexGrow: 1,
  },
  centerLoader: {
    marginVertical: 24,
  },
  loadOlderButton: {
    alignSelf: "center",
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: colors.panel,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
  },
  loadOlderText: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: "600",
  },
  welcomeWrap: {
    gap: 12,
    paddingTop: 4,
  },
  welcomeCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 8,
  },
  welcomeBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.secondarySoft,
    alignSelf: "flex-start",
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 12,
  },
  welcomeBadgeText: {
    fontSize: 11,
    fontWeight: "600",
    color: colors.secondaryDark,
  },
  welcomeTitle: {
    fontSize: 18,
    fontFamily: fonts.bold,
    fontWeight: "700",
    color: colors.text,
  },
  welcomeBody: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.textMid,
    fontFamily: fonts.regular,
  },
  starterHeading: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.textMuted,
    marginTop: 2,
  },
  starterGrid: {
    gap: 8,
  },
  starterChip: {
    backgroundColor: colors.white,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
  },
  starterChipLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.primary,
    marginBottom: 2,
  },
  starterChipQuery: {
    fontSize: 12,
    color: colors.textMid,
    lineHeight: 17,
  },
  messageRow: {
    flexDirection: "row",
  },
  userRow: {
    justifyContent: "flex-end",
  },
  botRow: {
    justifyContent: "flex-start",
  },
  bubble: {
    maxWidth: "88%",
    padding: 12,
    borderRadius: 16,
  },
  userBubble: {
    backgroundColor: colors.primary,
    borderBottomRightRadius: 4,
  },
  botBubble: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderBottomLeftRadius: 4,
  },
  botBadgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 6,
  },
  botMiniAvatar: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.secondary,
    justifyContent: "center",
    alignItems: "center",
  },
  botBadgeLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.secondaryDark,
  },
  twinTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: colors.secondarySoft,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    marginLeft: "auto",
  },
  twinTagText: {
    fontSize: 10,
    color: colors.secondaryDark,
    fontWeight: "600",
  },
  twinSnapshotCard: {
    backgroundColor: colors.cardSoft,
    borderWidth: 1,
    borderColor: colors.secondarySoft,
    borderRadius: 10,
    padding: 8,
    marginBottom: 8,
    gap: 6,
  },
  twinSection: {
    gap: 4,
  },
  twinSectionTitle: {
    fontSize: 10,
    fontWeight: "700",
    color: colors.textMuted,
    textTransform: "uppercase",
  },
  twinChipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  twinMetricChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  twinMetricLabel: {
    fontSize: 11,
    color: colors.textMuted,
  },
  twinMetricValue: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.text,
  },
  twinEmptyNote: {
    fontSize: 11,
    color: colors.textMuted,
    lineHeight: 16,
  },
  twinSyncBox: {
    backgroundColor: colors.cardSoft,
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: colors.secondarySoft,
    gap: 6,
    marginTop: 2,
  },
  twinSyncHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  twinSyncTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.secondaryDark,
  },
  userText: {
    color: colors.white,
    fontSize: 14,
    lineHeight: 20,
    fontFamily: fonts.regular,
  },
  botText: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 21,
    fontFamily: fonts.regular,
  },
  thinkingWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 4,
  },
  thinkingDotsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  thinkingDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.secondary,
  },
  thinkingText: {
    fontSize: 13,
    color: colors.textMuted,
    fontStyle: "italic",
  },
  citationsWrap: {
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    paddingTop: 8,
  },
  citationsToggle: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    backgroundColor: colors.secondarySoft,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 12,
  },
  citationsToggleText: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.secondaryDark,
  },
  citationsList: {
    marginTop: 8,
    gap: 6,
  },
  citationCard: {
    backgroundColor: colors.cardSoft,
    borderRadius: 10,
    padding: 8,
    borderLeftWidth: 3,
    borderLeftColor: colors.secondary,
    gap: 2,
  },
  citationSource: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.text,
  },
  citationSection: {
    fontSize: 11,
    color: colors.secondaryDark,
    fontWeight: "600",
  },
  citationExcerpt: {
    fontSize: 11,
    color: colors.textMuted,
    lineHeight: 15,
  },
  guardrailBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    marginBottom: 8,
  },
  guardrailIcon: {
    marginTop: 1,
  },
  guardrailTextWrap: {
    flex: 1,
    gap: 2,
  },
  guardrailTitle: {
    fontSize: 12,
    fontWeight: "700",
  },
  guardrailBody: {
    fontSize: 12,
    lineHeight: 17,
  },
  errorCard: {
    backgroundColor: "#FEECEC",
    borderWidth: 1,
    borderColor: colors.error,
    borderRadius: 12,
    padding: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    color: "#8A1C1C",
  },
  retryButton: {
    backgroundColor: colors.error,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: "700",
  },
  composerWrap: {
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    paddingHorizontal: 12,
    paddingTop: 6,
    paddingBottom: 10,
  },
  disclaimerNote: {
    fontSize: 10,
    color: colors.gray3,
    textAlign: "center",
    marginBottom: 6,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
  },
  textInput: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
    backgroundColor: colors.cardSoft,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 9,
    maxHeight: 96,
  },
  sendButton: {
    backgroundColor: colors.secondary,
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: "center",
    alignItems: "center",
  },
  sendButtonDisabled: {
    backgroundColor: colors.gray4,
  },
  stopButton: {
    backgroundColor: colors.error,
  },
  historyList: {
    flex: 1,
  },
  historyListContent: {
    padding: 14,
    gap: 10,
  },
  historyHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  historyHeading: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.text,
  },
  newChatPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.secondary,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 14,
  },
  newChatPillText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: "700",
  },
  emptyHistoryText: {
    fontSize: 13,
    color: colors.textMuted,
    lineHeight: 19,
    marginTop: 12,
  },
  historyItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.white,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 10,
  },
  historyItemActive: {
    borderColor: colors.secondary,
    backgroundColor: colors.secondarySoft,
  },
  historyItemTitle: {
    flex: 1,
    fontSize: 13,
    fontWeight: "600",
    color: colors.text,
  },
  historyItemTitleActive: {
    color: colors.secondaryDark,
  },
  historyItemDate: {
    fontSize: 11,
    color: colors.textMuted,
  },
  historySelectArea: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  historyActionBtn: {
    padding: 4,
    borderRadius: 6,
  },
  historyRowWrapper: {
    gap: 4,
  },
  historyDropdown: {
    alignSelf: "flex-end",
    width: 140,
    backgroundColor: colors.white,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.black1,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    overflow: "hidden",
  },
  historyDropdownItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  historyDropdownDivider: {
    height: 1,
    backgroundColor: colors.divider,
  },
  historyDropdownText: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.text,
  },
  historyDropdownDeleteText: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.error,
  },
  renameInput: {
    flex: 1,
    fontSize: 13,
    color: colors.text,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.secondary,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  historyItemConfirmDelete: {
    borderColor: colors.error,
    backgroundColor: "#FEECEC",
  },
  deleteConfirmText: {
    flex: 1,
    fontSize: 12,
    fontWeight: "600",
    color: "#8A1C1C",
  },
  deleteConfirmBtn: {
    backgroundColor: colors.error,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  deleteConfirmBtnText: {
    color: colors.white,
    fontSize: 11,
    fontWeight: "700",
  },
  deleteCancelBtn: {
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  deleteCancelBtnText: {
    color: colors.textMid,
    fontSize: 11,
    fontWeight: "600",
  },
});
