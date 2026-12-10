// The following file was generated with the assistance of Claude (version Fable 5, Anthropic, 2026).
// User-area layout: gates routes on Auth0 login and MeSquared account state and mounts the floating chatbot.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { 
  View,
  Text,
  Pressable,
  ActivityIndicator, 
  StyleSheet,
} from 'react-native';
import { Stack, usePathname, useRouter } from 'expo-router';
import { useAuth0 } from 'react-native-auth0';
import FloatingChatbot from "@/components/FloatingChatbot";
import { AccountGateContext } from "@/components/AccountGateContext";
import {
  API_AUDIENCE,
  getCurrentUser,
  isAccountMissingError,
} from "@/services/api";
import { colors } from "@/theme/color";
import { fonts, fontsize } from "@/theme/typography";

/* 
  If Khanh or Sy see this: yes this method of kicking out non-auth'd users
  is still safe as for any private user data to appear, they must be called
  using jwt's anyways. Using 'user' from Auth0 is fine to handle page guarding.
*/

type AccountGateState =
  | { status: 'checking'; sub: string | null }
  | { status: 'registered'; sub: string }
  | { status: 'unregistered'; sub: string }
  | { status: 'error'; sub: string; message: string };

export default function UserLayout() {
  const { user, isLoading, getApiCredentials, clearSession } = useAuth0();
  const router = useRouter();
  const pathname = usePathname();
  const [accountGate, setAccountGate] = useState<AccountGateState>({
    status: 'checking',
    sub: null,
  });
  const [retryCount, setRetryCount] = useState(0);
  const suppressSignUpRedirectRef = useRef(false);

  const markAccountCreated = useCallback((sub: string) => {
    suppressSignUpRedirectRef.current = true;
    setAccountGate({ status: 'registered', sub });
  }, []);

  const accountGateValue = useMemo(
    () => ({ markAccountCreated }),
    [markAccountCreated],
  );

  useEffect(() => {
    if (isLoading) return;

    // If the user is NOT authenticated while inside the user group,
    // gracefully route them back to the public landing page (index)
    // INSTEAD of calling authorize() automatically.
    if (!user) {
      router.replace('/');
    }
  }, [user, isLoading, router]);

  const userSub = user?.sub ?? '';
  const needsAccountCheck = Boolean(
    !isLoading &&
      user &&
      (accountGate.sub !== userSub ||
        (accountGate.status === 'unregistered' && pathname !== '/user/signUp')),
  );

  useEffect(() => {
    if (!needsAccountCheck || !user) return;

    let isCurrent = true;

    async function verifyAccount() {
      try {
        const credentials = await getApiCredentials(API_AUDIENCE);
        if (!credentials?.accessToken) {
          throw new Error('Missing access token for MeSquared API.');
        }
        await getCurrentUser(credentials.accessToken);
        if (isCurrent) {
          setAccountGate({ status: 'registered', sub: userSub });
        }
      } catch (error) {
        if (!isCurrent) return;
        if (isAccountMissingError(error)) {
          setAccountGate({ status: 'unregistered', sub: userSub });
          return;
        }
        console.error('Failed to verify MeSquared account in UserLayout:', error);
        setAccountGate({
          status: 'error',
          sub: userSub,
          message:
            error instanceof Error
              ? error.message
              : 'Unable to verify your Me² account.',
        });
      }
    }

    void verifyAccount();

    return () => {
      isCurrent = false;
    };
  }, [getApiCredentials, needsAccountCheck, retryCount, user, userSub]);

  useEffect(() => {
    if (isLoading || !user || needsAccountCheck) return;

    if (accountGate.status === 'unregistered' && pathname !== '/user/signUp') {
      router.replace('/user/signUp');
    } else if (
      accountGate.status === 'registered' &&
      pathname === '/user/signUp' &&
      !suppressSignUpRedirectRef.current
    ) {
      router.replace('/user/dashboard');
    }
  }, [accountGate.status, isLoading, needsAccountCheck, pathname, router, user]);

  const handleRetry = useCallback(() => {
    setAccountGate({ status: 'checking', sub: null });
    setRetryCount((count) => count + 1);
  }, []);

  const handleSignOut = useCallback(async () => {
    try {
      await clearSession();
      router.replace('/');
    } catch (error) {
      console.error('Sign out failed:', error);
    }
  }, [clearSession, router]);

  // Show a loading indicator while Auth0 verifies session or account status
  if (isLoading || (user && (needsAccountCheck || accountGate.status === 'checking'))) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  // If there is no user, render nothing while router.replace('/') completes
  if (!user) {
    return null;
  }

  // Prevent flashing protected screens while redirecting unregistered users to signUp
  if (accountGate.status === 'unregistered' && pathname !== '/user/signUp') {
    return null;
  }

  // Block protected screens when account verification failed with a non-404 error
  if (accountGate.status === 'error' && pathname !== '/user/signUp') {
    return (
      <View style={styles.errorContainer}>
        <View style={styles.errorCard}>
          <Text style={styles.errorTitle}>Could not verify your account</Text>
          <Text style={styles.errorBody}>{accountGate.message}</Text>
          <View style={styles.errorActions}>
            <Pressable
              onPress={handleRetry}
              style={styles.retryButton}
              accessibilityRole="button"
              accessibilityLabel="Retry account verification"
            >
              <Text style={styles.retryButtonText}>Try Again</Text>
            </Pressable>
            <Pressable
              onPress={() => void handleSignOut()}
              style={styles.signOutButton}
              accessibilityRole="button"
              accessibilityLabel="Sign out"
            >
              <Text style={styles.signOutButtonText}>Sign out</Text>
            </Pressable>
          </View>
        </View>
      </View>
    );
  }

  const showFloatingChatbot =
    accountGate.status === 'registered' && pathname !== '/user/signUp';

  return (
    <AccountGateContext.Provider value={accountGateValue}>
      <View style={styles.root}>
        <Stack screenOptions={{ headerShown: false }} />
        {showFloatingChatbot && <FloatingChatbot />}
      </View>
    </AccountGateContext.Provider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  loaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: colors.bg,
  },
  errorCard: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: colors.surface,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 24,
  },
  errorTitle: {
    fontFamily: fonts.bold,
    fontSize: fontsize.lg,
    color: colors.black1,
    marginBottom: 8,
  },
  errorBody: {
    fontFamily: fonts.regular,
    fontSize: fontsize.sm,
    color: colors.textMuted,
    lineHeight: 20,
    marginBottom: 20,
  },
  errorActions: {
    flexDirection: 'row',
    gap: 12,
  },
  retryButton: {
    flex: 1,
    backgroundColor: colors.primary,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  retryButtonText: {
    fontFamily: fonts.bold,
    fontSize: fontsize.sm,
    color: colors.white,
  },
  signOutButton: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  signOutButtonText: {
    fontFamily: fonts.bold,
    fontSize: fontsize.sm,
    color: colors.textMid,
  },
});