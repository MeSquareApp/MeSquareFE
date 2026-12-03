import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useAuth0 } from "react-native-auth0";

import {
  API_AUDIENCE,
  getBiomarkers,
  getCurrentUser,
  type Biomarker,
} from "@/services/api";
import MetricCard from "@/components/MetricCard";
import Navbar from "@/components/Navbar";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { colors } from "@/theme/color";
import { fonts } from "@/theme/typography";
import {
  buildBloodPressureMetric,
  buildMetric,
  buildWeeklyWearableMetric,
  type MetricView,
} from "@/lib/biomarkerUtils";

type MetricGroupProps = {
  title: string;
  metrics: MetricView[];
  hiddenMetrics: string[];
};

function MetricGroup({ title, metrics, hiddenMetrics }: MetricGroupProps) {
  const [showHidden, setShowHidden] = useState(false);

  return (
    <View style={styles.dashboardSection}>
      <Text style={styles.sectionTitle}>{title}</Text>

      {metrics.length > 0 ? (
        <View style={styles.metricsGrid}>
          {metrics.map((metric) => (
            <MetricCard
              key={metric.key}
              label={metric.label}
              value={metric.value}
              unit={metric.unit}
              status={metric.status ?? undefined}
              lastMeasuredAt={metric.lastMeasuredAt}
              fullMeasuredAt={metric.fullMeasuredAt}
              change={metric.change}
              changeTone={metric.changeTone}
              changeLabel={metric.changeLabel}
              trend={metric.trend}
            />
          ))}
        </View>
      ) : (
        <Text style={styles.emptyMessage}>No measurements are available yet.</Text>
      )}

      {hiddenMetrics.length > 0 ? (
        <View style={styles.hiddenMetricsContainer}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: showHidden }}
            onPress={() => setShowHidden((current) => !current)}
            style={styles.hiddenMetricsToggle}
          >
            <Text style={styles.hiddenMetricsToggleText}>
              {showHidden ? "⌃  Hide" : "⌄  Show"} hidden metrics ({hiddenMetrics.length})
            </Text>
          </Pressable>

          {showHidden ? (
            <View style={styles.hiddenMetricsList}>
              {hiddenMetrics.map((metric) => (
                <View key={metric} style={styles.hiddenMetricRow}>
                  <Text style={styles.hiddenMetricName}>{metric}</Text>
                  <Text style={styles.hiddenMetricStatus}>No data available</Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

type WearableMetricProps = {
  metric: MetricView | null;
  label: string;
  unit: string;
  symbol: string;
};

function WearableMetric({ metric, label, unit, symbol }: WearableMetricProps) {
  return (
    <View style={styles.wearableMetric}>
      <View style={styles.wearableIconRow}>
        <Text style={styles.wearableIcon}>{symbol}</Text>
        <Text style={styles.wearableMetricLabel}>{label}</Text>
      </View>
      {metric ? (
        <>
          <View style={styles.wearableValueRow}>
            <Text style={styles.wearableValue}>{metric.value}</Text>
            <Text style={styles.wearableUnit}>{unit}</Text>
          </View>
          <Text style={styles.wearableChange}>
            {metric.change
              ? `${metric.change} ${metric.changeLabel}`
              : "Not enough data for a weekly comparison"}
          </Text>
        </>
      ) : (
        <Text style={styles.wearableUnavailable}>No wearable data yet</Text>
      )}
    </View>
  );
}

export default function Dashboard() {
  const { getApiCredentials } = useAuth0();
  const [firstName, setFirstName] = useState<string | null>(null);
  const [biomarkers, setBiomarkers] = useState<Biomarker[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let isCurrent = true;

    async function loadCurrentUser() {
      try {
        const credentials = await getApiCredentials(API_AUDIENCE);
        const profile = await getCurrentUser(credentials.accessToken);
        if (isCurrent) {
          setFirstName(profile.first_name.trim() || null);
        }
      } catch (error) {
        console.error("Failed to load authenticated MeSquared user:", error);
      }
    }

    void loadCurrentUser();
    return () => { isCurrent = false; };
  }, [getApiCredentials]);

  useEffect(() => {
    let isCurrent = true;

    async function loadBiomarkers() {
      setIsLoading(true);
      setLoadError(false);
      try {
        const credentials = await getApiCredentials(API_AUDIENCE);
        const data = await getBiomarkers(credentials.accessToken);
        if (isCurrent) setBiomarkers(data);
      } catch (error) {
        console.error("Failed to load authenticated patient biomarkers:", error);
        if (isCurrent) {
          setLoadError(true);
          setBiomarkers([]);
        }
      } finally {
        if (isCurrent) setIsLoading(false);
      }
    }

    void loadBiomarkers();
    return () => { isCurrent = false; };
  }, [getApiCredentials]);

  const dailyMetrics = useMemo(() => {
    const rhr = buildWeeklyWearableMetric(biomarkers, {
      key: "RHR",
      label: "Resting Heart Rate",
      unit: "bpm",
      aliases: ["RHR", "RESTING HEART RATE"],
      direction: "neutral",
    });
    const hrv = buildWeeklyWearableMetric(biomarkers, {
      key: "HRV",
      label: "Heart Rate Variability",
      unit: "ms",
      aliases: ["HRV", "HRV-RM", "HRV RM", "HEART RATE VARIABILITY"],
      direction: "neutral",
    });

    return {
      metrics: [rhr, hrv].filter((item): item is MetricView => item !== null),
      hidden: [
        ...(rhr ? [] : ["Resting Heart Rate"]),
        ...(hrv ? [] : ["Heart Rate Variability"]),
      ],
    };
  }, [biomarkers]);

  const cardiovascularMetrics = useMemo(() => {
    const definitions = [
      { key: "APOB", label: "Apolipoprotein B", unit: "mg/dL", aliases: ["APOB", "APO B", "APOLIPOPROTEIN B"], direction: "lower" as const },
      { key: "LPA", label: "Lipoprotein(a)", unit: "nmol/L", aliases: ["LPA", "LP(A)", "LIPOPROTEIN(A)"], direction: "lower" as const },
      { key: "NONHDL", label: "Non-HDL Cholesterol", unit: "mg/dL", aliases: ["NONHDL", "NON-HDL", "NON-HDL-C", "NON HDL C"], direction: "lower" as const },
      { key: "HDLC", label: "HDL Cholesterol", unit: "mg/dL", aliases: ["HDLC", "HDL-C", "HDL CHOLESTEROL"], direction: "higher" as const },
      { key: "TG", label: "Triglycerides", unit: "mg/dL", aliases: ["TG", "TRIGLYCERIDES"], direction: "lower" as const },
      { key: "HSCRP", label: "High-Sensitivity CRP", unit: "mg/L", aliases: ["HSCRP", "HS-CRP", "HS CRP"], direction: "lower" as const },
      { key: "VO2", label: "VO₂ Max", unit: "mL/kg/min", aliases: ["VO2", "VO2MAX", "VO2 MAX", "VO₂ MAX"], direction: "higher" as const },
    ];

    const regularMetrics = definitions
      .map((definition) => buildMetric(biomarkers, definition))
      .filter((item): item is MetricView => item !== null);
    const bloodPressure = buildBloodPressureMetric(biomarkers);
    const metrics = bloodPressure ? [...regularMetrics, bloodPressure] : regularMetrics;
    const hidden = definitions
      .filter((definition) => !buildMetric(biomarkers, definition))
      .map((definition) => definition.label);

    if (!bloodPressure) hidden.push("Blood Pressure (systolic / diastolic)");

    const order = ["APOB", "LPA", "NONHDL", "HDLC", "TG", "BLOOD_PRESSURE", "HSCRP", "VO2"];
    metrics.sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));
    return { metrics, hidden };
  }, [biomarkers]);

  return (
    <View style={styles.container}>
      <Navbar />
      <View style={styles.nonNavContent}>
        <Header />
        <View style={styles.mainContent}>
          <View style={styles.twinColumn}>
            <Text style={styles.twinHeading}>
              {firstName ? `${firstName}'s Twin` : "Your Twin"}
            </Text>
            <Image
              source={require("@/../assets/images/female_medium.png")}
              style={styles.twinImage}
              resizeMode="contain"
            />

            <View style={styles.wearableSection}>
              <Text style={styles.wearableSectionTitle}>Wearables</Text>
              <View style={styles.wearableMetricsRow}>
                <WearableMetric
                  metric={isLoading || loadError ? null : dailyMetrics.metrics.find((item) => item.key === "RHR") ?? null}
                  label="Resting HR"
                  unit="bpm"
                  symbol="♥"
                />
                <View style={styles.wearableVerticalDivider} />
                <WearableMetric
                  metric={isLoading || loadError ? null : dailyMetrics.metrics.find((item) => item.key === "HRV") ?? null}
                  label="HRV"
                  unit="ms"
                  symbol="⌁"
                />
              </View>
            </View>
          </View>

          <ScrollView
            style={styles.dashboardScroll}
            contentContainerStyle={styles.dashboardScrollContent}
            showsVerticalScrollIndicator
          >
            {isLoading ? (
              <View style={styles.loadingState}>
                <ActivityIndicator color={colors.primary} />
                <Text style={styles.emptyMessage}>Loading your health measurements...</Text>
              </View>
            ) : loadError ? (
              <Text style={styles.errorMessage}>
                We couldn't load your health measurements. Please try again later.
              </Text>
            ) : (
              <>
                <MetricGroup
                  title="Cardiovascular Biomarkers"
                  metrics={cardiovascularMetrics.metrics}
                  hiddenMetrics={cardiovascularMetrics.hidden}
                />
              </>
            )}
          </ScrollView>
        </View>
        <Footer />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: "row",
    backgroundColor: colors.background,
  },
  nonNavContent: {
    flex: 1,
    minWidth: 0,
  },
  mainContent: {
    flex: 1,
    minHeight: 0,
    flexDirection: "row",
    backgroundColor: colors.background,
  },
  twinColumn: {
    width: "26%",
    minWidth: 230,
    maxWidth: 360,
    minHeight: 0,
    borderRightWidth: 1,
    borderRightColor: "#F0F0F0",
    padding: 18,
    alignItems: "stretch",
  },
  twinHeading: {
    fontFamily: fonts.bold,
    fontSize: 18,
    color: colors.black1,
    marginBottom: 4,
  },
  twinImage: {
    flex: 1,
    width: "100%",
    minHeight: 150,
    maxHeight: 430,
    marginVertical: 8,
  },
  wearableSection: {
    marginTop: 12,
    paddingHorizontal: 2,
    gap: 10,
  },
  wearableSectionTitle: {
    fontFamily: fonts.bold,
    fontSize: 12,
    color: colors.gray3,
  },
  wearableMetricsRow: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: 10,
  },
  wearableMetric: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  wearableIconRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  wearableIcon: {
    fontSize: 12,
    color: colors.primary,
  },
  wearableMetricLabel: {
    fontFamily: fonts.regular,
    fontSize: 10,
    color: colors.gray3,
  },
  wearableValueRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 4,
  },
  wearableValue: {
    fontFamily: fonts.bold,
    fontSize: 22,
    color: colors.black1,
  },
  wearableUnit: {
    fontFamily: fonts.regular,
    fontSize: 10,
    color: colors.gray3,
  },
  wearableChange: {
    fontFamily: fonts.regular,
    fontSize: 9,
    lineHeight: 13,
    color: colors.gray3,
  },
  wearableUnavailable: {
    fontFamily: fonts.regular,
    fontSize: 10,
    color: colors.gray3,
  },
  wearableVerticalDivider: {
    width: StyleSheet.hairlineWidth,
    backgroundColor: colors.gray5,
    marginHorizontal: 1,
  },
  dashboardScroll: {
    flex: 1,
    minWidth: 0,
  },
  dashboardScrollContent: {
    paddingHorizontal: 32,
    paddingTop: 24,
    paddingBottom: 32,
    gap: 28,
  },
  dashboardSection: {
    width: "100%",
    gap: 12,
  },
  sectionTitle: {
    fontFamily: fonts.bold,
    fontSize: 16,
    fontWeight: "700",
    color: colors.black1,
  },
  metricsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignContent: "flex-start",
    justifyContent: "flex-start",
    gap: 12,
  },
  hiddenMetricsContainer: {
    marginTop: 2,
  },
  hiddenMetricsToggle: {
    alignSelf: "flex-start",
    paddingVertical: 6,
  },
  hiddenMetricsToggleText: {
    color: colors.primary,
    fontFamily: fonts.regular,
    fontSize: 13,
  },
  hiddenMetricsList: {
    marginTop: 6,
    padding: 12,
    borderRadius: 12,
    backgroundColor: "#F7F8FA",
    gap: 10,
  },
  hiddenMetricRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  hiddenMetricName: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.black1,
  },
  hiddenMetricStatus: {
    fontFamily: fonts.regular,
    fontSize: 11,
    color: colors.gray3,
  },
  emptyMessage: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.gray3,
  },
  errorMessage: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.warning,
  },
  loadingState: {
    minHeight: 180,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
});
