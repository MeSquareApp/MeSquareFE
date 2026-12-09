// The following file was generated with the assistance of Claude (version Fable 5, Anthropic, 2026).
// Top navigation bar with route links and logout handling.

import { colors } from "@/theme/color";
import { useState } from "react";
import type { ReactNode } from "react";
import {
    View,
    Text,
    StyleSheet,
    Dimensions,
    Image,
    Pressable,
    Platform,
    useWindowDimensions,
} from "react-native";
import { Ionicons } from "@react-native-vector-icons/ionicons";
import { BotMessageSquare } from "lucide-react-native";
import { useRouter, usePathname } from "expo-router";
import { useAuth0 } from "react-native-auth0";
import { useLogoutConfirmation } from "@/components/LogoutConfirmation";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface NavItemProps {
    label: string;
    nativeID: string;
    iconName?: React.ComponentProps<typeof Ionicons>["name"];
    renderIcon?: (color: string) => ReactNode;
    active: boolean;
    onPress: () => void;
    compact?: boolean;
}
function NavItem({ label, nativeID, iconName, renderIcon, active, onPress, compact = false } : NavItemProps) {
  const [isHovered, setIsHovered] = useState(false);
  const iconColor = active ? "#FFFFFF" : colors.gray3;

  return (
    <Pressable
      nativeID={nativeID}
      style={[
        styles.navItem,
        compact && styles.compactNavItem,
        active && styles.activeNavItem
      ]}
      onPress={onPress}
      onHoverIn={() => setIsHovered(true)}
      onHoverOut={() => setIsHovered(false)}
      accessibilityLabel={label}
      accessibilityRole="button"
    >
      {renderIcon ? (
        renderIcon(iconColor)
      ) : (
        <Ionicons
          name={iconName!}
          size={22}
          color={iconColor}
        />
      )}

      {/* hover label */}
      {isHovered && (
      <View style={styles.tooltip}>
          {/* Triangle pointer */}
          <View style={styles.hoverNavItem}/>
          <View style={styles.tooltipArrow} />
          <Text style={styles.tooltipText}>
              {label}
          </Text>
      </View>
  )}
    </Pressable>
  );
}

export default function Navbar() {
    const { width } = useWindowDimensions();
    const insets = useSafeAreaInsets();
    const compact = width < 768;
    const router = useRouter();
    const pathname = usePathname();
    const { clearSession } = useAuth0();
    const { startLogout, confirmLogout, cancelLogout } = useLogoutConfirmation();

    async function handleLogout() {
      startLogout();
      try {
        await clearSession(
          Platform.OS === "web"
            ? { returnToUrl: window.location.origin }
            : undefined,
        );
        confirmLogout();
        router.replace("/");
      } catch (error) {
        cancelLogout();
        console.error("Logout failed:", error);
      }
    }

    const navigationItems = (
      <>
        <NavItem
          label="Dashboard"
          nativeID="nav-dashboard"
          iconName="grid"
          active={pathname === "/user/dashboard"}
          onPress={() => router.push("/user/dashboard")}
          compact={compact}
        />
        <NavItem
          label="Data Upload"
          nativeID="nav-data-upload"
          iconName="document-text-outline"
          active={pathname === "/user/dataUpload"}
          onPress={() => router.push("/user/dataUpload")}
          compact={compact}
        />
        <NavItem
          label="Forecasting"
          nativeID="nav-forecasting"
          iconName="bar-chart-outline"
          active={pathname === "/user/forecasting"}
          onPress={() => router.push("/user/forecasting")}
          compact={compact}
        />
        <NavItem
          label="Twinny AI"
          nativeID="nav-twinny-ai"
          renderIcon={(color) => <BotMessageSquare size={22} color={color} />}
          active={pathname === "/user/assistant"}
          onPress={() => router.push("/user/assistant")}
          compact={compact}
        />
        <NavItem
          label="Account Settings"
          nativeID="nav-account-settings"
          iconName="settings-outline"
          active={pathname === "/user/account"}
          onPress={() => router.push("/user/account")}
          compact={compact}
        />
        <NavItem
          label="Sign out"
          nativeID="nav-sign-out"
          iconName="log-out-outline"
          active={false}
          onPress={handleLogout}
          compact={compact}
        />
      </>
    );

    if (compact) {
      return (
        <View
          pointerEvents="box-none"
          style={[styles.compactOverlay, { bottom: insets.bottom + 12 }]}
        >
          <View style={styles.compactNavbar}>
            <View style={styles.compactNavItems}>{navigationItems}</View>
          </View>
        </View>
      );
    }

    return (
      <View nativeID="sidebar-navigation" style={styles.navbar}>
        <View style={styles.logoContainer}>
          <Image
            source={require("../../assets/images/me2-logo.png")}
            style={styles.logo}
          />
        </View>
        <View style={styles.navItems}>{navigationItems}</View>
      </View>
    );
}

const styles = StyleSheet.create({
  navbar: {
    width: Dimensions.get("window").width * 0.07,
    backgroundColor: colors.background,
    borderRightWidth: 1,
    borderRightColor: colors.gray5,
    alignItems: "center",
    paddingTop: 20,
  },
  compactOverlay: {
    position: "absolute", left: 0, right: 0, height: 64,
    alignItems: "center", justifyContent: "center", zIndex: 10,
  },
  compactNavbar: {
    width: "86%", maxWidth: 380, height: 64, flexDirection: "row",
    paddingHorizontal: 12, borderWidth: 1, borderColor: colors.gray5,
    borderRadius: 32, backgroundColor: colors.background,
    shadowColor: "#000000", shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14, shadowRadius: 12, elevation: 8,
  },
  logoContainer: {
    width: Dimensions.get("window").width * 0.04,
    height: Dimensions.get("window").width * 0.04,
    borderWidth: 1,
    borderColor: colors.gray5,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  logo: {
    width: Dimensions.get("window").width * 0.03,
    height: Dimensions.get("window").width * 0.03,
  },
  navItems: {
    marginTop: 80,
    alignItems: "center",
    gap: 30,
  },
  compactNavItems: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 0,
    gap: 4,
  },
  navItem: {
    width: Dimensions.get("window").width * 0.03,
    height: Dimensions.get("window").width * 0.03,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  compactNavItem: { width: 40, height: 40, borderRadius: 10 },
  hoverNavItem: {
    borderColor: colors.primary,
  },
  activeNavItem: {
    backgroundColor: colors.primary,
  },
  tooltip: {
    position: "absolute",
    top: "100%",
    marginTop: 5,
    left: "50%",
    width: 90,
    transform: [{ translateX: -45 }],
    backgroundColor: "#171717",
    paddingHorizontal: 4,
    paddingVertical: 4,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1000,
    elevation: 8,
  },
  tooltipArrow: {
    position: "absolute",
    top: -4,
    left: "50%",
    marginLeft: -6,
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderBottomWidth: 6,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderBottomColor: "#171717",
  },
  tooltipText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "500",
    textAlign: "center",
  },
});