import { Link as RouterLink } from 'react-router-dom';
import { Box, Container, Divider, Grid, Link, Stack, Typography } from '@mui/material';
import ZilqaLogo from './Logo';
import { useStore } from '../context/StoreContext';

export function Footer() {
  const { t } = useStore();

  return (
    <Box
      component="footer"
      sx={{
        mt: 9,
        pt: 6,
        pb: { xs: 11, md: 5 },
        bgcolor: (theme) => (theme.palette.mode === 'dark' ? '#131C2E' : '#E7EEF7'),
        color: 'text.primary',
        position: 'relative',
        '&::before': {
          content: '""',
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 3,
          background: (theme) =>
            `linear-gradient(90deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main}, ${theme.palette.primary.main})`,
          opacity: 0.75,
        },
      }}
    >
      <Container maxWidth="xl">
        <Grid container spacing={4}>
          <Grid item xs={12} md={4}>
            <ZilqaLogo size={38} />
            <Typography variant="body2" color="text.secondary" sx={{ mt: 2, maxWidth: 320, lineHeight: 1.65 }}>
              Удобный маркетплейс Узбекистана с проверенными продавцами, быстрой доставкой и честными ценами.
            </Typography>
          </Grid>

          <Grid item xs={6} md={2}>
            <Typography
              variant="subtitle2"
              component="h2"
              fontWeight={700}
              gutterBottom
              sx={{ color: (theme) => (theme.palette.mode === 'dark' ? 'primary.main' : 'primary.dark') }}
            >
              Покупателям
            </Typography>
            <Stack spacing={1} mt={1}>
              <Link component={RouterLink} to="/catalog" color="text.secondary" underline="hover" variant="body2">
                {t('catalog')}
              </Link>
              <Link component={RouterLink} to="/cart" color="text.secondary" underline="hover" variant="body2">
                {t('cart')}
              </Link>
              <Link component={RouterLink} to="/wishlist" color="text.secondary" underline="hover" variant="body2">
                {t('wishlist')}
              </Link>
              <Link component={RouterLink} to="/compare" color="text.secondary" underline="hover" variant="body2">
                {t('compare')}
              </Link>
            </Stack>
          </Grid>

          <Grid item xs={6} md={3}>
            <Typography
              variant="subtitle2"
              component="h2"
              fontWeight={700}
              gutterBottom
              sx={{ color: (theme) => (theme.palette.mode === 'dark' ? 'primary.main' : 'primary.dark') }}
            >
              Продавцам
            </Typography>
            <Stack spacing={1} mt={1}>
              <Link component={RouterLink} to="/seller-dash" color="text.secondary" underline="hover" variant="body2">
                {t('sellerDash')}
              </Link>
              <Link component={RouterLink} to="/profile" color="text.secondary" underline="hover" variant="body2">
                {t('profile')}
              </Link>
            </Stack>
          </Grid>

          <Grid item xs={12} md={3}>
            <Typography
              variant="subtitle2"
              component="h2"
              fontWeight={700}
              gutterBottom
              sx={{ color: (theme) => (theme.palette.mode === 'dark' ? 'primary.main' : 'primary.dark') }}
            >
              Контакты
            </Typography>
            <Stack spacing={0.6} mt={1}>
              <Typography variant="body2" fontWeight={600}>
                +998 (71) 200-44-00
              </Typography>
              <Typography variant="body2" color="text.secondary">
                support@birklik.uz
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Ташкент, ул. Амира Темура, 107Б
              </Typography>
            </Stack>
          </Grid>
        </Grid>

        <Divider sx={{ my: 3.5 }} />
        <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" spacing={1}>
          <Typography variant="caption" color="text.secondary">
            © 2026 Birklik. Все права защищены.
          </Typography>
          <Typography variant="caption" color="text.secondary" fontWeight={600}>
            Uzcard · Humo · Visa · Наличные
          </Typography>
        </Stack>
      </Container>
    </Box>
  );
}
