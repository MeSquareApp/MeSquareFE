// The following file was generated with the assistance of Claude (version Fable 5, Anthropic, 2026).
// Multi-step onboarding form collecting the patient's initial health data.

import { StatusBar } from "expo-status-bar";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Info,
  Sparkles,
} from "lucide-react-native";
import { useAuth0 } from "react-native-auth0";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import Navbar from "@/components/Navbar";
import { API_AUDIENCE, updatePatientProfile } from "@/services/api";
import { colors } from "@/theme/color";
import { fonts, fontsize } from "@/theme/typography";

type FormData = {
  heightCm: string;
  weightKg: string;
  waistCm: string;
  race: string[];
  region: string;
  allergies: string;
  medicalHistory: string;
  diagnosedConditions: string[];
  otherCondition: string;
  currentMedications: string;
  bloodPressureMedication: string;
  bloodPressureDetails: string;
  cholesterolMedication: string;
  cholesterolDetails: string;
  smoking: string;
  alcohol: string;
  recreationalDrugs: string;
  exerciseHours: string;
  sleepHours: string;
  highBloodPressureHistory: string;
  highCholesterolHistory: string;
};

type StringField = Exclude<keyof FormData, "diagnosedConditions" | "race">;
type FieldErrors = Partial<Record<StringField | "race", string>>;

const initialForm: FormData = {
  heightCm: "",
  weightKg: "",
  waistCm: "",
  race: [],
  region: "",
  allergies: "",
  medicalHistory: "",
  diagnosedConditions: [],
  otherCondition: "",
  currentMedications: "",
  bloodPressureMedication: "",
  bloodPressureDetails: "",
  cholesterolMedication: "",
  cholesterolDetails: "",
  smoking: "",
  alcohol: "",
  recreationalDrugs: "",
  exerciseHours: "",
  sleepHours: "",
  highBloodPressureHistory: "",
  highCholesterolHistory: "",
};

const sections = [
  {
    short: "Personal",
    title: "Personal information",
    description: "Let's start with your baseline measurements and background.",
  },
  {
    short: "History",
    title: "Medical history",
    description: "Share any health details that help calibrate your twin.",
  },
  {
    short: "Medications",
    title: "Medications",
    description: "List what medications you currently take.",
  },
  {
    short: "Lifestyle",
    title: "Lifestyle factors",
    description: "Everyday habits provide context for your cardiovascular risk.",
  },
  {
    short: "Heart health",
    title: "Cardiovascular health",
    description: "One last section about your heart health history.",
  },
];

const whyContent = [
  "Your height, weight, waist circumference, race, and region help us set a baseline for your digital twin. Body measurements and background affect how health indicators are interpreted so your twin reflects you rather than a generic average.",
  "Allergies, past medical history, and diagnosed conditions shape your overall health picture so your twin does not miss factors that matter for you.",
  "Medications can change blood pressure and cholesterol. Knowing what you take helps us interpret your biomarkers accurately.",
  "Smoking, alcohol, exercise, and sleep are everyday habits that influence long-term cardiovascular health.",
  "Your history with blood pressure and cholesterol is essential for estimating baseline cardiovascular risk.",
];

const raceOptions = [
  "American Indian or Alaska Native",
  "Asian",
  "Black or African American",
  "Native Hawaiian or Pacific Islander",
  "White",
  "Other",
  "Prefer not to say",
];

const regionOptions = [
  "North America",
  "Australia and the Pacific",
  "East and Southeast Asia",
  "Europe",
  "Middle and South America",
  "North Africa and Southwest Asia",
  "Russia",
  "South Asia",
  "Sub-Saharan Africa",
];

const conditions = [
  "Diabetes",
  "Hypertension (High Blood Pressure)",
  "Heart disease",
  "Asthma",
  "Cancer",
  "Stroke",
];

function FieldLabel({
  children,
  optional,
}: {
  children: React.ReactNode;
  optional?: boolean;
}) {
  return (
    <View style={styles.labelRow}>
      <Text style={styles.label}>{children}</Text>
      {optional ? <Text style={styles.optional}>OPTIONAL</Text> : null}
    </View>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;

  return (
    <Text accessibilityRole="alert" style={styles.fieldError}>
      {message}
    </Text>
  );
}

function Input({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  suffix,
  multiline,
  optional,
  error,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  keyboardType?: "default" | "numeric";
  suffix?: string;
  multiline?: boolean;
  optional?: boolean;
  error?: string;
}) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.field}>
      <FieldLabel optional={optional}>{label}</FieldLabel>
      <View style={[styles.inputWrap, multiline && styles.inputWrapMultiline]}>
        <TextInput
          keyboardType={keyboardType}
          multiline={multiline}
          onChangeText={onChangeText}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={placeholder}
          placeholderTextColor={colors.gray4}
          style={[
            styles.input,
            focused && styles.inputFocused,
            multiline && styles.multilineInput,
            suffix ? styles.inputWithSuffix : null,
          ]}
          textAlignVertical={multiline ? "top" : "center"}
          value={value}
        />
        {suffix ? <Text style={styles.suffix}>{suffix}</Text> : null}
      </View>
      <FieldError message={error} />
    </View>
  );
}

function ChoiceGroup({
  label,
  options,
  value,
  onChange,
  error,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  return (
    <View style={styles.field}>
      <FieldLabel>{label}</FieldLabel>
      <View style={styles.choiceRow}>
        {options.map((option) => {
          const selected = value === option;
          return (
            <Pressable
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              key={option}
              onPress={() => onChange(option)}
              style={({ pressed }) => [
                styles.choice,
                selected && styles.choiceSelected,
                pressed && styles.pressed,
              ]}
            >
              <Text
                style={[
                  styles.choiceText,
                  selected && styles.choiceTextSelected,
                ]}
              >
                {option}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <FieldError message={error} />
    </View>
  );
}

function SelectField({
  label,
  options,
  value,
  onChange,
  error,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <View style={[styles.field, expanded && styles.fieldExpanded]}>
      <FieldLabel>{label}</FieldLabel>

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        onPress={() => setExpanded((current) => !current)}
        style={({ pressed }) => [
          styles.selectButton,
          expanded && styles.inputFocused,
          pressed && styles.pressed,
        ]}
      >
        <Text
          numberOfLines={1}
          style={value ? styles.selectValue : styles.selectPlaceholder}
        >
          {value || `Select ${label.toLowerCase()}`}
        </Text>

        {expanded ? (
          <ChevronUp size={18} color={colors.primary} />
        ) : (
          <ChevronDown size={18} color={colors.textMuted} />
        )}
      </Pressable>

      {expanded && (
        <View style={styles.optionList}>
          {options.map((option) => {
            const selected = option === value;
            return (
              <Pressable
                key={option}
                onPress={() => {
                  onChange(option);
                  setExpanded(false);
                }}
                style={({ pressed }) => [
                  styles.option,
                  selected && styles.optionSelected,
                  pressed && styles.pressed,
                ]}
              >
                <Text
                  style={[
                    styles.optionText,
                    selected && styles.optionTextSelected,
                  ]}
                >
                  {option}
                </Text>

                {selected ? <Check size={16} color={colors.primary} /> : null}
              </Pressable>
            );
          })}
        </View>
      )}
      <FieldError message={error} />
    </View>
  );
}

function MultiSelectField({
  label,
  options,
  values,
  onToggle,
  error,
}: {
  label: string;
  options: string[];
  values: string[];
  onToggle: (value: string) => void;
  error?: string;
}) {
  return (
    <View style={styles.field}>
      <FieldLabel>{label}</FieldLabel>
      <Text style={styles.helperText}>Select all that apply</Text>
      <View style={styles.multiSelectGrid}>
        {options.map((option) => {
          const selected = values.includes(option);
          return (
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: selected }}
              key={option}
              onPress={() => onToggle(option)}
              style={({ pressed }) => [
                styles.multiSelectOption,
                selected && styles.multiSelectOptionSelected,
                pressed && styles.pressed,
              ]}
            >
              <View
                style={[styles.checkbox, selected && styles.checkboxSelected]}
              >
                {selected ? <Check size={11} color={colors.white} /> : null}
              </View>
              <Text
                style={[
                  styles.multiSelectText,
                  selected && styles.multiSelectTextSelected,
                ]}
              >
                {option}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <FieldError message={error} />
    </View>
  );
}

function SectionNavigation({
  activeSection,
  completedSections,
  compact,
  onSelect,
}: {
  activeSection: number;
  completedSections: boolean[];
  compact?: boolean;
  onSelect: (section: number) => void;
}) {
  const steps = sections.map((section, index) => {
    const active = activeSection === index;
    const done = completedSections[index] && !active;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected: active }}
        key={section.short}
        onPress={() => onSelect(index)}
        style={({ pressed }) => [
          compact ? styles.mobileNavItem : styles.sidebarNavItem,
          active &&
            (compact
              ? styles.mobileNavItemActive
              : styles.sidebarNavItemActive),
          pressed && styles.pressed,
        ]}
      >
        <View
          style={[
            compact ? styles.mobileStepCircle : styles.sidebarStepCircle,
            done && styles.stepCircleDone,
            active && styles.stepCircleActive,
          ]}
        >
          {done ? (
            <Check size={compact ? 12 : 15} color={colors.secondaryDark} />
          ) : (
            <Text style={[styles.stepNumber, active && styles.stepNumberActive]}>
              {index + 1}
            </Text>
          )}
        </View>
        <View style={compact ? undefined : styles.sidebarStepCopy}>
          {!compact ? (
            <Text
              style={[
                styles.sidebarStepLabel,
                active && styles.sidebarStepLabelActive,
              ]}
            >
              STEP 0{index + 1}
            </Text>
          ) : null}
          <Text
            numberOfLines={compact ? 1 : 2}
            style={[
              compact ? styles.mobileNavText : styles.sidebarStepTitle,
              active &&
                (compact
                  ? styles.mobileNavTextActive
                  : styles.sidebarStepTitleActive),
            ]}
          >
            {compact ? section.short : section.title}
          </Text>
        </View>
      </Pressable>
    );
  });

  if (compact) {
    return (
      <ScrollView
        contentContainerStyle={styles.mobileNavContent}
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.mobileNav}
      >
        {steps}
      </ScrollView>
    );
  }

  return <View style={styles.sidebarNav}>{steps}</View>;
}

function WhyModal({
  visible,
  onClose,
  sectionText,
}: {
  visible: boolean;
  onClose: () => void;
  sectionText: string;
}) {
  return (
    <Modal
      animationType="fade"
      onRequestClose={onClose}
      transparent
      visible={visible}
    >
      <View style={styles.modalOverlay}>
        <Pressable
          accessibilityLabel="Close"
          onPress={onClose}
          style={StyleSheet.absoluteFill}
        />

        <View style={styles.modalCard}>
          <View style={styles.eyebrowPill}>
            <Text style={styles.eyebrowText}>WHY WE ASK</Text>
          </View>
          <Text style={styles.modalTitle}>
            Why do we need this information?
          </Text>

          <Text style={styles.modalHeading}>For this section</Text>
          <Text style={styles.modalBody}>{sectionText}</Text>

          <Text style={styles.modalHeading}>Why accuracy matters</Text>
          <Text style={styles.modalBody}>
            Your digital twin is only as accurate as the baseline it is built
            from. If you are unsure about a detail, your best estimate is fine,
            and you can update your responses at any time from your account.
          </Text>

          <Pressable
            onPress={onClose}
            style={({ pressed }) => [
              styles.primaryButton,
              styles.modalButton,
              pressed && styles.buttonPressed,
            ]}
          >
            <Text style={styles.primaryButtonText}>Got it</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

export default function InitialDataForm() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const isWide = width >= 900;
  const isNarrowMeasurements = width < 680;

  const [activeSection, setActiveSection] = useState(0);
  const [form, setForm] = useState<FormData>(initialForm);
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [measurementSystem, setMeasurementSystem] = useState<
    "customary" | "metric"
  >("customary");
  const [heightFeet, setHeightFeet] = useState("");
  const [heightInches, setHeightInches] = useState("");
  const [heightCmInput, setHeightCmInput] = useState("");
  const [waistInput, setWaistInput] = useState("");
  const [whyVisible, setWhyVisible] = useState(false);
  const scrollRef = useRef<ScrollView>(null);
  const { getApiCredentials } = useAuth0();

  const update = (field: StringField, value: string) => {
    setFieldErrors((current) => {
      const remaining = { ...current };
      delete remaining[field];
      return remaining;
    });

    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const toggleCondition = (condition: string) => {
    setForm((current) => ({
      ...current,
      diagnosedConditions: current.diagnosedConditions.includes(condition)
        ? current.diagnosedConditions.filter((item) => item !== condition)
        : [...current.diagnosedConditions, condition],
    }));
  };

  const toggleRace = (race: string) => {
    setFieldErrors((current) => {
      const { race: _removed, ...remaining } = current;
      return remaining;
    });
    setForm((current) => {
      const preferNotToSay = "Prefer not to say";

      if (race === preferNotToSay) {
        return {
          ...current,
          race: current.race.includes(preferNotToSay) ? [] : [preferNotToSay],
        };
      }

      const selectedWithoutPreferNotToSay = current.race.filter(
        (item) => item !== preferNotToSay,
      );

      return {
        ...current,
        race: selectedWithoutPreferNotToSay.includes(race)
          ? selectedWithoutPreferNotToSay.filter((item) => item !== race)
          : [...selectedWithoutPreferNotToSay, race],
      };
    });
  };

  const updateHeight = (unit: "feet" | "inches" | "cm", value: string) => {
    if (unit === "feet") {
      setHeightFeet(value);
    } else if (unit === "inches") {
      setHeightInches(value);
    } else {
      setHeightCmInput(value);
    }

    setFieldErrors((current) => {
      const remaining = { ...current };
      delete remaining.heightCm;
      return remaining;
    });

    let heightCm = "";

    if (unit === "cm") {
      heightCm = value.trim() === "" ? "" : value;
    } else {
      const feet = Number(unit === "feet" ? value : heightFeet);
      const inches = Number(unit === "inches" ? value : heightInches);

      const feetEmpty =
        unit === "feet" ? value.trim() === "" : heightFeet.trim() === "";

      const inchesEmpty =
        unit === "inches" ? value.trim() === "" : heightInches.trim() === "";

      if (!feetEmpty || !inchesEmpty) {
        heightCm = String(Math.round((feet * 12 + inches) * 2.54));
      }
    }

    update("heightCm", heightCm);
  };

  const getDisplayedWeight = () => {
    if (form.weightKg === "") {
      return "";
    }

    const weightKg = Number(form.weightKg);

    if (!Number.isFinite(weightKg)) {
      return "";
    }

    if (measurementSystem === "customary") {
      return String(Math.round((weightKg / 0.45359237) * 10) / 10);
    }

    return form.weightKg;
  };

  const changeMeasurementSystem = (system: "customary" | "metric") => {
    if (system === measurementSystem) return;

    const heightCm = Number(form.heightCm);

    if (system === "metric") {
      setHeightCmInput(form.heightCm);
    } else if (form.heightCm !== "" && Number.isFinite(heightCm)) {
      const totalInches = Math.round(heightCm / 2.54);

      setHeightFeet(String(Math.floor(totalInches / 12)));
      setHeightInches(String(totalInches % 12));
    }

    setFieldErrors((current) => {
      const remaining = { ...current };
      delete remaining.heightCm;
      delete remaining.weightKg;
      delete remaining.waistCm;
      return remaining;
    });

    const waistCm = Number(form.waistCm);

    if (form.waistCm.trim() === "") {
      setWaistInput("");
    } else if (system === "metric") {
      setWaistInput(String(waistCm));
    } else {
      setWaistInput(String(Math.round((waistCm / 2.54) * 10) / 10));
    }

    setMeasurementSystem(system);
  };

  const goTo = (section: number) => {
    setActiveSection(section);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  const getSectionErrors = (sectionIndex: number): FieldErrors => {
    const required: StringField[][] = [
      ["heightCm", "weightKg", "region"],
      ["allergies"],
      ["bloodPressureMedication", "cholesterolMedication"],
      ["smoking", "alcohol", "recreationalDrugs", "exerciseHours", "sleepHours"],
      ["highBloodPressureHistory", "highCholesterolHistory"],
    ];

    const errors: FieldErrors = {};
    for (const field of required[sectionIndex]) {
      if (!form[field].trim()) {
        errors[field] = "This question is required.";
      }
    }

    if (sectionIndex === 0) {
      if (form.race.length === 0) {
        errors.race = "Select at least one option.";
      }

      const height = Number(form.heightCm.trim());
      const weight = Number(form.weightKg.trim());

      if (!errors.heightCm && (!Number.isFinite(height) || height <= 0)) {
        errors.heightCm = "Enter a valid height greater than zero.";
      }

      if (!errors.weightKg && (!Number.isFinite(weight) || weight <= 0)) {
        errors.weightKg = "Enter a weight greater than zero.";
      }

      if (form.waistCm.trim() !== "") {
        const waist = Number(form.waistCm.trim());
        if (!Number.isFinite(waist) || waist <= 0) {
          errors.waistCm = "Enter a waist circumference greater than zero.";
        }
      }
    }

    if (sectionIndex === 3) {
      const exercise = Number(form.exerciseHours);
      const sleep = Number(form.sleepHours);

      if (
        !errors.exerciseHours &&
        (!Number.isFinite(exercise) || exercise < 0 || exercise > 168)
      ) {
        errors.exerciseHours = "Enter 0 to 168 hours per week.";
      }
      if (
        !errors.sleepHours &&
        (!Number.isFinite(sleep) || sleep < 0 || sleep > 24)
      ) {
        errors.sleepHours = "Enter 0 to 24 hours per night.";
      }
    }

    return errors;
  };

  const completedSections = sections.map(
    (_, index) => Object.keys(getSectionErrors(index)).length === 0,
  );

  const validateCurrentSection = () => {
    const errors = getSectionErrors(activeSection);
    setFieldErrors(errors);

    return Object.keys(errors).length === 0;
  };

  const validateAllSections = () => {
    for (let index = 0; index < sections.length; index++) {
      const errors = getSectionErrors(index);
      if (Object.keys(errors).length > 0) {
        setFieldErrors(errors);
        goTo(index);
        return false;
      }
    }

    setFieldErrors({});
    return true;
  };

  const submitForm = async () => {
    if (isSubmitting || !validateAllSections()) return;

    const nullable = (value: string) => value.trim() || null;
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const credentials = await getApiCredentials(API_AUDIENCE);
      await updatePatientProfile(credentials.accessToken, {
        race: form.race,
        region: nullable(form.region),
        diagnosed_conditions: form.diagnosedConditions,
        other_condition: nullable(form.otherCondition),
        current_medications: nullable(form.currentMedications),
        blood_pressure_medication: nullable(form.bloodPressureMedication),
        blood_pressure_details: nullable(form.bloodPressureDetails),
        cholesterol_medication: nullable(form.cholesterolMedication),
        cholesterol_details: nullable(form.cholesterolDetails),
        alcohol: nullable(form.alcohol),
        smoking: nullable(form.smoking),
        recreational_drugs: nullable(form.recreationalDrugs),
        exercise_hours: nullable(form.exerciseHours),
        sleep_hours: nullable(form.sleepHours),
        high_blood_pressure_history: nullable(form.highBloodPressureHistory),
        high_cholesterol_history: nullable(form.highCholesterolHistory),
        baseline_height_cm: Number(form.heightCm),
        baseline_weight_kg: Number(form.weightKg),
        waist_cm: form.waistCm.trim() ? Number(form.waistCm) : null,
        allergies: nullable(form.allergies),
        medical_history: nullable(form.medicalHistory),
      });
      setSubmitted(true);
      scrollRef.current?.scrollTo({ y: 0, animated: true });
    } catch (error) {
      console.error("Patient intake submission failed:", error);
      setSubmitError(
        error instanceof Error
          ? error.message
          : "Could not save your information. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const continueForm = () => {
    if (!validateCurrentSection()) return;

    if (activeSection < sections.length - 1) {
      goTo(activeSection + 1);
      return;
    }

    void submitForm();
  };

  if (submitted) {
    return (
      <View style={[styles.container, !isWide && styles.mobileContainer]}>
        {isWide && <Navbar />}
        <View
          style={[
            styles.nonNavContent,
            !isWide && { paddingBottom: 76 + insets.bottom },
          ]}
        >
          <Header />
          <SafeAreaView style={styles.safeArea} edges={["bottom"]}>
            <StatusBar style="dark" />
            <View style={styles.successScreen}>
              <View style={styles.successCard}>
                <View style={styles.successIcon}>
                  <CheckCircle2 size={32} color={colors.secondaryDark} />
                </View>
                <View style={styles.eyebrowPill}>
                  <Text style={styles.eyebrowText}>INTAKE COMPLETE</Text>
                </View>
                <Text style={styles.successTitle}>
                  Your health baseline is saved.
                </Text>
                <Text style={styles.successCopy}>
                  Your digital twin now has the baseline measurements and
                  history it needs. Head to your dashboard to explore your
                  biomarkers and forecasts.
                </Text>
                <View style={styles.successActions}>
                  <Pressable
                    onPress={() => router.replace("/user/dashboard")}
                    style={({ pressed }) => [
                      styles.primaryButton,
                      pressed && styles.buttonPressed,
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel="Go to Dashboard"
                  >
                    <Text style={styles.primaryButtonText}>Go to Dashboard</Text>
                    <ArrowRight size={16} color={colors.white} />
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      setSubmitted(false);
                      goTo(0);
                    }}
                    style={({ pressed }) => [
                      styles.secondaryButton,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={styles.secondaryButtonText}>
                      Edit responses
                    </Text>
                  </Pressable>
                </View>
              </View>
            </View>
          </SafeAreaView>
        </View>
        {!isWide && <Navbar />}
      </View>
    );
  }

  const section = sections[activeSection];

  return (
    <View style={[styles.container, !isWide && styles.mobileContainer]}>
      {isWide && <Navbar />}
      <WhyModal
        visible={whyVisible}
        onClose={() => setWhyVisible(false)}
        sectionText={whyContent[activeSection]}
      />
      <View
        style={[
          styles.nonNavContent,
          !isWide && { paddingBottom: 76 + insets.bottom },
        ]}
      >
        <Header />
        <SafeAreaView style={styles.safeArea} edges={["bottom"]}>
          <View style={styles.contentShell}>
            {isWide ? (
              <View style={styles.sidebar}>
                <LinearGradient
                  colors={[colors.heroTop, colors.heroBottom]}
                  start={{ x: 0.1, y: 0 }}
                  end={{ x: 0.9, y: 1 }}
                  style={styles.sidebarHero}
                >
                  <View style={styles.heroBadge}>
                    <View style={styles.heroBadgeDot} />
                    <Text style={styles.sidebarEyebrow}>
                      NEW PATIENT INTAKE
                    </Text>
                  </View>
                  <Text style={styles.sidebarTitle}>
                    Help us calibrate your twin.
                  </Text>
                  <Text style={styles.sidebarDescription}>
                    Five short sections personalize your cardiovascular baseline.
                  </Text>
                </LinearGradient>

                <SectionNavigation
                  activeSection={activeSection}
                  completedSections={completedSections}
                  onSelect={goTo}
                />
              </View>
            ) : null}

            <KeyboardAvoidingView
              behavior={Platform.OS === "ios" ? "padding" : undefined}
              keyboardVerticalOffset={Platform.OS === "ios" ? 8 : 0}
              style={styles.flex}
            >
              <ScrollView
                contentContainerStyle={[
                  styles.scrollContent,
                  isWide && styles.desktopScrollContent,
                ]}
                keyboardShouldPersistTaps="handled"
                ref={scrollRef}
                showsVerticalScrollIndicator={false}
              >
                {!isWide ? (
                  <SectionNavigation
                    activeSection={activeSection}
                    completedSections={completedSections}
                    compact
                    onSelect={goTo}
                  />
                ) : null}

                <View style={styles.progressMeta}>
                  <Text style={styles.progressStep}>
                    STEP {activeSection + 1} OF {sections.length}
                  </Text>
                  <Text style={styles.progressLabel}>{section.short}</Text>
                </View>
                <View style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        width: `${((activeSection + 1) / sections.length) * 100}%`,
                      },
                    ]}
                  />
                </View>

                <View style={styles.card}>
                  <View style={styles.eyebrowPill}>
                    <Text style={styles.eyebrowText}>
                      STEP 0{activeSection + 1}
                    </Text>
                  </View>
                  <Text style={styles.title}>{section.title}</Text>
                  <Text style={styles.description}>{section.description}</Text>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setWhyVisible(true)}
                    style={({ pressed }) => [
                      styles.whyLink,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Info size={15} color={colors.primary} />
                    <Text style={styles.whyLinkText}>
                      Why do we need this information?
                    </Text>
                  </Pressable>
                  <View style={styles.divider} />

                  {activeSection === 0 ? (
                    <>
                      <View style={styles.measurementHeader}>
                        <Text style={styles.measurementTitle}>
                          Measurements
                        </Text>

                        <View style={styles.unitToggle}>
                          {(["customary", "metric"] as const).map((system) => {
                            const selected = measurementSystem === system;
                            return (
                              <Pressable
                                accessibilityRole="button"
                                accessibilityState={{ selected }}
                                key={system}
                                onPress={() => changeMeasurementSystem(system)}
                                style={[
                                  styles.unitToggleButton,
                                  selected && styles.unitToggleButtonActive,
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.unitToggleText,
                                    selected && styles.unitToggleTextActive,
                                  ]}
                                >
                                  {system === "customary"
                                    ? "Customary"
                                    : "Metric"}
                                </Text>
                              </Pressable>
                            );
                          })}
                        </View>
                      </View>

                      <View
                        style={[
                          styles.measurementRow,
                          isNarrowMeasurements && styles.measurementRowCompact,
                        ]}
                      >
                        <View style={styles.heightField}>
                          <FieldLabel>Height</FieldLabel>
                          <View style={styles.heightInputs}>
                            {measurementSystem === "customary" ? (
                              <>
                                <View style={styles.heightInputWrap}>
                                  <TextInput
                                    accessibilityLabel="Height in feet"
                                    keyboardType="numeric"
                                    onChangeText={(value) =>
                                      updateHeight("feet", value)
                                    }
                                    placeholder="5"
                                    placeholderTextColor={colors.gray4}
                                    style={styles.heightInput}
                                    value={heightFeet}
                                  />
                                  <Text style={styles.suffix}>ft</Text>
                                </View>

                                <View style={styles.heightInputWrap}>
                                  <TextInput
                                    accessibilityLabel="Height in inches"
                                    keyboardType="numeric"
                                    onChangeText={(value) =>
                                      updateHeight("inches", value)
                                    }
                                    placeholder="8"
                                    placeholderTextColor={colors.gray4}
                                    style={styles.heightInput}
                                    value={heightInches}
                                  />
                                  <Text style={styles.suffix}>in</Text>
                                </View>
                              </>
                            ) : (
                              <View style={styles.heightInputWrap}>
                                <TextInput
                                  accessibilityLabel="Height in centimeters"
                                  keyboardType="numeric"
                                  onChangeText={(value) =>
                                    updateHeight("cm", value)
                                  }
                                  placeholder="173"
                                  placeholderTextColor={colors.gray4}
                                  style={styles.heightInput}
                                  value={heightCmInput}
                                />
                                <Text style={styles.suffix}>cm</Text>
                              </View>
                            )}
                          </View>

                          <FieldError message={fieldErrors.heightCm} />
                        </View>

                        <View style={styles.measurementField}>
                          <Input
                            keyboardType="numeric"
                            label="Weight"
                            onChangeText={(value) => {
                              const enteredWeight = Number(value);
                              update(
                                "weightKg",
                                value.trim() === ""
                                  ? ""
                                  : String(
                                      measurementSystem === "customary"
                                        ? enteredWeight * 0.45359237
                                        : enteredWeight,
                                    ),
                              );
                            }}
                            placeholder={
                              measurementSystem === "metric" ? "75" : "165"
                            }
                            value={getDisplayedWeight()}
                            error={fieldErrors.weightKg}
                            suffix={
                              measurementSystem === "metric" ? "kg" : "lbs"
                            }
                          />
                        </View>

                        <View style={styles.measurementField}>
                          <Input
                            label="Waist"
                            value={waistInput}
                            onChangeText={(value) => {
                              setWaistInput(value);
                              const enteredWaist = Number(value);

                              update(
                                "waistCm",
                                value.trim() === ""
                                  ? ""
                                  : String(
                                      measurementSystem === "customary"
                                        ? enteredWaist * 2.54
                                        : enteredWaist,
                                    ),
                              );
                            }}
                            placeholder={
                              measurementSystem === "metric" ? "76" : "30"
                            }
                            keyboardType="numeric"
                            optional
                            error={fieldErrors.waistCm}
                            suffix={measurementSystem === "metric" ? "cm" : "in"}
                          />
                        </View>
                      </View>

                      <MultiSelectField
                        label="Race"
                        options={raceOptions}
                        values={form.race}
                        onToggle={toggleRace}
                        error={fieldErrors.race}
                      />
                      <SelectField
                        label="Geographical region"
                        options={regionOptions}
                        value={form.region}
                        onChange={(value) => update("region", value)}
                        error={fieldErrors.region}
                      />
                    </>
                  ) : null}

                  {activeSection === 1 ? (
                    <>
                      <Input
                        label="Allergies"
                        value={form.allergies}
                        onChangeText={(value) => update("allergies", value)}
                        placeholder='List allergies and reactions, or enter "None"'
                        multiline
                        error={fieldErrors.allergies}
                      />
                      <Input
                        label="Past medical history"
                        value={form.medicalHistory}
                        onChangeText={(value) =>
                          update("medicalHistory", value)
                        }
                        placeholder="Previous illnesses, surgeries, or hospital stays"
                        multiline
                        optional
                      />
                      <View style={styles.field}>
                        <FieldLabel optional>Diagnosed conditions</FieldLabel>
                        <Text style={styles.helperText}>
                          Select all that apply
                        </Text>
                        <View style={styles.conditionGrid}>
                          {conditions.map((condition) => {
                            const selected =
                              form.diagnosedConditions.includes(condition);
                            return (
                              <Pressable
                                key={condition}
                                onPress={() => toggleCondition(condition)}
                                style={({ pressed }) => [
                                  styles.condition,
                                  selected && styles.conditionSelected,
                                  pressed && styles.pressed,
                                ]}
                              >
                                <View
                                  style={[
                                    styles.checkbox,
                                    selected && styles.checkboxSelected,
                                  ]}
                                >
                                  {selected ? (
                                    <Check size={11} color={colors.white} />
                                  ) : null}
                                </View>
                                <Text
                                  style={[
                                    styles.conditionText,
                                    selected && styles.conditionTextSelected,
                                  ]}
                                >
                                  {condition}
                                </Text>
                              </Pressable>
                            );
                          })}
                        </View>
                      </View>
                      <Input
                        label="Other diagnosed conditions"
                        value={form.otherCondition}
                        onChangeText={(value) =>
                          update("otherCondition", value)
                        }
                        placeholder="Add another condition"
                        optional
                      />
                    </>
                  ) : null}

                  {activeSection === 2 ? (
                    <>
                      <Input
                        label="Current medications (separate with a comma)"
                        value={form.currentMedications}
                        onChangeText={(value) =>
                          update("currentMedications", value)
                        }
                        placeholder="Example: Metformin, Bupropion"
                        multiline
                        optional
                      />
                      <ChoiceGroup
                        label="Do you take blood pressure medication?"
                        options={["Yes", "No", "Not sure"]}
                        value={form.bloodPressureMedication}
                        onChange={(value) =>
                          update("bloodPressureMedication", value)
                        }
                        error={fieldErrors.bloodPressureMedication}
                      />
                      <Input
                        label="Blood pressure medication details"
                        value={form.bloodPressureDetails}
                        onChangeText={(value) =>
                          update("bloodPressureDetails", value)
                        }
                        placeholder="Medication name and dosage"
                        optional
                      />
                      <ChoiceGroup
                        label="Do you take cholesterol-lowering medication?"
                        options={["Yes", "No", "Not sure"]}
                        value={form.cholesterolMedication}
                        onChange={(value) =>
                          update("cholesterolMedication", value)
                        }
                        error={fieldErrors.cholesterolMedication}
                      />
                      <Input
                        label="Cholesterol medication details"
                        value={form.cholesterolDetails}
                        onChangeText={(value) =>
                          update("cholesterolDetails", value)
                        }
                        placeholder="Medication name and dosage"
                        optional
                      />
                    </>
                  ) : null}

                  {activeSection === 3 ? (
                    <>
                      <ChoiceGroup
                        label="Do you smoke?"
                        options={["No", "Yes", "Previously"]}
                        value={form.smoking}
                        onChange={(value) => update("smoking", value)}
                        error={fieldErrors.smoking}
                      />
                      <ChoiceGroup
                        label="Do you consume alcohol?"
                        options={["No", "Yes", "Occasionally"]}
                        value={form.alcohol}
                        onChange={(value) => update("alcohol", value)}
                        error={fieldErrors.alcohol}
                      />
                      <ChoiceGroup
                        label="Do you use recreational drugs?"
                        options={["No", "Yes"]}
                        value={form.recreationalDrugs}
                        onChange={(value) => update("recreationalDrugs", value)}
                        error={fieldErrors.recreationalDrugs}
                      />
                      <Input
                        label="How many hours per week do you exercise?"
                        value={form.exerciseHours}
                        onChangeText={(value) => update("exerciseHours", value)}
                        placeholder="0"
                        keyboardType="numeric"
                        suffix="hours"
                        error={fieldErrors.exerciseHours}
                      />
                      <Input
                        label="How much sleep do you get per night?"
                        value={form.sleepHours}
                        onChangeText={(value) => update("sleepHours", value)}
                        placeholder="0"
                        keyboardType="numeric"
                        suffix="hours"
                        error={fieldErrors.sleepHours}
                      />
                    </>
                  ) : null}

                  {activeSection === 4 ? (
                    <>
                      <ChoiceGroup
                        label="History of high blood pressure?"
                        options={["No", "Yes", "Not sure"]}
                        value={form.highBloodPressureHistory}
                        onChange={(value) =>
                          update("highBloodPressureHistory", value)
                        }
                        error={fieldErrors.highBloodPressureHistory}
                      />
                      <ChoiceGroup
                        label="History of high cholesterol?"
                        options={["No", "Yes", "Not sure"]}
                        value={form.highCholesterolHistory}
                        onChange={(value) =>
                          update("highCholesterolHistory", value)
                        }
                        error={fieldErrors.highCholesterolHistory}
                      />
                      <View style={styles.reviewNote}>
                        <View style={styles.reviewHeader}>
                          <Sparkles size={16} color={colors.secondaryDark} />
                          <Text style={styles.reviewTitle}>
                            Ready to submit your baseline
                          </Text>
                        </View>
                        <Text style={styles.reviewText}>
                          You can revisit any previous step from the navigation
                          menu before completing your intake.
                        </Text>
                      </View>
                    </>
                  ) : null}

                  {submitError ? (
                    <View accessibilityRole="alert" style={styles.submitErrorBox}>
                      <Text style={styles.submitError}>{submitError}</Text>
                    </View>
                  ) : null}

                  <View style={styles.actions}>
                    {activeSection > 0 ? (
                      <Pressable
                        onPress={() => goTo(activeSection - 1)}
                        style={({ pressed }) => [
                          styles.backButton,
                          pressed && styles.pressed,
                        ]}
                      >
                        <ArrowLeft size={16} color={colors.textMid} />
                        <Text style={styles.backText}>Back</Text>
                      </Pressable>
                    ) : (
                      <View />
                    )}
                    <Pressable
                      disabled={isSubmitting}
                      onPress={continueForm}
                      style={({ pressed }) => [
                        styles.primaryButton,
                        (pressed || isSubmitting) && styles.buttonPressed,
                      ]}
                    >
                      {isSubmitting ? (
                        <ActivityIndicator size="small" color={colors.white} />
                      ) : null}
                      <Text style={styles.primaryButtonText}>
                        {activeSection === sections.length - 1
                          ? isSubmitting
                            ? "Submitting..."
                            : "Submit intake"
                          : "Save & continue"}
                      </Text>
                      {!isSubmitting ? (
                        <ArrowRight size={16} color={colors.white} />
                      ) : null}
                    </Pressable>
                  </View>
                </View>

                <Text style={styles.footerNote}>
                  Your information is encrypted and used strictly to calibrate
                  your Me² digital twin.
                </Text>
              </ScrollView>
            </KeyboardAvoidingView>
          </View>
        </SafeAreaView>
        <Footer />
      </View>
      {!isWide && <Navbar />}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: {
    flex: 1,
    flexDirection: "row",
    backgroundColor: colors.background,
  },
  mobileContainer: {
    flexDirection: "column",
  },
  safeArea: {
    backgroundColor: colors.bg,
    flex: 1,
  },
  nonNavContent: {
    flex: 1,
    minWidth: 0,
  },
  contentShell: {
    flex: 1,
    flexDirection: "row",
  },

  sidebar: {
    backgroundColor: colors.surface,
    borderRightColor: colors.border,
    borderRightWidth: 1,
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 24,
    width: 310,
    gap: 18,
  },
  sidebarHero: {
    borderRadius: 16,
    padding: 20,
    gap: 8,
  },
  heroBadge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255, 255, 255, 0.14)",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginBottom: 4,
  },
  heroBadgeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.secondaryLight,
  },
  sidebarEyebrow: {
    fontFamily: fonts.bold,
    color: colors.onDarkEyebrow,
    fontSize: 10,
    letterSpacing: 1,
  },
  sidebarTitle: {
    fontFamily: fonts.bold,
    color: colors.white,
    fontSize: 22,
    lineHeight: 28,
  },
  sidebarDescription: {
    fontFamily: fonts.regular,
    color: colors.onDark,
    fontSize: fontsize.xs,
    lineHeight: 18,
  },
  sidebarNav: {
    gap: 6,
  },
  sidebarNavItem: {
    alignItems: "center",
    borderRadius: 12,
    flexDirection: "row",
    minHeight: 54,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  sidebarNavItemActive: {
    backgroundColor: colors.panel,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
  },
  sidebarStepCircle: {
    alignItems: "center",
    backgroundColor: colors.cardSoft,
    borderColor: colors.inputBorder,
    borderRadius: 18,
    borderWidth: 1,
    height: 36,
    justifyContent: "center",
    width: 36,
  },
  stepCircleDone: {
    backgroundColor: colors.secondarySoft,
    borderColor: colors.secondary,
  },
  stepCircleActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  stepNumber: {
    fontFamily: fonts.bold,
    color: colors.textMuted,
    fontSize: fontsize.xs,
  },
  stepNumberActive: {
    color: colors.white,
  },
  sidebarStepCopy: {
    flex: 1,
    marginLeft: 12,
  },
  sidebarStepLabel: {
    fontFamily: fonts.bold,
    color: colors.gray4,
    fontSize: 10,
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  sidebarStepLabelActive: {
    color: colors.primary,
  },
  sidebarStepTitle: {
    fontFamily: fonts.regular,
    color: colors.textMuted,
    fontSize: fontsize.sm,
    lineHeight: 18,
  },
  sidebarStepTitleActive: {
    fontFamily: fonts.bold,
    color: colors.primaryDark,
  },

  mobileNav: {
    marginBottom: 16,
    marginHorizontal: -16,
    flexGrow: 0,
  },
  mobileNavContent: {
    gap: 8,
    paddingHorizontal: 16,
  },
  mobileNavItem: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: "row",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  mobileNavItemActive: {
    backgroundColor: colors.panel,
    borderColor: colors.primary,
  },
  mobileStepCircle: {
    alignItems: "center",
    backgroundColor: colors.cardSoft,
    borderColor: colors.inputBorder,
    borderRadius: 12,
    borderWidth: 1,
    height: 24,
    justifyContent: "center",
    width: 24,
  },
  mobileNavText: {
    fontFamily: fonts.regular,
    color: colors.textMuted,
    fontSize: fontsize.xs,
    marginRight: 2,
  },
  mobileNavTextActive: {
    fontFamily: fonts.bold,
    color: colors.primaryDark,
  },

  scrollContent: {
    paddingBottom: 36,
    paddingHorizontal: 16,
    paddingTop: 20,
  },
  desktopScrollContent: {
    alignSelf: "center",
    maxWidth: 740,
    paddingHorizontal: 32,
    paddingTop: 32,
    width: "100%",
  },

  progressMeta: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  progressStep: {
    fontFamily: fonts.bold,
    color: colors.textMuted,
    fontSize: fontsize.xs,
    letterSpacing: 0.8,
  },
  progressLabel: {
    fontFamily: fonts.bold,
    color: colors.primary,
    fontSize: fontsize.xs,
  },
  progressTrack: {
    backgroundColor: colors.gray5,
    borderRadius: 4,
    height: 6,
    marginBottom: 20,
    overflow: "hidden",
  },
  progressFill: {
    backgroundColor: colors.primary,
    borderRadius: 4,
    height: 6,
  },

  fieldError: {
    fontFamily: fonts.regular,
    color: colors.error,
    fontSize: fontsize.xs,
    lineHeight: 16,
    marginTop: 6,
  },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 24,
    paddingVertical: 28,
    shadowColor: colors.black1,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 16,
    elevation: 2,
  },
  eyebrowPill: {
    alignSelf: "flex-start",
    backgroundColor: colors.primarySoft,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginBottom: 10,
  },
  eyebrowText: {
    fontFamily: fonts.bold,
    color: colors.primary,
    fontSize: fontsize.xs,
    letterSpacing: 0.8,
  },
  title: {
    fontFamily: fonts.bold,
    color: colors.black1,
    fontSize: fontsize.xxl,
    lineHeight: 32,
  },
  description: {
    fontFamily: fonts.regular,
    color: colors.textMuted,
    fontSize: fontsize.sm,
    lineHeight: 20,
    marginTop: 6,
  },
  divider: {
    backgroundColor: colors.divider,
    height: 1,
    marginBottom: 24,
    marginTop: 20,
  },
  field: {
    marginBottom: 20,
  },
  fieldExpanded: {
    zIndex: 1000,
    elevation: 1000,
  },
  labelRow: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  label: {
    fontFamily: fonts.bold,
    color: colors.textMid,
    flex: 1,
    fontSize: fontsize.sm,
    lineHeight: 18,
  },
  optional: {
    fontFamily: fonts.bold,
    color: colors.gray4,
    fontSize: 10,
    letterSpacing: 0.6,
  },
  measurementHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 14,
  },

  whyLink: {
    alignItems: "center",
    alignSelf: "flex-start",
    flexDirection: "row",
    gap: 6,
    marginTop: 12,
  },
  whyLinkText: {
    fontFamily: fonts.bold,
    color: colors.primary,
    fontSize: fontsize.xs,
    textDecorationLine: "underline",
  },
  modalOverlay: {
    alignItems: "center",
    backgroundColor: "rgba(15, 28, 95, 0.45)",
    flex: 1,
    justifyContent: "center",
    padding: 20,
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    maxWidth: 480,
    paddingHorizontal: 24,
    paddingVertical: 28,
    width: "100%",
  },
  modalTitle: {
    fontFamily: fonts.bold,
    color: colors.black1,
    fontSize: fontsize.xl,
    lineHeight: 28,
    marginBottom: 14,
  },
  modalHeading: {
    fontFamily: fonts.bold,
    color: colors.textMid,
    fontSize: fontsize.sm,
    marginBottom: 4,
    marginTop: 10,
  },
  modalBody: {
    fontFamily: fonts.regular,
    color: colors.textMuted,
    fontSize: fontsize.sm,
    lineHeight: 20,
  },
  modalButton: {
    marginTop: 24,
    alignSelf: "stretch",
  },

  measurementTitle: {
    fontFamily: fonts.bold,
    color: colors.textMid,
    fontSize: fontsize.md,
  },
  measurementField: {
    flex: 1,
    minWidth: 0,
  },
  unitToggle: {
    backgroundColor: colors.panel,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    flexDirection: "row",
    padding: 3,
  },
  unitToggleButton: {
    borderRadius: 7,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  unitToggleButtonActive: {
    backgroundColor: colors.primary,
  },
  unitToggleText: {
    fontFamily: fonts.bold,
    color: colors.textMid,
    fontSize: fontsize.xs,
  },
  unitToggleTextActive: {
    color: colors.white,
  },
  measurementRow: {
    flexDirection: "row",
    gap: 14,
    marginBottom: 4,
    zIndex: 10,
  },
  measurementRowCompact: {
    flexDirection: "column",
    gap: 0,
  },
  heightField: {
    flex: 1.3,
    marginBottom: 20,
  },
  heightInputs: {
    flexDirection: "row",
    gap: 8,
  },
  heightInputWrap: {
    flex: 1,
    position: "relative",
  },
  heightInput: {
    backgroundColor: colors.cardSoft,
    borderColor: colors.inputBorder,
    borderRadius: 12,
    borderWidth: 1,
    color: colors.text,
    fontFamily: fonts.regular,
    fontSize: fontsize.md,
    height: 48,
    paddingLeft: 12,
    paddingRight: 34,
  },
  inputWrap: {
    position: "relative",
  },
  inputWrapMultiline: {
    minHeight: 104,
  },
  input: {
    backgroundColor: colors.cardSoft,
    borderColor: colors.inputBorder,
    borderRadius: 12,
    borderWidth: 1,
    color: colors.text,
    fontFamily: fonts.regular,
    fontSize: fontsize.md,
    height: 48,
    paddingHorizontal: 14,
  },
  inputFocused: {
    borderColor: colors.primary,
    backgroundColor: colors.surface,
  },
  multilineInput: {
    height: 104,
    lineHeight: 20,
    paddingTop: 12,
  },
  inputWithSuffix: {
    paddingRight: 55,
  },
  suffix: {
    fontFamily: fonts.bold,
    color: colors.textMuted,
    fontSize: fontsize.xs,
    position: "absolute",
    right: 12,
    top: 16,
  },

  choiceRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  choice: {
    alignItems: "center",
    backgroundColor: colors.cardSoft,
    borderColor: colors.inputBorder,
    borderRadius: 12,
    borderWidth: 1.5,
    flexGrow: 1,
    minWidth: 90,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  choiceSelected: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
  },
  choiceText: {
    fontFamily: fonts.bold,
    color: colors.textMid,
    fontSize: fontsize.sm,
  },
  choiceTextSelected: {
    color: colors.primaryDark,
  },
  pressed: {
    opacity: 0.78,
  },

  selectButton: {
    alignItems: "center",
    backgroundColor: colors.cardSoft,
    borderColor: colors.inputBorder,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: "row",
    height: 48,
    justifyContent: "space-between",
    paddingHorizontal: 14,
    zIndex: 1,
  },
  selectPlaceholder: {
    fontFamily: fonts.regular,
    color: colors.gray4,
    flex: 1,
    fontSize: fontsize.md,
  },
  selectValue: {
    fontFamily: fonts.regular,
    color: colors.text,
    flex: 1,
    fontSize: fontsize.md,
  },
  optionList: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 12,
    borderWidth: 1,
    position: "absolute",
    top: 76,
    left: 0,
    right: 0,
    zIndex: 1000,
    elevation: 10,
    shadowColor: colors.black1,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
  },
  option: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderBottomColor: colors.divider,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    justifyContent: "space-between",
    padding: 13,
  },
  optionSelected: {
    backgroundColor: colors.panel,
  },
  optionText: {
    fontFamily: fonts.regular,
    color: colors.textMid,
    flex: 1,
    fontSize: fontsize.sm,
  },
  optionTextSelected: {
    fontFamily: fonts.bold,
    color: colors.primaryDark,
  },

  helperText: {
    fontFamily: fonts.regular,
    color: colors.textMuted,
    fontSize: fontsize.xs,
    marginBottom: 10,
    marginTop: -4,
  },
  multiSelectGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  multiSelectOption: {
    alignItems: "center",
    backgroundColor: colors.cardSoft,
    borderColor: colors.inputBorder,
    borderRadius: 12,
    borderWidth: 1.5,
    flexDirection: "row",
    minHeight: 44,
    padding: 11,
    flexBasis: "48%",
    flexGrow: 1,
    flexShrink: 1,
  },
  multiSelectOptionSelected: {
    backgroundColor: colors.panel,
    borderColor: colors.primary,
  },
  multiSelectText: {
    fontFamily: fonts.regular,
    color: colors.textMid,
    flex: 1,
    fontSize: fontsize.xs,
    lineHeight: 16,
  },
  multiSelectTextSelected: {
    fontFamily: fonts.bold,
    color: colors.primaryDark,
  },

  conditionGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  condition: {
    alignItems: "center",
    backgroundColor: colors.cardSoft,
    borderColor: colors.inputBorder,
    borderRadius: 12,
    borderWidth: 1.5,
    flexDirection: "row",
    padding: 12,
    flexBasis: "48%",
    flexGrow: 1,
    flexShrink: 1,
  },
  conditionSelected: {
    backgroundColor: colors.panel,
    borderColor: colors.primary,
  },
  checkbox: {
    alignItems: "center",
    borderColor: colors.inputBorder,
    borderRadius: 5,
    borderWidth: 1.5,
    height: 18,
    justifyContent: "center",
    marginRight: 9,
    width: 18,
    backgroundColor: colors.surface,
  },
  checkboxSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  conditionText: {
    fontFamily: fonts.regular,
    color: colors.textMid,
    flex: 1,
    fontSize: fontsize.xs,
  },
  conditionTextSelected: {
    fontFamily: fonts.bold,
    color: colors.primaryDark,
  },

  reviewNote: {
    backgroundColor: colors.secondarySoft,
    borderWidth: 1,
    borderColor: colors.secondary,
    borderRadius: 12,
    marginTop: 4,
    padding: 15,
  },
  reviewHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 4,
  },
  reviewTitle: {
    fontFamily: fonts.bold,
    color: colors.secondaryDark,
    fontSize: fontsize.sm,
  },
  reviewText: {
    fontFamily: fonts.regular,
    color: colors.textMid,
    fontSize: fontsize.xs,
    lineHeight: 18,
  },

  actions: {
    alignItems: "center",
    borderTopColor: colors.divider,
    borderTopWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 12,
    paddingTop: 22,
  },
  submitErrorBox: {
    backgroundColor: colors.error + "14",
    borderColor: colors.error,
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginTop: 8,
  },
  submitError: {
    fontFamily: fonts.regular,
    color: colors.error,
    fontSize: fontsize.sm,
  },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 12,
  },
  backText: {
    fontFamily: fonts.bold,
    color: colors.textMid,
    fontSize: fontsize.sm,
  },
  primaryButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.primary,
    borderRadius: 12,
    justifyContent: "center",
    minHeight: 48,
    paddingHorizontal: 20,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 2,
  },
  primaryButtonText: {
    fontFamily: fonts.bold,
    color: colors.white,
    fontSize: fontsize.sm,
  },
  secondaryButton: {
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    minHeight: 46,
    paddingHorizontal: 20,
  },
  secondaryButtonText: {
    fontFamily: fonts.bold,
    color: colors.textMid,
    fontSize: fontsize.sm,
  },
  buttonPressed: {
    backgroundColor: colors.primaryDark,
    opacity: 0.92,
  },

  footerNote: {
    fontFamily: fonts.regular,
    color: colors.textMuted,
    fontSize: fontsize.xs,
    lineHeight: 16,
    paddingHorizontal: 20,
    paddingTop: 18,
    textAlign: "center",
  },
  successScreen: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
    padding: 20,
  },
  successCard: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 20,
    borderWidth: 1,
    maxWidth: 520,
    paddingHorizontal: 30,
    paddingVertical: 44,
    shadowColor: colors.black1,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.07,
    shadowRadius: 24,
    width: "100%",
    elevation: 4,
  },
  successIcon: {
    alignItems: "center",
    backgroundColor: colors.secondarySoft,
    borderRadius: 32,
    height: 64,
    justifyContent: "center",
    marginBottom: 20,
    width: 64,
  },
  successTitle: {
    fontFamily: fonts.bold,
    color: colors.black1,
    fontSize: fontsize.xxl,
    lineHeight: 32,
    textAlign: "center",
  },
  successCopy: {
    fontFamily: fonts.regular,
    color: colors.textMuted,
    fontSize: fontsize.sm,
    lineHeight: 21,
    marginBottom: 26,
    marginTop: 10,
    textAlign: "center",
  },
  successActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    justifyContent: "center",
  },
});
