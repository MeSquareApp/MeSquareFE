// ui.tsx
// Small building blocks shared by the landing page sections.

import React, { useState } from 'react';
import { View, Text, TextInput, Pressable, useWindowDimensions, StyleSheet } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { C, BP, shared } from '@/theme/styles';

/** Heading size that scales with screen width (stands in for CSS clamp). */
export function useHeadingSize(desktop = 44, tablet = 38, phone = 32) {
  const { width } = useWindowDimensions();
  return width >= BP.desktop ? desktop : width >= BP.tablet ? tablet : phone;
}

export function Container({ children, style }: { children: React.ReactNode; style?: object }) {
  return <View style={[shared.container, style]}>{children}</View>;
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
      <Text style={[shared.eyebrow, dark && { color: C.onDarkEyebrow }]}>{eyebrow.toUpperCase()}</Text>
      <Text style={[shared.h2, { fontSize: size, lineHeight: size * 1.1 }, dark && { color: C.white }]}>
        {title}
      </Text>
      {body ? <Text style={[shared.body, { marginTop: 16 }, dark && { color: C.onDark }]}>{body}</Text> : null}
    </View>
  );
}

export function Logo({ size = 36 }: { size?: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Svg width={size} height={size} viewBox="0 0 40 40" fill="none">
        <Circle cx={15} cy={12} r={6} stroke={C.text} strokeWidth={2.6} />
        <Path d="M4 34c0-7 5-12 11-12s11 5 11 12" stroke={C.text} strokeWidth={2.6} strokeLinecap="round" />
        <Path
          d="M24 6c6 1 10 6 10 12s-3 10-6 12"
          stroke={C.blue}
          strokeWidth={2.4}
          strokeLinecap="round"
          strokeDasharray="1 4.2"
        />
      </Svg>
      <Text style={{ fontSize: 22, fontWeight: '800', color: C.text, letterSpacing: -0.4 }}>
        Me<Text style={{ fontSize: 13, color: C.blue, lineHeight: 13 }}>2</Text>
      </Text>
    </View>
  );
}

type ButtonProps = {
  label: string;
  onPress?: () => void;
  variant?: 'primary' | 'ghost' | 'dark';
  height?: number;
};

export function Button({ label, onPress, variant = 'primary', height = 46 }: ButtonProps) {
  const bg = { primary: C.blue, ghost: 'transparent', dark: C.text }[variant];
  const pressedBg = { primary: '#2F53AE', ghost: '#EEF2FB', dark: '#1F2A3D' }[variant];
  const fg = variant === 'ghost' ? C.blue : C.white;
  return (
    <Pressable
      accessibilityRole="button"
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
  buttonVariant = 'primary',
  successText,
  successColor = C.green,
  center,
}: {
  joined: boolean;
  onJoin: (email: string) => void;
  buttonVariant?: 'primary' | 'dark';
  successText: string;
  successColor?: string;
  center?: boolean;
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
        <Button label="Join the waitlist" variant={buttonVariant} height={52} onPress={() => onJoin(email)} />
      </View>
      {joined ? (
        <Text style={{ color: successColor, fontWeight: '600', fontSize: 15, textAlign: center ? 'center' : 'left' }}>
          {successText}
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
    borderColor: C.inputBorder,
    borderRadius: 12,
    fontSize: 16,
    backgroundColor: C.white,
    color: C.text,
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
