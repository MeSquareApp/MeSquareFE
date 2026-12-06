import { useCallback, useEffect, useState } from 'react';
import { 
  View,
  ActivityIndicator, 
  StyleSheet,
} from 'react-native';
import { Stack, usePathname, useRouter } from 'expo-router';
import { useAuth0 } from 'react-native-auth0';
import FloatingChatbot from "@/components/FloatingChatbot";
import { AccountVerificationError } from "@/components/AccountVerificationError";
import {
  API_AUDIENCE,
  getCurrentUser,
  isAccountMissingError,
} from "@/services/api";
import { colors } from "@/theme/color";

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
    } else if (accountGate.status === 'registered' && pathname === '/user/signUp') {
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

  if (isLoading || (user && (needsAccountCheck || accountGate.status === 'checking'))) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!user) {
    return null;
  }

  if (accountGate.status === 'unregistered' && pathname !== '/user/signUp') {
    return null;
  }

  if (accountGate.status === 'error' && pathname !== '/user/signUp') {
    return (
      <AccountVerificationError
        message={accountGate.message}
        onRetry={handleRetry}
        onSignOut={() => void handleSignOut()}
      />
    );
  }

  const showFloatingChatbot =
    accountGate.status === 'registered' && pathname !== '/user/signUp';

  return (
    <View style={styles.root}>
      <Stack screenOptions={{ headerShown: false }} />
      {showFloatingChatbot && <FloatingChatbot />}
    </View>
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
});