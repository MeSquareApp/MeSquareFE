// The following file was generated with the assistance of Claude (version Fable 5, Anthropic, 2026).
// Full-page assistant chat screen that hosts the Chatbot component.

import { useLocalSearchParams } from "expo-router";
import { SafeAreaView, StyleSheet, View } from "react-native";

import Chatbot from "@/components/Chatbot";
import Header from "@/components/Header";
import Navbar from "@/components/Navbar";
import { colors } from "@/theme/color";

export default function AssistantPage() {
  const { conversationId } = useLocalSearchParams<{
    conversationId?: string;
  }>();

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.layout}>
        <Navbar />
        <View style={styles.contentColumn}>
          <Header />
          <View style={styles.assistantWrap}>
            <Chatbot
              variant="page"
              initialConversationId={
                typeof conversationId === "string" ? conversationId : null
              }
            />
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  layout: {
    flex: 1,
    flexDirection: "row",
  },
  contentColumn: {
    flex: 1,
  },
  assistantWrap: {
    flex: 1,
    padding: 16,
    backgroundColor: colors.bg,
  },
});
