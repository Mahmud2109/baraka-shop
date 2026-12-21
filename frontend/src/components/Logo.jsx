import { Box, Typography } from '@mui/material';
import { useTheme } from '@mui/material/styles';

export default function Logo({ onClick, darkText = false }) {
  const theme = useTheme();
  return (
    <Box
      onClick={onClick}
      sx={{ display: 'inline-flex', alignItems: 'center', gap: 1.1, cursor: 'pointer', flexShrink: 0 }}
    >
      <Box
        sx={{
          width: 38,
          height: 38,
          borderRadius: '12px',
          background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.dark} 100%)`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 4px 12px rgba(18,19,22,0.16), inset 0 1px 0 rgba(255,255,255,0.25)',
        }}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
          <path
            d="M6.5 4.5H13C15.48 4.5 17.5 6.3 17.5 8.5C17.5 10.1 16.4 11.4 14.9 11.9C16.7 12.4 18 13.9 18 15.8C18 18.1 15.9 20 13.3 20H6.5V4.5Z"
            stroke="white"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path d="M6.5 12H13.5" stroke="white" strokeWidth="2" strokeLinecap="round" />
          <path
            d="M19.5 4L20.3 6L22.3 6.8L20.3 7.6L19.5 9.6L18.7 7.6L16.7 6.8L18.7 6L19.5 4Z"
            fill="#FDE68A"
          />
        </svg>
      </Box>
      <Typography
        variant="h6"
        sx={{
          fontWeight: 700,
          fontSize: { xs: 16, sm: 19 },
          letterSpacing: '-0.4px',
          color: darkText ? '#FFFFFF' : 'text.primary',
        }}
      >
        Baraka
        <Box component="span" sx={{ fontWeight: 500, color: darkText ? '#C4B5FD' : 'primary.main' }}>
          Shop
        </Box>
      </Typography>
    </Box>
  );
}
