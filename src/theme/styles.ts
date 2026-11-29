// styling for the landing page 
import { StyleSheet } from 'react-native';

export const C = {
    blue: '#1565C0',
    blueDark: '#2A4A9C',
    blueTint: '#E4EBFA',
    navy: '#14244A',
    heroTop: '#1A3271',
    heroBottom: '#0F1C5F',
    bg: '#F5F7FC',
    white: '#FFFFFF',
    cardSoft: '#F9FAFB',
    border: '#E4E7EC',
    divider: '#EAECF0',
    inputBorder: '#D0D5DD',
    text: "#1B2230",
    textMid: '#344054',
    muted: '#475467',
    onDark: '#C9D4EE',
    onDarkEyebrow: '#A9BEF0',
    forecast: '#3E9C76',
    green: '#23652F',
    greenBg: '#DDF0DF',
    yellowFg: '#6B4E00',
    yellowBg: '#FBF1C7',
    yellowDot: '#D9A800',
    heart: '#E0445A',
};

// Screen widths where the layout changes
export const BP = { tablet: 600, desktop: 900 };

export const shared = StyleSheet.create({
    container: {
        width: '100%',
        maxWidth: 1200,
        alignSelf: 'center',
        paddingHorizontal: 24,
    },
    section: { paddingVertical: 72 },
    eyebrow: { color: C.blue, fontWeight: '700', fontSize: 14, letterSpacing: 1.1 },
    h2: { marginTop: 12, fontWeight: '800', color: C.text, letterSpacing: -1 },
    body: { fontSize: 17, lineHeight: 28, color: C.muted },
    row: { flexDirection: 'row', flexWrap: 'wrap', gap: 20 },
    card: {
        flexGrow: 1,
        flexShrink: 1,
        minWidth: 0,
        backgroundColor: C.white,
        borderWidth: 1,
        borderColor: C.border,
        borderRadius: 18,
        padding: 28,
        gap: 12,
    },
    cardTitle: { fontSize: 19, fontWeight: '700', color: C.text },
    cardBody: { fontSize: 15, lineHeight: 24, color: C.muted },
});
