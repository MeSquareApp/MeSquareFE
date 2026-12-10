// The following file was generated with the assistance of Claude (version Fable 5, Anthropic, 2026).
// Banner showing a biomarker's latest change versus its previous result.

import { colors } from "@/theme/color";
import { fonts, fontsize } from "@/theme/typography";
import { Minus, TrendingDown, TrendingUp } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";

type Change = {
  percentChange: number;
  significant: boolean;
  previousMeasuredAt: string;
};

export default function TrendBanner({
  biomarkerLabel,
  change,
}: {
  biomarkerLabel: string;
  change: Change | undefined;
}) {
  if (!change) {
    return (
      <View style={[styles.banner, styles.neutral]}>
        <Minus size={16} color={colors.textMuted} />
        <Text style={styles.textMuted}>
          Not enough history yet to show a trend for {biomarkerLabel}. Upload a
          lab result, log health data or connect a wearble to get started!
        </Text>
      </View>
    );
  }

  const pct = change.percentChange;
  const flat = pct === 0;
  const up = pct > 0;
  const Icon = flat ? Minus : up ? TrendingUp : TrendingDown;
  const direction = flat ? "unchanged" : up ? "up" : "down";
  const emphasize = change.significant;

  return (
    <View style={[styles.banner, emphasize ? styles.emphasis : styles.neutral]}>
      <Icon
        size={16}
        color={emphasize ? colors.primaryDark : colors.textMuted}
      />
      <Text style={emphasize ? styles.textEmphasis : styles.textMuted}>
        {biomarkerLabel} is {direction} {Math.abs(pct).toFixed(1)}% since your
        last forecast{emphasize ? " — a notable change." : "."}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  neutral: { backgroundColor: colors.panel, borderColor: colors.primaryBorder },
  emphasis: {
    backgroundColor: colors.successSoft,
    borderColor: colors.primary,
  },
  textMuted: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: fontsize.xs,
    color: colors.textMuted,
    lineHeight: 17,
  },
  textEmphasis: {
    flex: 1,
    fontFamily: fonts.bold,
    fontSize: fontsize.xs,
    color: colors.primaryDark,
    lineHeight: 17,
  },
});
