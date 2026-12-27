import { useId } from 'react';
import { Box, Typography } from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';

export default function ZilqaLogo({ size = 38, showWordmark = true, onClick, sx = {} }) {
  const theme = useTheme();
  const uid = useId().replace(/:/g, '');
  const primary = theme.palette.primary.main;
  const primaryDark = theme.palette.primary.dark;
  const isDark = theme.palette.mode === 'dark';

  const bgId = `bk-bg-${uid}`;
  const sheenId = `bk-sh-${uid}`;
  const bagId = `bk-bag-${uid}`;
  const boltId = `bk-bt-${uid}`;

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
            ? `0 5px 18px ${alpha(primary, 0.36)}`
            : `0 5px 16px ${alpha(primary, 0.28)}`,
          transition: 'transform 0.28s cubic-bezier(.22,1,.36,1)',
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
            <linearGradient id={bgId} x1="6" y1="2" x2="58" y2="62" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor={primary} />
              <stop offset="100%" stopColor={primaryDark} />
            </linearGradient>
            <radialGradient id={sheenId} cx="22%" cy="14%" r="60%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={bagId} x1="32" y1="15" x2="32" y2="53" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#F1F5F9" />
            </linearGradient>
            <linearGradient id={boltId} x1="25" y1="31" x2="39" y2="49" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FBBF24" />
              <stop offset="100%" stopColor="#EA580C" />
            </linearGradient>
          </defs>

          {/* Dynamic Theme-Aware Squircle */}
          <rect width="64" height="64" rx="16" fill={`url(#${bgId})`} />
          <rect width="64" height="64" rx="16" fill={`url(#${sheenId})`} />
          <rect x="0.75" y="0.75" width="62.5" height="62.5" rx="15.25" stroke="#FFFFFF" strokeOpacity="0.2" strokeWidth="1.5" />

          {/* Soft Bag Shadow */}
          <path
            d="M17.2 19.6C17.4 17.9 18.8 16.6 20.5 16.6H43.5C45.2 16.6 46.6 17.9 46.8 19.6L49.8 46.8C50.2 50.1 47.6 53 44.3 53H19.7C16.4 53 13.8 50.1 14.2 46.8L17.2 19.6Z"
            fill="#0F172A"
            fillOpacity="0.18"
          />

          {/* Sculpted White Shopping Bag */}
          <path
            d="M17.2 18C17.4 16.3 18.8 15 20.5 15H43.5C45.2 15 46.6 16.3 46.8 18L49.8 45.2C50.2 48.5 47.6 51.4 44.3 51.4H19.7C16.4 51.4 13.8 48.5 14.2 45.2L17.2 18Z"
            fill={`url(#${bagId})`}
          />

          {/* Theme-Synced Sculpted Handle */}
          <path
            d="M24.2 21.2C24.2 25.3 27.7 28.6 32 28.6C36.3 28.6 39.8 25.3 39.8 21.2"
            stroke={primary}
            strokeWidth="3.6"
            strokeLinecap="round"
          />

          {/* Golden One-Click Lightning Spark */}
          <path
            d="M34 32.8L26.6 41.2H31.8L29.8 47.4L37.4 39H32.2L34 32.8Z"
            fill={`url(#${boltId})`}
            stroke={`url(#${boltId})`}
            strokeWidth="1.1"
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
          }}
        >
          Bir
          <Box component="span" sx={{ color: 'primary.main' }}>
            klik
          </Box>
        </Typography>
      )}
    </Box>
  );
}
