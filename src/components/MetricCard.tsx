import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors } from "@/theme/color";
import { fonts } from "@/theme/typography";

export type MetricStatus = "optimal" | "normal" | "warning";
export type ChangeTone = "positive" | "negative" | "neutral";

type MetricCardProps = {
  label: string;
  value: string | number;
  unit?: string;
  status?: MetricStatus;
  lastMeasuredAt?: string;
  fullMeasuredAt?: string;
  change?: string;
  changeTone?: ChangeTone;
  changeLabel?: string;
  trend?: number[];
};

const statusStyles = {
  optimal: {
    color: colors.success,
    backgroundColor: colors.success + "18",
    borderColor: colors.success + "70",
    label: "Optimal",
  },
  normal: {
    color: colors.info,
    backgroundColor: colors.info + "18",
    borderColor: colors.info + "70",
    label: "Normal",
  },
  warning: {
    color: colors.warning,
    backgroundColor: colors.warning + "18",
    borderColor: colors.warning + "70",
    label: "Needs attention",
  },
};

const changeColors = {
  positive: colors.success,
  negative: colors.warning,
  neutral: colors.gray3,
};

function Sparkline({ values }: { values: number[] }) {
  if (values.length < 2) return <View style={styles.chartPlaceholder} />;

  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const width = 100;
  const height = 28;
  const points = values.map((value, index) => ({
    x: (index / (values.length - 1)) * width,
    y: height - 3 - ((value - min) / range) * (height - 6),
  }));

  return (
    <View style={styles.sparkline}>
      {points.slice(0, -1).map((point, index) => {
        const next = points[index + 1];
        const dx = next.x - point.x;
        const dy = next.y - point.y;
        const length = Math.sqrt(dx * dx + dy * dy);
        const angle = `${Math.atan2(dy, dx)}rad`;
        return (
          <View
            key={index}
            style={[
              styles.sparklineSegment,
              {
                left: (point.x + next.x) / 2 - length / 2,
                top: (point.y + next.y) / 2 - 1,
                width: length,
                transform: [{ rotate: angle }],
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
}: MetricCardProps) {
  const [showDateDetail, setShowDateDetail] = useState(false);
  const statusStyle = status ? statusStyles[status] : null;

  return (
    <View
      style={[
        styles.card,
        { borderColor: statusStyle?.borderColor ?? colors.gray5 },
      ]}
    >
      <View style={styles.cardTopRow}>
        <Text style={styles.label} numberOfLines={2}>
          {label}
        </Text>
        {statusStyle ? (
          <Text
            style={[
              styles.statusBadge,
              { color: statusStyle.color, backgroundColor: statusStyle.backgroundColor },
            ]}
          >
            {statusStyle.label}
          </Text>
        ) : null}
      </View>

      <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>
        {value}
        {unit ? <Text style={styles.unit}> {unit}</Text> : null}
      </Text>

      <Sparkline values={trend} />

      <View style={styles.cardFooter}>
        <Text
          style={[
            styles.change,
            { color: change ? changeColors[changeTone] : "transparent" },
          ]}
          numberOfLines={1}
        >
          {change ? `${change} ${changeLabel ?? ""}` : " "}
        </Text>

        <Pressable
          accessibilityRole="text"
          accessibilityLabel={fullMeasuredAt ? `Last measured on ${fullMeasuredAt}` : "Measurement date unavailable"}
          onHoverIn={() => setShowDateDetail(true)}
          onHoverOut={() => setShowDateDetail(false)}
          onLongPress={() => setShowDateDetail((current) => !current)}
          style={styles.dateWrapper}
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
  cardTopRow: {
    minHeight: 25,
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 6,
  },
  label: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.gray3,
  },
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
  value: {
    marginTop: 7,
    marginBottom: 2,
    fontFamily: fonts.bold,
    fontSize: 25,
    color: colors.black1,
  },
  unit: {
    fontFamily: fonts.regular,
    fontSize: 11,
    color: colors.gray3,
  },
  sparkline: {
    height: 28,
    width: "100%",
    position: "relative",
    overflow: "visible",
    marginTop: 3,
    marginBottom: 5,
  },
  chartPlaceholder: {
    height: 28,
  },
  sparklineSegment: {
    position: "absolute",
    height: 2,
    borderRadius: 2,
    backgroundColor: colors.primary,
  },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 5,
    paddingTop: 7,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.gray5,
  },
  change: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 9,
  },
  dateWrapper: {
    position: "relative",
    alignItems: "flex-end",
  },
  date: {
    fontFamily: fonts.regular,
    fontSize: 10,
    color: colors.gray3,
  },
  dateTooltip: {
    position: "absolute",
    bottom: 22,
    right: 0,
    width: 170,
    padding: 8,
    borderRadius: 6,
    backgroundColor: colors.black1,
    zIndex: 10,
  },
  dateTooltipText: {
    color: "#FFFFFF",
    fontFamily: fonts.regular,
    fontSize: 10,
  },
});
