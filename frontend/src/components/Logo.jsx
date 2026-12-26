import { useId } from 'react';
import { Box, Typography } from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';

export default function ZilqaLogo({ size = 38, showWordmark = true, onClick, sx = {} }) {
  const theme = useTheme();
  const uid = useId().replace(/:/g, '');
  const primary = theme.palette.primary.main;
  const primaryDark = theme.palette.primary.dark;
  const accent = theme.palette.secondary.main;
  const isDark = theme.palette.mode === 'dark';

  const gradId = `bk-g-${uid}`;

  return (
    <Box
      onClick={onClick}
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 1.15,
        cursor: onClick ? 'pointer' : 'inherit',
        flexShrink: 0,
        userSelect: 'none',
        '&:hover .birklik-logo-mark': {
          transform: 'translateY(-1px) scale(1.05)',
        },
        ...sx,
      }}
    >
      <Box
        className="birklik-logo-mark"
        sx={{
          width: size,
          height: size,
          borderRadius: `${Math.round(size * 0.28)}px`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: isDark
            ? `0 5px 18px ${alpha(primary, 0.34)}`
            : `0 5px 16px ${alpha(primary, 0.28)}`,
          transition: 'transform 0.28s cubic-bezier(.22,1,.36,1), box-shadow 0.3s ease',
          overflow: 'hidden',
          flexShrink: 0,
        }}
      >
        <svg
          width={size}
          height={size}
          viewBox="0 0 64 64"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={gradId} x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor={primary} />
              <stop offset="100%" stopColor={primaryDark} />
            </linearGradient>
          </defs>

          {/* Dynamic Theme-Aware Gradient Squircle */}
          <rect width="64" height="64" rx="16" fill={`url(#${gradId})`} />

          {/* Subtle Click Ripple Ring */}
          <path
            d="M15.8 29.5C13.8 21.6 18.8 13.8 26.8 12.6C33.2 11.6 39.6 15.2 41.8 21.2"
            stroke="#FFFFFF"
            strokeOpacity="0.46"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path
            d="M21.2 28C20.2 23.6 22.8 19.2 27.2 18.3C30.8 17.6 34.4 19.6 35.6 23"
            stroke="#FFFFFF"
            strokeOpacity="0.78"
            strokeWidth="2.8"
            strokeLinecap="round"
          />

          {/* Warm Accent Tap Point */}
          <circle cx="28" cy="24.5" r="3.6" fill={accent} />

          {/* Crisp One-Click Cursor Pointer */}
          <path
            d="M26 23.5L47.8 34.6L37.5 38L33.8 48.6L26 23.5Z"
            fill="#FFFFFF"
            stroke="#FFFFFF"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
      </Box>

      {showWordmark && (
        <Typography
          component="span"
          sx={{
            fontWeight: 800,
            fontSize: { xs: Math.max(18, Math.round(size * 0.54)), sm: Math.round(size * 0.58) },
            letterSpacing: '-0.035em',
            lineHeight: 1,
            color: 'text.primary',
            transition: 'color 0.25s ease',
          }}
        >
          Bir
          <Box component="span" sx={{ color: 'primary.main', transition: 'color 0.3s ease' }}>
            klik
          </Box>
        </Typography>
      )}
    </Box>
  );
}
