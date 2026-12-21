import { Link as RouterLink } from 'react-router-dom';
import { Box, Container, Divider, Grid, Link, Stack, Typography } from '@mui/material';
import BarakaLogo from './Logo';
import { useStore } from '../context/StoreContext';

export function Footer() {
  const { t } = useStore();

  return (
    <Box
      component="footer"
      sx={{
        mt: 8,
        pt: 5,
        pb: { xs: 10, md: 5 },
        borderTop: '1px solid',
        borderColor: 'divider',
        bgcolor: 'background.paper',
      }}
    >
      <Container maxWidth="xl">
        <Grid container spacing={4}>
          <Grid item xs={12} md={4}>
            <BarakaLogo size={36} />
            <Typography variant="body2" color="text.secondary" mt={1.5} maxWidth={320}>
              Современный маркетплейс Узбекистана с быстрой доставкой в пункты выдачи.
            </Typography>
          </Grid>

          <Grid item xs={6} md={2}>
            <Typography variant="subtitle2" fontWeight={700} gutterBottom>
              Покупателям
            </Typography>
            <Stack spacing={0.8}>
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
                Сравнение
              </Link>
            </Stack>
          </Grid>

          <Grid item xs={6} md={3}>
            <Typography variant="subtitle2" fontWeight={700} gutterBottom>
              Продавцам
            </Typography>
            <Stack spacing={0.8}>
              <Link component={RouterLink} to="/seller-dash" color="text.secondary" underline="hover" variant="body2">
                Кабинет продавца
              </Link>
              <Link component={RouterLink} to="/profile" color="text.secondary" underline="hover" variant="body2">
                {t('profile')}
              </Link>
            </Stack>
          </Grid>

          <Grid item xs={12} md={3}>
            <Typography variant="subtitle2" fontWeight={700} gutterBottom>
              Контакты
            </Typography>
            <Typography variant="body2" color="text.secondary">
              +998 (71) 200-00-00
            </Typography>
            <Typography variant="body2" color="text.secondary">
              support@barakashop.uz
            </Typography>
            <Typography variant="body2" color="text.secondary" mt={0.5}>
              Ташкент, ул. Амира Темура, 107Б
            </Typography>
          </Grid>
        </Grid>

        <Divider sx={{ my: 3 }} />
        <Typography variant="caption" color="text.secondary">
          © 2026 BarakaShop. Все права защищены.
        </Typography>
      </Container>
    </Box>
  );
}
