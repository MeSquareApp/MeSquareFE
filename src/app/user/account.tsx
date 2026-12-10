// The following file was generated with the assistance of Claude (version Fable 5, Anthropic, 2026).
// Account screen: view and edit the patient profile.

import Footer from "@/components/Footer";
import Header from "@/components/Header";
import Navbar from "@/components/Navbar";
import {
  API_AUDIENCE,
  getPatientProfile,
  updatePatientProfile,
  type PatientProfile,
  type UpdatePatientProfile,
} from "@/services/api";
import { chatKeys } from "@/hooks/useChat";
import { colors } from "@/theme/color";
import { fonts, fontsize } from "@/theme/typography";
import {
  Activity,
  AlertCircle,
  Check,
  Clock,
  HeartPulse,
  Mail,
  Pencil,
  Ruler,
  Scale,
  ShieldAlert,
  Stethoscope,
  X,
} from "lucide-react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import { useAuth0 } from "react-native-auth0";

function computeAge(dob: string | undefined): string {
  if (!dob) return "—";
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return "—";
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age -= 1;
  }
  return `${age} yrs`;
}

function formatHeight(cm: number | null | undefined): string {
  if (!cm) return "Not recorded";
  const totalInches = cm / 2.54;
  const feet = Math.floor(totalInches / 12);
  const inches = (totalInches % 12).toFixed(1);
  return `${cm} cm (${feet} ft ${inches} in)`;
}

function formatWeight(kg: number | null | undefined): string {
  if (!kg) return "Not recorded";
  const lbs = (kg * 2.2046226218).toFixed(1);
  return `${kg} kg (${lbs} lbs)`;
}

export default function AccountInfo() {
  const [isSyncEnabled, setIsSyncEnabled] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const [draftSex, setDraftSex] = useState("");
  const [draftSmoking, setDraftSmoking] = useState("");
  const [draftHeight, setDraftHeight] = useState("");
  const [draftWeight, setDraftWeight] = useState("");
  const [draftAllergies, setDraftAllergies] = useState("");
  const [draftConditions, setDraftConditions] = useState("");

  const { getApiCredentials, user } = useAuth0();
  const queryClient = useQueryClient();
  const { width } = useWindowDimensions();
  const isMobile = width < 768;

  const {
    data: profile,
    isLoading,
    error,
    refetch,
  } = useQuery<PatientProfile, Error>({
    queryKey: ["patientProfile"],
    enabled: Boolean(user),
    retry: false,
    queryFn: async () => {
      const credentials = await getApiCredentials(API_AUDIENCE);
      return getPatientProfile(credentials.accessToken);
    },
  });

  const updateMutation = useMutation<
    PatientProfile,
    Error,
    UpdatePatientProfile
  >({
    mutationFn: async (payload) => {
      const credentials = await getApiCredentials(API_AUDIENCE);
      return updatePatientProfile(credentials.accessToken, payload);
    },
    onSuccess: (updated) => {
      queryClient.setQueryData<PatientProfile>(["patientProfile"], updated);
      void queryClient.invalidateQueries({ queryKey: chatKeys.twinProfile() });
      setIsEditing(false);
      setEditError(null);
      setNotice("Profile details updated.");
    },
    onError: (err) => {
      setEditError(err.message);
    },
  });

  const startEditing = () => {
    setDraftSex(profile?.biological_sex ?? "");
    setDraftSmoking(profile?.smoking ?? "");
    setDraftHeight(
      profile?.baseline_height_cm ? String(profile.baseline_height_cm) : "",
    );
    setDraftWeight(
      profile?.baseline_weight_kg ? String(profile.baseline_weight_kg) : "",
    );
    setDraftAllergies(profile?.allergies ?? "");
    setDraftConditions(profile?.diagnosed_conditions?.join(", ") ?? "");
    setEditError(null);
    setNotice(null);
    setIsEditing(true);
  };

  const handleSaveProfile = () => {
    setEditError(null);
    let heightVal: number | null = null;
    if (draftHeight.trim()) {
      const parsed = Number(draftHeight.trim());
      if (Number.isNaN(parsed) || parsed <= 0 || parsed > 300) {
        setEditError("Height must be a positive number in cm (1–300).");
        return;
      }
      heightVal = parsed;
    }

    let weightVal: number | null = null;
    if (draftWeight.trim()) {
      const parsed = Number(draftWeight.trim());
      if (Number.isNaN(parsed) || parsed <= 0 || parsed > 400) {
        setEditError("Weight must be a positive number in kg (1–400).");
        return;
      }
      weightVal = parsed;
    }

    const conditions = draftConditions
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    updateMutation.mutate({
      ...(draftSex.trim() ? { biological_sex: draftSex.trim() } : {}),
      smoking: draftSmoking.trim() || null,
      baseline_height_cm: heightVal,
      baseline_weight_kg: weightVal,
      allergies: draftAllergies.trim() || null,
      diagnosed_conditions: conditions,
    });
  };

  const loadError = error?.message ?? null;

  const firstName = profile?.user.first_name ?? "";
  const lastName = profile?.user.last_name ?? "";
  const initials =
    `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase() || "M2";
  const fullName =
    `${firstName} ${lastName}`.trim() || "Me² Member";

  const handleToggleSync = (nextValue: boolean) => {
    setIsSyncEnabled(nextValue);
    setNotice(
      nextValue
        ? "Coming soon: automatic Apple Health and wearable sync is on our roadmap."
        : null,
    );
  };

  return (
    <View style={styles.root}>
      <Navbar />

      <View style={styles.contentColumn}>
        <Header />

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.scrollContainer,
            isMobile && styles.scrollContainerMobile,
          ]}
          showsVerticalScrollIndicator={true}
        >
          {/* Profile Hero Card */}
          <View style={styles.heroCard}>
            <View style={styles.heroLeft}>
              <View style={styles.avatarCircle}>
                <Text style={styles.avatarText}>{initials}</Text>
              </View>
              <View style={styles.heroIdentity}>
                <Text style={styles.heroName}>{fullName}</Text>
                <Text style={styles.heroEmail}>
                  {profile?.user.email ?? "Cardiovascular Health Profile"}
                </Text>
                <View style={styles.twinBadge}>
                  <HeartPulse size={12} color={colors.secondaryLight} />
                  <Text style={styles.twinBadgeText}>
                    Digital Twin Active
                  </Text>
                </View>
              </View>
            </View>

            {!isEditing ? (
              <TouchableOpacity
                style={styles.editButton}
                activeOpacity={0.8}
                onPress={startEditing}
                accessibilityLabel="Edit Details"
              >
                <Pencil size={14} color={colors.white} />
                <Text style={styles.editButtonText}>Edit Details</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.editActionsRow}>
                <TouchableOpacity
                  style={styles.cancelEditBtn}
                  onPress={() => {
                    setIsEditing(false);
                    setEditError(null);
                  }}
                  accessibilityLabel="Cancel Edit"
                >
                  <X size={14} color={colors.white} />
                  <Text style={styles.editButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.editButton}
                  onPress={handleSaveProfile}
                  disabled={updateMutation.isPending}
                  accessibilityLabel="Save Profile"
                >
                  <Check size={14} color={colors.white} />
                  <Text style={styles.editButtonText}>
                    {updateMutation.isPending ? "Saving..." : "Save"}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {notice && (
            <View style={styles.noticeBanner}>
              <Clock size={15} color={colors.primaryDark} />
              <Text style={styles.noticeText}>{notice}</Text>
            </View>
          )}

          {editError && (
            <View style={styles.errorBanner}>
              <AlertCircle size={16} color="#8A1C1C" />
              <Text style={styles.errorText}>{editError}</Text>
            </View>
          )}

          {loadError && (
            <View style={styles.errorBanner}>
              <AlertCircle size={16} color="#8A1C1C" />
              <Text style={styles.errorText}>{loadError}</Text>
              <TouchableOpacity
                style={styles.retryBtn}
                onPress={() => void refetch()}
              >
                <Text style={styles.retryBtnText}>Retry</Text>
              </TouchableOpacity>
            </View>
          )}

          {isLoading ? (
            <View style={styles.loaderBox}>
              <ActivityIndicator size="large" color={colors.secondary} />
              <Text style={styles.loaderText}>
                Loading your health profile...
              </Text>
            </View>
          ) : (
            <>
              {/* Quick Stats Strip */}
              <View style={[styles.statsRow, isMobile && styles.statsRowWrap]}>
                <View style={styles.statCard}>
                  <Text style={styles.statLabel}>Age</Text>
                  <Text style={styles.statValue}>
                    {computeAge(profile?.date_of_birth)}
                  </Text>
                </View>
                <View style={styles.statCard}>
                  <Text style={styles.statLabel}>Biological Sex</Text>
                  <Text style={styles.statValue}>
                    {profile?.biological_sex || "—"}
                  </Text>
                </View>
                <View style={styles.statCard}>
                  <Text style={styles.statLabel}>Smoking</Text>
                  <Text style={styles.statValue}>
                    {profile?.smoking || "Not set"}
                  </Text>
                </View>
                <View style={styles.statCard}>
                  <Text style={styles.statLabel}>Tracking Focus</Text>
                  <Text style={[styles.statValue, styles.tealValue]}>
                    Cardiovascular
                  </Text>
                </View>
              </View>

              {/* Clinical Details + Preferences */}
              <View style={[styles.twoColRow, isMobile && styles.columnLayout]}>
                <View style={[styles.card, styles.wideCard]}>
                  <Text style={styles.cardTitle}>Baseline Health Details</Text>

                  {isEditing ? (
                    <View style={styles.editForm}>
                      <View style={styles.fieldGroup}>
                        <Text style={styles.fieldLabel}>Biological Sex</Text>
                        <View style={styles.chipRow}>
                          {["Female", "Male"].map((option) => {
                            const selected =
                              draftSex.toLowerCase() === option.toLowerCase();
                            return (
                              <TouchableOpacity
                                key={option}
                                style={[
                                  styles.choiceChip,
                                  selected && styles.choiceChipSelected,
                                ]}
                                onPress={() => setDraftSex(option)}
                              >
                                <Text
                                  style={[
                                    styles.choiceChipText,
                                    selected && styles.choiceChipTextSelected,
                                  ]}
                                >
                                  {option}
                                </Text>
                              </TouchableOpacity>
                            );
                          })}
                        </View>
                      </View>

                      <View style={styles.fieldGroup}>
                        <Text style={styles.fieldLabel}>Smoking Status</Text>
                        <View style={styles.chipRow}>
                          {["never", "former", "current"].map((option) => {
                            const selected =
                              draftSmoking.toLowerCase() === option;
                            return (
                              <TouchableOpacity
                                key={option}
                                style={[
                                  styles.choiceChip,
                                  selected && styles.choiceChipSelected,
                                ]}
                                onPress={() => setDraftSmoking(option)}
                              >
                                <Text
                                  style={[
                                    styles.choiceChipText,
                                    selected && styles.choiceChipTextSelected,
                                  ]}
                                >
                                  {option}
                                </Text>
                              </TouchableOpacity>
                            );
                          })}
                        </View>
                      </View>

                      <View style={styles.fieldRow}>
                        <View style={[styles.fieldGroup, { flex: 1 }]}>
                          <Text style={styles.fieldLabel}>Height (cm)</Text>
                          <TextInput
                            style={styles.fieldInput}
                            value={draftHeight}
                            onChangeText={setDraftHeight}
                            keyboardType="numeric"
                            placeholder="e.g. 170"
                            placeholderTextColor={colors.gray4}
                            accessibilityLabel="Edit height cm"
                          />
                        </View>
                        <View style={[styles.fieldGroup, { flex: 1 }]}>
                          <Text style={styles.fieldLabel}>Weight (kg)</Text>
                          <TextInput
                            style={styles.fieldInput}
                            value={draftWeight}
                            onChangeText={setDraftWeight}
                            keyboardType="numeric"
                            placeholder="e.g. 68"
                            placeholderTextColor={colors.gray4}
                            accessibilityLabel="Edit weight kg"
                          />
                        </View>
                      </View>

                      <View style={styles.fieldGroup}>
                        <Text style={styles.fieldLabel}>Allergies</Text>
                        <TextInput
                          style={styles.fieldInput}
                          value={draftAllergies}
                          onChangeText={setDraftAllergies}
                          placeholder="e.g. Penicillin, Peanuts"
                          placeholderTextColor={colors.gray4}
                          accessibilityLabel="Edit allergies"
                        />
                      </View>

                      <View style={styles.fieldGroup}>
                        <Text style={styles.fieldLabel}>
                          Diagnosed Conditions (comma-separated)
                        </Text>
                        <TextInput
                          style={styles.fieldInput}
                          value={draftConditions}
                          onChangeText={setDraftConditions}
                          placeholder="e.g. Hypertension, High Cholesterol"
                          placeholderTextColor={colors.gray4}
                          accessibilityLabel="Edit diagnosed conditions"
                        />
                      </View>
                    </View>
                  ) : (
                    <>
                      <DetailRow
                        icon={<Ruler size={16} color={colors.primary} />}
                        label="Height"
                        value={formatHeight(profile?.baseline_height_cm)}
                      />
                      <DetailRow
                        icon={<Scale size={16} color={colors.primary} />}
                        label="Weight"
                        value={formatWeight(profile?.baseline_weight_kg)}
                      />
                      <DetailRow
                        icon={
                          <ShieldAlert size={16} color={colors.secondaryDark} />
                        }
                        label="Allergies"
                        value={profile?.allergies || "None reported"}
                      />
                      <DetailRow
                        icon={
                          <Stethoscope size={16} color={colors.secondaryDark} />
                        }
                        label="Diagnosed Conditions"
                        value={
                          profile?.diagnosed_conditions?.length
                            ? profile.diagnosed_conditions.join(", ")
                            : "None reported"
                        }
                      />
                      <DetailRow
                        icon={<Mail size={16} color={colors.textMuted} />}
                        label="Account Email"
                        value={profile?.user.email || "—"}
                      />
                    </>
                  )}
                </View>

                <View style={[styles.card, styles.sideCard]}>
                  <View style={styles.cardHeaderInline}>
                    <Activity size={18} color={colors.secondaryDark} />
                    <Text style={styles.cardTitle}>Connected Apps</Text>
                    <View style={styles.comingSoonPill}>
                      <Text style={styles.comingSoonPillText}>Coming Soon</Text>
                    </View>
                  </View>

                  <Text style={styles.prefDesc}>
                    Sync steps, resting heart rate, and sleep automatically from
                    Apple Health or your wearable.
                  </Text>

                  <View style={styles.settingRow}>
                    <Text style={styles.settingLabel}>
                      Allow Health App sync
                    </Text>
                    <Switch
                      trackColor={{
                        false: colors.gray5,
                        true: colors.secondary,
                      }}
                      thumbColor={colors.white}
                      ios_backgroundColor={colors.gray5}
                      onValueChange={handleToggleSync}
                      value={isSyncEnabled}
                    />
                  </View>
                </View>
              </View>
            </>
          )}
        </ScrollView>

        <Footer />
      </View>
    </View>
  );
}

function DetailRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.detailRow}>
      <View style={styles.detailIconBox}>{icon}</View>
      <View style={styles.detailTextCol}>
        <Text style={styles.detailLabel}>{label}</Text>
        <Text style={styles.detailValue}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    flexDirection: "row",
    backgroundColor: colors.bg,
  },
  contentColumn: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  scrollContainer: {
    padding: 24,
    paddingBottom: 80,
    maxWidth: 1120,
    width: "100%",
    alignSelf: "center",
    gap: 18,
  },
  scrollContainerMobile: {
    padding: 14,
    paddingBottom: 90,
  },
  heroCard: {
    backgroundColor: colors.navy,
    borderRadius: 20,
    padding: 22,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16,
  },
  heroLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    flex: 1,
    minWidth: 220,
  },
  avatarCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.secondary,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    color: colors.white,
    fontFamily: fonts.bold,
    fontSize: fontsize.xl,
  },
  heroIdentity: {
    flex: 1,
    gap: 4,
  },
  heroName: {
    color: colors.white,
    fontFamily: fonts.bold,
    fontSize: fontsize.xl,
  },
  heroEmail: {
    color: colors.onDark,
    fontFamily: fonts.regular,
    fontSize: fontsize.sm,
  },
  twinBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    alignSelf: "flex-start",
    backgroundColor: "rgba(255,255,255,0.12)",
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    marginTop: 2,
  },
  twinBadgeText: {
    color: colors.secondaryLight,
    fontFamily: fonts.bold,
    fontSize: 11,
  },
  editButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.secondary,
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 12,
  },
  editButtonText: {
    color: colors.white,
    fontFamily: fonts.bold,
    fontSize: fontsize.sm,
  },
  noticeBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.panel,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  noticeText: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: fontsize.xs,
    color: colors.primaryDark,
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#FEECEC",
    borderWidth: 1,
    borderColor: colors.error,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  errorText: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: fontsize.sm,
    color: "#8A1C1C",
  },
  retryBtn: {
    backgroundColor: colors.error,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  retryBtnText: {
    color: colors.white,
    fontFamily: fonts.bold,
    fontSize: fontsize.xs,
  },
  loaderBox: {
    paddingVertical: 48,
    alignItems: "center",
    gap: 10,
  },
  loaderText: {
    fontFamily: fonts.regular,
    fontSize: fontsize.sm,
    color: colors.textMuted,
  },
  statsRow: {
    flexDirection: "row",
    gap: 14,
  },
  statsRowWrap: {
    flexWrap: "wrap",
  },
  statCard: {
    flex: 1,
    minWidth: 140,
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 4,
  },
  statLabel: {
    fontFamily: fonts.regular,
    fontSize: fontsize.xs,
    color: colors.textMuted,
  },
  statValue: {
    fontFamily: fonts.bold,
    fontSize: fontsize.md,
    color: colors.text,
  },
  tealValue: {
    color: colors.secondaryDark,
  },
  twoColRow: {
    flexDirection: "row",
    gap: 18,
  },
  columnLayout: {
    flexDirection: "column",
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 14,
  },
  wideCard: {
    flex: 2,
  },
  sideCard: {
    flex: 1,
    alignSelf: "flex-start",
    width: "100%",
  },
  cardTitle: {
    fontFamily: fonts.bold,
    fontSize: fontsize.lg,
    color: colors.text,
  },
  cardHeaderInline: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  comingSoonPill: {
    marginLeft: "auto",
    backgroundColor: colors.yellowBg,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  comingSoonPillText: {
    fontFamily: fonts.bold,
    fontSize: 11,
    color: colors.yellowFg,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  detailIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.panel,
    justifyContent: "center",
    alignItems: "center",
  },
  detailTextCol: {
    flex: 1,
    gap: 2,
  },
  detailLabel: {
    fontFamily: fonts.regular,
    fontSize: fontsize.xs,
    color: colors.textMuted,
  },
  detailValue: {
    fontFamily: fonts.bold,
    fontSize: fontsize.sm,
    color: colors.text,
  },
  prefDesc: {
    fontFamily: fonts.regular,
    fontSize: fontsize.sm,
    color: colors.textMuted,
    lineHeight: 20,
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.cardSoft,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  settingLabel: {
    fontFamily: fonts.bold,
    fontSize: fontsize.sm,
    color: colors.text,
  },
  editActionsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  cancelEditBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(255,255,255,0.16)",
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
  },
  editForm: {
    gap: 14,
  },
  fieldRow: {
    flexDirection: "row",
    gap: 12,
  },
  fieldGroup: {
    gap: 6,
  },
  fieldLabel: {
    fontFamily: fonts.bold,
    fontSize: fontsize.xs,
    color: colors.textMuted,
  },
  fieldInput: {
    height: 42,
    backgroundColor: colors.cardSoft,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 10,
    paddingHorizontal: 12,
    fontFamily: fonts.regular,
    fontSize: fontsize.sm,
    color: colors.text,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  choiceChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.cardSoft,
  },
  choiceChipSelected: {
    borderColor: colors.secondary,
    backgroundColor: colors.secondarySoft,
  },
  choiceChipText: {
    fontFamily: fonts.bold,
    fontSize: fontsize.xs,
    color: colors.textMid,
    textTransform: "capitalize",
  },
  choiceChipTextSelected: {
    color: colors.secondaryDark,
  },
});
