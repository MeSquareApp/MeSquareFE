// sections.tsx
// Every landing page section except Features (that one lives in FeaturesSection.tsx).

import React from 'react';
import { View, Text, Pressable, useWindowDimensions, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Rect, Text as SvgText, Polyline, Line, Circle, Path } from 'react-native-svg';
import { C, BP, shared } from '@/theme/styles';
import { Container, SectionHeader, Logo, Button, WaitlistForm, StatusPill, useHeadingSize } from '@/components/LandingUi';

export type SectionKey = 'how' | 'features' | 'privacy' | 'who' | 'join';

/* ------------------------------------------------------------------ */
/* NAV                                                                 */
/* ------------------------------------------------------------------ */

export function Nav({
  onNavigate,
  onLogin,
}: {
  onNavigate: (key: SectionKey) => void;
  onLogin?: () => void;
}) {
  const { width } = useWindowDimensions();
  const showLinks = width >= BP.desktop;
  const links: { key: SectionKey; label: string }[] = [
    { key: 'how', label: 'How it works' },
    { key: 'features', label: 'Features' },
    { key: 'privacy', label: 'Privacy' },
    { key: 'who', label: 'For care teams' },
  ];

  return (
    <View style={{ backgroundColor: C.white, borderBottomWidth: 1, borderBottomColor: C.divider }}>
      <Container style={styles.navRow}>
        <Pressable accessibilityRole="link" accessibilityLabel="Me² home" onPress={() => onNavigate('join')}>
          <Logo />
        </Pressable>
        {showLinks && (
          <View style={{ flexDirection: 'row', gap: 28 }}>
            {links.map((l) => (
              <Pressable key={l.key} accessibilityRole="link" onPress={() => onNavigate(l.key)} hitSlop={10}>
                <Text style={styles.navLink}>{l.label}</Text>
              </Pressable>
            ))}
          </View>
        )}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {width >= BP.tablet && <Button label="Log in" variant="ghost" onPress={onLogin} />}
          <Button label="Join the waitlist" onPress={() => onNavigate('join')} />
        </View>
      </Container>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* HERO                                                                */
/* ------------------------------------------------------------------ */

function ForecastCard() {
  return (
    <View style={styles.heroCard}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
        <View style={{ flexShrink: 1 }}>
          <Text style={{ fontWeight: '700', fontSize: 18, color: C.text }}>Glycated Hemoglobin (HbA1c)</Text>
          <Text style={{ fontSize: 13, color: C.muted, marginTop: 4 }}>Expected range for your next result</Text>
        </View>
        <StatusPill label="Watch" bg={C.yellowBg} fg={C.yellowFg} dot={C.yellowDot} />
      </View>
      <Text style={{ marginTop: 14, color: C.text }}>
        <Text style={{ fontSize: 44, fontWeight: '800', letterSpacing: -1.2 }}>5.4</Text>
        <Text style={{ fontSize: 18, color: C.muted }}> %</Text>
      </Text>
      <Text style={{ fontSize: 14, color: C.muted }}>Likely range 5.2–5.7%</Text>
      <Svg
        viewBox="0 0 360 130"
        width="100%"
        height={130}
        style={{ marginTop: 14 }}
        accessibilityLabel="HbA1c over four tests, dipping to 5.2 then rising to 5.4, with a forecast band of 5.2 to 5.7 percent"
      >
        <Rect x={10} y={60} width={340} height={66} fill="#EEF6EF" />
        <SvgText x={16} y={74} fontSize={10} fill="#4F7A57">
          normal range
        </SvgText>
        <Rect x={296} y={56} width={44} height={30} rx={8} fill="#E3F3EC" stroke="#7CC4A4" strokeDasharray="3 3" />
        <Polyline points="20,66 110,78 200,84 290,72" fill="none" stroke={C.blue} strokeWidth={3} strokeLinejoin="round" />
        <Line x1={290} y1={72} x2={318} y2={72} stroke={C.forecast} strokeWidth={2} strokeDasharray="3 3" />
        <Circle cx={20} cy={66} r={4.5} fill={C.blue} />
        <Circle cx={110} cy={78} r={4.5} fill={C.blue} />
        <Circle cx={200} cy={84} r={4.5} fill={C.blue} />
        <Circle cx={290} cy={72} r={6} fill={C.blue} stroke={C.white} strokeWidth={2} />
        <Circle cx={318} cy={72} r={4.5} fill={C.forecast} />
      </Svg>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
        <Text style={{ fontSize: 12, color: C.muted }}>Sample data</Text>
        <Text style={{ fontSize: 12, color: C.forecast, fontWeight: '600' }}>Likely next result</Text>
      </View>
    </View>
  );
}

const HERO_RISKS = [
  { label: 'Total cardiovascular', value: '7.2%', tag: 'Borderline', bg: '#F6E3A1', fg: '#5C4300' },
  { label: 'Atherosclerotic CVD', value: '4.1%', tag: 'Low', bg: C.greenBg, fg: C.green },
  { label: 'Heart failure', value: '2.3%', tag: 'Low', bg: C.greenBg, fg: C.green },
];

function RiskCard() {
  return (
    <View style={[styles.heroCard, { paddingVertical: 22, gap: 14 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Svg width={20} height={20} viewBox="0 0 24 24">
          <Path d="M12 21s-8-5.2-8-11.2A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 2.8C20 15.8 12 21 12 21z" fill={C.heart} />
        </Svg>
        <Text style={{ fontWeight: '700', fontSize: 16, color: C.text }}>Heart disease risk, next 10 years</Text>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
        {HERO_RISKS.map((r) => (
          <View key={r.label} style={styles.miniStat}>
            <Text style={{ fontSize: 12, color: C.muted }}>{r.label}</Text>
            <Text style={{ fontSize: 24, fontWeight: '800', color: C.text, marginTop: 2 }}>{r.value}</Text>
            <View style={{ marginTop: 4 }}>
              <StatusPill label={r.tag} bg={r.bg} fg={r.fg} />
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

export function Hero({ joined, onJoin }: { joined: boolean; onJoin: (email: string) => void }) {
  const h1 = useHeadingSize(64, 52, 40);
  return (
    <LinearGradient colors={[C.heroTop, C.heroBottom]} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }}>
      <Container style={{ paddingTop: 72, paddingBottom: 80 }}>
        <View style={[shared.row, { gap: 48, alignItems: 'center' }]}>
          <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 440, minWidth: 0, gap: 24 }}>
            <View style={styles.heroBadge}>
              <Text style={{ color: C.blueDark, fontWeight: '600', fontSize: 14 }}>Your personal health digital twin</Text>
            </View>
            <Text
              accessibilityRole="header"
              style={{ fontSize: h1, lineHeight: h1 * 1.05, fontWeight: '800', color: C.white, letterSpacing: -1.8 }}
            >
              See where your health is heading.
            </Text>
            <Text style={{ fontSize: 19, lineHeight: 30, color: C.onDark, maxWidth: 520 }}>
              Me² brings your lab results, wearable data and daily check-ins into one living model of you. It learns
              what's normal for your body, forecasts your next numbers, and explains what they mean in plain English.
            </Text>
            <WaitlistForm
              joined={joined}
              onJoin={onJoin}
              successText="You're on the list. We'll email you when early access opens."
              successColor="#9FE3C3"
            />
            <Text style={{ fontSize: 14, color: C.onDark }}>
              Syncs with Garmin, Apple Health, Whoop and more. No wearable? Log readings by hand.
            </Text>
          </View>
          <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 460, minWidth: 0, gap: 18 }}>
            <ForecastCard />
            <RiskCard />
          </View>
        </View>
      </Container>
    </LinearGradient>
  );
}

/* ------------------------------------------------------------------ */
/* TRACKS STRIP                                                        */
/* ------------------------------------------------------------------ */

const TRACKED = [
  'Resting heart rate',
  'Heart rate variability',
  'Blood pressure',
  'Blood oxygen',
  'Sleep',
  'HbA1c',
  'Cholesterol',
  'Kidney function',
];

export function TracksStrip() {
  return (
    <Container style={styles.strip}>
      <Text style={{ color: C.muted, fontWeight: '600', fontSize: 15 }}>Tracks what matters:</Text>
      {TRACKED.map((t) => (
        <Text key={t} style={{ color: C.textMid, fontWeight: '500', fontSize: 15 }}>
          {t}
        </Text>
      ))}
    </Container>
  );
}

/* ------------------------------------------------------------------ */
/* HOW IT WORKS                                                        */
/* ------------------------------------------------------------------ */

const STEPS = [
  {
    title: 'Bring your data',
    body: 'Sync a wearable, upload past lab reports, or type readings in yourself. Your doctor can upload records for you too.',
  },
  {
    title: 'We tidy it up',
    body: 'Every reading is checked for impossible values, mixed-up units and sensor glitches before it touches your model.',
  },
  {
    title: 'Your twin learns you',
    body: 'Each new number is compared with your own history and with doctor-approved ranges, so real changes stand out from everyday noise.',
  },
  {
    title: "You see what's next",
    body: 'Get a likely range for your next result and your risk estimates, with a plain-language explanation of each one.',
  },
];

export function HowItWorks() {
  return (
    <View style={{ backgroundColor: C.white, borderTopWidth: 1, borderTopColor: C.divider }}>
      <Container style={shared.section}>
        <SectionHeader eyebrow="How it works" title="A second you, built from your own numbers." />
        <View style={shared.row}>
          {STEPS.map((s, i) => (
            <View key={s.title} style={[shared.card, { flexBasis: 240 }]}>
              <View style={styles.stepNum}>
                <Text style={{ color: C.white, fontWeight: '800', fontSize: 16 }}>{i + 1}</Text>
              </View>
              <Text style={shared.cardTitle}>{s.title}</Text>
              <Text style={shared.cardBody}>{s.body}</Text>
            </View>
          ))}
        </View>
      </Container>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* HEALTH ASSISTANT                                                    */
/* ------------------------------------------------------------------ */

export function Assistant() {
  const size = useHeadingSize();
  return (
    <View style={{ backgroundColor: C.white, borderTopWidth: 1, borderTopColor: C.divider }}>
      <Container style={shared.section}>
        <View style={[shared.row, { gap: 48, alignItems: 'center' }]}>
          <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 420, minWidth: 0, gap: 18 }}>
            <Text style={shared.eyebrow}>HEALTH ASSISTANT</Text>
            <Text style={[shared.h2, { marginTop: 0, fontSize: size, lineHeight: size * 1.1 }]}>
              Ask what your numbers mean. Get a straight answer.
            </Text>
            <Text style={shared.body}>The built-in assistant helps answer any questions you may have about the app.</Text>
            <Text style={shared.body}>
              It will never diagnose you or tell you to take a medication. When something needs a professional, it says so.
            </Text>
          </View>

          <View style={styles.chat}>
            <View style={styles.bubbleUser}>
              <Text style={{ color: C.white, fontSize: 15, lineHeight: 22 }}>Why is my HbA1c marked "Watch"?</Text>
            </View>
            <View style={styles.bubbleBot}>
              <Text style={{ color: C.textMid, fontSize: 15, lineHeight: 24 }}>
                Me² is keeping an eye on your HbA1c because the forecast for your next test reaches as high as 5.7%, which
                the American Diabetes Association uses as the starting point for prediabetes.
                {'\n\n'}
                If you'd like to talk it through, your doctor is the best next step.
              </Text>
              <Text style={{ marginTop: 10, fontSize: 13, color: C.muted }}>
                Source: American Diabetes Association, Standards of Care
              </Text>
            </View>
            <Text style={{ fontSize: 12, color: C.muted, textAlign: 'center', fontStyle: 'italic' }}>Sample conversation</Text>
          </View>
        </View>
      </Container>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* PRIVACY                                                             */
/* ------------------------------------------------------------------ */

const PRIVACY = [
  { title: 'Kept apart', body: 'Your name and contact details are stored separately from your health readings.' },
  { title: 'Locked down', body: "Encrypted when it's sent and when it's stored, with two-step login by email or text." },
  { title: 'You choose who sees it', body: 'Only you, plus any doctor or caretaker you invite. Everyone else is shut out.' },
  { title: 'Every login on record', body: 'Account activity is logged and you get alerts, so anything unusual stands out fast.' },
];

export function Privacy() {
  return (
    <View style={{ backgroundColor: C.navy }}>
      <Container style={shared.section}>
        <SectionHeader
          dark
          eyebrow="Privacy and security"
          title="Your health data stays yours."
          body="Health information is about as personal as it gets. Me² is built with HIPAA requirements in mind from the first line of code."
        />
        <View style={shared.row}>
          {PRIVACY.map((p) => (
            <View key={p.title} style={[shared.card, styles.darkCard]}>
              <Text style={[shared.cardTitle, { color: C.white, fontSize: 18 }]}>{p.title}</Text>
              <Text style={[shared.cardBody, { color: C.onDark }]}>{p.body}</Text>
            </View>
          ))}
        </View>
      </Container>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* WHO IT'S FOR                                                        */
/* ------------------------------------------------------------------ */

const AUDIENCES = [
  {
    title: 'You',
    body: 'Any adult who wants to stay ahead of their health, with or without a wearable. Every age, size, background and health history is welcome.',
  },
  {
    title: 'Your doctor',
    body: 'Clinicians can upload official records for their patients, follow trends between visits, and leave notes on forecasts and "what if" results.',
  },
  {
    title: 'Your caretaker',
    body: 'Link a family member or aide to your account so they can help log readings and keep things on track.',
  },
];

export function WhoItsFor() {
  return (
    <View style={{ backgroundColor: C.white }}>
      <Container style={shared.section}>
        <SectionHeader eyebrow="Who it's for" title="Made for you, and the people in your corner." />
        <View style={shared.row}>
          {AUDIENCES.map((a) => (
            <View key={a.title} style={[shared.card, { flexBasis: 300, padding: 30 }]}>
              <Text style={[shared.cardTitle, { fontSize: 20 }]}>{a.title}</Text>
              <Text style={[shared.cardBody, { fontSize: 16, lineHeight: 26 }]}>{a.body}</Text>
            </View>
          ))}
        </View>
      </Container>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* FINAL CTA                                                           */
/* ------------------------------------------------------------------ */

export function FinalCta({ joined, onJoin }: { joined: boolean; onJoin: (email: string) => void }) {
  const size = useHeadingSize(48, 40, 32);
  return (
    <Container style={{ paddingBottom: 72 }}>
      <View style={styles.ctaBox}>
        <Text style={{ fontSize: size, lineHeight: size * 1.08, fontWeight: '800', color: C.white, textAlign: 'center', letterSpacing: -1, maxWidth: 720 }}>
          Meet the version of you that can see ahead.
        </Text>
        <Text style={{ fontSize: 18, lineHeight: 29, color: C.blueTint, textAlign: 'center', maxWidth: 560 }}>
          Early access is opening soon. Add your email and we'll let you know the moment your twin is ready.
        </Text>
        <WaitlistForm
          center
          joined={joined}
          onJoin={onJoin}
          buttonVariant="dark"
          successText="You're on the list. Thanks for joining."
          successColor={C.white}
        />
      </View>
      <Text style={styles.disclaimer}>
        Me² provides informational forecasts and risk estimates. It does not diagnose conditions, prescribe treatment, or
        replace care from a licensed clinician.
      </Text>
    </Container>
  );
}

/* ------------------------------------------------------------------ */
/* FOOTER                                                              */
/* ------------------------------------------------------------------ */

export type FooterLink = 'about' | 'help' | 'privacy-policy' | 'disclaimers';

export function Footer({ onLink }: { onLink?: (link: FooterLink) => void }) {
  const links: { key: FooterLink; label: string }[] = [
    { key: 'about', label: 'About us' },
    { key: 'help', label: 'Help' },
    { key: 'privacy-policy', label: 'Privacy policy' },
    { key: 'disclaimers', label: 'Disclaimers' },
  ];
  return (
    <View style={{ borderTopWidth: 1, borderTopColor: C.divider }}>
      <Container style={styles.footerRow}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 24 }}>
          {links.map((l) => (
            <Pressable key={l.key} accessibilityRole="link" onPress={() => onLink?.(l.key)} hitSlop={10}>
              <Text style={{ color: C.textMid, fontWeight: '500', fontSize: 14 }}>{l.label}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={{ color: C.muted, fontSize: 14 }}>© 2026 Me². All rights reserved.</Text>
      </Container>
    </View>
  );
}

/* ------------------------------------------------------------------ */

const styles = StyleSheet.create({
  navRow: {
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 16,
  },
  navLink: { fontSize: 15, fontWeight: '500', color: C.textMid },

  heroBadge: {
    alignSelf: 'flex-start',
    backgroundColor: C.blueTint,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  heroCard: {
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 20,
    padding: 24,
    shadowColor: '#101828',
    shadowOpacity: 0.18,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 16 },
    elevation: 6,
  },
  miniStat: {
    flexGrow: 1,
    flexBasis: 120,
    backgroundColor: C.cardSoft,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },

  strip: {
    paddingVertical: 36,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    rowGap: 12,
    columnGap: 28,
  },

  stepNum: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: C.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },

  chat: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 460,
    minWidth: 0,
    backgroundColor: C.bg,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 20,
    padding: 22,
    gap: 14,
  },
  bubbleUser: {
    alignSelf: 'flex-end',
    maxWidth: '80%',
    backgroundColor: C.blue,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 4,
  },
  bubbleBot: {
    alignSelf: 'flex-start',
    maxWidth: '88%',
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.border,
    padding: 16,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderBottomRightRadius: 16,
    borderBottomLeftRadius: 4,
  },

  darkCard: {
    flexBasis: 240,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderColor: 'rgba(255,255,255,0.14)',
    padding: 26,
  },

  ctaBox: {
    backgroundColor: C.blue,
    borderRadius: 28,
    paddingVertical: 56,
    paddingHorizontal: 24,
    alignItems: 'center',
    gap: 20,
  },
  disclaimer: {
    marginTop: 28,
    maxWidth: 760,
    alignSelf: 'center',
    textAlign: 'center',
    fontSize: 13,
    lineHeight: 21,
    color: C.muted,
  },

  footerRow: {
    paddingVertical: 24,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
});
