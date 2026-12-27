import { Link as RouterLink } from 'react-router-dom';
import { Box, Button, Chip, Container, Divider, Grid, Link, Stack, Typography } from '@mui/material';
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import AndroidRoundedIcon from '@mui/icons-material/AndroidRounded';
import TelegramIcon from '@mui/icons-material/Telegram';
import ZilqaLogo from './Logo';
import { useStore } from '../../context/StoreContext';

export function Footer() {
  const { t, lang } = useStore();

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
              {lang === 'UZ'
                ? 'Ishonchli sotuvchilar, tezkor yetkazib berish va halol narxlarga ega O‘zbekiston marketpleysi.'
                : lang === 'EN'
                  ? 'Uzbekistan’s modern marketplace with verified sellers, fast delivery, and fair prices.'
                  : 'Удобный маркетплейс Узбекистана с проверенными продавцами, быстрой доставкой и честными ценами.'}
            </Typography>
            <Stack direction="row" spacing={1} flexWrap="wrap" gap={1} sx={{ mt: 2.25 }}>
              <Button
                component="a"
                href="/download/birklik.apk"
                download="birklik.apk"
                size="small"
                variant="contained"
                startIcon={<AndroidRoundedIcon sx={{ fontSize: 18 }} />}
                sx={{ borderRadius: '10px', px: 1.75, py: 0.75, textTransform: 'none', fontWeight: 700, fontSize: 12.5 }}
              >
                {lang === 'UZ' ? 'Android APK yuklash' : lang === 'EN' ? 'Download APK' : 'Скачать APK'}
              </Button>
              <Button
                component="a"
                href="https://t.me/BirklikUzBot"
                target="_blank"
                rel="noopener noreferrer"
                size="small"
                variant="outlined"
                startIcon={<TelegramIcon sx={{ fontSize: 17 }} />}
                sx={{ borderRadius: '10px', px: 1.5, py: 0.75, textTransform: 'none', fontWeight: 600, fontSize: 12.5 }}
              >
                @BirklikUzBot
              </Button>
            </Stack>
          </Grid>

          <Grid item xs={6} md={2}>
            <Typography
              variant="subtitle2"
              component="h2"
              fontWeight={700}
              gutterBottom
              sx={{ color: (theme) => (theme.palette.mode === 'dark' ? 'primary.main' : 'primary.dark') }}
            >
              {lang === 'UZ' ? 'Xaridorlarga' : lang === 'EN' ? 'For Buyers' : 'Покупателям'}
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
              {lang === 'UZ' ? 'Sotuvchilarga' : lang === 'EN' ? 'For Sellers' : 'Продавцам'}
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
              {lang === 'UZ' ? 'Aloqa' : lang === 'EN' ? 'Contacts' : 'Контакты'}
            </Typography>
            <Stack spacing={0.85} mt={1}>
              <Link
                href="tel:+998712004400"
                underline="hover"
                color="text.primary"
                variant="body2"
                fontWeight={600}
                sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}
              >
                <PhoneOutlinedIcon sx={{ fontSize: 16, color: 'primary.main' }} />
                +998 (71) 200-44-00
              </Link>
              <Link
                href="mailto:support@birklik.uz"
                underline="hover"
                color="text.secondary"
                variant="body2"
                sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}
              >
                <EmailOutlinedIcon sx={{ fontSize: 16, color: 'primary.main' }} />
                support@birklik.uz
              </Link>
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}
              >
                <LocationOnOutlinedIcon sx={{ fontSize: 16, color: 'primary.main' }} />
                {lang === 'UZ'
                  ? 'Toshkent, Amir Temur ko‘chasi, 107B'
                  : lang === 'EN'
                    ? 'Tashkent, Amir Temur str., 107B'
                    : 'Ташкент, ул. Амира Темура, 107Б'}
              </Typography>
            </Stack>
          </Grid>
        </Grid>

        <Divider sx={{ my: 3.5 }} />
        <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={1.5}>
          <Typography variant="caption" color="text.secondary">
            © 2026 Birklik. {lang === 'UZ' ? 'Barcha huquqlar himoyalangan.' : lang === 'EN' ? 'All rights reserved.' : 'Все права защищены.'}
          </Typography>
          <Stack direction="row" spacing={0.75} flexWrap="wrap" gap={0.75}>
            {['Uzcard', 'Humo', 'Visa', 'Наличные'].map((pm) => (
              <Chip
                key={pm}
                label={pm}
                size="small"
                sx={{
                  height: 26,
                  borderRadius: '8px',
                  fontSize: 11.5,
                  fontWeight: 600,
                  bgcolor: (theme) =>
                    theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.82)',
                  color: 'text.primary',
                }}
              />
            ))}
          </Stack>
        </Stack>
      </Container>
    </Box>
  );
}
