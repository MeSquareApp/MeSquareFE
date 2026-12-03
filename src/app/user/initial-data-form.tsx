/**
 * file generated with Figma AI and altered for optimal content.
 */

// TODO: Explain to the user why we need this info
// TODO: emphasize the importance of entering accurate data
import { StatusBar } from "expo-status-bar";
import React, { useRef, useState } from "react";
import {
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
    Modal,
    Dimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@react-native-vector-icons/ionicons";
import { colors }          from "@/theme/color";
import { fonts, fontsize } from "@/theme/typography";
import Header from "@/components/Header";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { API_AUDIENCE, updatePatientProfile } from "@/services/api";
import { useAuth0 } from "react-native-auth0";

type FormData = {
    heightCm:                 string;
    weightKg:                 string;
    waistCm:                  string;
    race:                     string[];
    region:                   string;
    allergies:                string;
    medicalHistory:           string;
    diagnosedConditions:      string[];
    otherCondition:           string;
    currentMedications:       string;
    bloodPressureMedication:  string;
    bloodPressureDetails:     string;
    cholesterolMedication:    string;
    cholesterolDetails:       string;
    smoking:                  string;
    alcohol:                  string;
    recreationalDrugs:        string;
    exerciseHours:            string;
    sleepHours:               string;
    highBloodPressureHistory: string;
    highCholesterolHistory:   string;
};

type StringField = Exclude<keyof FormData, "diagnosedConditions" | "race">;
type FieldErrors = Partial<Record<StringField | "race", string>>;

const initialForm: FormData = {
    heightCm:                 "",
    weightKg:                 "",
    waistCm:                  "",
    race:                     [],
    region:                   "",
    allergies:                "",
    medicalHistory:           "",
    diagnosedConditions:      [],
    otherCondition:           "",
    currentMedications:       "",
    bloodPressureMedication:  "",
    bloodPressureDetails:     "",
    cholesterolMedication:    "",
    cholesterolDetails:       "",
    smoking:                  "",
    alcohol:                  "",
    recreationalDrugs:        "",
    exerciseHours:            "",
    sleepHours:               "",
    highBloodPressureHistory: "",
    highCholesterolHistory:   "",
};

const sections = [
    { short: "Personal", title: "Personal information", description: "Let’s start with a few details about you." },
    {
        short:       "History",
        title:       "Medical history",
        description: "Share any health details that may help us build your twin",
    },
    {
        short:       "Medications",
        title:       "Medications",
        description: "List what medications you currently take.",
    },
    {
        short:       "Lifestyle",
        title:       "Lifestyle factors",
        description: "These everyday habits provide useful context for your overall health.",
    },
    {
        short:       "Heart health",
        title:       "Cardiovascular health",
        description: "One last section about your heart health history.",
    },
];

// this is the text that appears when the user clicks on the "Why do we ask this?" link
const whyContent = [
    // Personal
    "Your height, weight, waist circumference, race, and region help us set a baseline for your digital twin.",
     "Body measurements and background can affect how health indicators are interpreted, so this lets your twin reflect you rather than a generic average.",
     "Providing us with as much information as possible ensures that your twin is as accurate and personalized as it can be.",
    // History
    "Allergies, past medical history, and diagnosed conditions shape your overall health picture. Without them, your twin could miss factors that matter for you.",
    // Medications
    "Medications can change things like blood pressure and cholesterol. Knowing what you take helps us interpret your health data correctly.",
    // Lifestyle
    "Smoking, alcohol, exercise, and sleep are everyday habits that influence your long-term health. They give your twin context about how you live.",
    // Heart health
    "Your history with blood pressure and cholesterol is an important part of understanding cardiovascular health.",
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

const regionOptions = ["North America", "Australia and the Pacific", "East and Southeast Asia", "Europe", "Middle and South America", "North Africa and Southwest Asia", "Russia", "South Asia", "Sub-Saharan Africa"];
const conditions    = ["Diabetes", "Hypertension (High Blood Pressure)", "Heart disease", "Asthma", "Cancer", "Stroke"];

/***
 * Label for each question field
 */
function FieldLabel({ children, optional }: { children: React.ReactNode; optional?: boolean }) {
    return (
        <View style={styles.labelRow}>
            <Text style={styles.label}>{children}</Text>
            {optional ? <Text style={styles.optional}>OPTIONAL</Text> : null}
        </View>
    );
}

/**
 * Input component for text entry fields in the form.
 */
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
    label:         string;
    value:         string;
    onChangeText: (value: string) => void;
    placeholder:   string;
    keyboardType?: "default" | "numeric";
    suffix?:       string;
    multiline?:    boolean;
    optional?:     boolean;
    error?:        string;
}) {
    return (
        <View style={styles.field}>
            <FieldLabel optional={optional}>{label}</FieldLabel>
            <View style={[styles.inputWrap, multiline && styles.inputWrapMultiline]}>
                <TextInput
                    keyboardType={keyboardType}
                    multiline={multiline}
                    onChangeText={onChangeText}
                    placeholder={placeholder}
                    placeholderTextColor="#A4B3AF"
                    style={[styles.input, multiline && styles.multilineInput, suffix ? styles.inputWithSuffix : null]}
                    textAlignVertical={multiline ? "top" : "center"}
                    value={value}
                />
                {suffix ? <Text style={styles.suffix}>{suffix}</Text> : null}
            </View>
            <FieldError message={error} />
        </View>
    );
}

/***
 * radio button group
 */
function ChoiceGroup({
    label,
    options,
    value,
    onChange,
    error,
}: {
    label:    string;
    options:  string[];
    value:    string;
    onChange: (value: string) => void;
    error?:   string;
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
                            <Text style={[styles.choiceText, selected && styles.choiceTextSelected]}>{option}</Text>
                        </Pressable>
                    );
                })}
            </View>
            <FieldError message={error} />
        </View>
    );
}

/*** dropdown select field
 * used for: geographical region 
 */
function SelectField({
    label,
    options,
    value,
    onChange,
    error,
}: {
    label:     string;
    options:   string[];
    value:     string;
    onChange: (value: string) => void;
    error?:    string;
}) {
    const [expanded, setExpanded] = useState(false);

    return (
        <View style={[styles.field, expanded && styles.fieldExpanded]}>
            <FieldLabel>{label}</FieldLabel>

            {/* Dropdown button */}
            <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded }}
                onPress={() => setExpanded((current) => !current)}
                style={({ pressed }) => [
                    styles.selectButton,
                    pressed && styles.pressed,
                ]}
            >
                <Text
                    numberOfLines={1}
                    style={value ? styles.selectValue : styles.selectPlaceholder}
                >
                    {value || `Select ${label.toLowerCase()}`}
                </Text>

                <Ionicons
                    name={expanded ? "chevron-up" : "chevron-down"}
                    size={18}
                    color="#6D817D"
                />
            </Pressable>

            {/* Floating dropdown options */}
            {expanded && (
                <View style={styles.optionList}>
                    {options.map((option) => (
                        <Pressable
                            key={option}
                            onPress={() => {
                                onChange(option);
                                setExpanded(false);
                            }}
                            style={({ pressed }) => [
                                styles.option,
                                option === value && styles.optionSelected,
                                pressed && styles.pressed,
                            ]}
                        >
                            <Text
                                style={[
                                    styles.optionText,
                                    option === value && styles.optionTextSelected,
                                ]}
                            >
                                {option}
                            </Text>

                            {option === value && (
                                <Text style={styles.check}>✓</Text>
                            )}
                        </Pressable>
                    ))}
                </View>
            )}
            <FieldError message={error} />
        </View>
    );
}

/*** select all option
 * used for: race, conditions
*/
function MultiSelectField({
    label,
    options,
    values,
    onToggle,
    error,
}: {
    label:    string;
    options:  string[];
    values:   string[];
    onToggle: (value: string) => void;
    error?:   string;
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
                            <View style={[styles.checkbox, selected && styles.checkboxSelected]}>
                                {selected ? <Text style={styles.checkboxCheck}>✓</Text> : null}
                            </View>
                            <Text style={[styles.multiSelectText, selected && styles.multiSelectTextSelected]}>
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

function FieldError({ message }: { message?: string }) {
    if (!message) return null;

    return (
        <Text accessibilityRole="alert" style={styles.fieldError}>
            {message}
        </Text>
    );
}

/***
 * navigation bar on the left pane
 */
function SectionNavigation({
    activeSection,
    compact,
    onSelect,
}: {
    activeSection: number;
    compact?:      boolean;
    onSelect:      (section: number) => void;
}) {
    const steps = sections.map((section, index) => {
        const active = activeSection === index;
        return (
            <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                key={section.short}
                onPress={() => onSelect(index)}
                style={({ pressed }) => [
                    compact ? styles.mobileNavItem : styles.sidebarNavItem,
                    active && (compact ? styles.mobileNavItemActive : styles.sidebarNavItemActive),
                    pressed && styles.pressed,
                ]}
            >
                <View
                    style={[
                        compact ? styles.mobileStepCircle : styles.sidebarStepCircle,
                        active && styles.stepCircleActive,
                    ]}
                >
                    <Text style={[styles.stepNumber, active && styles.stepNumberActive]}>{index + 1}</Text>
                </View>
                <View style={compact ? undefined : styles.sidebarStepCopy}>
                    {!compact ? <Text style={[styles.sidebarStepLabel, active && styles.sidebarStepLabelActive]}>0{index + 1}</Text> : null}
                    <Text
                        numberOfLines={compact ? 1 : 2}
                        style={[
                            compact ? styles.mobileNavText : styles.sidebarStepTitle,
                            active && (compact ? styles.mobileNavTextActive : styles.sidebarStepTitleActive),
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

/***
 * popup modal that explains why we ask for this information
 */
function WhyModal({ visible, onClose, sectionText }: { visible: boolean; onClose: () => void; sectionText: string }) {
    return (
        <Modal
            animationType="fade"
            onRequestClose={onClose}   // Android back button
            transparent
            visible={visible}
        >
            <View style={styles.modalOverlay}>
                {/* Tapping the dark backdrop closes the modal */}
                <Pressable
                    accessibilityLabel="Close"
                    onPress={onClose}
                    style={StyleSheet.absoluteFill}
                />

                <View style={styles.modalCard}>
                    <Text style={styles.eyebrow}>WHY WE ASK</Text>
                    <Text style={styles.modalTitle}>Why do we need this information?</Text>

                    <Text style={styles.modalHeading}>For this section</Text>
                    <Text style={styles.modalBody}>{sectionText}</Text>

                    <Text style={styles.modalHeading}>Why accuracy matters</Text>
                    <Text style={styles.modalBody}>
                        Your digital twin is only as good as the information it’s built from.
                        Accurate answers help it reflect you. If you’re unsure about
                        something, your best estimate is fine, and you can come back and edit
                        your responses at any time.
                    </Text>

                    <Pressable
                        onPress={onClose}
                        style={({ pressed }) => [styles.primaryButton, styles.modalButton, pressed && styles.buttonPressed]}
                    >
                        <Text style={styles.primaryButtonText}>Got it</Text>
                    </Pressable>
                </View>
            </View>
        </Modal>
    );
}

export default function App() {
    const [activeSection, setActiveSection]         = useState(0);
    const [form, setForm]                           = useState<FormData>(initialForm);
    const [submitted, setSubmitted]                 = useState(false);
    const [isSubmitting, setIsSubmitting]           = useState(false);
    const [submitError, setSubmitError]             = useState<string | null>(null);
    const [fieldErrors, setFieldErrors]             = useState<FieldErrors>({});
    const [measurementSystem, setMeasurementSystem] = useState<"customary" | "metric">("customary");
    const [heightFeet, setHeightFeet]               = useState("");
    const [heightInches, setHeightInches]           = useState("");
    const [heightCmInput, setHeightCmInput]         = useState("");
    const [waistInput, setWaistInput]               = useState("");
    const [whyVisible, setWhyVisible]               = useState(false);
    const scrollRef                                 = useRef<ScrollView>(null);
    const { getApiCredentials }                     = useAuth0();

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

            // selecting "Prefer not to say" clears other selections
            if (race === preferNotToSay) {
                return {
                    ...current,
                    race: current.race.includes(preferNotToSay)
                        ? []
                        : [preferNotToSay],
                };
            }

            // selecting another option removes "Prefer not to say"
            const selectedWithoutPreferNotToSay =
                current.race.filter(
                    (item) => item !== preferNotToSay
                );

            return {
                ...current,
                race: selectedWithoutPreferNotToSay.includes(race)
                    ? selectedWithoutPreferNotToSay.filter(
                        (item) => item !== race
                    )
                    : [...selectedWithoutPreferNotToSay, race],
            };
        });
    };

    const updateHeight = (unit: "feet" | "inches" | "cm", value: string) => {
        // Update the input the user is currently editing.
        if (unit === "feet") {
            setHeightFeet(value);
        } else if (unit === "inches") {
            setHeightInches(value);
        } else {
            setHeightCmInput(value);
        }

        // Clear any previous height validation error.
        setFieldErrors((current) => {
            const remaining = { ...current };
            delete remaining.heightCm;
            return remaining;
        });

        // Convert the entered height to centimeters for storage.
        let heightCm = "";

        if (unit === "cm") {
            heightCm = value.trim() === "" ? "" : value;
        } else {
            const feet = Number(unit === "feet" ? value : heightFeet);
            const inches = Number(unit === "inches" ? value : heightInches);

            const feetEmpty = unit === "feet"
            ? value.trim() === ""
            : heightFeet.trim() === "";

            const inchesEmpty = unit === "inches"
            ? value.trim() === ""
            : heightInches.trim() === "";

            if (!feetEmpty || !inchesEmpty) {
                // rounds to nearest centimeter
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
            // Convert kilograms to pounds for display, rounds 
            return String(Math.round(weightKg / 0.45359237 * 10) / 10);
        }

        // Display kilograms in metric mode
        return form.weightKg;
    };

    const changeMeasurementSystem = (
        system: "customary" | "metric"
    ) => {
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

        // Keep the displayed waist value in sync with the selected unit.
        const waistCm = Number(form.waistCm);

        if (form.waistCm.trim() === "") {
            setWaistInput("");
        } else if (system === "metric") {
            setWaistInput(String(waistCm));
        } else {
            setWaistInput(
                String(Math.round((waistCm / 2.54) * 10) / 10)
            );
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

        if (sectionIndex === 0 && form.race.length === 0) {
            errors.race = "Select at least one option.";
        }

        const height = Number(form.heightCm.trim());
        const weight = Number(form.weightKg.trim());
        const waist  = Number(form.waistCm.trim());

        if (
            !errors.heightCm &&
            (!Number.isFinite(height) || height <= 0)
        ) {
            errors.heightCm = "Enter a valid height greater than zero.";
        }

        if (
            !errors.weightKg &&
            (!Number.isFinite(weight) || weight <= 0)
        ) {
            errors.weightKg = "Enter a weight greater than zero.";
        }

        if (
            !errors.waistCm &&
            (!Number.isFinite(waist) || waist <= 0)
        ) {
            const waistValue = Number(waist);

            if (!Number.isFinite(waistValue) || waistValue <= 0) {
                errors.waistCm =
                    "Enter a waist circumference greater than zero.";
            }
        }

        if (sectionIndex === 3) {
            const exercise = Number(form.exerciseHours);
            const sleep = Number(form.sleepHours);

            if (!errors.exerciseHours && (
                !Number.isFinite(exercise) || exercise < 0 || exercise > 168
            )) {
                errors.exerciseHours = "Enter 0 to 168 hours per week.";
            }
            if (!errors.sleepHours && (
                !Number.isFinite(sleep) || sleep < 0 || sleep > 24
            )) {
                errors.sleepHours = "Enter 0 to 24 hours per night.";
            }
        }

        return errors;
    };

    const validateCurrentSection = () => {
        const errors = getSectionErrors(activeSection);
        setFieldErrors(errors);

        return Object.keys(errors).length === 0;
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


    if (submitted) {
        return (
            <SafeAreaView style={styles.safeArea}>
                <StatusBar style="dark" />
                <View style={styles.successScreen}>
                    <View style={styles.successCard}>
                        <View style={styles.successIcon}>
                            <Text style={styles.successCheck}>✓</Text>
                        </View>
                        <Text style={styles.eyebrow}>INTAKE COMPLETE</Text>
                        <Text style={styles.successTitle}>Thank you for sharing your information.</Text>
                        <Text style={styles.successCopy}>
                            Your initial data form is complete and in our system.
                        </Text>
                        <Pressable onPress={() => { setSubmitted(false); goTo(0); }}
                          style={({ pressed }) => [ styles.primaryButton, pressed && styles.buttonPressed, ]}>
                            <Text style={styles.primaryButtonText}>Edit responses</Text>
                        </Pressable>
                    </View>
                </View>
            </SafeAreaView>
        );
    }

    const section = sections[activeSection];

    return (
        
        <View style={styles.container}>
            {/* ===== NAVBAR ===== */}
            <Navbar />
            <WhyModal
                visible={whyVisible}
                onClose={() => setWhyVisible(false)}
                sectionText={whyContent[activeSection]}
            />
            <View style={styles.nonNavContent}>
                {/* ===== HEADER ===== */}
                <Header />
                <SafeAreaView style={styles.safeArea}>
            

                {/* ===== FORM NAVBAR ===== */}
                <View style={styles.contentShell}>
                    <View style={styles.sidebar}>
                        <Text style={styles.sidebarEyebrow}>NEW PATIENT INTAKE</Text>
                        <Text style={styles.sidebarTitle}>Help us get to know you.</Text>
                        <Text style={styles.sidebarDescription}>
                            Your answers will help build your digital twin.
                        </Text>
                        <SectionNavigation activeSection={activeSection} onSelect={goTo} />
                    </View>

                        {/* main content */}
                        <KeyboardAvoidingView
                            behavior={Platform.OS === "ios" ? "padding" : undefined}
                            keyboardVerticalOffset={Platform.OS === "ios" ? 8 : 0}
                            style={styles.flex}
                        >
                            <ScrollView
                                contentContainerStyle={[styles.scrollContent, styles.desktopScrollContent]}
                                keyboardShouldPersistTaps="handled"
                                ref={scrollRef}
                                showsVerticalScrollIndicator={false}
                            >
                                {/* ===== PROGRESS BAR ===== */}
                                <View style={styles.progressMeta}>
                                    <Text style={styles.progressStep}>STEP {activeSection + 1} OF {sections.length}</Text>
                                    <Text style={styles.progressLabel}>{section.short}</Text>
                                </View>
                                <View style={styles.progressTrack}>
                                    <View style={[styles.progressFill, { width: `${((activeSection + 1) / sections.length) * 100}%` }]} />
                                </View>

                                {/* ===== FORM ===== */}
                                <View style={styles.card}>
                                    <Text style={styles.eyebrow}>STEP 0{activeSection + 1}</Text>
                                    <Text style={styles.title}>{section.title}</Text>
                                    <Text style={styles.description}>{section.description}</Text>
                                    <Pressable accessibilityRole="link" onPress={() => setWhyVisible(true)} style={({ pressed }) => [styles.whyLink, pressed && styles.pressed]}>
                                        <Ionicons name="information-circle-outline" size={14} color={colors.primary} />
                                        <Text style={styles.whyLinkText}>Why do we need this information?</Text>
                                    </Pressable>
                                    <View style={styles.divider} />

                                    {/*---- PERSONAL INFORMATION -----*/}
                                    {activeSection === 0 ? (
                                        <>
                                            <View style={styles.measurementHeader}>
                                                <Text style={styles.measurementTitle}>Measurements</Text>

                                                {/* toggle between customary/metric units */}
                                                <View style={styles.unitToggle}>
                                                    {(["customary", "metric"] as const).map((system) => {
                                                        const selected = measurementSystem === system;
                                                        return (
                                                            <Pressable
                                                                accessibilityRole="button"
                                                                accessibilityState={{ selected }}
                                                                key={system}
                                                                onPress={() => changeMeasurementSystem(system)}
                                                                style={[styles.unitToggleButton, selected && styles.unitToggleButtonActive]}
                                                            >
                                                                <Text style={[styles.unitToggleText, selected && styles.unitToggleTextActive]}>
                                                                    {system === "customary" ? "Customary" : "Metric"}
                                                                </Text>
                                                            </Pressable>
                                                        );
                                                    })}
                                                </View>
                                            </View>

                                            <View style={styles.measurementRow}>

                                                {/* -- height -- */}
                                                <View style={styles.heightField}>
                                                    <FieldLabel>Height</FieldLabel>
                                                    <View style={styles.heightInputs}>
                                                    {measurementSystem === "customary" ? (
                                                        // customary
                                                        <>
                                                            {/* Height in feet */}
                                                            <View style={styles.heightInputWrap}>
                                                                <TextInput
                                                                    accessibilityLabel="Height in feet"
                                                                    keyboardType="numeric"
                                                                    onChangeText={(value) => updateHeight("feet", value)}
                                                                    placeholder="5"
                                                                    placeholderTextColor="#A4B3AF"
                                                                    style={styles.heightInput}
                                                                    value={heightFeet}
                                                                />
                                                                <Text style={styles.suffix}>ft</Text>
                                                            </View>

                                                            {/* Height in inches */}
                                                            <View style={styles.heightInputWrap}>
                                                                <TextInput
                                                                    accessibilityLabel="Height in inches"
                                                                    keyboardType="numeric"
                                                                    onChangeText={(value) => updateHeight("inches", value)}
                                                                    placeholder="8"
                                                                    placeholderTextColor="#A4B3AF"
                                                                    style={styles.heightInput}
                                                                    value={heightInches}
                                                                />
                                                                <Text style={styles.suffix}>in</Text>
                                                            </View>
                                                        </>
                                                    ) : ( // metric
                                                        /* Height in centimeters */
                                                        <View style={styles.heightInputWrap}>
                                                            <TextInput
                                                                accessibilityLabel="Height in centimeters"
                                                                keyboardType="numeric"
                                                                onChangeText={(value) => updateHeight("cm", value)}
                                                                placeholder="173"
                                                                placeholderTextColor="#A4B3AF"
                                                                style={styles.heightInput}
                                                                value={heightCmInput}
                                                            />
                                                            <Text style={styles.suffix}>cm</Text>
                                                        </View>
                                                    )}
                                                </View>

                                                <FieldError message={fieldErrors.heightCm} />
                                                </View>

                                                {/* -- weight -- */}
                                                <View style={styles.measurementField}>
                                                    <Input
                                                        keyboardType="numeric"
                                                        label="Weight"
                                                        onChangeText={(value) => {
                                                            const enteredWeight = Number(value);
                                                            update("weightKg", value.trim() === "" ? "" 
                                                            // convert to kilograms if user entered in pounds
                                                            : String( measurementSystem === "customary" ? enteredWeight * 0.45359237 : enteredWeight ) );
                                                        }}
                                                        placeholder="165"
                                                        value={getDisplayedWeight()}
                                                        error={fieldErrors.weightKg}
                                                        suffix={measurementSystem === "metric" ? "kg" : "lbs"}
                                                    />
                                                </View>

                                                {/* -- waist -- */}
                                                <View style={[styles.measurementField]}>
                                                    <Input
                                                        label={`Waist circumference`}
                                                        value={waistInput}
                                                        onChangeText={(value) => {
                                                            setWaistInput(value);
                                                            const enteredWaist = Number(value);

                                                            // store waist circumference in centimeters
                                                            update( "waistCm",
                                                                value.trim() === "" ? "" 
                                                                    // convert to centimeters if user entered in inches
                                                                    : String( measurementSystem === "customary" ? enteredWaist * 2.54 : enteredWaist )
                                                            );
                                                        }}
                                                        placeholder="30"
                                                        keyboardType="numeric"
                                                        optional
                                                        error={fieldErrors.waistCm}
                                                        suffix={measurementSystem === "metric" ? "cm" : "in"}
                                                    />
                                                </View>
                                                
                                            </View>

                                            {/* -- race  & geographic region -- */}
                                            <MultiSelectField label="Race" options={raceOptions} values={form.race} onToggle={toggleRace} error={fieldErrors.race} />
                                            <SelectField label="Geographical region" options={regionOptions} value={form.region} onChange={(value) => update("region", value)} error={fieldErrors.region} />
                                        </>
                                    ) : null}

                                    {/* ----- MEDICAL HISTORY ----- */}
                                    {activeSection === 1 ? (
                                        <>
                                            <Input label="Allergies"            value={form.allergies}      onChangeText={(value) => update("allergies", value)}      placeholder="List allergies and reactions, or enter “None”" multiline error={fieldErrors.allergies} />
                                            <Input label="Past medical history" value={form.medicalHistory} onChangeText={(value) => update("medicalHistory", value)} placeholder="Previous illnesses, surgeries, or hospital stays" multiline />
                                            <View style={styles.field}>
                                                <FieldLabel>Diagnosed conditions</FieldLabel>
                                                <Text style={styles.helperText}>Select all that apply</Text>
                                                <View style={styles.conditionGrid}>
                                                    {conditions.map((condition) => {
                                                        const selected = form.diagnosedConditions.includes(condition);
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
                                                                <View style={[styles.checkbox, selected && styles.checkboxSelected]}>
                                                                    {selected ? <Text style={styles.checkboxCheck}>✓</Text> : null}
                                                                </View>
                                                                <Text style={[styles.conditionText, selected && styles.conditionTextSelected]}>{condition}</Text>
                                                            </Pressable>
                                                        );
                                                    })}
                                                </View>
                                            </View>
                                            <Input label="Other diagnosed conditions" value={form.otherCondition} onChangeText={(value) => update("otherCondition", value)} placeholder="Add another condition" optional />
                                        </>
                                    ) : null}

                                    {/* ----- MEDICATIONS ----- */}
                                    {activeSection === 2 ? (
                                        <>
                                            <Input label="Current medications. Separate with a comma." value={form.currentMedications} onChangeText={(value) => update("currentMedications", value)} placeholder="Example: Metformin, Bupropion" multiline />
                                            <ChoiceGroup label="Do you take blood pressure medication?" options={["Yes", "No", "Not sure"]} value={form.bloodPressureMedication} onChange={(value) => update("bloodPressureMedication", value)} error={fieldErrors.bloodPressureMedication} />
                                            <Input label="Blood pressure medication details" value={form.bloodPressureDetails} onChangeText={(value) => update("bloodPressureDetails", value)} placeholder="Medication name and dosage" optional />
                                            <ChoiceGroup label="Do you take cholesterol-lowering medication?" options={["Yes", "No", "Not sure"]} value={form.cholesterolMedication} onChange={(value) => update("cholesterolMedication", value)} error={fieldErrors.cholesterolMedication} />
                                            <Input label="Cholesterol medication details" value={form.cholesterolDetails} onChangeText={(value) => update("cholesterolDetails", value)} placeholder="Medication name and dosage" optional />
                                        </>
                                    ) : null}

                                    {/* ----- LIFESTYLE FACTORS ----- */}
                                    {activeSection === 3 ? (
                                        <>
                                            <ChoiceGroup label="Do you smoke?"                  options={["No", "Yes", "Previously"]}   value={form.smoking}           onChange={(value) => update("smoking", value)} error={fieldErrors.smoking} />
                                            <ChoiceGroup label="Do you consume alcohol?"        options={["No", "Yes", "Occasionally"]} value={form.alcohol}           onChange={(value) => update("alcohol", value)} error={fieldErrors.alcohol} />
                                            <ChoiceGroup label="Do you use recreational drugs?" options={["No", "Yes"]}                 value={form.recreationalDrugs} onChange={(value) => update("recreationalDrugs", value)} error={fieldErrors.recreationalDrugs} />
                                            <Input label="How many hours per week do you exercise?" value={form.exerciseHours} onChangeText={(value) => update("exerciseHours", value)} placeholder="0" keyboardType="numeric" suffix="hours" error={fieldErrors.exerciseHours} />
                                            <Input label="How much sleep do you get per night?"     value={form.sleepHours}    onChangeText={(value) => update("sleepHours", value)}    placeholder="0" keyboardType="numeric" suffix="hours" error={fieldErrors.sleepHours} />
                                        </>
                                    ) : null}

                                    {/* ----- CARDIOVASCULAR HEALTH ----- */}
                                    {activeSection === 4 ? (
                                        <>
                                            <ChoiceGroup label="History of high blood pressure?" options={["No", "Yes", "Not sure"]} value={form.highBloodPressureHistory} onChange={(value) => update("highBloodPressureHistory", value)} error={fieldErrors.highBloodPressureHistory} />
                                            <ChoiceGroup label="History of high cholesterol?"    options={["No", "Yes", "Not sure"]} value={form.highCholesterolHistory} onChange={(value) => update("highCholesterolHistory", value)} error={fieldErrors.highCholesterolHistory} />
                                            <View style={styles.reviewNote}>
                                                <Text style={styles.reviewTitle}>You’re ready to submit.</Text>
                                                <Text style={styles.reviewText}>Review your answers with the back button before completing your intake.</Text>
                                            </View>
                                        </>
                                    ) : null}

                                    {/* ----- SAVE & CONTINUE / SUBMIT BUTTON  ----- */}
                                    {submitError ? (
                                        <Text accessibilityRole="alert" style={styles.submitError}>
                                            {submitError}
                                        </Text>
                                    ) : null}
                                    <View style={styles.actions}>
                                        {activeSection > 0 ? (
                                            <Pressable onPress={() => goTo(activeSection - 1)} style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
                                                <Text style={styles.backText}>←  Back</Text>
                                            </Pressable>
                                        ) : <View />}
                                        <Pressable
                                            disabled={isSubmitting}
                                            onPress={continueForm}
                                            style={({ pressed }) => [
                                                styles.primaryButton,
                                                (pressed || isSubmitting) && styles.buttonPressed,
                                            ]}
                                        >
                                            <Text style={styles.primaryButtonText}>
                                                {activeSection === sections.length - 1
                                                    ? isSubmitting ? "Submitting..." : "Submit intake"
                                                    : "Save & continue"}  →
                                            </Text>
                                        </Pressable>
                                    </View>
                                </View>
                                {/* ===== FORM FOOTER ===== */}
                                <Text style={styles.footer}>Your information is handled with care and used to create your digital twin.</Text>
                            </ScrollView>
                        </KeyboardAvoidingView>
                    </View>
                </SafeAreaView>
                {/* ===== FOOTER ===== */}
                <Footer/>
            </View>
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
    safeArea: { backgroundColor: "#f4f7f8", flex: 1 },
    nonNavContent: { flex: 1, },
    // ===== HEADER =====
    header: {
        alignItems: "center",
        backgroundColor: "#FFFFFF",
        borderBottomColor: "#DFE9E6",
        borderBottomWidth: StyleSheet.hairlineWidth,
        flexDirection: "row",
        justifyContent: "space-between",
        paddingHorizontal: 20,
        paddingVertical: 12,
    },
    brand: { alignItems: "center", flexDirection: "row", gap: 9 },
    brandName: { color: colors.primary, fontSize: 17, fontWeight: "600", letterSpacing: -0.5 },
    brandAccent: { color: colors.secondary, fontWeight: "700" },
    privateText: { color: "#84938F", fontSize: 9, fontWeight: "600", letterSpacing: 0.8 },
    contentShell: { flex: 1, flexDirection: "row" },
    profileName: { fontFamily: fonts.regular, fontSize: fontsize.md, color: colors.black1 },
    
    // ===== SIDEBAR =====
    sidebar: {
        backgroundColor: colors.background,
        borderRightColor: "#DCE8E4",
        borderRightWidth: 1,
        paddingHorizontal: 38,
        paddingTop: 46,
        width: 320,
    },
    sidebarEyebrow: { color: colors.primary, fontSize: 10, fontWeight: "700", letterSpacing: 1.2, marginBottom: 10 },
    sidebarTitle: { color: colors.gray1, fontSize: 30, fontWeight: "700", letterSpacing: -1, lineHeight: 36, maxWidth: 240 },
    sidebarDescription: { color: "#6d7581", fontSize: 12, lineHeight: 19, marginBottom: 28, marginTop: 12, maxWidth: 245 },
    sidebarNav: { gap: 3 },
    sidebarNavItem: {
        alignItems: "center",
        borderRadius: 11,
        flexDirection: "row",
        minHeight: 57,
        paddingHorizontal: 8,
    },
    sidebarNavItemActive: { backgroundColor: "#e2e9f0" },
    sidebarStepCircle: {
        alignItems: "center",
        backgroundColor: "#e6edef",
        borderColor: "#d6dee3",
        borderRadius: 20,
        borderWidth: 1,
        height: 40,
        justifyContent: "center",
        width: 40,
    },
    stepCircleActive: { backgroundColor: colors.primary, borderColor: colors.secondaryDark },
    stepNumber: { color: colors.primaryLight, fontSize: 11, fontWeight: "700" },
    stepNumberActive: { color: "#FFFFFF" },
    sidebarStepCopy: { flex: 1, marginLeft: 13 },
    sidebarStepLabel: { color: "#969da6", fontSize: 8, fontWeight: "700", letterSpacing: 1, marginBottom: 2 },
    sidebarStepLabelActive: { color: "#4c758a" },
    sidebarStepTitle: { color: "#748783", fontSize: 12, fontWeight: "600", lineHeight: 16 },
    sidebarStepTitleActive: { color: "#1e3a62" },
    mobileNav: { marginBottom: 18, marginHorizontal: -16 },
    mobileNavContent: { gap: 8, paddingHorizontal: 16 },
    mobileNavItem: {
        alignItems: "center",
        backgroundColor: "#E9F1EF",
        borderColor: "#DCE7E4",
        borderRadius: 22,
        borderWidth: 1,
        flexDirection: "row",
        paddingHorizontal: 10,
        paddingVertical: 7,
    },
    mobileNavItemActive: { backgroundColor: "#E0F0EC", borderColor: "#76A89F" },
    mobileStepCircle: { alignItems: "center", borderRadius: 13, height: 26, justifyContent: "center", width: 26 },
    mobileNavText: { color: "#71847F", fontSize: 11, fontWeight: "600", marginLeft: 2, marginRight: 4 },
    mobileNavTextActive: { color: "#246B60" },
    scrollContent: { paddingBottom: 36, paddingHorizontal: 16, paddingTop: 20 },
    desktopScrollContent: { alignSelf: "center", maxWidth: 760, paddingHorizontal: 34, paddingTop: 46, width: "100%" },
    profileContainer: {
        flexDirection: "row",
        alignItems: "center",
        gap: Dimensions.get("window").width * 0.01,
      },
    
    // ===== PROGRESS BAR =====
    progressMeta: { flexDirection: "row", justifyContent: "space-between", marginBottom: 9 },
    progressStep: { color: "#818b93", fontSize: 10, fontWeight: "600", letterSpacing: 0.8 },
    progressLabel: { color: colors.primary, fontSize: 11, fontWeight: "600" },
    progressTrack: { backgroundColor: "#e1e6ea", borderRadius: 3, height: 4, marginBottom: 20, overflow: "hidden" },
    progressFill: { backgroundColor: colors.primary, borderRadius: 3, height: 4 },
    
    // ===== FORM =====
    fieldError: { color: "#9C3028", fontSize: 11, lineHeight: 15, marginTop: 6 },
    card: {
        backgroundColor: "#FFFFFF",
        borderColor: "#E2EBE8",
        borderRadius: 18,
        borderWidth: 1,
        paddingHorizontal: 20,
        paddingVertical: 28,
        shadowColor: "#233749",
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.07,
        shadowRadius: 24,
        elevation: 3,
    },
    eyebrow: { color: colors.primary, fontSize: 10, fontWeight: "700", letterSpacing: 1.3, marginBottom: 8 },
    title: { color: "#17393E", fontSize: 28, fontWeight: "700", letterSpacing: -1, lineHeight: 34 },
    description: { color: "#78908B", fontSize: 13, lineHeight: 19, marginTop: 7 },
    divider: { backgroundColor: "#E8EFED", height: 1, marginBottom: 25, marginTop: 22 },
    field: { marginBottom: 22 },
    fieldExpanded: { zIndex: 1000, elevation: 1000 },
    labelRow: { alignItems: "center", flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
    label: { color: "#34534F", flex: 1, fontSize: 12, fontWeight: "600", lineHeight: 17 },
    optional: { color: "#9AA9A5", fontSize: 9, fontWeight: "600", letterSpacing: 0.5 },
    measurementHeader: {
        alignItems: "center",
        flexDirection: "row",
        justifyContent: "space-between",
        marginBottom: 10,
        marginTop: 0,
    },

    // why modal
    whyLink: { alignItems: "center", alignSelf: "flex-start", flexDirection: "row", gap: 5, marginTop: 12 },
    whyLinkText: { color: colors.primary, fontSize: 12, fontWeight: "600", textDecorationLine: "underline" },
    modalOverlay: {
        alignItems: "center",
        backgroundColor: "rgba(15, 30, 35, 0.55)",
        flex: 1,
        justifyContent: "center",
        padding: 20,
    },
    modalCard: {
        backgroundColor: "#FFFFFF",
        borderRadius: 18,
        maxWidth: 480,
        paddingHorizontal: 24,
        paddingVertical: 28,
        width: "100%",
    },
    modalTitle: { color: "#17393E", fontSize: 22, fontWeight: "700", letterSpacing: -0.5, lineHeight: 28, marginBottom: 16 },
    modalHeading: { color: "#34534F", fontSize: 12, fontWeight: "700", marginBottom: 4, marginTop: 10 },
    modalBody: { color: "#5E7772", fontSize: 13, lineHeight: 19 },
    modalButton: { marginTop: 24 },

    // measurement row & unit toggle
    measurementTitle: { color: "#34534F", fontSize: 12, fontWeight: "700" },
    measurementField: { flex: 2, paddingStart: 20 },
    unitToggle: { backgroundColor: "#EDF3F1", borderRadius: 8, flexDirection: "row", padding: 3 },
    unitToggleButton: {
        borderRadius: 6,
        paddingHorizontal: 12,
        paddingVertical: 7,
    },
    unitToggleButtonActive: {
        backgroundColor: "#FFFFFF",
        shadowColor: "#244A45",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 3,
        elevation: 1,
    },
    unitToggleText: { color: colors.secondary, fontSize: 10, fontWeight: "600" },
    unitToggleTextActive: { color: "#246F64" },
    measurementRow: { flexDirection: "row", gap: 16, marginBottom: 2, zIndex: 10, elevation: 10 },
    // height fields
    heightField: { flex: 2 },
    heightInputs: { flexDirection: "row", gap: 9 },
    heightInputWrap: { flex: 1, position: "relative" },
    heightInput: {
        backgroundColor: "#FBFCFC",
        borderColor: "#D8E3E0",
        borderRadius: 9,
        borderWidth: 1,
        color: "#284843",
        fontSize: 14,
        height: 48,
        paddingLeft: 13,
        paddingRight: 39,
    },
    // text inputs
    inputWrap: { position: "relative" },
    inputWrapMultiline: { minHeight: 104 },
    input: {
        backgroundColor: "#FBFCFC",
        borderColor: "#D8E3E0",
        borderRadius: 9,
        borderWidth: 1,
        color: "#284843",
        fontSize: 14,
        height: 48,
        paddingHorizontal: 13,
    },
    multilineInput: { height: 104, lineHeight: 20, paddingTop: 13 },
    inputWithSuffix: { paddingRight: 55 },
    suffix: { color: "#939ba4", fontSize: 11, position: "absolute", right: 13, top: 17 },
    // multiple choice inputs (radio button)
    choiceRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    choice: {
        alignItems: "center",
        backgroundColor: "#FBFCFC",
        borderColor: "#D8E3E0",
        borderRadius: 9,
        borderWidth: 1,
        flexGrow: 1,
        minWidth: 85,
        paddingHorizontal: 13,
        paddingVertical: 12,
    },
    choiceSelected: { backgroundColor: "#e9edf4", borderColor: "#3e5088" },
    choiceText: { color: "#616b77", fontSize: 12, fontWeight: "500" },
    choiceTextSelected: { color: "#253869", fontWeight: "700" },
    pressed: { opacity: 0.72 },
    // select option inputs (checkbox)
    selectButton: {
        alignItems: "center",
        backgroundColor: "#FBFCFC",
        borderColor: "#D8E3E0",
        borderRadius: 9,
        borderWidth: 1,
        flexDirection: "row",
        height: 48,
        justifyContent: "space-between",
        paddingHorizontal: 13,
        zIndex: 1,
    },
    selectPlaceholder: { color: "#A4B3AF", flex: 1, fontSize: 14 },
    selectValue: { color: "#284843", flex: 1, fontSize: 14 },
    optionList: {   //dropdown menu
        backgroundColor: "#FFFFFF",
        borderColor: "#D8E3E0",
        borderRadius: 9,
        borderWidth: 1,
        position: "absolute",
        top: 74,
        left: 0,
        right: 0,
        zIndex: 1000,
        elevation: 10,
    },
    option: { 
        alignItems: "center", 
        backgroundColor: "#FFFFFF", 
        borderBottomColor: "#E8EFED", 
        borderBottomWidth: StyleSheet.hairlineWidth, 
        flexDirection: "row", 
        justifyContent: "space-between", 
        padding: 13 
    },
    optionSelected: { backgroundColor: "#EDF6F4" },
    optionText: { color: "#535d6b", flex: 1, fontSize: 13 },
    optionTextSelected: { color: "#273b69", fontWeight: "600" },
    check: { color: "#2d4c7d", fontSize: 15, fontWeight: "700" },
    helperText: { color: "#94A49F", fontSize: 10, marginBottom: 10, marginTop: -4 },
    // select options ( yes | no | idk )
    multiSelectGrid: { flexDirection: "row", flexWrap: "wrap", gap: 9 },
    multiSelectOption: {
        alignItems: "center",
        backgroundColor: "#fbfbfc",
        borderColor: "#DCE5E3",
        borderRadius: 9,
        borderWidth: 1,
        flexDirection: "row",
        minHeight: 43,
        padding: 11,
        flexBasis: "48%",
        flexGrow: 1,
        flexShrink: 1,
    },
    multiSelectOptionSelected: { backgroundColor: "#EDF6F4", borderColor: "#6a82a3" },
    multiSelectText: { color: "#626b77", flex: 1, fontSize: 11, lineHeight: 15 },
    multiSelectTextSelected: { color: "#274869", fontWeight: "600" },
    // pre-existing conditions question specific
    conditionGrid: { flexDirection: "row", flexWrap: "wrap", gap: 9 },
    condition: { 
        alignItems: "center", 
        backgroundColor: "#FBFCFC", 
        borderColor: "#DCE5E3", 
        borderRadius: 9, 
        borderWidth: 1, 
        flexDirection: "row", 
        padding: 11, 
        flexBasis: "48%", 
        flexGrow: 1, 
        flexShrink: 1 
    },
    conditionSelected: { backgroundColor: "#edf0f6", borderColor: "#6a80a3" },
    // checkbox
    checkbox: { alignItems: "center", borderColor: "#b5bbc7", borderRadius: 4, borderWidth: 1, height: 17, justifyContent: "center", marginRight: 8, width: 17 },
    checkboxSelected: { backgroundColor: "#375c85", borderColor: "#374f85" },
    checkboxCheck: { color: "#FFFFFF", fontSize: 11, fontWeight: "700" },
    conditionText: { color: "#626877", flex: 1, fontSize: 11 },
    conditionTextSelected: { color: "#273d69", fontWeight: "600" },
    // cardiovascular question specific
    reviewNote: { backgroundColor: "#F5F9F8", borderRadius: 10, marginTop: 3, padding: 15 },
    reviewTitle: { color: "#2D625A", fontSize: 12, fontWeight: "700", marginBottom: 3 },
    reviewText: { color: "#718B85", fontSize: 11, lineHeight: 16 },
    actions: { alignItems: "center", borderTopColor: "#E8EFED", borderTopWidth: 1, flexDirection: "row", justifyContent: "space-between", marginTop: 10, paddingTop: 22 },
    submitError: { color: "#B91C1C", fontSize: 12, marginTop: 12 },
    // button
    backButton: { paddingHorizontal: 3, paddingVertical: 13 },
    backText: { color: "#5E7772", fontSize: 12, fontWeight: "600" },
    primaryButton: { alignItems: "center", backgroundColor: colors.primary, borderRadius: 9, justifyContent: "center", minHeight: 46, paddingHorizontal: 19 },
    primaryButtonText: { color: "#FFFFFF", fontSize: 12, fontWeight: "700" },
    buttonPressed: { backgroundColor: colors.secondaryDark, opacity: 0.9 },
    
    // ===== FOOTER =====
    footer: { color: "#91A29E", fontSize: 10, lineHeight: 15, paddingHorizontal: 25, paddingTop: 18, textAlign: "center" },
    successScreen: { alignItems: "center", flex: 1, justifyContent: "center", padding: 20 },
    successCard: { 
        alignItems: "center", 
        backgroundColor: "#FFFFFF", 
        borderColor: "#DFEBE7", 
        borderRadius: 20, 
        borderWidth: 1, 
        maxWidth: 520, 
        paddingHorizontal: 30, 
        paddingVertical: 48, 
        shadowColor: "#234944", 
        shadowOffset: { width: 0, height: 14 }, 
        shadowOpacity: 0.09, 
        shadowRadius: 28, 
        width: "100%", 
        elevation: 4 
    },
    successIcon: { alignItems: "center", backgroundColor: "#E4F3EF", borderRadius: 32, height: 64, justifyContent: "center", marginBottom: 21, width: 64 },
    successCheck: { color: "#2E8173", fontSize: 30, fontWeight: "600" },
    successTitle: { color: "#17393E", fontSize: 27, fontWeight: "700", letterSpacing: -0.8, lineHeight: 34, textAlign: "center" },
    successCopy: { color: "#718581", fontSize: 14, lineHeight: 21, marginBottom: 27, marginTop: 12, textAlign: "center" },
});
