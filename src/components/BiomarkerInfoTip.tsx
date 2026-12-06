import { useState } from "react";
import { GestureResponderEvent, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@react-native-vector-icons/ionicons";
import { Biomarker, BIOMARKER_NAMES } from "@/lib/forecast";
import { colors } from "@/theme/color";
import { fonts, fontsize } from "@/theme/typography";

type BiomarkerInfoTipProps = {
  biomarker: Biomarker;
  size?: number;
  align?: "left" | "right";
  onOpenChange?: (open: boolean) => void;
  testID?: string;
};

export default function BiomarkerInfoTip({
  biomarker,
  size = 18,
  align = "left",
  onOpenChange,
  testID,
}: BiomarkerInfoTipProps) {
  const [hovered, setHovered] = useState(false);
  const [pinned, setPinned] = useState(false);

  const open = hovered || pinned;
  const info = BIOMARKER_NAMES[biomarker];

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
        accessibilityLabel={`About ${info.short}`}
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
          style={[styles.popover, { top: size + 8 }, align === "right" ? styles.popoverRight : styles.popoverLeft]}
        >
          <Text style={styles.popoverTitle}>{info.full}</Text>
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
