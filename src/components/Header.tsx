// The following file was generated with the assistance of Claude (version Fable 5, Anthropic, 2026).
// Page header showing the current screen name and the user's profile name.

import { 
    View, 
    Text, 
    StyleSheet, 
    Dimensions, 
    Pressable,
    Image,
    useWindowDimensions,
} from "react-native";
import { Ionicons }                     from "@react-native-vector-icons/ionicons";
import { useEffect, useState }          from "react";
import { API_AUDIENCE, getCurrentUser } from "@/services/api";
import { useAuth0 }                     from "react-native-auth0";
import { useRouter, usePathname }       from "expo-router";
import { colors }          from "@/theme/color";
import { fonts, fontsize } from "@/theme/typography";

export default function Header() {
    const { width } = useWindowDimensions();
    const compact = width < 768;
    const router   = useRouter();
    const pathname = usePathname();
    const { getApiCredentials } = useAuth0();
    const cleanPathname = pathname.substring(pathname.lastIndexOf("/") + 1).toUpperCase().replaceAll("-", " ");
    const [profileName, setProfileName] = useState("Loading profile...");

    useEffect(() => {
        let isCurrent = true;

        async function loadCurrentUser() {
            try {
                const credentials = await getApiCredentials(API_AUDIENCE);
                const user = await getCurrentUser(credentials.accessToken);
                if (isCurrent) {
                    setProfileName( [user.first_name, user.last_name].filter(Boolean).join(" ") || "User", );
                }
            } catch (error) {
                console.error("Failed to load authenticated MeSquared user:", error);
                if (isCurrent) {
                    setProfileName("Profile unavailable");
                }
            }
        }

        void loadCurrentUser();
        return () => {
            isCurrent = false;
        };
    }, [getApiCredentials]);

    return (
        <View style={[styles.header, compact && styles.compactHeader]}>
            <View style={styles.headingRow}>
                {compact && (
                    <Image
                        source={require("../../assets/images/me2-logo.png")}
                        style={styles.mobileHeaderLogo}
                        resizeMode="contain"
                        accessibilityLabel="Me² logo"
                    />
                )}
                <Text style={styles.headerTitle}>{cleanPathname}</Text>
            </View>

            {/* user profile */}
            <Pressable
                onPress={() => router.push("/user/account")}
                accessibilityLabel="Account"
            >
                <View style={styles.profileContainer}>
                    <Text style={styles.profileName}>{profileName}</Text>
                    <Ionicons name="person-circle-outline" size={30} color="#666666" />
                </View>
            </Pressable>
        </View>
    );
}

const styles = StyleSheet.create ({
    header: {
        height: Dimensions.get("window").height * 0.1,
        borderBottomWidth: 1,
        borderBottomColor: colors.gray5,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingRight: Dimensions.get("window").width * 0.05,
        paddingHorizontal: Dimensions.get("window").width * 0.01,
      },
      compactHeader: { height: 64, paddingHorizontal: 16, paddingRight: 16 },
      headingRow: { flexDirection: "row", alignItems: "center", gap: 10 },
      mobileHeaderLogo: { width: 34, height: 34 },
      headerTitle: {
        fontFamily: fonts.regular,
        fontSize: fontsize.lg,
        fontWeight: "700",
        color: colors.black2,
      },
      profileContainer: {
        flexDirection: "row",
        alignItems: "center",
        gap: Dimensions.get("window").width * 0.01,
      },
      profileName: {
        fontFamily: fonts.regular,
        fontSize: fontsize.md,
        color: colors.black1,
      },
});