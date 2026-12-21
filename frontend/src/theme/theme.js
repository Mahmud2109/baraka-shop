import { createTheme } from '@mui/material/styles';

export const THEME_ACCENTS = {
  violet:  { name: 'Фиолетовый', main: '#6D28D9', dark: '#5B21B6', soft: '#F3EEFF', darkMain: '#A78BFA', darkSoft: 'rgba(167,139,250,0.16)' },
  indigo:  { name: 'Индиго',     main: '#4F46E5', dark: '#4338CA', soft: '#EEF2FF', darkMain: '#818CF8', darkSoft: 'rgba(129,140,248,0.16)' },
  emerald: { name: 'Изумрудный', main: '#0F6B4D', dark: '#0A4D37', soft: '#E8F3EE', darkMain: '#34D399', darkSoft: 'rgba(52,211,153,0.16)' },
  blue:    { name: 'Синий',      main: '#2563EB', dark: '#1D4ED8', soft: '#EFF6FF', darkMain: '#60A5FA', darkSoft: 'rgba(96,165,250,0.16)' },
  rose:    { name: 'Рубиновый',  main: '#E11D48', dark: '#BE123C', soft: '#FFF1F2', darkMain: '#FB7185', darkSoft: 'rgba(251,113,133,0.16)' },
  amber:   { name: 'Янтарный',   main: '#D97706', dark: '#B45309', soft: '#FEF3C7', darkMain: '#FBBF24', darkSoft: 'rgba(251,191,36,0.16)' },
};

export function buildBarakaTheme(isDark, accentKey = 'violet') {
  const ac = THEME_ACCENTS[accentKey] || THEME_ACCENTS.violet;
  const primaryMain = isDark ? ac.darkMain : ac.main;
  const primarySoft = isDark ? ac.darkSoft : ac.soft;

  return createTheme({
    palette: {
      mode: isDark ? 'dark' : 'light',
      primary: {
        main: primaryMain,
        dark: ac.dark,
        light: primarySoft,
      },
      background: {
        default: isDark ? '#0B0C0F' : '#F6F6F4',
        paper: isDark ? '#15171C' : '#FFFFFF',
      },
      text: {
        primary: isDark ? '#F4F4F5' : '#121316',
        secondary: isDark ? '#A1A1AA' : '#52525B',
      },
      divider: isDark ? '#262830' : 'rgba(18,19,22,0.06)',
    },
    typography: {
      fontFamily: "'Manrope', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
      button: { textTransform: 'none', fontWeight: 600 },
    },
    shape: { borderRadius: 14 },
    components: {
      MuiButton: {
        styleOverrides: {
          root: { borderRadius: 12, boxShadow: 'none', '&:hover': { boxShadow: 'none' } },
        },
      },
      MuiCard: {
        styleOverrides: {
          root: {
            borderRadius: 20,
            border: 'none',
            boxShadow: isDark ? '0 2px 16px rgba(0,0,0,0.28)' : '0 2px 12px rgba(18,19,22,0.04)',
            backgroundImage: 'none',
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: { backgroundImage: 'none' },
        },
      },
    },
  });
}
