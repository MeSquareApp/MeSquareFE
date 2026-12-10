// The following file was generated with the assistance of Claude (version Fable 5, Anthropic, 2026).
// Info tooltip showing plain-language biomarker descriptions.

import { useState } from "react";
import { GestureResponderEvent, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@react-native-vector-icons/ionicons";
import { Biomarker, BIOMARKER_NAMES } from "@/lib/forecast";
import { colors } from "@/theme/color";
import { fonts, fontsize } from "@/theme/typography";

type BiomarkerInfoTipSource =
  | { biomarker: Biomarker; title?: never; description?: never }
  | { biomarker?: never; description: string; title?: string };

type BiomarkerInfoTipProps = BiomarkerInfoTipSource & {
  size?: number;
  align?: "left" | "right";
  placement?: "below" | "above";
  onOpenChange?: (open: boolean) => void;
  testID?: string;
};

export default function BiomarkerInfoTip({
  size = 18,
  align = "left",
  placement = "below",
  onOpenChange,
  testID,
  ...source
}: BiomarkerInfoTipProps) {
  const [hovered, setHovered] = useState(false);
  const [pinned, setPinned] = useState(false);

  const open = hovered || pinned;
  const info = source.biomarker
    ? {
        title: BIOMARKER_NAMES[source.biomarker].full,
        short: BIOMARKER_NAMES[source.biomarker].short,
        description: BIOMARKER_NAMES[source.biomarker].description,
      }
    : {
        title: source.title,
        short: source.title,
        description: source.description,
      };

  const handleHoverIn = () => {
    setHovered(true);
    onOpenChange?.(true);
  };

  const handleHoverOut = () => {
    setHovered(false);
    onOpenChange?.(pinned);
  };

  const handlePress = (e: GestureResponderEvent) => {
    e.stopPropagation?.();
    setPinned((prev) => {
      const next = !prev;
      onOpenChange?.(hovered || next);
      return next;
    });
  };

  return (
    <View style={styles.wrap}>
      <Pressable
        testID={testID}
        hitSlop={8}
        onHoverIn={handleHoverIn}
        onHoverOut={handleHoverOut}
        onPress={handlePress}
        accessibilityRole="button"
        accessibilityLabel={info.short ? `About ${info.short}` : "Biomarker information"}
        accessibilityHint={info.description}
        accessibilityState={{ expanded: open }}
        style={styles.trigger}
      >
        <Ionicons
          name="information-circle-outline"
          size={size}
          color={open ? colors.primary : colors.textMuted}
        />
      </Pressable>

      {open && (
        <View
          testID={testID ? `${testID}-popover` : undefined}
          style={[
            styles.popover,
            placement === "above" ? { bottom: size + 8 } : { top: size + 8 },
            align === "right" ? styles.popoverRight : styles.popoverLeft,
          ]}
        >
          {info.title ? <Text style={styles.popoverTitle}>{info.title}</Text> : null}
          <Text style={styles.popoverBody}>{info.description}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: "relative", zIndex: 50 },
  trigger: { alignItems: "center", justifyContent: "center" },
  popover: {
    position: "absolute",
    width: 240,
    padding: 12,
    borderRadius: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.black1,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 8,
    zIndex: 100,
  },
  popoverLeft: { left: 0 },
  popoverRight: { right: 0 },
  popoverTitle: {
    fontFamily: fonts.bold,
    fontSize: fontsize.xs,
    color: colors.text,
    marginBottom: 4,
  },
  popoverBody: {
    fontFamily: fonts.regular,
    fontSize: fontsize.xs,
    lineHeight: 18,
    color: colors.textMid,
  },
});
