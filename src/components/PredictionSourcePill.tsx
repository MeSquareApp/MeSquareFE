// The following file was generated with the assistance of Claude (version Fable 5, Anthropic, 2026).
// Pill badge showing whether a prediction is population-based or personalized.

import { StyleSheet, Text, View } from "react-native";
import type { PredictionSourceBadge } from "@/lib/forecast";
import { colors } from "@/theme/color";
import { fonts, fontsize } from "@/theme/typography";

const TONE: Record<PredictionSourceBadge["kind"], { bg: string; text: string }> = {
  prior: { bg: colors.divider, text: colors.textMuted },
  personalized: { bg: colors.secondarySoft, text: colors.secondaryInk },
};

type PredictionSourcePillProps = {
  badge: PredictionSourceBadge;
  compact?: boolean;
};

export default function PredictionSourcePill({ badge, compact }: PredictionSourcePillProps) {
  const tone = TONE[badge.kind];
  const text = compact ? badge.shortLabel : badge.label;

  return (
    <View style={[styles.pill, compact && styles.pillCompact, { backgroundColor: tone.bg }]}>
      <Text style={[styles.text, { color: tone.text }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: "flex-start",
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 999,
  },
  pillCompact: {
    paddingVertical: 2,
    paddingHorizontal: 8,
  },
  text: {
    fontFamily: fonts.bold,
    fontSize: fontsize.xs,
  },
});
