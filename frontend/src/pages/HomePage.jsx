import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Button,
  Chip,
  Container,
  Grid,
  Paper,
  Skeleton,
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
      {/* Full-Width Editorial Hero Banner */}
      <Paper
        sx={{
          mb: 4,
          borderRadius: '16px',
          overflow: 'hidden',
          background: (theme) =>
            theme.palette.mode === 'dark'
              ? 'linear-gradient(120deg, #1E3A5F 0%, #162844 55%, #1A3352 100%)'
              : 'linear-gradient(120deg, #E8F1FE 0%, #F2F7FF 52%, #E3EDFC 100%)',
        }}
      >
        <Grid container alignItems="stretch">
          <Grid
            item
            xs={12}
            md={6}
            sx={{
              p: { xs: 3.5, sm: 5, md: 6.5 },
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              minHeight: { xs: 260, md: 370 },
            }}
          >
            <Chip
              label="Подборка недели · Zilqa"
              size="small"
              sx={{
                alignSelf: 'flex-start',
                mb: 2.2,
                px: 0.6,
                borderRadius: '6px',
                bgcolor: (theme) => (theme.palette.mode === 'dark' ? 'rgba(96,165,250,0.22)' : '#D6E6FE'),
                color: 'primary.main',
                fontWeight: 600,
              }}
            />
            <Typography
              variant="h3"
              sx={{
                fontSize: { xs: 28, sm: 36, md: 44 },
                lineHeight: 1.12,
                mb: 1.8,
                color: 'text.primary',
                maxWidth: 520,
              }}
            >
              {t('promoTitle')}
            </Typography>
            <Typography
              variant="body1"
              color="text.secondary"
              sx={{ mb: 3.5, maxWidth: 460, lineHeight: 1.65, fontSize: { xs: 14, md: 16 } }}
            >
              {t('promoSub')}
            </Typography>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
              <Button
                variant="contained"
                size="large"
                endIcon={<ArrowForwardIcon />}
                onClick={() => navigate('/catalog')}
                sx={{ px: 3.2, py: 1.25, borderRadius: '10px', fontSize: 15 }}
              >
                {t('promoBtn')}
              </Button>
              <Typography variant="body2" color="text.secondary">
                Промокод{' '}
                <Box component="span" sx={{ color: 'primary.main', fontWeight: 700 }}>
                  ZILQA10
                </Box>{' '}
                — скидка 10%
              </Typography>
            </Stack>
          </Grid>

          <Grid
            item
            xs={12}
            md={6}
            sx={{
              display: { xs: 'none', md: 'grid' },
              gridTemplateColumns: '1fr 1fr',
              gap: 1.5,
              p: 2,
              minHeight: 370,
            }}
          >
            <Box
              component="img"
              src="https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?auto=format&fit=crop&w=800&q=80"
              alt="Наушники Sony"
              sx={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '12px' }}
            />
            <Stack spacing={1.5} sx={{ height: '100%' }}>
              <Box
                component="img"
                src="https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=700&q=80"
                alt="Ноутбук MacBook"
                sx={{ width: '100%', height: 'calc(50% - 6px)', objectFit: 'cover', borderRadius: '12px' }}
              />
              <Box
                component="img"
                src="https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=700&q=80"
                alt="Смартфон"
                sx={{ width: '100%', height: 'calc(50% - 6px)', objectFit: 'cover', borderRadius: '12px' }}
              />
            </Stack>
          </Grid>
        </Grid>
      </Paper>

      {/* Value Strip */}
      <Grid container spacing={2} mb={4.5}>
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
                borderRadius: '12px',
                display: 'flex',
                alignItems: 'center',
                gap: 1.5,
              }}
            >
              <Box
                sx={{
                  width: 42,
                  height: 42,
                  borderRadius: '10px',
                  bgcolor: 'primary.light',
                  color: 'primary.main',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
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
        {CATEGORIES.map((c) => (
          <Grid item xs={6} sm={4} md={2.4} key={c.name}>
            <Paper
              onClick={() => navigate(`/catalog?cat=${encodeURIComponent(c.name)}`)}
              sx={{
                borderRadius: '12px',
                overflow: 'hidden',
                cursor: 'pointer',
                transition: 'transform 0.22s ease, box-shadow 0.22s ease',
                '&:hover': {
                  transform: 'translateY(-3px)',
                  boxShadow: (theme) =>
                    theme.palette.mode === 'dark'
                      ? '0 12px 26px rgba(0,0,0,0.4)'
                      : '0 10px 24px rgba(30,41,59,0.09)',
                },
              }}
            >
              <Box sx={{ height: 122, overflow: 'hidden', bgcolor: 'action.hover' }}>
                <Box
                  component="img"
                  src={c.img}
                  alt={getCatLabel(c.name)}
                  sx={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.4s ease', '.MuiPaper-root:hover &': { transform: 'scale(1.06)' } }}
                />
              </Box>
              <Box sx={{ p: 1.4, textAlign: 'center' }}>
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
                <Skeleton variant="rounded" height={340} sx={{ borderRadius: '14px' }} />
              </Grid>
            ))
          : popularProducts.map((p) => (
              <Grid item xs={6} sm={4} md={3} lg={2.4} key={p.id}>
                <ProductCard product={p} />
              </Grid>
            ))}
      </Grid>

      {/* Recently Viewed */}
      {recentProducts.length > 0 && (
        <Box mt={4}>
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
