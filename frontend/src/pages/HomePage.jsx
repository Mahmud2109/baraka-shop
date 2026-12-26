import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Button,
  Container,
  Grid,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import CreditScoreOutlinedIcon from '@mui/icons-material/CreditScoreOutlined';
import AutorenewOutlinedIcon from '@mui/icons-material/AutorenewOutlined';
import { useStore } from '../context/StoreContext';
import { CATEGORIES } from '../i18n/translations';
import ProductCard from '../components/ProductCard';
import { HeroSlider } from '../components/HeroSlider';
import { ProductCardSkeleton } from '../components/ProductCardSkeleton';

export function HomePage() {
  const navigate = useNavigate();
  const { products, loading, recentIds, t, getCatLabel } = useStore();

  const popularProducts = useMemo(() => products.slice(0, 15), [products]);
  const recentProducts = useMemo(
    () => recentIds.map((id) => products.find((p) => p.id === id)).filter(Boolean).slice(0, 5),
    [recentIds, products]
  );

  return (
    <Container maxWidth="xl" sx={{ py: { xs: 2.5, md: 3.5 } }}>
      {/* Interactive Full-Width Hero Slider */}
      <HeroSlider />

      {/* Value Strip */}
      <Grid container spacing={2} mb={4.5} sx={{ animation: 'zilqaFadeUp 0.55s cubic-bezier(.22,1,.36,1)' }}>
        {[
          { icon: <LocalShippingOutlinedIcon />, title: 'Бесплатно в ПВЗ', sub: 'Доставка за 1 день' },
          { icon: <VerifiedUserOutlinedIcon />, title: '100% оригинал', sub: 'Проверенные продавцы' },
          { icon: <CreditScoreOutlinedIcon />, title: 'Рассрочка 0%', sub: '3 · 6 · 12 · 24 мес' },
          { icon: <AutorenewOutlinedIcon />, title: 'Возврат 10 дней', sub: 'Без лишних вопросов' },
        ].map((item) => (
          <Grid item xs={6} md={3} key={item.title}>
            <Paper
              sx={{
                p: 2,
                borderRadius: '14px',
                display: 'flex',
                alignItems: 'center',
                gap: 1.5,
                transition: 'transform 0.22s ease, box-shadow 0.22s ease',
                '&:hover': {
                  transform: 'translateY(-2px)',
                  boxShadow: (theme) =>
                    theme.palette.mode === 'dark'
                      ? '0 10px 24px rgba(0,0,0,0.35)'
                      : '0 8px 22px rgba(30,41,59,0.08)',
                },
              }}
            >
              <Box
                sx={{
                  width: 44,
                  height: 44,
                  borderRadius: '12px',
                  bgcolor: 'primary.light',
                  color: 'primary.main',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  transition: 'background-color 0.25s ease, color 0.25s ease',
                }}
              >
                {item.icon}
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="subtitle2" fontWeight={600} noWrap>{item.title}</Typography>
                <Typography variant="caption" color="text.secondary" noWrap display="block">{item.sub}</Typography>
              </Box>
            </Paper>
          </Grid>
        ))}
      </Grid>

      {/* Visual Categories */}
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h5" fontWeight={700}>
          {t('catsTitle')}
        </Typography>
        <Button endIcon={<ArrowForwardIcon />} onClick={() => navigate('/catalog')}>
          {t('allProducts')}
        </Button>
      </Stack>

      <Grid container spacing={2} mb={5}>
        {CATEGORIES.map((c, idx) => (
          <Grid
            item
            xs={6}
            sm={4}
            md={2.4}
            key={c.name}
            sx={{ animation: `zilqaFadeUp ${0.4 + idx * 0.06}s cubic-bezier(.22,1,.36,1)` }}
          >
            <Paper
              onClick={() => navigate(`/catalog?cat=${encodeURIComponent(c.name)}`)}
              sx={{
                borderRadius: '14px',
                overflow: 'hidden',
                cursor: 'pointer',
                transition: 'transform 0.24s cubic-bezier(.22,1,.36,1), box-shadow 0.24s ease',
                '&:hover': {
                  transform: 'translateY(-4px)',
                  boxShadow: (theme) =>
                    theme.palette.mode === 'dark'
                      ? '0 14px 28px rgba(0,0,0,0.42)'
                      : '0 12px 26px rgba(30,41,59,0.09)',
                },
              }}
            >
              <Box sx={{ height: 126, overflow: 'hidden', bgcolor: 'action.hover' }}>
                <Box
                  component="img"
                  src={c.img}
                  alt={getCatLabel(c.name)}
                  sx={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.45s cubic-bezier(.22,1,.36,1)', '.MuiPaper-root:hover &': { transform: 'scale(1.07)' } }}
                />
              </Box>
              <Box sx={{ p: 1.5, textAlign: 'center' }}>
                <Typography variant="subtitle2" fontWeight={600} noWrap>
                  {getCatLabel(c.name)}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {c.subcats.length} разделов
                </Typography>
              </Box>
            </Paper>
          </Grid>
        ))}
      </Grid>

      {/* Popular Products */}
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2.2}>
        <Typography variant="h5" fontWeight={700}>
          {t('popularTitle')}
        </Typography>
        <Button endIcon={<ArrowForwardIcon />} onClick={() => navigate('/catalog')}>
          {t('allProducts')}
        </Button>
      </Stack>

      <Grid container spacing={2.2} mb={5}>
        {loading && products.length === 0
          ? Array.from({ length: 10 }).map((_, i) => (
              <Grid item xs={6} sm={4} md={3} lg={2.4} key={i}>
                <ProductCardSkeleton />
              </Grid>
            ))
          : popularProducts.map((p, idx) => (
              <Grid
                item
                xs={6}
                sm={4}
                md={3}
                lg={2.4}
                key={p.id}
                sx={{ animation: `zilqaFadeUp ${Math.min(0.85, 0.35 + idx * 0.04)}s cubic-bezier(.22,1,.36,1)` }}
              >
                <ProductCard product={p} />
              </Grid>
            ))}
      </Grid>

      {/* Recently Viewed */}
      {recentProducts.length > 0 && (
        <Box mt={4} sx={{ animation: 'zilqaFadeUp 0.5s cubic-bezier(.22,1,.36,1)' }}>
          <Typography variant="h6" fontWeight={600} mb={2}>
            {t('recentTitle')}
          </Typography>
          <Grid container spacing={2.2}>
            {recentProducts.map((p) => (
              <Grid item xs={6} sm={4} md={3} lg={2.4} key={p.id}>
                <ProductCard product={p} />
              </Grid>
            ))}
          </Grid>
        </Box>
      )}
    </Container>
  );
}
