// The following file was generated with the assistance of Claude (version Fable 5, Anthropic, 2026).
// Dashboard screen: overview of the user's health metrics and biomarker trend charts.

// dashboard.tsx
// displays an overview of the user's health metrics, including cardiovascular biomarkers and wearable data, 
// along with trend charts for selected biomarkers.
// NOTE: metric and biomarker are used interchangeably in this file, but they refer to the same concept of a health measurement.
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { useAuth0 } from "react-native-auth0";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ChevronDown, ChevronUp } from "lucide-react-native";

import {
  API_AUDIENCE,
  getBiomarkers,
  getCurrentUser,
  getPatientProfile,
  type Biomarker,
} from "@/services/api";
import BiomarkerInfoTip from "@/components/BiomarkerInfoTip";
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
  getBiomarkerDescription,
  getMetricHistory,
  type MetricDefinition,
  type MetricHistoryPoint,
  type MetricView,
} from "@/lib/biomarkerUtils";

// biomarker metric card props
type MetricGroupProps = {
  title:         string;        // title of the group section
  metrics:       MetricView[];  // array of metrics(biomarkers) to display in the group
  hiddenMetrics: string[];      // array of metric labels that are hidden because they have no data
  compact:       boolean;       // for mobile formatting
};

type WearableMetricProps = {
  metric:        MetricView | null;
  label:         string;
  unit:          string;
  symbol:        string;
  description?:  string;
  tipAlign?:     "left" | "right";
  tipPlacement?: "below" | "above";
};

/**
 * Defines the cardiovascular biomarker metrics that are displayed in the dashboard, 
 * along with their units, aliases, and whether higher or lower values are considered better.
 */
const cardiovascularDefinitions: MetricDefinition[] = [
  { key: "APOB",   label: "Apolipoprotein B",     unit: "mg/dL",     aliases: ["APOB", "APO B", "APOLIPOPROTEIN B"],           direction: "lower" },
  { key: "LPA",    label: "Lipoprotein(a)",       unit: "nmol/L",    aliases: ["LPA", "LP(A)", "LIPOPROTEIN(A)"],              direction: "lower" },
  { key: "NONHDL", label: "Non-HDL Cholesterol",  unit: "mg/dL",     aliases: ["NONHDL", "NON-HDL", "NON-HDL-C", "NON HDL C"], direction: "lower" },
  { key: "HDLC",   label: "HDL Cholesterol",      unit: "mg/dL",     aliases: ["HDLC", "HDL-C", "HDL CHOLESTEROL"],            direction: "higher" },
  { key: "TG",     label: "Triglycerides",        unit: "mg/dL",     aliases: ["TG", "TRIGLYCERIDES"],                         direction: "lower" },
  { key: "HSCRP",  label: "High-Sensitivity CRP", unit: "mg/L",      aliases: ["HSCRP", "HS-CRP", "HS CRP"],                   direction: "lower" },
  { key: "VO2",    label: "VO₂ Max",              unit: "mL/kg/min", aliases: ["VO2", "VO2MAX", "VO2 MAX", "VO₂ MAX"],         direction: "higher" },
];

const chartDefinitions: MetricDefinition[] = [
  ...cardiovascularDefinitions,
  { key: "SBP", label: "Systolic Blood Pressure",  unit: "mmHg", aliases: ["SBP", "SYSTOLIC"],  direction: "lower" },
  { key: "DBP", label: "Diastolic Blood Pressure", unit: "mmHg", aliases: ["DBP", "DIASTOLIC"], direction: "lower" },
];

function getAge(dateOfBirth: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateOfBirth);
  if (!match) return null;

  const birthYear = Number(match[1]);
  const birthMonth = Number(match[2]);
  const birthDay = Number(match[3]);
  const parsedBirthDate = new Date(Date.UTC(birthYear, birthMonth - 1, birthDay));
  if (
    parsedBirthDate.getUTCFullYear() !== birthYear ||
    parsedBirthDate.getUTCMonth() !== birthMonth - 1 ||
    parsedBirthDate.getUTCDate() !== birthDay
  ) {
    return null;
  }

  const today = new Date();
  let age = today.getFullYear() - birthYear;
  if (
    today.getMonth() + 1 < birthMonth ||
    (today.getMonth() + 1 === birthMonth && today.getDate() < birthDay)
  ) {
    age -= 1;
  }
  return age >= 0 ? age : null;
}

/**
 * Renders the group of biomarker metric cards. Has an optional expandable
 * list of metrics that are hidden because they currently have no data.
 *
 */
function MetricGroup({ title, metrics, hiddenMetrics, compact }: MetricGroupProps) {
  const [showHidden, setShowHidden] = useState(false);  // hide biomarkers that have no data by default

  return (
    <View style={styles.dashboardSection}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {metrics.length > 0 ? (
        <View style={styles.metricsGrid}>
          {metrics.map((metric) => (
            <MetricCard
              key           ={metric.key}
              label         ={metric.label}
              value         ={metric.value}
              unit          ={metric.unit}
              status        ={metric.status ?? undefined}
              lastMeasuredAt={metric.lastMeasuredAt}
              fullMeasuredAt={metric.fullMeasuredAt}
              change        ={metric.change}
              changeTone    ={metric.changeTone}
              changeLabel   ={metric.changeLabel}
              trend         ={metric.trend}
              compact       ={compact}
              description   ={metric.description}
            />
          ))}
        </View>
      ) : (
        <Text style={styles.emptyMessage}>No measurements are available yet.</Text>
      )}

      {/* metrics that are hidden because there is no reported data */}
      {hiddenMetrics.length > 0 ? (
        <View style={styles.hiddenMetricsContainer}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: showHidden }}
            onPress={() => setShowHidden((current) => !current)}
            style={styles.hiddenMetricsToggle}
          >
            {showHidden ? (
              <ChevronUp size={16} color={colors.primary} strokeWidth={2} />
            ) : (
              <ChevronDown size={16} color={colors.primary} strokeWidth={2} />
            )}
            <Text style={styles.hiddenMetricsToggleText}>
              {showHidden ? "Hide" : "Show"} hidden metrics ({hiddenMetrics.length})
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

function WearableMetric({
  metric,
  label,
  unit,
  symbol,
  description,
  tipAlign = "left",
  tipPlacement = "below",
}: WearableMetricProps) {
  const [tipOpen, setTipOpen] = useState(false);

  return (
    <View style={[styles.wearableMetric, tipOpen && styles.wearableMetricTipOpen]}>
      <View style={styles.wearableIconRow}>
        <Text style={styles.wearableIcon}>{symbol}</Text>
        <Text style={styles.wearableMetricLabel}>{label}</Text>
        {description ? (
          <BiomarkerInfoTip
            title={metric?.label ?? label}
            description={description}
            size={14}
            align={tipAlign}
            placement={tipPlacement}
            onOpenChange={setTipOpen}
          />
        ) : null}
      </View>
      {metric ? (
        <>
          <View style={styles.wearableValueRow}>
            <Text style={styles.wearableValue}>{metric.value}</Text>
            <Text style={styles.wearableUnit}>{unit}</Text>
          </View>
          <Text style={styles.wearableChange}>
            {metric.change ? `${metric.change} ${metric.changeLabel}` : "Not enough data for a weekly comparison"}
          </Text>
        </>
      ) : (
        <Text style={styles.wearableUnavailable}>No wearable data yet</Text>
      )}
    </View>
  );
}

type TrendChartProps = {
  options: { definition: MetricDefinition; history: MetricHistoryPoint[] }[];
  selectedKey: string;
  onSelect: (key: string) => void;
  compact?: boolean;
};

/**
 * renders the trend chart for the selected biomarker, including a picker to select different biomarkers and a tooltip for active data points.
 * @param props  
 * @returns 
 */
function TrendChart({ options, selectedKey, onSelect, compact = false }: TrendChartProps) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [chartWidth, setChartWidth] = useState(0);
  const [activePointIndex, setActivePointIndex] = useState<number | null>(null);
  const selected    = options.find((option) => option.definition.key === selectedKey) ?? options[0];
  const selectedDescription = selected ? getBiomarkerDescription(selected.definition.key) : undefined;
  const history     = selected?.history ?? [];
  const values      = history.map((point) => point.value);
  const rawMin      = values.length ? Math.min(...values) : 0;
  const rawMax      = values.length ? Math.max(...values) : 0;
  const range       = rawMax - rawMin || Math.max(Math.abs(rawMax) * 0.08, 1);
  const axisMin     = rawMin - range * 0.12;
  const axisMax     = rawMax + range * 0.12;
  const chartHeight = 126;
  const plotWidth   = Math.max(chartWidth, 0);
  const points      = values.map((value, index) => ({
    x: values.length > 1
      ? 8 + (index / (values.length - 1)) * Math.max(plotWidth - 16, 0)
      : plotWidth / 2,
    y: chartHeight - 10 - ((value - axisMin) / (axisMax - axisMin || 1)) * (chartHeight - 20),
  }));
  const formatAxisValue = (value: number) =>
    Number.isInteger(value) ? String(value) : Number(value.toFixed(1)).toString();
  const activePoint    = activePointIndex === null ? null : history[activePointIndex];
  const activePosition = activePointIndex === null ? null : points[activePointIndex];

  return (
    <View style={[styles.trendSection, compact && styles.compactTrendSection]}>
      <Text style={styles.sectionTitle}>Trends</Text>
      <View style={styles.trendOuterContainer}>
        <View style={styles.trendInnerContainer}>
          <View style={styles.trendHeader}>
            <View style={styles.trendHeadingGroup}>
              <View style={styles.trendTitleRow}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Selected biomarker: ${selected?.definition.label ?? "Choose biomarker"}. Change selection.`}
                  onPress={() => setPickerOpen(true)}
                  style={styles.trendPicker}
                >
                  <Text style={styles.trendPickerText} numberOfLines={1}>
                    {selected ? `${selected.definition.label} Trend` : "Select biomarker"}
                  </Text>
                  <ChevronDown size={16} color={colors.gray3} strokeWidth={2} />
                </Pressable>
                {selected && selectedDescription ? (
                  <BiomarkerInfoTip
                    key={selected.definition.key}
                    title={selected.definition.label}
                    description={selectedDescription}
                    size={18}
                    align={compact ? "right" : "left"}
                    testID="trend-chart-info"
                  />
                ) : null}
              </View>
              <Text style={styles.trendSubtitle}>Historical measurements</Text>
            </View>
          </View>

          {selected && history.length > 0 ? (
            history.length > 1 ? (
              <>
                <View style={styles.chartContentRow}>
                  <View style={styles.chartAxisLabels}>
                    <Text style={styles.chartAxisLabel}>{formatAxisValue(rawMax)}</Text>
                    <Text style={styles.chartAxisLabel}>{formatAxisValue((rawMax + rawMin) / 2)}</Text>
                    <Text style={styles.chartAxisLabel}>{formatAxisValue(rawMin)}</Text>
                  </View>
                  <View style={styles.chartPlot} onLayout={(event) => setChartWidth(event.nativeEvent.layout.width)}>
                    {points.slice(0, -1).map((point, index) => {
                      const next   = points[index + 1];
                      const dx     = next.x - point.x;
                      const dy     = next.y - point.y;
                      const length = Math.sqrt(dx * dx + dy * dy);
                      return (
                        <View
                          key={`${selected.definition.key}-${index}`}
                          style={[
                            styles.chartSegment,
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
                    {points.map((point, index) => (
                      <Pressable
                        key               ={`${selected.definition.key}-point-${index}`}
                        accessibilityRole ="button"
                        accessibilityLabel={`${history[index].value} ${selected.definition.unit}, ${history[index].dateLabel}`}
                        onHoverIn         ={() => setActivePointIndex(index)}
                        onHoverOut        ={() => setActivePointIndex(null)}
                        onPress           ={() => setActivePointIndex((current) => current === index ? null : index)}
                        style             ={[
                          styles.chartPointHitArea,
                          { left: point.x - 11, top: point.y - 11 },
                        ]}
                      >
                        <View style={[ styles.chartPoint, activePointIndex === index && styles.chartPointActive, ]}/>
                      </Pressable>
                    ))}
                    {activePoint && activePosition ? (
                      <View
                        pointerEvents="none"
                        style={[
                          styles.chartTooltip,
                          {
                            left: Math.max(0, Math.min(activePosition.x - 55, Math.max(chartWidth - 112, 0))),
                            top: Math.max(activePosition.y - 52, 0),
                          },
                        ]}
                      >
                        <Text style={styles.chartTooltipValue}>
                          {formatAxisValue(activePoint.value)} {selected.definition.unit}
                        </Text>
                        <Text style={styles.chartTooltipDate}>{activePoint.dateLabel}</Text>
                      </View>
                    ) : null}
                  </View>
                </View>
                <View style={styles.chartDateRow}>
                  <Text style={styles.chartDate}>{history[0].dateLabel}</Text>
                  {history.length > 2 ? (
                    <Text style={styles.chartDate}>{history[Math.floor((history.length - 1) / 2)].dateLabel}</Text>
                  ) : null}
                  <Text style={styles.chartDate}>{history[history.length - 1].dateLabel}</Text>
                </View>
              </>
            ) : (
              <View style={styles.singleMeasurement}>
                <Text style={styles.singleMeasurementValue}>
                  {formatAxisValue(history[0].value)} {selected.definition.unit}
                </Text>
                <Text style={styles.singleMeasurementDate}>{history[0].dateLabel}</Text>
                <Text style={styles.emptyMessage}>Add another measurement to see a trend.</Text>
              </View>
            )
          ) : (
            <Text style={styles.emptyMessage}>No measurements are available for the selected biomarker.</Text>
          )}
        </View>
      </View>

      <Modal visible={pickerOpen} transparent animationType="fade" onRequestClose={() => setPickerOpen(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setPickerOpen(false)}>
          <Pressable style={styles.pickerModal} onPress={() => undefined}>
            <Text style={styles.pickerTitle}>Choose a biomarker</Text>
            <ScrollView style={styles.pickerOptions}>
              {options.map((option) => (
                <Pressable
                  key={option.definition.key}
                  onPress={() => {
                    onSelect(option.definition.key);
                    setActivePointIndex(null);
                    setPickerOpen(false);
                  }}
                  style={styles.pickerOption}
                >
                  <Text style={styles.pickerOptionText}>{option.definition.label}</Text>
                  {option.definition.key === selected?.definition.key ? <Text style={styles.pickerSelected}>Selected</Text> : null}
                </Pressable>
              ))}
            </ScrollView>
            <Pressable onPress={() => setPickerOpen(false)} style={styles.pickerClose}>
              <Text style={styles.pickerCloseText}>Close</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

/**
 * Renders the dashboard UI with twin image, wearable metrics,
 * cardiovascular biomarker metrics, and trend charts for selected biomarkers.
 * @returns 
 */
export default function Dashboard() {
  const { width }                               = useWindowDimensions();
  const insets                                  = useSafeAreaInsets();
  const isMobile                                = width < 768;
  const { getApiCredentials }                   = useAuth0();
  const [firstName, setFirstName]               = useState<string | null>(null);
  const [biologicalSex, setBiologicalSex]       = useState<string | null>(null);
  const [age, setAge]                           = useState<number | null>(null);
  const [biomarkers, setBiomarkers]             = useState<Biomarker[]>([]);
  const [isLoading, setIsLoading]               = useState(true);
  const [loadError, setLoadError]               = useState(false);
  const [selectedChartKey, setSelectedChartKey] = useState("APOB");

  useEffect(() => {
    let isCurrent = true;

    // load the authenticated user's data and biomarkers from the API
    async function loadDashboardData() {
      setIsLoading(true);
      setLoadError(false);
      setBiologicalSex(null);
      setAge(null);
      try {
        const credentials = await getApiCredentials(API_AUDIENCE);
        const [userResult, biomarkerResult, patientProfileResult] = await Promise.allSettled([
          getCurrentUser(credentials.accessToken),
          getBiomarkers (credentials.accessToken),
          getPatientProfile(credentials.accessToken),
        ]);

        if (!isCurrent) return;
        if (userResult.status === "fulfilled") {
          setFirstName(userResult.value.first_name?.trim() || null);
        } else {
          console.error("Failed to load authenticated MeSquared user:", userResult.reason);
        }

        if (biomarkerResult.status === "fulfilled") {
          setBiomarkers(biomarkerResult.value);
        } else {
          console.error("Failed to load authenticated patient biomarkers:", biomarkerResult.reason);
          setLoadError(true);
          setBiomarkers([]);
        }

        if (patientProfileResult.status === "fulfilled") {
          setBiologicalSex(patientProfileResult.value.biological_sex);
          setAge(getAge(patientProfileResult.value.date_of_birth));
        } else {
          console.error("Failed to load authenticated patient profile:", patientProfileResult.reason);
        }
      } catch (error) {
        console.error("Failed to authenticate dashboard requests:", error);
        if (isCurrent) {
          setLoadError(true);
          setBiomarkers([]);
        }
      } finally {
        if (isCurrent) setIsLoading(false);
      }
    }

    void loadDashboardData();
    return () => { isCurrent = false; };
  }, [getApiCredentials]);

  // daily metrics for resting heart rate and heart rate variability, if available
  const dailyMetrics = useMemo(() => {
    const rhr = buildWeeklyWearableMetric(biomarkers, {
      key: "RHR", label: "Resting Heart Rate", unit: "bpm",
      aliases: ["RHR", "RESTING HEART RATE"], direction: "neutral",
    });
    const hrv = buildWeeklyWearableMetric(biomarkers, {
      key: "HRV", label: "Heart Rate Variability", unit: "ms",
      aliases: ["HRV", "HRV-RM", "HRV RM", "HEART RATE VARIABILITY"], direction: "neutral",
    });
    return {
      rhr,
      hrv,
      hidden: [
        ...(rhr ? [] : ["Resting Heart Rate"]),
        ...(hrv ? [] : ["Heart Rate Variability"]),
      ],
    };
  }, [biomarkers]);

  // cardiovascular biomarker metrics for display in the dashboard, including any hidden metrics that have no data
  const cardiovascularMetrics = useMemo(() => {
    const regularMetrics = cardiovascularDefinitions
      .map((definition) => buildMetric(biomarkers, definition, biologicalSex, age))
      .filter((item): item is MetricView => item !== null);
    const bloodPressure = buildBloodPressureMetric(biomarkers);
    const metrics       = bloodPressure ? [...regularMetrics, bloodPressure] : regularMetrics;
    const hidden        = cardiovascularDefinitions
      .filter((definition) => !buildMetric(biomarkers, definition, biologicalSex, age))
      .map((definition)    => definition.label);
    if (!bloodPressure) hidden.push("Blood Pressure (systolic / diastolic)");

    const order = ["APOB", "LPA", "NONHDL", "HDLC", "TG", "BLOOD_PRESSURE", "HSCRP", "VO2"];  // render metric cards in a consistent order
    metrics.sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));
    return { metrics, hidden };
  }, [biomarkers, biologicalSex, age]);

  // options for trend chart, including the metric definition and historical data for each biomarker that has data
  const chartOptions = useMemo(
    () => chartDefinitions
      .map((definition) => ({
        definition,
        history: getMetricHistory(biomarkers, [definition.key, ...definition.aliases]),
      }))
      .filter((option) => option.history.length > 0),
    [biomarkers],
  );

  const effectiveSelectedChartKey = chartOptions.some(
    (option) => option.definition.key === selectedChartKey,
  )
    ? selectedChartKey
    : chartOptions[0]?.definition.key ?? selectedChartKey;

  return (
    <View style={[styles.container, isMobile && styles.mobileContainer]}>
      {!isMobile && <Navbar />}
      <View
        style={[
          styles.nonNavContent,
          isMobile && { paddingBottom: 76 + insets.bottom },
        ]}
      >
        {/* HEADER */}
        <Header />

        {/* MAIN CONTENT */}
        <View style={[styles.mainContent, isMobile && styles.mobileMainContent]}>
          
          {/* TWIN COLUMN */}
          <View style={[styles.twinColumn, isMobile && styles.mobileTwinColumn]}>
            <Text style={[styles.twinHeading, isMobile && styles.mobileTwinHeading]}>
              {firstName ? `${firstName}'s Twin` : "Your Twin"}
            </Text>
            <Image
              source={require("@/../assets/images/female_medium.png")}
              style={[styles.twinImage, isMobile && styles.mobileTwinImage]}
              resizeMode="contain"
            />
            {/* Daily Metrics */}
            <View style={[styles.wearableSection, isMobile && styles.mobileWearableSection]}>
              <Text style={styles.wearableSectionTitle}>Wearables</Text>
              <View style={styles.wearableMetricsRow}>
                <WearableMetric
                  metric      ={isLoading || loadError ? null : dailyMetrics.rhr}
                  label       ="Resting HR"
                  unit        ="bpm"
                  symbol      ="♥"
                  description ={dailyMetrics.rhr?.description ?? getBiomarkerDescription("RHR")}
                  tipAlign    ={isMobile ? "right" : "left"}
                  tipPlacement={isMobile ? "below" : "above"}
                />
                <View style={styles.wearableVerticalDivider} />
                <WearableMetric
                  metric      ={isLoading || loadError ? null : dailyMetrics.hrv}
                  label       ="HRV"
                  unit        ="ms"
                  symbol      ="⌁"
                  description ={dailyMetrics.hrv?.description ?? getBiomarkerDescription("HRV")}
                  tipAlign    ={isMobile ? "right" : "left"}
                  tipPlacement={isMobile ? "below" : "above"}
                />
              </View>
            </View>
          </View>

          {/* DASHBOARD SCROLL CONTENT */}
          <ScrollView
            style={styles.dashboardScroll}
            contentContainerStyle={[
              styles.dashboardScrollContent,
              isMobile && styles.mobileDashboardScrollContent,
            ]}
            showsVerticalScrollIndicator
          >
            {isLoading ? (
              <View style={styles.loadingState}>
                <ActivityIndicator color={colors.primary} />
                <Text style={styles.emptyMessage}>Loading your health measurements...</Text>
              </View>
            ) : loadError ? (
              <Text style={styles.errorMessage}>We couldn&apos;t load your health measurements. Please try again later.</Text>
            ) : (
              <>
                {/* cardiovascular biomarkers */}
                <MetricGroup
                  title        ="Cardiovascular Biomarkers"
                  metrics      ={cardiovascularMetrics.metrics}
                  hiddenMetrics={cardiovascularMetrics.hidden}
                  compact      ={isMobile}
                />
                {/* trend chart */}
                <TrendChart
                  options    ={chartOptions}
                  selectedKey={effectiveSelectedChartKey}
                  onSelect   ={setSelectedChartKey}
                  compact    ={isMobile}
                />
                
              </>
            )}
          </ScrollView>
        </View>
        <Footer />
      </View>
      {isMobile && <Navbar />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, flexDirection: "row", backgroundColor: colors.background },
  mobileContainer: { flexDirection: "column" },
  nonNavContent: { flex: 1, minWidth: 0 },
  mainContent: { flex: 1, minHeight: 0, flexDirection: "row", backgroundColor: colors.background },
  mobileMainContent: { flexDirection: "column" },
  twinColumn: {
    width: "26%", minWidth: 230, maxWidth: 360, minHeight: 0,
    borderRightWidth: 1, borderRightColor: "#F0F0F0", padding: 18, alignItems: "stretch",
  },
  mobileTwinColumn: {
    width: "100%", minWidth: 0, maxWidth: "100%", minHeight: 0,
    flexDirection: "row", flexWrap: "wrap", alignItems: "center",
    borderRightWidth: 0, borderBottomWidth: 1, borderBottomColor: "#F0F0F0",
    padding: 14, gap: 8,
  },
  twinHeading: { fontFamily: fonts.bold, fontSize: 18, color: colors.black1, marginBottom: 4 },
  mobileTwinHeading: { width: "100%" },
  twinImage: { flex: 1, width: "100%", minHeight: 150, maxHeight: 430, marginVertical: 8 },
  mobileTwinImage: { flexGrow: 0, flexShrink: 0, width: "34%", height: 132, minHeight: 0, maxHeight: 132, marginVertical: 0 },
  wearableSection: { marginTop: 12, paddingHorizontal: 2, gap: 10 },
  mobileWearableSection: { flex: 1, minWidth: 0, marginTop: 0, paddingHorizontal: 4, gap: 8 },
  wearableSectionTitle: { fontFamily: fonts.bold, fontSize: 12, color: colors.gray3 },
  wearableMetricsRow: { flexDirection: "row", alignItems: "stretch", gap: 10 },
  wearableMetric: { position: "relative", zIndex: 1, flex: 1, minWidth: 0, gap: 4 },
  wearableMetricTipOpen: { zIndex: 100, elevation: 10 },
  wearableIconRow: { position: "relative", zIndex: 20, flexDirection: "row", alignItems: "center", gap: 5 },
  wearableIcon: { fontSize: 15, color: colors.error },
  wearableMetricLabel: { fontFamily: fonts.regular, fontSize: 12, color: colors.gray3 },
  wearableValueRow: { flexDirection: "row", alignItems: "baseline", gap: 4 },
  wearableValue: { fontFamily: fonts.bold, fontSize: 22, color: colors.black1 },
  wearableUnit: { fontFamily: fonts.regular, fontSize: 10, color: colors.gray3 },
  wearableChange: { fontFamily: fonts.regular, fontSize: 9, lineHeight: 13, color: colors.secondary },
  wearableUnavailable: { fontFamily: fonts.regular, fontSize: 10, color: colors.gray3 },
  wearableVerticalDivider: { width: StyleSheet.hairlineWidth, backgroundColor: colors.gray5, marginHorizontal: 1 },
  dashboardScroll: { flex: 1, minWidth: 0 },
  dashboardScrollContent: { paddingHorizontal: 32, paddingTop: 24, paddingBottom: 32, gap: 28 },
  mobileDashboardScrollContent: { paddingHorizontal: 16, paddingTop: 18, paddingBottom: 112, gap: 24 },
  dashboardSection: { width: "100%", gap: 12 },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 16, fontWeight: "700", color: colors.black1 },
  metricsGrid: { flexDirection: "row", flexWrap: "wrap", alignContent: "flex-start", justifyContent: "flex-start", gap: 12 },
  hiddenMetricsContainer: { marginTop: 2 },
  hiddenMetricsToggle: { alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 4, paddingVertical: 6 },
  hiddenMetricsToggleText: { color: colors.primary, fontFamily: fonts.regular, fontSize: 13 },
  hiddenMetricsList: { marginTop: 6, padding: 12, borderRadius: 12, backgroundColor: "#F7F8FA", gap: 10 },
  hiddenMetricRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12 },
  hiddenMetricName: { fontFamily: fonts.regular, fontSize: 12, color: colors.black1 },
  hiddenMetricStatus: { fontFamily: fonts.regular, fontSize: 11, color: colors.gray3 },
  trendSection: { width: "100%", gap: 12, paddingRight: 40 },
  compactTrendSection: { paddingRight: 0 },
  trendOuterContainer: { width: "100%", padding: 0, borderWidth: 0, backgroundColor: "transparent" },
  trendInnerContainer: { width: "100%", minHeight: 214, paddingHorizontal: 18, paddingVertical: 16, borderRadius: 17, borderWidth: 1, borderColor: "#E7E7E7", backgroundColor: colors.background, gap: 12 },
  trendHeader: { position: "relative", zIndex: 20, flexDirection: "row", alignItems: "flex-start", justifyContent: "flex-start" },
  trendHeadingGroup: { position: "relative", zIndex: 20, alignItems: "flex-start", gap: 3, maxWidth: "100%" },
  trendTitleRow: { position: "relative", zIndex: 20, flexDirection: "row", alignItems: "center", gap: 8, maxWidth: "100%" },
  trendSubtitle: { fontFamily: fonts.regular, fontSize: 11, color: colors.gray3 },
  trendPicker: { flexShrink: 1, maxWidth: 320, flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 1 },
  trendPickerText: { flexShrink: 1, fontFamily: fonts.bold, fontSize: 15, color: colors.black1 },
  chartContentRow: { flexDirection: "row", alignItems: "stretch", gap: 10 },
  chartAxisLabels: { width: 34, height: 126, justifyContent: "space-between", alignItems: "flex-end", paddingVertical: 2 },
  chartAxisLabel: { fontFamily: fonts.regular, fontSize: 10, color: colors.gray3 },
  chartPlot: { flex: 1, height: 126, position: "relative", overflow: "visible" },
  chartSegment: { position: "absolute", height: 2, borderRadius: 2, backgroundColor: "#559878" },
  chartPointHitArea: { position: "absolute", width: 22, height: 22, alignItems: "center", justifyContent: "center", zIndex: 2 },
  chartPoint: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#559878", borderWidth: 1, borderColor: colors.background },
  chartPointActive: { width: 12, height: 12, borderRadius: 6, backgroundColor: "#559878", borderWidth: 2, borderColor: colors.background },
  chartTooltip: { position: "absolute", width: 112, paddingHorizontal: 9, paddingVertical: 7, borderRadius: 7, backgroundColor: "#303030", zIndex: 5, alignItems: "center" },
  chartTooltipValue: { fontFamily: fonts.bold, fontSize: 11, color: "#FFFFFF" },
  chartTooltipDate: { marginTop: 2, fontFamily: fonts.regular, fontSize: 10, color: "#FFFFFF" },
  chartDateRow: { flexDirection: "row", justifyContent: "space-between", paddingLeft: 44 },
  chartDate: { fontFamily: fonts.regular, fontSize: 10, color: colors.gray3 },
  singleMeasurement: { minHeight: 110, justifyContent: "center", gap: 5 },
  singleMeasurementValue: { fontFamily: fonts.bold, fontSize: 23, color: colors.black1 },
  singleMeasurementDate: { fontFamily: fonts.regular, fontSize: 11, color: colors.gray3 },
  modalBackdrop: { flex: 1, justifyContent: "center", alignItems: "center", padding: 24, backgroundColor: "rgba(0,0,0,0.35)" },
  pickerModal: { width: "100%", maxWidth: 420, maxHeight: "75%", padding: 18, borderRadius: 14, backgroundColor: colors.background },
  pickerTitle: { marginBottom: 12, fontFamily: fonts.bold, fontSize: 16, color: colors.black1 },
  pickerOptions: { flexGrow: 0 },
  pickerOption: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 13, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.gray5 },
  pickerOptionText: { fontFamily: fonts.regular, fontSize: 13, color: colors.black1 },
  pickerSelected: { fontFamily: fonts.regular, fontSize: 11, color: colors.primary },
  pickerClose: { alignSelf: "flex-end", paddingTop: 14, paddingHorizontal: 8 },
  pickerCloseText: { fontFamily: fonts.bold, fontSize: 13, color: colors.primary },
  emptyMessage: { fontFamily: fonts.regular, fontSize: 13, color: colors.gray3 },
  errorMessage: { fontFamily: fonts.regular, fontSize: 13, color: colors.warning },
  loadingState: { minHeight: 180, alignItems: "center", justifyContent: "center", gap: 12 },
});
