import { useEffect, useState } from 'react';
import { 
  StyleSheet,
  View,
  ActivityIndicator,
  Platform,
} from "react-native";
import { colors }       from "../theme/color";
import { useAuth0 }     from 'react-native-auth0';
import { useRouter }    from 'expo-router';
import { API_AUDIENCE } from "@/services/api";
import { useLogoutConfirmation } from "../components/LogoutConfirmation";
import LandingPage from '@/app/pages/landing/landing-page';
import { supabase } from '../../lib/supabase';


type AuthDestination = '/user/dashboard';

const AUTH_DESTINATION_KEY = 'mesquared.authDestination';

export default function Index() {
  const {
    authorize,
    user,
    isLoading,
  } = useAuth0();
  const {
    cancelLogout,
  } = useLogoutConfirmation();
  const router = useRouter();
  const [authDestination, setAuthDestination] =
    useState<AuthDestination | null>(null);

  useEffect(() => {
    if (isLoading) {
      return;
    }

    if (user) {
      let destination: AuthDestination =
        authDestination ?? '/user/dashboard';
      if (Platform.OS === 'web') {
        const storedDestination = window.sessionStorage.getItem(
          AUTH_DESTINATION_KEY,
        );
        if (storedDestination === '/user/dashboard') {
          destination = storedDestination;
        }
        window.sessionStorage.removeItem(AUTH_DESTINATION_KEY);
      }

      router.replace(destination);
      return;
    }

  }, [
    authDestination,
    isLoading,
    router,
    user,
  ]);

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  // Auth0 Trigger Handlers
  const handleLogin = async () => {
    cancelLogout();
    setAuthDestination('/user/dashboard');
    if (Platform.OS === 'web') {
      window.sessionStorage.setItem(
        AUTH_DESTINATION_KEY,
        '/user/dashboard',
      );
    }
    try {
      await authorize({
        audience: API_AUDIENCE,
        scope: 'openid profile email',
      });
    } catch (e) {
      if (Platform.OS === 'web') {
        window.sessionStorage.removeItem(AUTH_DESTINATION_KEY);
      }
      setAuthDestination(null);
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