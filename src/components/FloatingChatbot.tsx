// The following file was generated with the assistance of Claude (version Fable 5, Anthropic, 2026).
// Floating action button that opens the chatbot as a modal.

import { usePathname, useRouter } from "expo-router";
import { BotMessageSquare } from "lucide-react-native";
import { useState } from "react";
import {
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { useAuth0 } from "react-native-auth0";

import Chatbot from "@/components/Chatbot";
import { colors } from "@/theme/color";
import { fonts } from "@/theme/typography";

export default function FloatingChatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const { user } = useAuth0();
  const { width, height } = useWindowDimensions();
  const pathname = usePathname();
  const router = useRouter();
  const isWide = width >= 768;
  const fabBottom = isWide ? Math.max(64, Math.round(height * 0.05) + 18) : 28;

  if (!user || pathname === "/user/assistant" || pathname === "/user/signUp") {
    return null;
  }

  const handleExpand = (conversationId: string | null) => {
    setIsOpen(false);
    if (conversationId) {
      router.push({
        pathname: "/user/assistant",
        params: { conversationId },
      });
    } else {
      router.push("/user/assistant");
    }
  };

  return (
    <>
      {!isOpen && (
        <TouchableOpacity
          style={[
            styles.fab,
            isWide ? styles.fabWide : styles.fabMobile,
            { bottom: fabBottom },
          ]}
          activeOpacity={0.85}
          onPress={() => setIsOpen(true)}
          accessibilityLabel="Open Twinny AI health assistant"
        >
          <View style={styles.fabIconWrap}>
            <BotMessageSquare size={21} color={colors.white} />
          </View>
          {isWide && <Text style={styles.fabLabel}>Ask Twinny AI</Text>}
        </TouchableOpacity>
      )}

      <Modal
        visible={isOpen}
        transparent
        animationType={isWide ? "fade" : "slide"}
        onRequestClose={() => setIsOpen(false)}
      >
        <View
          style={[
            styles.modalOverlay,
            isWide
              ? [styles.overlayWide, { paddingBottom: fabBottom }]
              : styles.overlayMobile,
          ]}
        >
          <Chatbot
            variant="floating"
            onClose={() => setIsOpen(false)}
            onExpand={handleExpand}
          />
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: "absolute",
    bottom: 24,
    right: 24,
    backgroundColor: colors.navy,
    borderRadius: 28,
    flexDirection: "row",
    alignItems: "center",
    shadowColor: colors.black1,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 8,
    borderWidth: 1.5,
    borderColor: colors.secondary,
    zIndex: 50,
  },
  fabWide: {
    paddingVertical: 10,
    paddingLeft: 10,
    paddingRight: 16,
    gap: 10,
  },
  fabMobile: {
    width: 56,
    height: 56,
    justifyContent: "center",
  },
  fabIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.secondary,
    justifyContent: "center",
    alignItems: "center",
  },
  fabLabel: {
    color: colors.white,
    fontSize: 14,
    fontFamily: fonts.bold,
    fontWeight: "700",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(5, 15, 32, 0.28)",
  },
  overlayWide: {
    justifyContent: "flex-end",
    alignItems: "flex-end",
    paddingBottom: 24,
    paddingRight: 24,
  },
  overlayMobile: {
    justifyContent: "flex-end",
    alignItems: "stretch",
  },
});
