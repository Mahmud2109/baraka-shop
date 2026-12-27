import { useEffect, useState } from 'react';
import { Box, Typography } from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import ZilqaLogo from '../layout/Logo';

export function SplashScreen({ ready }) {
  const theme = useTheme();
  const [visible, setVisible] = useState(true);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (ready) {
      setExiting(true);
      return undefined;
    }
    const maxTimer = setTimeout(() => {
      setExiting(true);
    }, 280);
    return () => clearTimeout(maxTimer);
  }, [ready]);

  useEffect(() => {
    if (!exiting) return undefined;
    const hideTimer = setTimeout(() => setVisible(false), 180);
    return () => clearTimeout(hideTimer);
  }, [exiting]);

  if (!visible) return null;

  const primary = theme.palette.primary.main;

  return (
    <Box
      role="status"
      aria-live="polite"
      aria-label="Загрузка Birklik"
      sx={{
        position: 'fixed',
        inset: 0,
        zIndex: 2000,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 2.5,
        bgcolor: 'background.default',
        backgroundImage: `radial-gradient(circle at 50% 42%, ${alpha(primary, 0.14)} 0%, transparent 62%)`,
        opacity: exiting ? 0 : 1,
        transform: exiting ? 'scale(1.02)' : 'scale(1)',
        pointerEvents: exiting ? 'none' : 'auto',
        transition: 'opacity 0.16s cubic-bezier(.4,0,.2,1), transform 0.16s cubic-bezier(.4,0,.2,1)',
      }}
    >
      <Box
        sx={{
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          animation: 'zilqaFloat 1.8s ease-in-out infinite',
        }}
      >
        <Box
          sx={{
            position: 'absolute',
            width: 108,
            height: 108,
            borderRadius: '30px',
            border: `2px solid ${alpha(primary, 0.28)}`,
            animation: 'zilqaPulseRing 1.5s ease-out infinite',
          }}
        />
        <ZilqaLogo size={76} showWordmark={false} />
      </Box>

      <Box sx={{ textAlign: 'center' }}>
        <Typography variant="h4" fontWeight={800} sx={{ letterSpacing: '-0.035em', lineHeight: 1.1 }}>
          Bir<Box component="span" sx={{ color: 'primary.main' }}>klik</Box>
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block', letterSpacing: '0.02em' }}>
          Маркетплейс нового поколения
        </Typography>
      </Box>

      <Box
        sx={{
          width: 140,
          height: 4,
          borderRadius: 99,
          bgcolor: alpha(primary, 0.16),
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            width: '45%',
            borderRadius: 99,
            bgcolor: 'primary.main',
            animation: 'zilqaLoaderSlide 1.05s ease-in-out infinite',
          }}
        />
      </Box>
    </Box>
  );
}
