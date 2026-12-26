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

  const gradLeft = `zq-l-${uid}`;
  const gradRight = `zq-r-${uid}`;
  const gradHandle = `zq-h-${uid}`;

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
        '&:hover .zilqa-logo-mark': {
          transform: 'translateY(-1px) scale(1.04)',
        },
        ...sx,
      }}
    >
      <Box
        className="zilqa-logo-mark"
        sx={{
          width: size,
          height: size,
          borderRadius: `${Math.round(size * 0.28)}px`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: isDark ? alpha(primary, 0.14) : '#FFFFFF',
          boxShadow: isDark
            ? `0 4px 16px ${alpha(primary, 0.24)}`
            : `0 4px 14px ${alpha(primary, 0.18)}, 0 1px 2px rgba(15,23,42,0.06)`,
          transition: 'transform 0.28s cubic-bezier(.22,1,.36,1), box-shadow 0.3s ease, background-color 0.3s ease',
          flexShrink: 0,
        }}
      >
        <svg
          width={Math.round(size * 0.86)}
          height={Math.round(size * 0.86)}
          viewBox="0 0 64 64"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={gradLeft} x1="10" y1="20" x2="34" y2="56" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor={primary} stopOpacity="0.72" />
              <stop offset="100%" stopColor={primaryDark} />
            </linearGradient>
            <linearGradient id={gradRight} x1="54" y1="16" x2="30" y2="56" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor={primary} />
              <stop offset="100%" stopColor={primaryDark} />
            </linearGradient>
            <linearGradient id={gradHandle} x1="20" y1="8" x2="44" y2="24" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor={primary} stopOpacity="0.78" />
              <stop offset="100%" stopColor={primaryDark} />
            </linearGradient>
          </defs>

          {/* Bag Handle */}
          <path
            d="M22 22C22 14.5 26.2 10 32 10C37.8 10 42 14.5 42 22"
            stroke={`url(#${gradHandle})`}
            strokeWidth="5"
            strokeLinecap="round"
            style={{ transition: 'stroke 0.3s ease' }}
          />

          {/* Bag Body Left */}
          <path
            d="M13.5 24.5C14.1 20.8 17.2 18 21 18H43C46.8 18 49.9 20.8 50.5 24.5L53 43.5C53.6 49.2 49.2 54 43.5 54H20.5C14.8 54 10.4 49.2 11 43.5L13.5 24.5Z"
            fill={`url(#${gradLeft})`}
          />

          {/* Subtle Faceted Right Half */}
          <path
            d="M32 18H43C46.8 18 49.9 20.8 50.5 24.5L53 43.5C53.6 49.2 49.2 54 43.5 54H32V18Z"
            fill={`url(#${gradRight})`}
            opacity="0.9"
          />

          {/* Sweeping Ribbon Cutout */}
          <path
            d="M12.2 35C18 33.5 23.5 29.8 27 24.5M51.8 35C46 33.5 40.5 29.8 37 24.5"
            stroke="#FFFFFF"
            strokeOpacity="0.28"
            strokeWidth="2.4"
            strokeLinecap="round"
          />

          {/* Crisp Four-Point Prism */}
          <path
            d="M32 24.5C35.8 31.2 39.2 34 44.5 36C39.2 38 35.8 40.8 32 47.5C28.2 40.8 24.8 38 19.5 36C24.8 34 28.2 31.2 32 24.5Z"
            fill={isDark ? '#0F172A' : '#FFFFFF'}
          />

          {/* Warm Gold Inner Sparkle */}
          <path
            d="M32 30.2C33.6 33.3 35.1 34.7 38.2 36C35.1 37.3 33.6 38.7 32 41.8C30.4 38.7 28.9 37.3 25.8 36C28.9 34.7 30.4 33.3 32 30.2Z"
            fill={accent}
          />
        </svg>
      </Box>

      {showWordmark && (
        <Typography
          component="span"
          sx={{
            fontWeight: 800,
            fontSize: { xs: Math.max(18, Math.round(size * 0.56)), sm: Math.round(size * 0.6) },
            letterSpacing: '-0.035em',
            lineHeight: 1,
            color: 'text.primary',
            transition: 'color 0.25s ease',
          }}
        >
          Zil
          <Box component="span" sx={{ color: 'primary.main', transition: 'color 0.3s ease' }}>
            qa
          </Box>
        </Typography>
      )}
    </Box>
  );
}
