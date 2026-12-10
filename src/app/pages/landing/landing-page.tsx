// The following file was generated with the assistance of Claude (version Fable 5, Anthropic, 2026).
// The public marketing landing page, composed of scrolling sections.

// LandingScreen.tsx
// The full Me² landing page. Drop <LandingScreen /> into a route or screen.
//
// Install once:
//   npx expo install react-native-svg expo-linear-gradient react-native-safe-area-context

import React, { useRef, useState } from 'react';
import { ScrollView, View, LayoutChangeEvent } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '@/theme/color';
import {
  Nav,
  Hero,
  HowItWorks,
  Assistant,
  Privacy,
  WhoItsFor,
  FinalCta,
  SectionKey,
} from '@/components/landing/sections'
import FeaturesSection from '@/components/landing/FeaturesSection';

type Props = {
  onLogin?: () => void;
  /** Save the email somewhere real (Supabase table, Mailchimp, etc). */
  onWaitlistSignup?: (email: string) => Promise<void> | void;
};

export default function LandingPage({ onLogin, onWaitlistSignup }: Props) {
  const scrollRef = useRef<ScrollView>(null);
  const [offsets, setOffsets] = useState<Partial<Record<SectionKey, number>>>({});
  const [navHeight, setNavHeight] = useState(0);
  const [joined, setJoined] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);

  const track = (key: SectionKey) => (e: LayoutChangeEvent) => {
    setOffsets((current) => ({
      ...current,
      [key]: e.nativeEvent.layout.y,
    }));
  };

  const scrollTo = (key: SectionKey) => {
    const y = key === 'join' ? 0 : offsets[key];
    if (y == null) return;
    scrollRef.current?.scrollTo({ y: Math.max(0, y - navHeight), animated: true });
  };

  const handleJoin = async (email: string) => {
    const trimmed = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(trimmed)) return; // ignore obviously bad emails
    setJoinError(null);
    try {
      await onWaitlistSignup?.(trimmed);
      setJoined(true);
    } catch (error) {
      console.error('Waitlist signup failed:', error);
      setJoinError("We couldn't save your email. Please try again later.");
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.white }} edges={['top']}>
      <ScrollView ref={scrollRef} stickyHeaderIndices={[0]} keyboardShouldPersistTaps="handled">
        {/* index 0 stays pinned to the top while scrolling */}
        <View onLayout={(e) => setNavHeight(e.nativeEvent.layout.height)}>
          <Nav onNavigate={scrollTo} onLogin={onLogin} />
        </View>

        <Hero joined={joined} onJoin={handleJoin} joinError={joinError} />

        <View onLayout={track('how')}>
          <HowItWorks />
        </View>
        <View onLayout={track('features')}>
          <FeaturesSection />
        </View>
        <Assistant />
        <View onLayout={track('privacy')}>
          <Privacy />
        </View>
        <View onLayout={track('who')}>
          <WhoItsFor />
        </View>

        <FinalCta joined={joined} onJoin={handleJoin} joinError={joinError} />
      </ScrollView>
    </SafeAreaView>
  );
}
