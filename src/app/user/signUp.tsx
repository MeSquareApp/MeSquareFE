// The following file was generated with the assistance of Claude (version Fable 5, Anthropic, 2026).
// Sign-up screen: collects name, role, and basic profile info to create the MeSquared account.

import {
  API_AUDIENCE,
  ApiError,
  createUserAccount,
  type MeSquaredRole,
} from "@/services/api";
import { useAccountGate } from "@/components/AccountGateContext";
import { colors } from "@/theme/color";
import { fonts, fontsize } from "@/theme/typography";
import { LinearGradient } from "expo-linear-gradient";
import { Stack, useRouter } from "expo-router";
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  HeartPulse,
  LogOut,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  User as UserIcon,
} from "lucide-react-native";
import { useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import { useAuth0 } from "react-native-auth0";
import { SafeAreaView } from "react-native-safe-area-context";
import DateTimePicker from "react-native-ui-datepicker";

type SelectableRole = Exclude<MeSquaredRole, "admin">;

const ROLE_OPTIONS: {
  value: SelectableRole;
  label: string;
  description: string;
}[] = [
  {
    value: "patient",
    label: "Patient",
    description: "Track biomarkers, wearables, and cardiovascular forecasts.",
  },
  {
    value: "physician",
    label: "Medical Professional",
    description: "Review and support patient health profiles.",
  },
];

const SEX_OPTIONS = ["Female", "Male"] as const;

function calculateAge(dateString: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateString);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const today = new Date();
  let age = today.getFullYear() - year;
  const monthDiff = today.getMonth() + 1 - month;
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < day)) {
    age -= 1;
  }
  return age >= 0 && age < 130 ? age : null;
}

export default function SignUp() {
  const { getApiCredentials, user, clearSession } = useAuth0();
  const { markAccountCreated } = useAccountGate();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWide = width >= 920;
  const isCompact = width < 560;

  const [firstNameInput, setFirstNameInput] = useState<string | null>(null);
  const [lastNameInput, setLastNameInput] = useState<string | null>(null);
  const firstName =
    firstNameInput ??
    (typeof user?.given_name === "string" ? user.given_name : "");
  const lastName =
    lastNameInput ??
    (typeof user?.family_name === "string" ? user.family_name : "");
  const [role, setRole] = useState<SelectableRole | "">("");
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [notification, setNotification] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [sex, setSex] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [showDatePicker, setShowDatePicker] = useState(false);

  const maxDob = new Date();
  maxDob.setFullYear(maxDob.getFullYear() - 18);
  const maxDobString = `${maxDob.getFullYear()}-${String(
    maxDob.getMonth() + 1,
  ).padStart(2, "0")}-${String(maxDob.getDate()).padStart(2, "0")}`;

  const isPatient = role === "patient";
  const computedAge = dateOfBirth ? calculateAge(dateOfBirth) : null;

  const heroHeading =
    role === "physician"
      ? "Support patient care with live twin insights."
      : role === "patient"
        ? "Calibrate your personal health twin."
        : "Build your living cardiovascular twin.";

  async function handleSignOut(): Promise<void> {
    try {
      await clearSession();
      router.replace("/");
    } catch (error) {
      console.error("Sign out failed:", error);
    }
  }

  async function handleSignUp(): Promise<void> {
    const normalizedFirstName = firstName.trim();
    const normalizedLastName = lastName.trim();

    if (!normalizedFirstName || !normalizedLastName || !role) {
      setNotification({
        type: "error",
        message: "Enter your first and last name and select an account type.",
      });
      return;
    }

    if (
      role === "patient" &&
      (!sex.trim() || !dateOfBirth || dateOfBirth > maxDobString)
    ) {
      setNotification({
        type: "error",
        message:
          "Enter a biological sex and a valid date of birth. Patients must be at least 18 years old.",
      });
      return;
    }

    setIsSubmitting(true);
    setNotification(null);
    const nextRoute =
      role === "patient" ? "/user/initial-data-form" : "/user/dashboard";
    try {
      const credentials = await getApiCredentials(API_AUDIENCE);
      if (!credentials?.accessToken) {
        throw new Error("Missing access token for MeSquared API.");
      }
      if (role === "patient") {
        await createUserAccount(credentials.accessToken, {
          first_name: normalizedFirstName,
          last_name: normalizedLastName,
          role: "patient",
          dob: dateOfBirth,
          sex,
        });
      } else {
        await createUserAccount(credentials.accessToken, {
          first_name: normalizedFirstName,
          last_name: normalizedLastName,
          role,
        });
      }

      setNotification({
        type: "success",
        message:
          role === "patient"
            ? "Account created successfully. Taking you to the patient intake form..."
            : "Account created successfully. Taking you to your dashboard...",
      });
      markAccountCreated(user?.sub ?? "");
      router.replace(nextRoute);
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setNotification({
          type: "success",
          message:
            role === "patient"
              ? "Account already exists. Taking you to the patient intake form..."
              : "Account already exists. Taking you to your dashboard...",
        });
        markAccountCreated(user?.sub ?? "");
        router.replace(nextRoute);
        return;
      }
      console.error("MeSquared account creation failed:", error);
      setNotification({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Account creation failed. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <View style={styles.brandRow}>
            <Image
              source={require("../../../assets/images/me2-logo.png")}
              style={styles.logo}
              resizeMode="contain"
              accessibilityLabel="Me² logo"
            />
            <Text style={styles.brandName}>Me²</Text>
            <View style={styles.headerBadge}>
              <Text style={styles.headerBadgeText}>Onboarding</Text>
            </View>
          </View>
          <Pressable
            onPress={() => void handleSignOut()}
            style={({ pressed }) => [
              styles.signOutButton,
              pressed && styles.pressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Sign out"
          >
            <LogOut size={15} color={colors.textMid} />
            <Text style={styles.signOutText}>Sign out</Text>
          </Pressable>
        </View>

        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView
            contentContainerStyle={[
              styles.scrollContent,
              isCompact && styles.scrollContentCompact,
            ]}
            keyboardShouldPersistTaps="handled"
          >
            <View style={[styles.shell, isWide && styles.shellWide]}>
              <LinearGradient
                colors={[colors.heroTop, colors.heroBottom]}
                start={{ x: 0.1, y: 0 }}
                end={{ x: 0.9, y: 1 }}
                style={[styles.heroPanel, isWide && styles.heroPanelWide]}
              >
                <View style={styles.heroTopContent}>
                  <View style={styles.heroEyebrow}>
                    <View style={styles.heroEyebrowDot} />
                    <Text style={styles.heroEyebrowText}>
                      DIGITAL TWIN SETUP
                    </Text>
                  </View>
                  <Text
                    style={[styles.heroTitle, isCompact && styles.heroTitleCompact]}
                  >
                    {heroHeading}
                  </Text>
                  <Text style={styles.heroSubtitle}>
                    Your Auth0 sign-in is verified. Finish this quick profile so
                    we can create your Me² account and personalize your
                    experience.
                  </Text>

                  <View style={styles.stepperList}>
                    <View style={styles.stepRow}>
                      <View style={[styles.stepIcon, styles.stepIconDone]}>
                        <CheckCircle2 size={15} color={colors.secondaryDark} />
                      </View>
                      <Text style={styles.stepTextDone}>
                        Auth0 identity verified
                      </Text>
                    </View>
                    <View style={styles.stepRow}>
                      <View style={[styles.stepIcon, styles.stepIconActive]}>
                        <Text style={styles.stepNumberActive}>2</Text>
                      </View>
                      <Text style={styles.stepTextActive}>
                        Create your Me² account
                      </Text>
                    </View>
                  </View>
                </View>

                {isWide && (
                  <View style={styles.heroHighlights}>
                    <View style={styles.highlightCard}>
                      <HeartPulse size={18} color={colors.secondaryLight} />
                      <View style={styles.highlightCopy}>
                        <Text style={styles.highlightTitle}>
                          Biomarker & Wearable Sync
                        </Text>
                        <Text style={styles.highlightBody}>
                          Track ApoB, Lp(a), HRV, and resting heart rate in one
                          dashboard.
                        </Text>
                      </View>
                    </View>
                    <View style={styles.highlightCard}>
                      <ShieldCheck size={18} color={colors.secondaryLight} />
                      <View style={styles.highlightCopy}>
                        <Text style={styles.highlightTitle}>
                          Private by Design
                        </Text>
                        <Text style={styles.highlightBody}>
                          Your health record stays scoped strictly to your
                          authenticated profile.
                        </Text>
                      </View>
                    </View>
                  </View>
                )}
              </LinearGradient>

              <View
                style={[
                  styles.card,
                  isWide && styles.cardWide,
                  isCompact && styles.cardCompact,
                ]}
              >
                {user?.email ? (
                  <View style={styles.verifiedEmailPill}>
                    <CheckCircle2 size={15} color={colors.secondaryDark} />
                    <Text style={styles.verifiedEmailText} numberOfLines={1}>
                      Verified as {user.email}
                    </Text>
                  </View>
                ) : (
                  <View style={styles.eyebrowPill}>
                    <Text style={styles.eyebrowText}>ACCOUNT SETUP</Text>
                  </View>
                )}

                <Text style={styles.title}>Complete Your Account</Text>
                <Text style={styles.subtitle}>
                  Tell us your name and how you will use Me² to unlock your
                  workspace.
                </Text>

                <View
                  style={[styles.nameRow, isCompact && styles.nameRowCompact]}
                >
                  <View style={styles.fieldGroup}>
                    <Text style={styles.label}>First Name</Text>
                    <View
                      style={[
                        styles.inputShell,
                        focusedField === "firstName" && styles.inputShellFocused,
                      ]}
                    >
                      <UserIcon
                        size={16}
                        color={
                          focusedField === "firstName"
                            ? colors.primary
                            : colors.gray4
                        }
                      />
                      <TextInput
                        placeholder="First name"
                        placeholderTextColor={colors.gray4}
                        onChangeText={setFirstNameInput}
                        value={firstName}
                        onFocus={() => setFocusedField("firstName")}
                        onBlur={() => setFocusedField(null)}
                        style={styles.inputField}
                        autoCapitalize="words"
                        autoCorrect={false}
                        accessibilityLabel="First Name"
                      />
                    </View>
                  </View>

                  <View style={styles.fieldGroup}>
                    <Text style={styles.label}>Last Name</Text>
                    <View
                      style={[
                        styles.inputShell,
                        focusedField === "lastName" && styles.inputShellFocused,
                      ]}
                    >
                      <UserIcon
                        size={16}
                        color={
                          focusedField === "lastName"
                            ? colors.primary
                            : colors.gray4
                        }
                      />
                      <TextInput
                        placeholder="Last name"
                        placeholderTextColor={colors.gray4}
                        onChangeText={setLastNameInput}
                        value={lastName}
                        onFocus={() => setFocusedField("lastName")}
                        onBlur={() => setFocusedField(null)}
                        style={styles.inputField}
                        autoCapitalize="words"
                        autoCorrect={false}
                        accessibilityLabel="Last Name"
                      />
                    </View>
                  </View>
                </View>

                <View style={styles.sectionBlock}>
                  <Text style={styles.label}>Account Type</Text>
                  <View style={styles.roleList}>
                    {ROLE_OPTIONS.map((option) => {
                      const selected = role === option.value;
                      const IconComponent =
                        option.value === "patient" ? HeartPulse : Stethoscope;
                      return (
                        <Pressable
                          key={option.value}
                          onPress={() => setRole(option.value)}
                          accessibilityRole="radio"
                          accessibilityState={{ selected }}
                          accessibilityLabel={option.label}
                          style={({ pressed }) => [
                            styles.roleCard,
                            selected && styles.roleCardSelected,
                            pressed && styles.pressed,
                          ]}
                        >
                          <View
                            style={[
                              styles.roleIconBadge,
                              selected && styles.roleIconBadgeSelected,
                            ]}
                          >
                            <IconComponent
                              size={20}
                              color={
                                selected ? colors.primary : colors.textMuted
                              }
                            />
                          </View>
                          <View style={styles.roleContent}>
                            <View style={styles.roleHeader}>
                              <Text
                                style={[
                                  styles.roleTitle,
                                  selected && styles.roleTitleSelected,
                                ]}
                              >
                                {option.label}
                              </Text>
                              <View
                                style={[
                                  styles.radioOuter,
                                  selected && styles.radioOuterSelected,
                                ]}
                              >
                                {selected && <View style={styles.radioInner} />}
                              </View>
                            </View>
                            <Text style={styles.roleDescription}>
                              {option.description}
                            </Text>
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                {isPatient && (
                  <View style={styles.patientSection}>
                    <View style={styles.noteCard}>
                      <View style={styles.noteHeader}>
                        <Sparkles size={16} color={colors.secondaryDark} />
                        <Text style={styles.noteTitle}>
                          Why we ask for these details
                        </Text>
                      </View>
                      <Text style={styles.noteText}>
                        Your biological sex and date of birth calibrate your
                        digital twin and cardiovascular forecasts. You can
                        choose what additional health details to share next.
                      </Text>
                    </View>

                    <View style={styles.sectionBlock}>
                      <Text style={styles.label}>Biological Sex</Text>
                      <View style={styles.segmentedRow}>
                        {SEX_OPTIONS.map((option) => {
                          const selected = sex === option;
                          return (
                            <Pressable
                              key={option}
                              onPress={() => setSex(option)}
                              accessibilityRole="radio"
                              accessibilityState={{ selected }}
                              accessibilityLabel={option}
                              style={({ pressed }) => [
                                styles.segmentButton,
                                selected && styles.segmentButtonSelected,
                                pressed && styles.pressed,
                              ]}
                            >
                              <Text
                                style={[
                                  styles.segmentText,
                                  selected && styles.segmentTextSelected,
                                ]}
                              >
                                {option}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    </View>

                    <View style={styles.sectionBlock}>
                      <View style={styles.labelRow}>
                        <Text style={styles.label}>Date of Birth</Text>
                        {computedAge !== null && (
                          <View style={styles.agePill}>
                            <Text style={styles.agePillText}>
                              Age {computedAge}
                            </Text>
                          </View>
                        )}
                      </View>
                      <Text style={styles.helperText}>
                        Must be at least 18 years old.
                      </Text>

                      {Platform.OS === "web" ? (
                        <input
                          type="date"
                          aria-label="Date of Birth"
                          value={dateOfBirth}
                          max={maxDobString}
                          min="1900-01-01"
                          onChange={(e) => setDateOfBirth(e.target.value)}
                          style={{
                            width: "100%",
                            boxSizing: "border-box",
                            backgroundColor: colors.cardSoft,
                            padding: "13px 14px",
                            borderRadius: 12,
                            border: `1px solid ${colors.inputBorder}`,
                            fontFamily: fonts.regular,
                            fontSize: fontsize.md,
                            color: dateOfBirth ? colors.text : colors.gray4,
                            outline: "none",
                          }}
                        />
                      ) : (
                        <>
                          <Pressable
                            style={styles.dateButton}
                            onPress={() => setShowDatePicker((prev) => !prev)}
                            accessibilityRole="button"
                            accessibilityLabel="Date of Birth"
                          >
                            <Calendar size={16} color={colors.gray4} />
                            <Text
                              style={[
                                styles.dateValueText,
                                !dateOfBirth && styles.placeholderText,
                              ]}
                            >
                              {dateOfBirth
                                ? new Date(
                                    dateOfBirth + "T00:00:00",
                                  ).toLocaleDateString()
                                : "Select date of birth"}
                            </Text>
                          </Pressable>

                          {showDatePicker && (
                            <View style={styles.datePickerWrap}>
                              <DateTimePicker
                                mode="single"
                                date={dateOfBirth || maxDobString}
                                onChange={({ date }) => {
                                  if (date) {
                                    setDateOfBirth(
                                      new Date(date as string | number | Date)
                                        .toISOString()
                                        .split("T")[0],
                                    );
                                  }
                                  setShowDatePicker(false);
                                }}
                                maxDate={maxDob}
                                minDate={new Date(1900, 0, 1)}
                                styles={{
                                  selected: { backgroundColor: colors.primary },
                                  selected_label: { color: colors.white },
                                  today: {
                                    borderColor: colors.primary,
                                    borderWidth: 1,
                                  },
                                }}
                              />
                            </View>
                          )}
                        </>
                      )}
                    </View>
                  </View>
                )}

                {notification ? (
                  <View
                    accessibilityRole="alert"
                    style={[
                      styles.notification,
                      notification.type === "success"
                        ? styles.successNotification
                        : styles.errorNotification,
                    ]}
                  >
                    <View style={styles.notificationRow}>
                      {notification.type === "success" ? (
                        <CheckCircle2 size={18} color={colors.green} />
                      ) : (
                        <AlertCircle size={18} color={colors.error} />
                      )}
                      <Text
                        style={[
                          styles.notificationText,
                          notification.type === "success"
                            ? styles.successText
                            : styles.errorText,
                        ]}
                      >
                        {notification.message}
                      </Text>
                    </View>
                  </View>
                ) : null}

                <Pressable
                  style={({ pressed }) => [
                    styles.submitButton,
                    isSubmitting && styles.buttonDisabled,
                    pressed && !isSubmitting && styles.submitButtonPressed,
                  ]}
                  onPress={handleSignUp}
                  disabled={isSubmitting}
                  accessibilityRole="button"
                  accessibilityLabel="Create Account"
                >
                  {isSubmitting ? (
                    <View style={styles.submitRow}>
                      <ActivityIndicator size="small" color={colors.white} />
                      <Text style={styles.submitButtonText}>
                        Creating Account...
                      </Text>
                    </View>
                  ) : (
                    <View style={styles.submitRow}>
                      <Text style={styles.submitButtonText}>
                        Create Account
                      </Text>
                      <ArrowRight size={18} color={colors.white} />
                    </View>
                  )}
                </Pressable>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    height: 64,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 24,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray5,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  logo: {
    width: 34,
    height: 34,
  },
  brandName: {
    fontFamily: fonts.bold,
    fontSize: fontsize.lg,
    color: colors.black2,
  },
  headerBadge: {
    backgroundColor: colors.panel,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  headerBadgeText: {
    fontFamily: fonts.bold,
    fontSize: fontsize.xs,
    color: colors.primary,
  },
  signOutButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  signOutText: {
    fontFamily: fonts.bold,
    fontSize: fontsize.sm,
    color: colors.textMid,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingVertical: 28,
  },
  scrollContentCompact: {
    paddingHorizontal: 16,
    paddingVertical: 18,
  },
  shell: {
    width: "100%",
    maxWidth: 580,
    gap: 18,
  },
  shellWide: {
    maxWidth: 1040,
    flexDirection: "row",
    alignItems: "stretch",
    gap: 24,
  },
  heroPanel: {
    borderRadius: 20,
    padding: 24,
    justifyContent: "space-between",
  },
  heroPanelWide: {
    flex: 0.92,
    padding: 32,
  },
  heroTopContent: {
    gap: 14,
  },
  heroEyebrow: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(255, 255, 255, 0.12)",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  heroEyebrowDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.secondaryLight,
  },
  heroEyebrowText: {
    fontFamily: fonts.bold,
    fontSize: fontsize.xs,
    color: colors.onDarkEyebrow,
    letterSpacing: 0.8,
  },
  heroTitle: {
    fontFamily: fonts.bold,
    fontSize: 28,
    lineHeight: 34,
    color: colors.white,
  },
  heroTitleCompact: {
    fontSize: 23,
    lineHeight: 29,
  },
  heroSubtitle: {
    fontFamily: fonts.regular,
    fontSize: fontsize.sm,
    lineHeight: 21,
    color: colors.onDark,
  },
  stepperList: {
    marginTop: 6,
    gap: 10,
  },
  stepRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  stepIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "rgba(255, 255, 255, 0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  stepIconDone: {
    backgroundColor: colors.secondaryLight,
  },
  stepIconActive: {
    backgroundColor: colors.white,
  },
  stepNumberActive: {
    fontFamily: fonts.bold,
    fontSize: fontsize.xs,
    color: colors.heroTop,
  },
  stepTextDone: {
    fontFamily: fonts.bold,
    fontSize: fontsize.sm,
    color: colors.secondaryLight,
  },
  stepTextActive: {
    fontFamily: fonts.bold,
    fontSize: fontsize.sm,
    color: colors.white,
  },
  heroHighlights: {
    marginTop: 28,
    gap: 12,
  },
  highlightCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    padding: 14,
    borderRadius: 14,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.14)",
  },
  highlightCopy: {
    flex: 1,
    gap: 2,
  },
  highlightTitle: {
    fontFamily: fonts.bold,
    fontSize: fontsize.sm,
    color: colors.white,
  },
  highlightBody: {
    fontFamily: fonts.regular,
    fontSize: fontsize.xs,
    lineHeight: 18,
    color: colors.onDark,
  },
  card: {
    width: "100%",
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 28,
    shadowColor: colors.black1,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 16,
    elevation: 2,
  },
  cardWide: {
    flex: 1.08,
    padding: 32,
  },
  cardCompact: {
    padding: 20,
  },
  verifiedEmailPill: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.secondarySoft,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5,
    marginBottom: 14,
    maxWidth: "100%",
  },
  verifiedEmailText: {
    fontFamily: fonts.bold,
    fontSize: fontsize.xs,
    color: colors.secondaryDark,
    flexShrink: 1,
  },
  eyebrowPill: {
    alignSelf: "flex-start",
    backgroundColor: colors.primarySoft,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginBottom: 12,
  },
  eyebrowText: {
    fontFamily: fonts.bold,
    fontSize: fontsize.xs,
    color: colors.primary,
    letterSpacing: 0.6,
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: fontsize.xxl,
    color: colors.black1,
    marginBottom: 6,
  },
  subtitle: {
    fontFamily: fonts.regular,
    fontSize: fontsize.sm,
    color: colors.textMuted,
    lineHeight: 20,
    marginBottom: 22,
  },
  nameRow: {
    flexDirection: "row",
    gap: 14,
    marginBottom: 20,
  },
  nameRowCompact: {
    flexDirection: "column",
    gap: 16,
  },
  fieldGroup: {
    flex: 1,
    minWidth: 0,
  },
  sectionBlock: {
    marginBottom: 20,
  },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  label: {
    fontFamily: fonts.bold,
    fontSize: fontsize.sm,
    color: colors.textMid,
    marginBottom: 8,
  },
  agePill: {
    backgroundColor: colors.primarySoft,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 2,
    marginBottom: 8,
  },
  agePillText: {
    fontFamily: fonts.bold,
    fontSize: fontsize.xs,
    color: colors.primary,
  },
  helperText: {
    fontFamily: fonts.regular,
    fontSize: fontsize.xs,
    color: colors.textMuted,
    marginTop: -4,
    marginBottom: 8,
  },
  inputShell: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.cardSoft,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  inputShellFocused: {
    borderColor: colors.primary,
    backgroundColor: colors.surface,
  },
  inputField: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 12,
    fontFamily: fonts.regular,
    fontSize: fontsize.md,
    color: colors.text,
  },
  dateButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    width: "100%",
    backgroundColor: colors.cardSoft,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  dateValueText: {
    fontFamily: fonts.regular,
    fontSize: fontsize.md,
    color: colors.text,
  },
  placeholderText: {
    color: colors.gray4,
  },
  datePickerWrap: {
    marginTop: 10,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  roleList: {
    gap: 10,
  },
  roleCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    borderWidth: 1.5,
    borderColor: colors.inputBorder,
    borderRadius: 14,
    padding: 14,
    backgroundColor: colors.cardSoft,
  },
  roleCardSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.panel,
  },
  roleIconBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  roleIconBadgeSelected: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primaryBorder,
  },
  roleContent: {
    flex: 1,
    minWidth: 0,
  },
  roleHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  roleTitle: {
    fontFamily: fonts.bold,
    fontSize: fontsize.md,
    color: colors.text,
  },
  roleTitleSelected: {
    color: colors.primaryDark,
  },
  roleDescription: {
    fontFamily: fonts.regular,
    fontSize: fontsize.sm,
    color: colors.textMuted,
    lineHeight: 19,
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.inputBorder,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  radioOuterSelected: {
    borderColor: colors.primary,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.primary,
  },
  patientSection: {
    marginTop: 4,
  },
  noteCard: {
    backgroundColor: colors.secondarySoft,
    borderWidth: 1,
    borderColor: colors.secondary,
    borderRadius: 12,
    padding: 14,
    marginBottom: 20,
  },
  noteHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 4,
  },
  noteTitle: {
    fontFamily: fonts.bold,
    fontSize: fontsize.sm,
    color: colors.secondaryDark,
  },
  noteText: {
    fontFamily: fonts.regular,
    fontSize: fontsize.sm,
    color: colors.textMid,
    lineHeight: 20,
  },
  segmentedRow: {
    flexDirection: "row",
    gap: 12,
  },
  segmentButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.inputBorder,
    backgroundColor: colors.cardSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  segmentButtonSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  segmentText: {
    fontFamily: fonts.bold,
    fontSize: fontsize.sm,
    color: colors.textMid,
  },
  segmentTextSelected: {
    color: colors.primaryDark,
  },
  notification: {
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 16,
    borderWidth: 1,
  },
  successNotification: {
    backgroundColor: colors.successSoft,
    borderColor: colors.success,
  },
  errorNotification: {
    backgroundColor: colors.error + "14",
    borderColor: colors.error,
  },
  notificationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  notificationText: {
    flex: 1,
    fontFamily: fonts.bold,
    fontSize: fontsize.sm,
    lineHeight: 20,
  },
  successText: {
    color: colors.green,
  },
  errorText: {
    color: colors.error,
  },
  submitButton: {
    backgroundColor: colors.primary,
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3,
  },
  submitButtonPressed: {
    backgroundColor: colors.primaryDark,
  },
  submitRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  submitButtonText: {
    fontFamily: fonts.bold,
    fontSize: fontsize.md,
    color: colors.white,
  },
  buttonDisabled: {
    opacity: 0.65,
  },
  pressed: {
    opacity: 0.85,
  },
});
