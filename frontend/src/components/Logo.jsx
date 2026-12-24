import { Box, Typography } from '@mui/material';

export default function ZilqaLogo({ size = 36, showWordmark = true, onClick }) {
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
      }}
    >
      <Box
        component="img"
        src="/logo.png"
        alt="Zilqa logo"
        sx={{
          width: size,
          height: size,
          borderRadius: '10px',
          objectFit: 'cover',
          flexShrink: 0,
          boxShadow: '0 2px 10px rgba(37,99,235,0.16)',
          bgcolor: '#FFFFFF',
        }}
      />

      {showWordmark && (
        <Typography
          component="span"
          sx={{
            fontWeight: 800,
            fontSize: { xs: Math.max(18, Math.round(size * 0.56)), sm: Math.round(size * 0.62) },
            letterSpacing: '-0.03em',
            lineHeight: 1,
            color: 'text.primary',
          }}
        >
          Zil<Box component="span" sx={{ color: 'primary.main' }}>qa</Box>
        </Typography>
      )}
    </Box>
  );
}
