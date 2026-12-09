// The following file was generated with the assistance of Claude (version Fable 5, Anthropic, 2026).
// Dashboard card for a single health metric with status and change rows.

import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import BiomarkerInfoTip from "@/components/BiomarkerInfoTip";
import { colors } from "@/theme/color";
import { fonts }  from "@/theme/typography";

export type MetricStatus =
  | "optimal"
  | "normal"
  | "warning"
  | "belowAverage"
  | "fair"
  | "good"
  | "veryGood"
  | "excellent";
export type ChangeTone   = "positive" | "negative" | "neutral";

type MetricCardProps = {
  label:           string;          // The name of the metric (e.g., "Heart Rate")
  value:           string | number; // The current value of the metric (e.g., "72")
  unit?:           string;          // The unit of the metric (e.g., "bpm")
  status?:         MetricStatus;    // The status of the metric (e.g., "optimal", "normal", "warning")
  lastMeasuredAt?: string;          // The last measured date in a short format (e.g., "2023-08-15")
  fullMeasuredAt?: string;          // The last measured date in a full format (e.g., "August 15, 2023")
  change?:         string;          // The change in the metric value (e.g., "+5", "-3")
  changeTone?:     ChangeTone;      // The tone of the change (e.g., "positive", "negative", "neutral")
  changeLabel?:    string;          // The label for the change (e.g., "Increase", "Decrease")
  trend?:          number[];        // The trend of the metric values
  compact?:        boolean;         // Whether to display the card in a compact format
  description?:    string;          // Plain-language explanation of what the metric measures and why it matters
};

const statusStyles = {
  optimal: {
    color:           colors.success,
    backgroundColor: colors.success + "18",
    borderColor:     colors.success + "70",
    label:           "Optimal",
  },
  normal: {
    color:           colors.info,
    backgroundColor: colors.info + "18",
    borderColor:     colors.info + "70",
    label:           "Normal",
  },
  warning: {
    color:           colors.warning,
    backgroundColor: colors.warning + "18",
    borderColor:     colors.warning + "70",
    label:           "Needs attention",
  },
  belowAverage: {
    color:           colors.warning,
    backgroundColor: colors.warning + "18",
    borderColor:     colors.warning + "70",
    label:           "Below Average",
  },
  fair: {
    color:           colors.warning,
    backgroundColor: colors.warning + "18",
    borderColor:     colors.warning + "70",
    label:           "Fair",
  },
  good: {
    color:           colors.info,
    backgroundColor: colors.info + "18",
    borderColor:     colors.info + "70",
    label:           "Good",
  },
  veryGood: {
    color:           colors.success,
    backgroundColor: colors.success + "18",
    borderColor:     colors.success + "70",
    label:           "Very Good",
  },
  excellent: {
    color:           colors.success,
    backgroundColor: colors.success + "18",
    borderColor:     colors.success + "70",
    label:           "Excellent",
  },
};

const changeColors = {
  positive: colors.success,
  negative: colors.warning,
  neutral:  colors.gray3,
};

/**
 * Renders a sparkline chart for each metric based on the provided values.
 * @param param values - An array of numeric values representing the trend of the metric.
 * @returns 
 */
function Sparkline({ values }: { values: number[] }) {
  if (values.length < 2) return <View style={styles.chartPlaceholder} />;

  const min    = Math.min(...values);
  const max    = Math.max(...values);
  const range  = max - min || 1;
  const width  = 100;
  const height = 28;
  const points = values.map((value, index) => ({
    x: (index / (values.length - 1)) * width,
    y: height - 3 - ((value - min) / range) * (height - 6),
  }));

  return (
    <View style={styles.sparkline}>
      {points.slice(0, -1).map((point, index) => {
        const next   = points[index + 1];
        const dx     = next.x - point.x;
        const dy     = next.y - point.y;
        const length = Math.sqrt(dx * dx + dy * dy);
        return (
          <View
            key={index}
            style={[
              styles.sparklineSegment,
              {
                left: (point.x + next.x) / 2 - length / 2,
                top:  (point.y + next.y) / 2 - 1,
                width: length,
                transform: [{ rotate: `${Math.atan2(dy, dx)}rad` }],
              },
            ]}
          />
        );
      })}
    </View>
  );
}

export default function MetricCard({
  label,
  value,
  unit,
  status,
  lastMeasuredAt,
  fullMeasuredAt,
  change,
  changeTone = "neutral",
  changeLabel,
  trend = [],
  compact = false,
  description,
}: MetricCardProps) {
  const [showDateDetail, setShowDateDetail] = useState(false);
  const [tipOpen, setTipOpen] = useState(false);
  const statusStyle = status ? statusStyles[status] : null;

  return (
    <View style={[
      styles.card,
      compact && styles.compactCard,
      tipOpen && styles.cardTipOpen,
      { borderColor: statusStyle?.borderColor ?? colors.gray5 },
    ]}>
      <View style={styles.cardTopRow}>
        <View style={styles.labelRow}>
          <Text style={styles.label} numberOfLines={2}>{label}</Text>
          {description ? (
            <BiomarkerInfoTip
              title={label}
              description={description}
              size={15}
              onOpenChange={setTipOpen}
            />
          ) : null}
        </View>
        {statusStyle ? (
          <Text style={[styles.statusBadge, { color: statusStyle.color, backgroundColor: statusStyle.backgroundColor }]}>
            {statusStyle.label}
          </Text>
        ) : null}
      </View>

      <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>
        {value}{unit ? <Text style={styles.unit}> {unit}</Text> : null}
      </Text>

      <Sparkline values={trend} />

      <View style={styles.cardFooter}>
        <Text
          style={[styles.change, { color: change ? changeColors[changeTone] : "transparent" }]}
          numberOfLines={1}
        >
          {change ? `${change} ${changeLabel ?? ""}` : " "}
        </Text>
        <Pressable
          accessibilityRole ="text"
          accessibilityLabel={fullMeasuredAt ? `Last measured on ${fullMeasuredAt}` : "Measurement date unavailable"}
          onHoverIn  ={() => setShowDateDetail(true)}
          onHoverOut ={() => setShowDateDetail(false)}
          onLongPress={() => setShowDateDetail((current) => !current)}
          style      ={styles.dateWrapper}
        >
          <Text style={styles.date}>{lastMeasuredAt ?? "—"}</Text>
          {showDateDetail && fullMeasuredAt ? (
            <View style={styles.dateTooltip}>
              <Text style={styles.dateTooltipText}>Last measured on {fullMeasuredAt}</Text>
            </View>
          ) : null}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    position: "relative",
    zIndex: 1,
    overflow: "visible",
    flexBasis: "31%",
    minWidth: 190,
    minHeight: 164,
    flexGrow: 0,
    flexShrink: 1,
    padding: 12,
    borderWidth: 1,
    borderRadius: 12,
    backgroundColor: colors.background,
    justifyContent: "space-between",
  },
  cardTipOpen: { zIndex: 100, elevation: 10 },
  compactCard: { flexBasis: "100%", minWidth: 0, flexGrow: 1 },
  cardTopRow: {
    position: "relative",
    zIndex: 20,
    minHeight: 25,
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 6,
  },
  labelRow: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    zIndex: 20,
  },
  label: { flexShrink: 1, fontFamily: fonts.regular, fontSize: 12, color: colors.gray3 },
  statusBadge: {
    flexShrink: 0,
    alignSelf: "flex-start",
    fontFamily: fonts.regular,
    fontSize: 9,
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 10,
    overflow: "hidden",
  },
  value: { marginTop: 7, marginBottom: 2, fontFamily: fonts.bold, fontSize: 25, color: colors.black1 },
  unit: { fontFamily: fonts.regular, fontSize: 11, color: colors.gray3 },
  sparkline: { height: 28, width: "100%", position: "relative", overflow: "visible", marginTop: 3, marginBottom: 5 },
  chartPlaceholder: { height: 28 },
  sparklineSegment: { position: "absolute", height: 2, borderRadius: 2, backgroundColor: colors.primary },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 5,
    paddingTop: 7,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.gray5,
  },
  change: { flex: 1, fontFamily: fonts.regular, fontSize: 9 },
  dateWrapper: { position: "relative", alignItems: "flex-end" },
  date: { fontFamily: fonts.regular, fontSize: 10, color: colors.gray3 },
  dateTooltip: { position: "absolute", bottom: 22, right: 0, width: 170, padding: 8, borderRadius: 6, backgroundColor: colors.black1, zIndex: 10 },
  dateTooltipText: { color: "#FFFFFF", fontFamily: fonts.regular, fontSize: 10 },
});
