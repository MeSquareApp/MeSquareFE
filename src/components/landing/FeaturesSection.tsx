// The following file was generated with the assistance of Claude (version Fable 5, Anthropic, 2026).
// Landing page Features section: tiles that preview the app's screens.

// FeaturesSection.tsx
// Me² Features section: four tiles that preview the app's own screens.

import React from 'react';
import { View, Text, StyleSheet, useWindowDimensions } from 'react-native';
import Svg, { Polyline, Line, Circle } from 'react-native-svg';
import { colors } from '@/theme/color';


type Status = 'optimal' | 'normal' | 'warning';

const STATUS: Record<Status, { bg: string; fg: string; accent: string }> = {
  optimal: { bg: '#DDF0DF', fg: '#23652F', accent: '#23652F' },
  normal: { bg: '#E4EBFA', fg: '#2A4A9C', accent: '#2A4A9C' },
  warning: { bg: '#FBF1C7', fg: '#6B4E00', accent: '#8A6400' },
};

// ---------- Data ----------
const VITALS: { label: string; status: Status; change: string | null }[] = [
  { label: 'RESTING HEART RATE', status: 'optimal', change: '+1.2%' },
  { label: 'HEART RATE VARIABILITY', status: 'optimal', change: '-3.1%' },
  { label: 'BLOOD PRESSURE', status: 'warning', change: '+4.7%' },
  { label: 'BLOOD OXYGEN', status: 'normal', change: '+0.5%' },
  { label: 'RESPIRATORY RATE', status: 'optimal', change: null },
  { label: 'SLEEP DURATION', status: 'optimal', change: '+3.2%' },
];

// position = where the marker sits on the 4-segment bar (0 to 1)
const RISKS = [
  { label: 'Total cardiovascular', value: '7.2%', position: 0.47 },
  { label: 'Atherosclerotic CVD', value: '4.1%', position: 0.2 },
  { label: 'Heart failure', value: '2.3%', position: 0.11 },
];
const RISK_COLORS = ['#5FAE6E', '#E2BE3C', '#E3914B', '#D65A5A'];
const RISK_LEGEND = ['Low <5%', 'Borderline 5–7.5%', 'Intermediate 7.5–20%', 'High 20%+'];

const MARKERS = [
  { name: 'HbA1c', value: '5.4', unit: '%', status: 'Watch', color: '#6B4E00', points: '2,8 30,16 58,20 82,12', end: 12, active: true },
  { name: 'Non-HDL', value: '118', unit: 'mg/dL', status: 'Watch', color: '#6B4E00', points: '2,6 40,10 62,16 82,13', end: 13 },
  { name: 'HDL', value: '52', unit: 'mg/dL', status: 'In range', color: '#23652F', points: '2,18 28,10 52,15 82,13', end: 13 },
  { name: 'Systolic BP', value: '124', unit: 'mmHg', status: 'Outside range', color: '#B04A1A', points: '2,12 30,15 56,10 82,13', end: 13 },
];

// ---------- Small pieces ----------
function Pill({ status }: { status: Status }) {
  const s = STATUS[status];
  return (
    <View style={[styles.pill, { backgroundColor: s.bg }]}>
      <Text style={[styles.pillText, { color: s.fg }]}>{status}</Text>
    </View>
  );
}

function TileHeader({ title, body, light }: { title: string; body: string; light?: boolean }) {
  return (
    <View>
      <Text style={[styles.tileTitle, light && { color: '#fff' }]}>{title}</Text>
      <Text style={[styles.tileBody, light && { color: colors.blueTint }]}>{body}</Text>
    </View>
  );
}

function Sparkline({ points, end }: { points: string; end: number }) {
  return (
    <Svg viewBox="0 0 100 24" width="100%" height={24} style={{ marginTop: 6 }}>
      <Polyline points={points} fill="none" stroke={colors.primary} strokeWidth={2} />
      <Line x1={82} y1={end} x2={96} y2={end} stroke={colors.success} strokeWidth={2} strokeDasharray="2 2" />
      <Circle cx={96} cy={end} r={3} fill={colors.success} />
    </Svg>
  );
}

function DashedKey({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.keyItem}>
      <Svg width={18} height={4}>
        <Line x1={0} y1={2} x2={18} y2={2} stroke={color} strokeWidth={3} strokeDasharray="4 3" />
      </Svg>
      <Text style={styles.keyText}>{label}</Text>
    </View>
  );
}

// ---------- Tiles ----------
function TodayTile({ wide }: { wide: boolean }) {
  return (
    <View style={[styles.tile2, { flexGrow: 3, flexBasis: wide ? 560 : '100%' }]}>
      <TileHeader
        title="Today at a glance"
        body="Six daily vitals from your wearable, each graded against your own baseline, with the change since last month."
      />
      <View style={styles.wrapRow}>
        {VITALS.map((v) => {
          const warn = v.status === 'warning';
          return (
            <View
              key={v.label}
              style={[styles.vital, warn && { backgroundColor: '#FFFBEB', borderColor: '#F3DD8A', borderWidth: 1 }]}
            >
              <Pill status={v.status} />
              <Text style={styles.vitalLabel}>{v.label}</Text>
              <Text style={[styles.vitalChange, { color: STATUS[v.status].accent }]}>
                {v.change ?? 'Steady'}
                {v.change && <Text style={styles.vitalSince}> vs last month</Text>}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

function RiskTile({ wide }: { wide: boolean }) {
  return (
    <View style={[styles.tile2, { flexGrow: 2, flexBasis: wide ? 380 : '100%' }]}>
      <TileHeader
        title="See your cardiovascular risk"
        body="10 and 30 year heart risk from the AHA's PREVENT calculator."
      />
      <View style={{ gap: 18 }}>
        {RISKS.map((r) => (
          <View key={r.label}>
            <View style={styles.riskRow}>
              <Text style={styles.riskLabel}>{r.label}</Text>
              <Text style={styles.riskLabel}>{r.value}</Text>
            </View>
            <View style={styles.riskBar}>
              {RISK_COLORS.map((c) => (
                <View key={c} style={[styles.riskSeg, { backgroundColor: c }]} />
              ))}
              <View style={[styles.riskMarker, { left: `${r.position * 100}%` as `${number}%` }]} />
            </View>
          </View>
        ))}
      </View>
      <View style={[styles.wrapRow, { gap: 6, columnGap: 14 }]}>
        {RISK_LEGEND.map((l) => (
          <Text key={l} style={styles.legendText}>{l}</Text>
        ))}
      </View>
    </View>
  );
}

function ForecastTile({ wide }: { wide: boolean }) {
  return (
    <View style={[styles.tile2, { flexGrow: 3, flexBasis: wide ? 560 : '100%' }]}>
      <TileHeader
        title="Forecasts for your lab markers"
        body="Each marker shows where your next result will likely land, so you can see where your health is heading."
      />
      <View style={styles.wrapRow}>
        {MARKERS.map((m) => (
          <View key={m.name} style={[styles.marker, m.active && styles.markerActive]}>
            <Text style={styles.markerName}>{m.name}</Text>
            <Text style={styles.markerValue}>
              {m.value}
              <Text style={styles.markerUnit}> {m.unit}</Text>
            </Text>
            <Sparkline points={m.points} end={m.end} />
            <Text style={[styles.markerStatus, { color: m.color }]}>{m.status}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function WhatIfTile({ wide }: { wide: boolean }) {
  return (
    <View
      style={[styles.tile2, { flexGrow: 2, flexBasis: wide ? 380 : '100%', backgroundColor: colors.primary, borderWidth: 0 }]}
      accessibilityLabel="Illustration: a health trend splits into the current path and a lower path with the change applied"
    >
      <TileHeader
        light
        title={'FUTURE FEATURE: What if?'}
        body="In the future, you'll be able to run a change on your twin and see how your numbers might respond. Then talk it through with your doctor."
      />
      <Svg viewBox="0 0 320 130" width="100%" height={130}>
        <Line x1={10} y1={118} x2={310} y2={118} stroke="rgba(255,255,255,0.25)" />
        <Polyline points="10,70 60,62 110,66 160,54" fill="none" stroke="#fff" strokeWidth={3} strokeLinejoin="round" />
        <Polyline points="160,54 230,40 300,28" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth={3} strokeDasharray="5 5" />
        <Polyline points="160,54 230,70 300,84" fill="none" stroke="#9FE3C3" strokeWidth={3} strokeDasharray="5 5" />
        <Circle cx={160} cy={54} r={6} fill="#fff" />
        <Circle cx={300} cy={28} r={5} fill="rgba(255,255,255,0.7)" />
        <Circle cx={300} cy={84} r={5} fill="#9FE3C3" />
      </Svg>
      <View style={[styles.wrapRow, { columnGap: 18 }]}>
        <DashedKey color="rgba(255,255,255,0.7)" label="Current path" />
        <DashedKey color="#9FE3C3" label="With the change" />
      </View>
    </View>
  );
}

// ---------- Section ----------
export default function FeaturesSection() {
  const { width } = useWindowDimensions();
  const wide = width >= 900; // tablets / web: two tiles per row; phones: stacked
  const headingSize = width >= 900 ? 56 : width >= 600 ? 44 : 34;

  return (
    <View style={styles.section}>
      <View style={[styles.container, styles.sectionShared]}>
        <View style={[styles.header, wide && styles.headerWide]}>
          <View style={{ flex: wide ? 1 : undefined }}>
            <Text style={styles.eyebrow}>FEATURES</Text>
            <Text style={[styles.h2, { fontSize: headingSize, lineHeight: headingSize * 1.06 }]}>
              Everything about your health, on one screen.
            </Text>
          </View>
          <Text style={[styles.lede, wide && { maxWidth: 380 }]}>
            Daily vitals, lab forecasts and risk estimates live side by side, so you can see how one number
            connects to the next.
          </Text>
        </View>

        <View style={styles.grid}>
          <TodayTile wide={wide} />
          <RiskTile wide={wide} />
          <ForecastTile wide={wide} />
          <WhatIfTile wide={wide} />
        </View>
      </View>
    </View>
  );
}

// ---------- Styles ----------
const styles = StyleSheet.create({
  container: {
        width: '100%',
        maxWidth: 1200,
        alignSelf: 'center',
        paddingHorizontal: 24,
    },
  sectionShared: { paddingVertical: 72 },
  section: {
    backgroundColor: colors.bg,
    borderTopWidth: 1,
    borderTopColor: '#EAECF0',
  },
  header: { gap: 20, marginBottom: 40 },
  headerWide: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 64 },
  eyebrow: { color: colors.primary, fontWeight: '700', fontSize: 14, letterSpacing: 1.1 },
  h2: { marginTop: 12, fontWeight: '800', color: colors.text, letterSpacing: -1.5 },
  lede: { fontSize: 17, lineHeight: 27, color: colors.textMuted },

  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 20 },
  tile1: {
    flexShrink: 1,
    minWidth: 0,
    backgroundColor: colors.secondary,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 24,
    padding: 28,
    gap: 20,
  },
  tile2: {
    flexShrink: 1,
    minWidth: 0,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 24,
    padding: 28,
    gap: 20,
  },
  tileTitle: { fontSize: 24, fontWeight: '700', color: colors.text, letterSpacing: -0.5 },
  tileBody: { marginTop: 8, fontSize: 16, lineHeight: 25, color: colors.textMuted, maxWidth: 520 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },

  pill: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999 },
  pillText: { fontSize: 12, fontWeight: '600' },

  vital: { flexGrow: 1, flexBasis: 150, backgroundColor: colors.cardSoft, borderRadius: 14, padding: 16 },
  vitalLabel: { fontSize: 12, letterSpacing: 0.7, color: colors.textMuted, marginTop: 12 },
  vitalChange: { fontSize: 15, fontWeight: '700', marginTop: 6 },
  vitalSince: { color: colors.textMuted, fontWeight: '500' },

  riskRow: { flexDirection: 'row', justifyContent: 'space-between' },
  riskLabel: { fontSize: 14, fontWeight: '600', color: colors.text },
  riskBar: { flexDirection: 'row', gap: 4, marginTop: 8, position: 'relative' },
  riskSeg: { flex: 1, height: 8, borderRadius: 4 },
  riskMarker: { position: 'absolute', top: -4, width: 4, height: 16, borderRadius: 2, backgroundColor: colors.text },
  legendText: { fontSize: 12, color: colors.textMuted },

  marker: { flexGrow: 1, flexBasis: 130, borderWidth: 1, borderColor: colors.border, borderRadius: 14, padding: 14 },
  markerActive: { borderWidth: 2, borderColor: colors.primary, backgroundColor: colors.bg },
  markerName: { fontSize: 13, fontWeight: '600', color: colors.textMid },
  markerValue: { fontSize: 24, fontWeight: '800', color: colors.text, marginTop: 2 },
  markerUnit: { fontSize: 13, fontWeight: '500', color: colors.textMuted },
  markerStatus: { fontSize: 12, fontWeight: '600', marginTop: 6 },

  keyItem: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  keyText: { fontSize: 13, color: colors.blueTint },
});
