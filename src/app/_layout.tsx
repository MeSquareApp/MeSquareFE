// The following file was generated with the assistance of Claude (version Fable 5, Anthropic, 2026).
// Root layout: loads fonts and wraps the app in Auth0, React Query, and logout-confirmation providers around the navigation stack.

import {
  AtkinsonHyperlegible_400Regular,
  AtkinsonHyperlegible_700Bold,
} from "@expo-google-fonts/atkinson-hyperlegible";
import { useFonts }                   from "expo-font";
import { Stack }                      from "expo-router";
import { SafeAreaProvider }           from "react-native-safe-area-context";
import { Auth0Provider }              from 'react-native-auth0';
import { Platform }                   from "react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { LogoutConfirmationProvider } from "@/components/LogoutConfirmation";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
});

const auth0Domain   = process.env.EXPO_PUBLIC_AUTH0_DOMAIN;
const auth0ClientId = process.env.EXPO_PUBLIC_AUTH0_CLIENT_ID;
const auth0Audience = process.env.EXPO_PUBLIC_AUTH0_AUDIENCE;

if (!auth0Domain || !auth0ClientId) {
  throw new Error(
    "Set EXPO_PUBLIC_AUTH0_DOMAIN and EXPO_PUBLIC_AUTH0_CLIENT_ID in MeSquareFE/.env.local.",
  );
}

if (Platform.OS === "web" && !auth0Audience) {
  throw new Error(
    "Set EXPO_PUBLIC_AUTH0_AUDIENCE in MeSquareFE/.env.local.",
  );
}

const auth0Options = {
  domain: auth0Domain,
  clientId: auth0ClientId,
  useDPoP: false,
  ...(Platform.OS === "web"
    ? {
        cacheLocation: "localstorage" as const,
        audience: auth0Audience,
        scope: "openid profile email",
      }
    : {}),
};

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    AtkinsonHyperlegible_400Regular,
    AtkinsonHyperlegible_700Bold,
  });

  if (fontError) {
    throw fontError;
  }

  if (!fontsLoaded) {
    return null;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <Auth0Provider {...auth0Options}>
        <LogoutConfirmationProvider>
          <SafeAreaProvider>
            <Stack screenOptions={{ headerShown: false }} />
          </SafeAreaProvider>
        </LogoutConfirmationProvider>
      </Auth0Provider>
    </QueryClientProvider>
  );
}
