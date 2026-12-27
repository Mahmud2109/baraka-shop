import { alpha, createTheme } from '@mui/material/styles';

export const THEME_ACCENTS = {
  cobalt:  { name: 'Синий',      main: '#2563EB', dark: '#1D4ED8', soft: '#EBF3FF', darkMain: '#60A5FA', darkContrast: '#0A192F', darkSoft: 'rgba(96,165,250,0.16)' },
  teal:    { name: 'Бирюзовый',  main: '#0D9488', dark: '#0F766E', soft: '#E6F7F5', darkMain: '#2DD4BF', darkContrast: '#062623', darkSoft: 'rgba(45,212,191,0.16)' },
  indigo:  { name: 'Индиго',     main: '#4F46E5', dark: '#4338CA', soft: '#EEF2FF', darkMain: '#818CF8', darkContrast: '#15133B', darkSoft: 'rgba(129,140,248,0.16)' },
  emerald: { name: 'Изумрудный', main: '#059669', dark: '#047857', soft: '#E8F7F1', darkMain: '#34D399', darkContrast: '#05291E', darkSoft: 'rgba(52,211,153,0.16)' },
  coral:   { name: 'Коралловый', main: '#EA580C', dark: '#C2410C', soft: '#FFF1E8', darkMain: '#FB923C', darkContrast: '#2E1102', darkSoft: 'rgba(251,146,60,0.16)' },
  rose:    { name: 'Розовый',    main: '#E11D48', dark: '#BE123C', soft: '#FFF1F4', darkMain: '#FB7185', darkContrast: '#330611', darkSoft: 'rgba(251,113,133,0.16)' },
};

export function buildZilqaTheme(isDark, accentKey = 'cobalt') {
  const ac = THEME_ACCENTS[accentKey] || THEME_ACCENTS.cobalt;
  const primaryMain = isDark ? ac.darkMain : ac.main;
  const primarySoft = isDark ? ac.darkSoft : ac.soft;
  const contrastText = isDark ? ac.darkContrast : '#FFFFFF';

  return createTheme({
    palette: {
      mode: isDark ? 'dark' : 'light',
      primary: {
        main: primaryMain,
        dark: isDark ? ac.main : ac.dark,
        light: primarySoft,
        contrastText,
      },
      secondary: {
        main: '#F59E0B',
        dark: '#D97706',
        light: '#FEF3C7',
        contrastText: '#2A1B02',
      },
      background: {
        default: isDark ? '#0F172A' : '#F3F6FA',
        paper: isDark ? '#182235' : '#FFFFFF',
      },
      text: {
        primary: isDark ? '#F1F5F9' : '#1E293B',
        secondary: isDark ? '#94A3B8' : '#64748B',
      },
      divider: isDark ? 'rgba(148,163,184,0.14)' : 'rgba(30,41,59,0.08)',
    },
    typography: {
      fontFamily: "'Onest', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
      h3: { letterSpacing: '-0.03em', fontWeight: 700 },
      h4: { letterSpacing: '-0.025em', fontWeight: 700 },
      h5: { letterSpacing: '-0.02em', fontWeight: 700 },
      h6: { letterSpacing: '-0.015em', fontWeight: 600 },
      button: { textTransform: 'none', fontWeight: 600 },
    },
    shape: { borderRadius: 8 },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          html: {
            colorScheme: isDark ? 'dark' : 'light',
            overflow: 'hidden',
            height: '100%',
          },
          body: {
            fontFeatureSettings: '"tnum" on, "lnum" on',
            backgroundColor: isDark ? '#0F172A' : '#F3F6FA',
            overflow: 'hidden',
            height: '100%',
          },
          '*::-webkit-scrollbar': {
            width: '10px',
            height: '10px',
          },
          '*::-webkit-scrollbar-track': {
            backgroundColor: isDark ? '#0F172A' : '#F3F6FA',
          },
          '*::-webkit-scrollbar-thumb': {
            backgroundColor: isDark
              ? 'rgba(148,163,184,0.3)'
              : 'rgba(100,116,139,0.3)',
            borderRadius: '999px',
            border: '2px solid transparent',
            backgroundClip: 'content-box',
            minHeight: '42px',
          },
          '*::-webkit-scrollbar-thumb:hover': {
            backgroundColor: alpha(primaryMain, isDark ? 0.65 : 0.58),
          },
          '*::-webkit-scrollbar-thumb:active': {
            backgroundColor: alpha(primaryMain, isDark ? 0.85 : 0.8),
          },
          '*::-webkit-scrollbar-button': {
            display: 'none',
            width: 0,
            height: 0,
          },
          '*::-webkit-scrollbar-corner': {
            backgroundColor: 'transparent',
          },
          '@supports not selector(::-webkit-scrollbar)': {
            '*': {
              scrollbarWidth: 'thin',
              scrollbarColor: isDark
                ? 'rgba(148,163,184,0.32) #0F172A'
                : 'rgba(100,116,139,0.34) #F3F6FA',
            },
          },
          '::selection': {
            backgroundColor: alpha(primaryMain, isDark ? 0.34 : 0.2),
          },
          '@keyframes zilqaFadeUp': {
            from: { opacity: 0, transform: 'translateY(14px)' },
            to: { opacity: 1, transform: 'translateY(0)' },
          },
          '@keyframes zilqaFloat': {
            '0%, 100%': { transform: 'translateY(0px)' },
            '50%': { transform: 'translateY(-7px)' },
          },
          '@keyframes zilqaPulseRing': {
            '0%': { opacity: 0.75, transform: 'scale(0.88)' },
            '100%': { opacity: 0, transform: 'scale(1.28)' },
          },
          '@keyframes zilqaLoaderSlide': {
            '0%': { transform: 'translateX(-110%)' },
            '100%': { transform: 'translateX(320%)' },
          },
          '@keyframes zilqaProgress': {
            from: { transform: 'scaleX(0)' },
            to: { transform: 'scaleX(1)' },
          },
          '@keyframes zilqaPop': {
            '0%': { transform: 'scale(1)' },
            '45%': { transform: 'scale(1.18)' },
            '100%': { transform: 'scale(1)' },
          },
          '@media (prefers-reduced-motion: reduce)': {
            '*': {
              animationDuration: '0.01ms !important',
              transitionDuration: '0.01ms !important',
            },
          },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: {
            borderRadius: 8,
            boxShadow: 'none',
            '&:hover': { boxShadow: 'none' },
          },
          containedPrimary: {
            '&:hover': {
              boxShadow: `0 6px 18px ${alpha(primaryMain, isDark ? 0.28 : 0.24)}`,
            },
          },
        },
      },
      MuiCard: {
        styleOverrides: {
          root: {
            borderRadius: 12,
            border: 'none',
            boxShadow: isDark
              ? '0 2px 14px rgba(0,0,0,0.28)'
              : '0 2px 10px rgba(30,41,59,0.045)',
            backgroundImage: 'none',
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            borderRadius: 12,
            border: 'none',
            boxShadow: isDark
              ? '0 2px 12px rgba(0,0,0,0.24)'
              : '0 2px 10px rgba(30,41,59,0.04)',
            backgroundImage: 'none',
          },
          elevation0: {
            boxShadow: isDark
              ? '0 2px 12px rgba(0,0,0,0.24)'
              : '0 2px 10px rgba(30,41,59,0.04)',
          },
          elevation8: {
            boxShadow: isDark
              ? '0 16px 36px rgba(0,0,0,0.45)'
              : '0 12px 32px rgba(30,41,59,0.12)',
          },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: {
            borderRadius: 6,
            fontWeight: 600,
          },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: 10,
            transition: 'box-shadow 0.16s ease',
            '&.Mui-focused': {
              boxShadow: `0 0 0 3px ${alpha(primaryMain, isDark ? 0.18 : 0.12)}`,
            },
          },
        },
      },
      MuiTabs: {
        styleOverrides: {
          indicator: {
            height: 3,
            borderRadius: 99,
          },
        },
      },
      MuiDialog: {
        styleOverrides: {
          root: {
            '& .MuiBackdrop-root': {
              backdropFilter: 'blur(6px)',
              backgroundColor: isDark ? 'rgba(2,6,23,0.62)' : 'rgba(15,23,42,0.34)',
            },
          },
          paper: {
            borderRadius: 18,
            boxShadow: isDark
              ? '0 28px 64px rgba(0,0,0,0.52)'
              : '0 24px 56px rgba(15,23,42,0.18)',
          },
        },
      },
      MuiPopover: {
        styleOverrides: {
          paper: {
            borderRadius: 14,
            boxShadow: isDark
              ? '0 18px 42px rgba(0,0,0,0.48)'
              : '0 14px 36px rgba(15,23,42,0.12)',
          },
        },
      },
      MuiMenu: {
        styleOverrides: {
          paper: {
            borderRadius: 14,
            boxShadow: isDark
              ? '0 18px 42px rgba(0,0,0,0.48)'
              : '0 14px 36px rgba(15,23,42,0.12)',
          },
        },
      },
      MuiAlert: {
        styleOverrides: {
          root: {
            borderRadius: 8,
          },
        },
      },
    },
  });
}
