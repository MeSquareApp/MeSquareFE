// The following file was generated with the assistance of Claude (version Fable 5, Anthropic, 2026).
// App footer with links to the privacy policy and disclaimers.

import { colors } from "@/theme/color";
import { fonts }  from "@/theme/typography";
import { View, Text, StyleSheet, Dimensions, Pressable, useWindowDimensions } from "react-native";
import { useRouter } from "expo-router";

export default function Footer(){
    const router = useRouter();
    const { width } = useWindowDimensions();
    const compact = width < 640;

    return (
      <View nativeID="footer-navigation" style={[styles.footer, compact && styles.compactFooter]}>
        <View style={[styles.footerLinks, compact && styles.compactFooterLinks]}>
          <Pressable>
            <Text style={styles.footerLink}>ABOUT US</Text>
          </Pressable>
          <Pressable>
            <Text style={styles.footerLink}>CONTACT US</Text>
          </Pressable>
          <Pressable>
            <Text style={styles.footerLink}>HELP</Text>
          </Pressable>
          <Pressable onPress={() => router.push("../pages/privacy-policy")} accessibilityLabel="Privacy Policy">
            <Text style={styles.footerLink}>PRIVACY POLICY</Text>
          </Pressable>
          <Pressable onPress={() => router.push("../pages/disclaimers")} accessibilityLabel="Disclaimers">
            <Text style={styles.footerLink}>DISCLAIMERS</Text>
          </Pressable>
        </View>

        <Text style={[styles.copyright, compact && styles.compactCopyright]}>
          Copyright © 2026 Me². All rights reserved.
        </Text>
      </View>
    )
}

const styles = StyleSheet.create ({
  footer: {
    height: Dimensions.get("window").height * 0.05,
    borderTopWidth: 1,
    borderTopColor: colors.gray5,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Dimensions.get("window").width * 0.05,
  },
  compactFooter: {
    height: "auto", minHeight: 68, flexDirection: "column", justifyContent: "center",
    paddingVertical: 10, gap: 8,
  },
  footerLinks: {
    flexDirection: "row",
    alignItems: "center",
    gap: Dimensions.get("window").width * 0.02,
  },
  compactFooterLinks: { flexWrap: "wrap", justifyContent: "center", gap: 8 },
  footerLink: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: "#202840",
  },
  copyright: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: "#9699A5",
  },
  compactCopyright: { fontSize: 10, textAlign: "center" },
});