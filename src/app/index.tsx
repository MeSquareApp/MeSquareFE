// The following file was generated with the assistance of Claude (version Fable 5, Anthropic, 2026).
// App entry screen: handles Auth0 login state, verifies the MeSquared account, and routes to the landing page or the user area.

import { useCallback, useEffect, useState } from 'react';
import { 
  StyleSheet,
  View,
  ActivityIndicator,
} from "react-native";
import { colors }       from "../theme/color";
import { useAuth0 }     from 'react-native-auth0';
import { useRouter }    from 'expo-router';
import {
  API_AUDIENCE,
  getCurrentUser,
  isAccountMissingError,
} from "@/services/api";
import { AccountVerificationError } from "@/components/AccountVerificationError";
import { useLogoutConfirmation } from "../components/LogoutConfirmation";
import LandingPage from '@/app/pages/landing/landing-page';
import { supabase } from '../../lib/supabase';

export default function Index() {
  const {
    authorize,
    clearSession,
    getApiCredentials,
    user,
    isLoading,
  } = useAuth0();
  const {
    cancelLogout,
  } = useLogoutConfirmation();
  const router = useRouter();
  const [verificationError, setVerificationError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    if (isLoading || !user) {
      return;
    }

    let isCurrent = true;

    async function routeAuthenticatedUser() {
      try {
        const credentials = await getApiCredentials(API_AUDIENCE);
        if (!credentials?.accessToken) {
          throw new Error('Missing access token for MeSquared API.');
        }
        await getCurrentUser(credentials.accessToken);
        if (isCurrent) {
          router.replace('/user/dashboard');
        }
      } catch (error) {
        if (!isCurrent) return;
        if (isAccountMissingError(error)) {
          router.replace('/user/signUp');
          return;
        }
        console.error('Failed to verify MeSquared account after login:', error);
        setVerificationError(
          error instanceof Error
            ? error.message
            : 'Unable to verify your Me² account right now.',
        );
      }
    }

    void routeAuthenticatedUser();

    return () => {
      isCurrent = false;
    };
  }, [
    getApiCredentials,
    isLoading,
    retryCount,
    router,
    user,
  ]);

  const handleRetryVerification = useCallback(() => {
    setVerificationError(null);
    setRetryCount((count) => count + 1);
  }, []);

  const handleSignOutFromError = useCallback(async () => {
    try {
      await clearSession();
      setVerificationError(null);
    } catch (error) {
      console.error('Sign out failed:', error);
    }
  }, [clearSession]);

  if (isLoading || (user && !verificationError)) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (user && verificationError) {
    return (
      <AccountVerificationError
        message={verificationError}
        onRetry={handleRetryVerification}
        onSignOut={() => void handleSignOutFromError()}
      />
    );
  }

  // Auth0 Trigger Handlers
  const handleLogin = async () => {
    cancelLogout();
    try {
      await authorize({
        audience: API_AUDIENCE,
        scope: 'openid profile email',
      });
    } catch (e) {
      console.error('Login Error:', e);
    }
  };

  return (
    <LandingPage
      onLogin={() => {
        if (user) {
          router.replace('/user/dashboard');
        } else {
          void handleLogin();
        }
      }}
      onWaitlistSignup={async (email) => {
        const { error: waitlistError } = await supabase
          .schema('public')
          .from('waitlist_emails')
          .insert({ email });
        if (waitlistError) {
          throw waitlistError;
        }
      }}
    />
  );

}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 48,
  },
  logo: {
    width: 400,
    height: 200,
    borderRadius: 24,
    marginBottom: 30,
  },
  appTitle: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#000000',
    letterSpacing: 0.5,
  },
  buttonContainer: {
    width: '100%',
    maxWidth: 320,
    gap: 12,
  },
  message: {
    color: colors.primary,
    textAlign: 'center',
    marginBottom: 8,
  },
  logoutStatus: {
    alignItems: 'center',
    gap: 12,
  },

  /* Login Button */
  loginButton: {
    backgroundColor: colors.primary,
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  loginButtonHover: {
    backgroundColor: colors.secondary,
  },
  loginButtonPressed: {
    opacity: 0.8,
  },
    loginButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },

  /* Logout Button */
  logoutButton: {
    backgroundColor: '#E8F6FA',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.error,
  },
  logoutButtonText: {
    color: colors.error,
    fontSize: 16,
    fontWeight: '600',
  },
  logoutButtonHover: {
    backgroundColor: '#D1E7F0',
  },
  logoutButtonPressed: {
    opacity: 0.5,
  },

  /* Sign Up Button */
  signUpButton: {
    backgroundColor: '#E8F6FA',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.primary,
  },
  signUpButtonText: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: '600',
    opacity: 1
  },
  signUpButtonHover: {
    backgroundColor: '#D1E7F0',
  },
  signUpButtonPressed: {
    opacity: 0.5,
  },
});