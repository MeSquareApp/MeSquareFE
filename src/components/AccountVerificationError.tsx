// The following file was generated with the assistance of Claude (version Fable 5, Anthropic, 2026).
// Error card shown when account verification fails, with retry and sign-out.

import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors } from "@/theme/color";
import { fonts, fontsize } from "@/theme/typography";

type Props = {
  message: string;
  onRetry: () => void;
  onSignOut: () => void;
};

export function AccountVerificationError({
  message,
  onRetry,
  onSignOut,
}: Props) {
  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Could not verify your account</Text>
        <Text style={styles.body}>{message}</Text>
        <View style={styles.actions}>
          <Pressable
            onPress={onRetry}
            style={styles.retryButton}
            accessibilityRole="button"
            accessibilityLabel="Retry account verification"
          >
            <Text style={styles.retryButtonText}>Try Again</Text>
          </Pressable>
          <Pressable
            onPress={onSignOut}
            style={styles.signOutButton}
            accessibilityRole="button"
            accessibilityLabel="Sign out"
          >
            <Text style={styles.signOutButtonText}>Sign out</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    backgroundColor: colors.bg,
  },
  card: {
    width: "100%",
    maxWidth: 440,
    backgroundColor: colors.surface,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 24,
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: fontsize.lg,
    color: colors.black1,
    marginBottom: 8,
  },
  body: {
    fontFamily: fonts.regular,
    fontSize: fontsize.sm,
    color: colors.textMuted,
    lineHeight: 20,
    marginBottom: 20,
  },
  actions: {
    flexDirection: "row",
    gap: 12,
  },
  retryButton: {
    flex: 1,
    backgroundColor: colors.primary,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  retryButtonText: {
    fontFamily: fonts.bold,
    fontSize: fontsize.sm,
    color: colors.white,
  },
  signOutButton: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
  },
  signOutButtonText: {
    fontFamily: fonts.bold,
    fontSize: fontsize.sm,
    color: colors.textMid,
  },
});
