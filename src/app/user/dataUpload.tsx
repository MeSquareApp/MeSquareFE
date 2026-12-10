// The following file was generated with the assistance of Claude (version Fable 5, Anthropic, 2026).
// Health data upload screen: lab document uploads plus manual wearable and lifestyle logging.

import Footer from "@/components/Footer";
import Header from "@/components/Header";
import Navbar from "@/components/Navbar";
import { colors } from "@/theme/color";
import { fonts, fontsize } from "@/theme/typography";
import Slider from "@react-native-community/slider";
import * as DocumentPicker from "expo-document-picker";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Droplets,
  Dumbbell,
  FileText,
  FileUp,
  Footprints,
  HeartPulse,
  Moon,
  Scale,
  Sparkles,
  Watch,
  X,
} from "lucide-react-native";
import { useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";

import {
  API_AUDIENCE,
  extractBiomarkersFromLabResults,
  extractVitalsFromVisitSummary,
} from "@/services/api";
import { useAuth0 } from "react-native-auth0";

type FeedbackBanner =
  | { kind: "none" }
  | { kind: "info"; message: string }
  | { kind: "error"; message: string }
  | { kind: "success"; message: string };

const ALLOWED_EXTENSIONS = new Set(["pdf", "jpg", "jpeg", "png"]);

function isSupportedAsset(asset: DocumentPicker.DocumentPickerAsset): boolean {
  const ext = asset.name.split(".").pop()?.toLowerCase() ?? "";
  return ALLOWED_EXTENSIONS.has(ext);
}

function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function buildUploadForm(asset: DocumentPicker.DocumentPickerAsset): FormData {
  const form = new FormData();
  if (Platform.OS === "web" && asset.file) {
    // Web: expo-document-picker provides a real browser File.
    form.append("file", asset.file);
  } else {
    // Native: fetch accepts a { uri, name, type } descriptor.
    form.append("file", {
      uri: asset.uri,
      name: asset.name,
      type: asset.mimeType ?? "application/octet-stream",
    } as unknown as Blob);
  }
  return form;
}

export default function FileUpload() {
  const [files, setFiles] = useState<DocumentPicker.DocumentPickerAsset[]>([]);
  const [weight, setWeight] = useState("");
  const [sleepHours, setSleepHours] = useState(7.5);
  const [exerciseHours, setExerciseHours] = useState(0.5);
  const [steps, setSteps] = useState(4500);
  const [waterIntake, setWaterIntake] = useState(1.5);
  const [currentDate, setCurrentDate] = useState(() => new Date());

  const [wearableNotice, setWearableNotice] = useState<FeedbackBanner>({
    kind: "none",
  });
  const [uploadFeedback, setUploadFeedback] = useState<FeedbackBanner>({
    kind: "none",
  });
  const [weightFeedback, setWeightFeedback] = useState<FeedbackBanner>({
    kind: "none",
  });
  const [activityFeedback, setActivityFeedback] = useState<FeedbackBanner>({
    kind: "none",
  });

  const { getApiCredentials } = useAuth0();
  const [uploading, setUploading] = useState(false);
  const [docType, setDocType] = useState<"lab" | "visit">("lab");

  const { width } = useWindowDimensions();
  const isMobile = width < 768;

  const changeDate = (days: number) => {
    const next = new Date(currentDate);
    next.setDate(next.getDate() + days);
    setCurrentDate(next);
  };

  const isToday = currentDate.toDateString() === new Date().toDateString();

  const formattedDate = currentDate.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const pickFile = async () => {
    setUploadFeedback({ kind: "none" });
    try {
      const result = await DocumentPicker.getDocumentAsync({
        multiple: true,
        type: ["application/pdf", "image/jpeg", "image/png"],
      });
      if (result.canceled) return;

      const valid: DocumentPicker.DocumentPickerAsset[] = [];
      const rejected: string[] = [];

      for (const asset of result.assets) {
        if (isSupportedAsset(asset)) {
          valid.push(asset);
        } else {
          rejected.push(asset.name);
        }
      }

      if (valid.length > 0) {
        setFiles((prev) => {
          const existing = new Set(prev.map((f) => f.uri));
          const unique = valid.filter((f) => !existing.has(f.uri));
          return [...prev, ...unique];
        });
      }

      if (rejected.length > 0) {
        setUploadFeedback({
          kind: "error",
          message: `Unsupported file format: ${rejected.join(", ")}. Please choose PDF, JPG, or PNG files.`,
        });
      } else if (valid.length > 0) {
        setUploadFeedback({
          kind: "success",
          message: `${valid.length} ${valid.length === 1 ? "file" : "files"} staged for your Digital Twin.`,
        });
      }
    } catch (err) {
      setUploadFeedback({
        kind: "error",
        message:
          err instanceof Error
            ? `Could not open file picker: ${err.message}`
            : "Could not open file picker. Please try again.",
      });
    }
  };

  const removeFile = (uri: string) => {
    setFiles((prev) => prev.filter((f) => f.uri !== uri));
  };

  const uploadFiles = async () => {
    if (files.length === 0 || uploading) return;
    setUploading(true);
    setUploadFeedback({
      kind: "info",
      message: `Analyzing ${files.length} file${files.length === 1 ? "" : "s"}…`,
    });

    try {
      const { accessToken } = await getApiCredentials(API_AUDIENCE);
      let succeeded = 0;
      const failures: string[] = [];

      for (const asset of files) {
        try {
          const form = buildUploadForm(asset);
          if (docType === "lab") {
            await extractBiomarkersFromLabResults(accessToken, form);
          } else {
            await extractVitalsFromVisitSummary(accessToken, form);
          }
          succeeded += 1;
        } catch (err) {
          failures.push(
            `${asset.name} (${err instanceof Error ? err.message : "failed"})`,
          );
        }
      }

      if (failures.length === 0) {
        setFiles([]);
        setUploadFeedback({
          kind: "success",
          message: `${succeeded} file${succeeded === 1 ? "" : "s"} analyzed. Your Digital Twin is updating.`,
        });
      } else {
        const failed = new Set(failures.map((f) => f.split(" (")[0]));
        setFiles((prev) => prev.filter((f) => failed.has(f.name)));
        setUploadFeedback({
          kind: "error",
          message:
            (succeeded > 0 ? `${succeeded} analyzed. ` : "") +
            `Couldn't process: ${failures.join(", ")}`,
        });
      }
    } catch (err) {
      setUploadFeedback({
        kind: "error",
        message:
          err instanceof Error
            ? `Upload failed: ${err.message}`
            : "Upload failed.",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleSaveWeight = () => {
    const parsed = Number(weight.trim());
    if (!weight.trim() || Number.isNaN(parsed)) {
      setWeightFeedback({
        kind: "error",
        message: "Please enter a valid number for your weight in lbs.",
      });
      return;
    }
    if (parsed < 40 || parsed > 800) {
      setWeightFeedback({
        kind: "error",
        message: "Weight must be between 40 and 800 lbs.",
      });
      return;
    }
    setWeightFeedback({
      kind: "info",
      message: `Weight (${parsed} lbs) noted. Cloud weigh-in sync is coming soon.`,
    });
  };

  const completedPillars =
    (steps > 0 || exerciseHours > 0 ? 1 : 0) +
    (files.length > 0 ? 1 : 0) +
    (weight.trim().length > 0 ? 1 : 0);
  const progressPct = Math.round((completedPillars / 3) * 100);

  return (
    <View style={styles.root}>
      <Navbar />

      <View style={styles.mainColumn}>
        <Header />

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.container,
            isMobile && styles.containerMobile,
          ]}
          showsVerticalScrollIndicator={true}
        >
          {/* Motivating Hero Banner */}
          <View style={[styles.heroCard, isMobile && styles.heroCardMobile]}>
            <View style={styles.heroTopRow}>
              <View style={styles.heroBadge}>
                <Sparkles size={13} color={colors.secondaryLight} />
                <Text style={styles.heroBadgeText}>Digital Twin Boost</Text>
              </View>
              <View style={styles.datePill}>
                <Pressable
                  onPress={() => changeDate(-1)}
                  style={styles.dateArrowBtn}
                  accessibilityLabel="Previous day"
                >
                  <ChevronLeft size={16} color={colors.white} />
                </Pressable>
                <Calendar size={14} color={colors.secondaryLight} />
                <Text style={styles.datePillText}>{formattedDate}</Text>
                <Pressable
                  onPress={() => changeDate(1)}
                  style={styles.dateArrowBtn}
                  accessibilityLabel="Next day"
                >
                  <ChevronRight size={16} color={colors.white} />
                </Pressable>
                {!isToday && (
                  <Pressable
                    onPress={() => setCurrentDate(new Date())}
                    style={styles.todayChip}
                  >
                    <Text style={styles.todayChipText}>Today</Text>
                  </Pressable>
                )}
              </View>
            </View>

            <View style={styles.heroContentRow}>
              <View style={styles.heroIconCircle}>
                <HeartPulse size={28} color={colors.white} />
              </View>
              <View style={styles.heroTextCol}>
                <Text style={styles.heroTitle}>Feed Your Digital Twin</Text>
                <Text style={styles.heroSubtitle}>
                  Every lab report and daily check-in sharpens Twinny AI and
                  your cardiovascular risk forecast.
                </Text>
              </View>
            </View>

            <View style={styles.progressSection}>
              <View style={styles.progressLabelRow}>
                <Text style={styles.progressLabel}>
                  Today&apos;s Check-In Progress
                </Text>
                <Text style={styles.progressPct}>
                  {completedPillars}/3 complete
                </Text>
              </View>
              <View style={styles.progressTrack}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${Math.max(10, progressPct)}%` },
                  ]}
                />
              </View>
            </View>
          </View>

          {/* 1. Upload Medical Data (Primary Motivator) */}
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <View style={styles.cardTitleGroup}>
                <View style={[styles.cardIconBox, styles.tealIconBox]}>
                  <FileUp size={20} color={colors.secondaryDark} />
                </View>
                <View style={styles.cardTextWrap}>
                  <Text style={styles.cardTitle}>
                    Upload Labs & Visit Summaries
                  </Text>
                  <Text style={styles.cardSubtitle}>
                    Drop your latest lab results so Twinny can get to know more
                    about your health.
                  </Text>
                </View>
              </View>
              <View style={styles.impactPill}>
                <Text style={styles.impactPillText}>High Impact</Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={pickFile}
              activeOpacity={0.8}
              style={styles.dropzone}
              accessibilityLabel="Browse medical files to upload"
            >
              <View style={styles.dropzoneIconCircle}>
                <FileUp size={24} color={colors.secondaryDark} />
              </View>
              <Text style={styles.dropzoneTitle}>
                Tap to choose PDF, JPG, or PNG files
              </Text>
              <Text style={styles.dropzoneHint}>
                Unlocks personalized insights for your Digital Twin
              </Text>
            </TouchableOpacity>

            {uploadFeedback.kind !== "none" && (
              <InlineBanner banner={uploadFeedback} />
            )}

            {files.length > 0 && (
              <View style={styles.filesList}>
                {files.map((f) => (
                  <View key={f.uri} style={styles.fileChip}>
                    <FileText size={16} color={colors.primary} />
                    <View style={styles.fileInfo}>
                      <Text style={styles.fileName} numberOfLines={1}>
                        {f.name}
                      </Text>
                      {f.size ? (
                        <Text style={styles.fileSize}>
                          {formatFileSize(f.size)}
                        </Text>
                      ) : null}
                    </View>
                    <TouchableOpacity
                      onPress={() => removeFile(f.uri)}
                      style={styles.fileRemoveBtn}
                      accessibilityLabel={`Remove ${f.name}`}
                    >
                      <X size={15} color={colors.textMuted} />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}
            {files.length > 0 && (
              <View style={styles.uploadActions}>
                <View style={styles.docTypeToggle}>
                  <TouchableOpacity
                    style={[
                      styles.docTypeOption,
                      docType === "lab" && styles.docTypeOptionActive,
                    ]}
                    onPress={() => setDocType("lab")}
                  >
                    <Text
                      style={[
                        styles.docTypeText,
                        docType === "lab" && styles.docTypeTextActive,
                      ]}
                    >
                      Lab Results
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.docTypeOption,
                      docType === "visit" && styles.docTypeOptionActive,
                    ]}
                    onPress={() => setDocType("visit")}
                  >
                    <Text
                      style={[
                        styles.docTypeText,
                        docType === "visit" && styles.docTypeTextActive,
                      ]}
                    >
                      Visit Summary
                    </Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  style={[
                    styles.secondaryButton,
                    uploading && styles.buttonDisabled,
                  ]}
                  onPress={uploadFiles}
                  disabled={uploading}
                >
                  <Text style={styles.secondaryButtonText}>
                    {uploading
                      ? "Analyzing…"
                      : `Analyze ${files.length} file${files.length === 1 ? "" : "s"}`}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* 2. Daily Activity Manual Logging */}
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <View style={styles.cardTitleGroup}>
                <View style={[styles.cardIconBox, styles.blueIconBox]}>
                  <Footprints size={20} color={colors.primary} />
                </View>
                <View style={styles.cardTextWrap}>
                  <Text style={styles.cardTitle}>Daily Activity Check-In</Text>
                  <Text style={styles.cardSubtitle}>
                    Quickly log sleep, movement, steps, and hydration for{" "}
                    {isToday ? "today" : formattedDate}.
                  </Text>
                </View>
              </View>
            </View>

            <View
              style={[styles.activityGrid, isMobile && styles.columnLayout]}
            >
              <View style={styles.sliderCard}>
                <View style={styles.sliderHeader}>
                  <Moon size={16} color={colors.primary} />
                  <Text style={styles.sliderTitle}>Sleep</Text>
                  <Text style={styles.sliderValue}>{sleepHours} h</Text>
                </View>
                <Slider
                  style={styles.slider}
                  minimumValue={0}
                  maximumValue={12}
                  step={0.5}
                  value={sleepHours}
                  onValueChange={setSleepHours}
                  minimumTrackTintColor={colors.primary}
                  maximumTrackTintColor={colors.border}
                  thumbTintColor={colors.primary}
                />
                <View style={styles.rangeLabels}>
                  <Text style={styles.rangeLabel}>0 h</Text>
                  <Text style={styles.rangeLabel}>12 h</Text>
                </View>
              </View>

              <View style={styles.sliderCard}>
                <View style={styles.sliderHeader}>
                  <Dumbbell size={16} color={colors.secondaryDark} />
                  <Text style={styles.sliderTitle}>Exercise</Text>
                  <Text style={styles.sliderValue}>{exerciseHours} h</Text>
                </View>
                <Slider
                  style={styles.slider}
                  minimumValue={0}
                  maximumValue={6}
                  step={0.25}
                  value={exerciseHours}
                  onValueChange={setExerciseHours}
                  minimumTrackTintColor={colors.secondary}
                  maximumTrackTintColor={colors.border}
                  thumbTintColor={colors.secondary}
                />
                <View style={styles.rangeLabels}>
                  <Text style={styles.rangeLabel}>0 h</Text>
                  <Text style={styles.rangeLabel}>6 h</Text>
                </View>
              </View>

              <View style={styles.sliderCard}>
                <View style={styles.sliderHeader}>
                  <Footprints size={16} color={colors.heart} />
                  <Text style={styles.sliderTitle}>Steps</Text>
                  <Text style={styles.sliderValue}>
                    {steps.toLocaleString()}
                  </Text>
                </View>
                <Slider
                  style={styles.slider}
                  minimumValue={0}
                  maximumValue={20000}
                  step={250}
                  value={steps}
                  onValueChange={setSteps}
                  minimumTrackTintColor={colors.heart}
                  maximumTrackTintColor={colors.border}
                  thumbTintColor={colors.heart}
                />
                <View style={styles.rangeLabels}>
                  <Text style={styles.rangeLabel}>0</Text>
                  <Text style={styles.rangeLabel}>20k</Text>
                </View>
              </View>

              <View style={styles.sliderCard}>
                <View style={styles.sliderHeader}>
                  <Droplets size={16} color={colors.info} />
                  <Text style={styles.sliderTitle}>Water</Text>
                  <Text style={styles.sliderValue}>{waterIntake} L</Text>
                </View>
                <Slider
                  style={styles.slider}
                  minimumValue={0}
                  maximumValue={4}
                  step={0.25}
                  value={waterIntake}
                  onValueChange={setWaterIntake}
                  minimumTrackTintColor={colors.info}
                  maximumTrackTintColor={colors.border}
                  thumbTintColor={colors.info}
                />
                <View style={styles.rangeLabels}>
                  <Text style={styles.rangeLabel}>0</Text>
                  <Text style={styles.rangeLabel}>4 L</Text>
                </View>
              </View>
            </View>

            <View style={styles.cardFooterRow}>
              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={() =>
                  setActivityFeedback({
                    kind: "info",
                    message:
                      "Coming soon: daily activity persistence is being wired to your timeline.",
                  })
                }
              >
                <Text style={styles.secondaryButtonText}>Save Daily Log</Text>
              </TouchableOpacity>
            </View>

            {activityFeedback.kind !== "none" && (
              <InlineBanner banner={activityFeedback} />
            )}
          </View>

          {/* 3. Wearable Sync + Weekly Weigh-In */}
          <View style={[styles.twoColRow, isMobile && styles.columnLayout]}>
            <View style={[styles.card, styles.halfCard]}>
              <View style={styles.cardHeaderRow}>
                <View style={styles.cardTitleGroup}>
                  <View style={[styles.cardIconBox, styles.tealIconBox]}>
                    <Watch size={20} color={colors.secondaryDark} />
                  </View>
                  <View style={styles.cardTextWrap}>
                    <Text style={styles.cardTitle}>Wearable Sync</Text>
                    <Text style={styles.cardSubtitle}>
                      Auto-sync RHR, HRV, and VO₂ Max.
                    </Text>
                  </View>
                </View>
                <View style={styles.comingSoonBadge}>
                  <Clock size={11} color={colors.yellowFg} />
                  <Text style={styles.comingSoonText}>Coming Soon</Text>
                </View>
              </View>

              <View style={styles.wearableStats}>
                <View style={styles.statTile}>
                  <Text style={styles.statLabel}>RHR</Text>
                  <Text style={styles.statValue}>— bpm</Text>
                </View>
                <View style={styles.statTile}>
                  <Text style={styles.statLabel}>HRV</Text>
                  <Text style={styles.statValue}>— ms</Text>
                </View>
                <View style={styles.statTile}>
                  <Text style={styles.statLabel}>VO₂ Max</Text>
                  <Text style={styles.statValue}>— ml/kg</Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.primaryButton}
                onPress={() =>
                  setWearableNotice({
                    kind: "info",
                    message:
                      "Coming soon: Apple Health, Garmin, and Oura sync will be available in an upcoming update.",
                  })
                }
                accessibilityLabel="Connect Wearable"
              >
                <Text style={styles.buttonText}>Connect Wearable</Text>
              </TouchableOpacity>

              {wearableNotice.kind !== "none" && (
                <InlineBanner banner={wearableNotice} />
              )}
            </View>

            <View style={[styles.card, styles.halfCard]}>
              <View style={styles.cardHeaderRow}>
                <View style={styles.cardTitleGroup}>
                  <View style={[styles.cardIconBox, styles.blueIconBox]}>
                    <Scale size={20} color={colors.primary} />
                  </View>
                  <View style={styles.cardTextWrap}>
                    <Text style={styles.cardTitle}>Weekly Weigh-In</Text>
                    <Text style={styles.cardSubtitle}>
                      Log your weight once a week or after a visit.
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.weighInRow}>
                <TextInput
                  style={styles.input}
                  placeholder="Enter weight (lbs)"
                  placeholderTextColor={colors.gray4}
                  keyboardType="numeric"
                  value={weight}
                  onChangeText={(val) => {
                    setWeight(val);
                    if (weightFeedback.kind !== "none") {
                      setWeightFeedback({ kind: "none" });
                    }
                  }}
                />
                <TouchableOpacity
                  style={styles.outlineButton}
                  onPress={handleSaveWeight}
                  accessibilityLabel="Save Weight"
                >
                  <Text style={styles.outlineButtonText}>Save Weight</Text>
                </TouchableOpacity>
              </View>

              {weightFeedback.kind !== "none" && (
                <InlineBanner banner={weightFeedback} />
              )}
            </View>
          </View>
        </ScrollView>
        <Footer />
      </View>
    </View>
  );
}

function InlineBanner({
  banner,
}: {
  banner: Exclude<FeedbackBanner, { kind: "none" }>;
}) {
  const isError = banner.kind === "error";
  const isSuccess = banner.kind === "success";

  const bgColor = isError
    ? "#FEECEC"
    : isSuccess
      ? colors.successSoft
      : colors.panel;
  const borderColor = isError
    ? colors.error
    : isSuccess
      ? colors.success
      : colors.primaryBorder;
  const textColor = isError
    ? "#8A1C1C"
    : isSuccess
      ? colors.green
      : colors.primaryDark;

  const Icon = isError ? AlertCircle : isSuccess ? CheckCircle2 : Clock;

  return (
    <View style={[styles.banner, { backgroundColor: bgColor, borderColor }]}>
      <Icon size={15} color={textColor} />
      <Text style={[styles.bannerText, { color: textColor }]}>
        {banner.message}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    flexDirection: "row",
    backgroundColor: colors.bg,
  },
  mainColumn: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  container: {
    padding: 24,
    paddingBottom: 80,
    maxWidth: 1120,
    width: "100%",
    alignSelf: "center",
    gap: 18,
  },
  containerMobile: {
    padding: 14,
    paddingBottom: 90,
  },
  columnLayout: {
    flexDirection: "column",
    alignItems: "stretch",
  },
  heroCard: {
    backgroundColor: colors.navy,
    borderRadius: 20,
    padding: 22,
    gap: 16,
  },
  heroCardMobile: {
    padding: 16,
  },
  heroTopRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  heroBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255,255,255,0.12)",
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 999,
  },
  heroBadgeText: {
    color: colors.secondaryLight,
    fontFamily: fonts.bold,
    fontSize: fontsize.xs,
  },
  datePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255,255,255,0.1)",
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 999,
  },
  dateArrowBtn: {
    padding: 2,
  },
  datePillText: {
    color: colors.white,
    fontFamily: fonts.bold,
    fontSize: fontsize.xs,
  },
  todayChip: {
    backgroundColor: colors.secondary,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginLeft: 4,
  },
  todayChipText: {
    color: colors.white,
    fontFamily: fonts.bold,
    fontSize: 11,
  },
  heroContentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  heroIconCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: colors.secondary,
    justifyContent: "center",
    alignItems: "center",
  },
  heroTextCol: {
    flex: 1,
    gap: 4,
  },
  heroTitle: {
    color: colors.white,
    fontFamily: fonts.bold,
    fontSize: fontsize.xl,
  },
  heroSubtitle: {
    color: colors.onDark,
    fontFamily: fonts.regular,
    fontSize: fontsize.sm,
    lineHeight: 20,
  },
  progressSection: {
    gap: 6,
  },
  progressLabelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  progressLabel: {
    color: colors.onDark,
    fontFamily: fonts.regular,
    fontSize: fontsize.xs,
  },
  progressPct: {
    color: colors.secondaryLight,
    fontFamily: fonts.bold,
    fontSize: fontsize.xs,
  },
  progressTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.16)",
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 999,
    backgroundColor: colors.secondary,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 14,
  },
  cardHeaderRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
  },
  cardTitleGroup: {
    flex: 1,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  cardIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  tealIconBox: {
    backgroundColor: colors.secondarySoft,
  },
  blueIconBox: {
    backgroundColor: colors.primarySoft,
  },
  cardTextWrap: {
    flex: 1,
    gap: 3,
  },
  cardTitle: {
    fontFamily: fonts.bold,
    fontSize: fontsize.lg,
    color: colors.text,
  },
  cardSubtitle: {
    fontFamily: fonts.regular,
    fontSize: fontsize.sm,
    color: colors.textMuted,
    lineHeight: 19,
  },
  impactPill: {
    backgroundColor: colors.secondarySoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  impactPillText: {
    fontFamily: fonts.bold,
    fontSize: 11,
    color: colors.secondaryDark,
  },
  comingSoonBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.yellowBg,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  comingSoonText: {
    fontFamily: fonts.bold,
    fontSize: 11,
    color: colors.yellowFg,
  },
  dropzone: {
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: colors.secondary,
    backgroundColor: colors.cardSoft,
    borderRadius: 16,
    paddingVertical: 26,
    paddingHorizontal: 16,
    alignItems: "center",
    gap: 8,
  },
  dropzoneIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.secondarySoft,
    justifyContent: "center",
    alignItems: "center",
  },
  dropzoneTitle: {
    fontFamily: fonts.bold,
    fontSize: fontsize.md,
    color: colors.text,
    textAlign: "center",
  },
  dropzoneHint: {
    fontFamily: fonts.regular,
    fontSize: fontsize.xs,
    color: colors.textMuted,
    textAlign: "center",
  },
  filesList: {
    gap: 8,
  },
  fileChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.panel,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  fileInfo: {
    flex: 1,
    gap: 2,
  },
  fileName: {
    fontFamily: fonts.bold,
    fontSize: fontsize.sm,
    color: colors.text,
  },
  fileSize: {
    fontFamily: fonts.regular,
    fontSize: fontsize.xs,
    color: colors.textMuted,
  },
  fileRemoveBtn: {
    padding: 4,
  },
  uploadActions: {
    gap: 10,
  },
  docTypeToggle: {
    flexDirection: "row",
    gap: 8,
  },
  docTypeOption: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.cardSoft,
    alignItems: "center",
  },
  docTypeOptionActive: {
    borderColor: colors.secondary,
    backgroundColor: colors.secondarySoft,
  },
  docTypeText: {
    fontFamily: fonts.bold,
    fontSize: fontsize.sm,
    color: colors.textMuted,
  },
  docTypeTextActive: {
    color: colors.secondaryDark,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  activityGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  sliderCard: {
    flex: 1,
    minWidth: 190,
    backgroundColor: colors.cardSoft,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    gap: 4,
  },
  sliderHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  sliderTitle: {
    flex: 1,
    fontFamily: fonts.bold,
    fontSize: fontsize.sm,
    color: colors.textMid,
  },
  sliderValue: {
    fontFamily: fonts.bold,
    fontSize: fontsize.sm,
    color: colors.navy,
  },
  slider: {
    width: "100%",
    height: 34,
  },
  rangeLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 2,
  },
  rangeLabel: {
    fontFamily: fonts.regular,
    fontSize: fontsize.xs,
    color: colors.textMuted,
  },
  cardFooterRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
  },
  twoColRow: {
    flexDirection: "row",
    gap: 18,
  },
  halfCard: {
    flex: 1,
  },
  wearableStats: {
    flexDirection: "row",
    gap: 10,
  },
  statTile: {
    flex: 1,
    backgroundColor: colors.panel,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 10,
    alignItems: "center",
    gap: 4,
  },
  statLabel: {
    fontFamily: fonts.bold,
    fontSize: fontsize.xs,
    color: colors.textMuted,
  },
  statValue: {
    fontFamily: fonts.bold,
    fontSize: fontsize.sm,
    color: colors.navy,
  },
  weighInRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  input: {
    flex: 1,
    height: 44,
    backgroundColor: colors.cardSoft,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontFamily: fonts.regular,
    fontSize: fontsize.sm,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.inputBorder,
  },
  primaryButton: {
    backgroundColor: colors.primary,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: {
    color: colors.white,
    fontFamily: fonts.bold,
    fontSize: fontsize.sm,
  },
  secondaryButton: {
    backgroundColor: colors.secondary,
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 12,
    alignItems: "center",
  },
  secondaryButtonText: {
    color: colors.white,
    fontFamily: fonts.bold,
    fontSize: fontsize.sm,
  },
  outlineButton: {
    borderWidth: 1.5,
    borderColor: colors.primary,
    paddingVertical: 11,
    paddingHorizontal: 18,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  outlineButtonText: {
    color: colors.primary,
    fontFamily: fonts.bold,
    fontSize: fontsize.sm,
  },
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  bannerText: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: fontsize.xs,
    lineHeight: 17,
  },
});
