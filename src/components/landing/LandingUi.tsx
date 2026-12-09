// The following file was generated with the assistance of Claude (version Fable 5, Anthropic, 2026).
// Small shared building blocks used by the landing page sections.

// ui.tsx
// Small building blocks shared by the landing page sections.

import React, { useState } from 'react';
import { View, Text, TextInput, Pressable, useWindowDimensions, StyleSheet, Image } from 'react-native';
import { colors } from '@/theme/color';

/** Heading size that scales with screen width (stands in for CSS clamp). */
export function useHeadingSize(desktop = 44, tablet = 38, phone = 32) {
  const { width } = useWindowDimensions();
  return width >= 900 ? desktop : width >= 600 ? tablet : phone;
}

export function Container({ children, style }: { children: React.ReactNode; style?: object }) {
  return <View style={[styles.container, style]}>{children}</View>;
}

export function SectionHeader({
  eyebrow,
  title,
  body,
  dark,
}: {
  eyebrow: string;
  title: string;
  body?: string;
  dark?: boolean;
}) {
  const size = useHeadingSize();
  return (
    <View style={{ maxWidth: 640, marginBottom: 44 }}>
      <Text style={[styles.eyebrow, dark && { color: colors.onDarkEyebrow }]}>{eyebrow.toUpperCase()}</Text>
      <Text style={[styles.h2, { fontSize: size, lineHeight: size * 1.1 }, dark && { color: colors.white }]}>
        {title}
      </Text>
      {body ? <Text style={[styles.body, { marginTop: 16 }, dark && { color: colors.onDark }]}>{body}</Text> : null}
    </View>
  );
}

export function Logo({ size = 36 }: { size?: number }) {
  return (
    <Image
    testID="full-logo"
      source={require('../../../assets/images/MeSquaredLogoFull-cropped.svg')}
      style={{ width: size * (974.16 / 449.28), height: size }}
      resizeMode="contain"
      accessibilityLabel="Me²"
    />
  );
}

type ButtonProps = {
  label: string;
  onPress?: () => void;
  variant?: 'primary' | 'ghost' | 'dark';
  height?: number;
  testID?: string;
};

export function Button({ label, onPress, variant = 'primary', height = 46, testID }: ButtonProps) {
  const bg = { primary: colors.primary, ghost: 'transparent', dark: colors.text }[variant];
  const pressedBg = { primary: '#2F53AE', ghost: '#EEF2FB', dark: '#1F2A3D' }[variant];
  const fg = variant === 'ghost' ? colors.primary : colors.white;
  return (
    <Pressable
      accessibilityRole="button"
      testID={testID}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { height: Math.max(height, 44), backgroundColor: pressed ? pressedBg : bg },
      ]}
    >
      <Text style={[styles.buttonText, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

/** Email box + "Join the waitlist" button. Wire onJoin to your backend. */
export function WaitlistForm({
  joined,
  onJoin,
  errorText,
  buttonVariant = 'primary',
  successText,
  successColor = colors.green,
  center,
  submitTestID,
}: {
  joined: boolean;
  onJoin: (email: string) => void;
  errorText?: string | null;
  buttonVariant?: 'primary' | 'dark';
  successText: string;
  successColor?: string;
  center?: boolean;
  submitTestID?: string;
}) {
  const [email, setEmail] = useState('');
  return (
    <View style={{ gap: 10, width: '100%', maxWidth: 520 }}>
      <View style={[styles.formRow, center && { justifyContent: 'center' }]}>
        <TextInput
          value={email}
          onChangeText={setEmail}
          placeholder="you@email.com"
          placeholderTextColor="#98A2B3"
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          accessibilityLabel="Email address"
          style={styles.input}
        />
        <Button
          label="Join the waitlist"
          variant={buttonVariant}
          height={52}
          onPress={() => onJoin(email)}
          testID={submitTestID}
        />
      </View>
      {joined ? (
        <Text style={{ color: successColor, fontWeight: '600', fontSize: 15, textAlign: center ? 'center' : 'left' }}>
          {successText}
        </Text>
      ) : null}
      {errorText ? (
        <Text style={{ color: colors.error, fontWeight: '600', fontSize: 15, textAlign: center ? 'center' : 'left' }}>
          {errorText}
        </Text>
      ) : null}
    </View>
  );
}

export function StatusPill({ label, bg, fg, dot }: { label: string; bg: string; fg: string; dot?: string }) {
  return (
    <View style={[styles.pill, { backgroundColor: bg }]}>
      {dot ? <View style={[styles.dot, { backgroundColor: dot }]} /> : null}
      <Text style={{ color: fg, fontSize: 12, fontWeight: '600' }}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    maxWidth: 1200,
    alignSelf: 'center',
    paddingHorizontal: 24,
  },
  section: { paddingVertical: 72 },
  eyebrow: { color: colors.primary, fontWeight: '700', fontSize: 14, letterSpacing: 1.1 },
  h2: { marginTop: 12, fontWeight: '800', color: colors.text, letterSpacing: -1 },
  body: { fontSize: 17, lineHeight: 28, color: colors.textMuted },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 20 },
  card: {
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
    padding: 28,
    gap: 12,
  },
  cardTitle: { fontSize: 19, fontWeight: '700', color: colors.text },
  cardBody: { fontSize: 15, lineHeight: 24, color: colors.textMuted },
  button: { paddingHorizontal: 22, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontSize: 16, fontWeight: '600' },
  formRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  input: {
    flexGrow: 1,
    flexBasis: 240,
    minWidth: 0,
    height: 52,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 12,
    fontSize: 16,
    backgroundColor: colors.white,
    color: colors.text,
  },
  pill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
