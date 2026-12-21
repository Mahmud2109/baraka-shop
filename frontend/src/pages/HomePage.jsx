import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  Grid,
  Stack,
  Typography,
} from '@mui/material';
import BoltIcon from '@mui/icons-material/Bolt';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { useStore } from '../context/StoreContext';
import { CATEGORIES, fmtPrice } from '../i18n/translations';
import ProductCard from '../components/ProductCard';

export function HomePage() {
  const navigate = useNavigate();
  const { products, recentIds, t, getCatLabel } = useStore();
  const [countdown, setCountdown] = useState(5 * 3600 + 42 * 60 + 18);

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((s) => (s > 0 ? s - 1 : 5 * 3600));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTimer = (sec) => {
    const h = String(Math.floor(sec / 3600)).padStart(2, '0');
    const m = String(Math.floor((sec % 3600) / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${h}:${m}:${s}`;
  };

  const dealProduct = useMemo(
    () => products.find((p) => p.oldPrice && p.oldPrice > p.price) || products[0],
    [products]
  );

  const popularProducts = useMemo(() => products.slice(0, 12), [products]);
  const recentProducts = useMemo(
    () => recentIds.map((id) => products.find((p) => p.id === id)).filter(Boolean).slice(0, 4),
    [recentIds, products]
  );

  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      {/* Hero Banner & Deal of the Day */}
      <Grid container spacing={2.5} mb={4}>
        <Grid item xs={12} md={8}>
          <Box
            sx={{
              height: '100%',
              minHeight: { xs: 240, md: 320 },
              borderRadius: 4,
              p: { xs: 3, md: 5 },
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              color: '#fff',
              background: (theme) =>
                `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.dark} 100%)`,
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <Chip
              label="BarakaShop"
              size="small"
              sx={{
                alignSelf: 'flex-start',
                mb: 2,
                bgcolor: 'rgba(255,255,255,0.2)',
                color: '#fff',
                fontWeight: 700,
              }}
            />
            <Typography variant="h3" fontWeight={800} sx={{ fontSize: { xs: 26, md: 38 }, mb: 1.5, maxWidth: 520 }}>
              {t('promoTitle')}
            </Typography>
            <Typography variant="body1" sx={{ opacity: 0.9, mb: 3, maxWidth: 460 }}>
              {t('promoSub')}
            </Typography>
            <Stack direction="row" spacing={1.5}>
              <Button
                variant="contained"
                size="large"
                endIcon={<ArrowForwardIcon />}
                onClick={() => navigate('/catalog')}
                sx={{
                  bgcolor: '#fff',
                  color: 'primary.main',
                  '&:hover': { bgcolor: 'rgba(255,255,255,0.92)' },
                }}
              >
                {t('promoBtn')}
              </Button>
            </Stack>
          </Box>
        </Grid>

        {/* Deal of the Day */}
        <Grid item xs={12} md={4}>
          {dealProduct && (
            <Card
              elevation={0}
              onClick={() => navigate(`/product/${dealProduct.id}`)}
              sx={{
                height: '100%',
                borderRadius: 4,
                cursor: 'pointer',
                bgcolor: 'background.paper',
                border: '1px solid',
                borderColor: 'divider',
                transition: 'transform 0.2s',
                '&:hover': { transform: 'translateY(-3px)' },
              }}
            >
              <CardContent sx={{ p: 2.5, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1.5}>
                  <Chip icon={<BoltIcon />} label={t('dealTitle')} color="warning" size="small" sx={{ fontWeight: 700 }} />
                  <Chip label={formatTimer(countdown)} size="small" variant="outlined" sx={{ fontWeight: 700, fontFamily: 'monospace' }} />
                </Stack>

                <Stack direction="row" spacing={2} alignItems="center">
                  <Box
                    component="img"
                    src={dealProduct.img}
                    alt={dealProduct.title}
                    sx={{ width: 110, height: 110, borderRadius: 3, objectFit: 'cover', bgcolor: 'action.hover' }}
                  />
                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="subtitle1" fontWeight={700} noWrap>
                      {dealProduct.title}
                    </Typography>
                    <Typography variant="h6" fontWeight={800} color="primary.main" mt={0.5}>
                      {fmtPrice(dealProduct.price)}
                    </Typography>
                    {dealProduct.oldPrice && (
                      <Typography variant="caption" color="text.secondary" sx={{ textDecoration: 'line-through' }}>
                        {fmtPrice(dealProduct.oldPrice)}
                      </Typography>
                    )}
                  </Box>
                </Stack>

                <Button fullWidth variant="outlined" sx={{ mt: 2 }}>
                  Открыть товар
                </Button>
              </CardContent>
            </Card>
          )}
        </Grid>
      </Grid>

      {/* Quick Categories */}
      <Stack direction="row" spacing={1.2} sx={{ overflowX: 'auto', pb: 1.5, mb: 3 }}>
        {CATEGORIES.map((c) => (
          <Chip
            key={c.name}
            label={getCatLabel(c.name)}
            onClick={() => navigate(`/catalog?cat=${encodeURIComponent(c.name)}`)}
            clickable
            sx={{ px: 1, py: 2.2, fontSize: 13, fontWeight: 600, bgcolor: 'background.paper' }}
          />
        ))}
      </Stack>

      {/* Popular Products */}
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h5" fontWeight={800}>
          {t('popularTitle')}
        </Typography>
        <Button endIcon={<ArrowForwardIcon />} onClick={() => navigate('/catalog')}>
          {t('allProducts')}
        </Button>
      </Stack>

      <Grid container spacing={2} mb={5}>
        {popularProducts.map((p) => (
          <Grid item xs={6} sm={4} md={3} lg={2.4} key={p.id}>
            <ProductCard product={p} />
          </Grid>
        ))}
      </Grid>

      {/* Recently Viewed */}
      {recentProducts.length > 0 && (
        <Box mt={4}>
          <Typography variant="h6" fontWeight={700} mb={2}>
            {t('recentTitle')}
          </Typography>
          <Grid container spacing={2}>
            {recentProducts.map((p) => (
              <Grid item xs={6} sm={4} md={3} key={p.id}>
                <ProductCard product={p} />
              </Grid>
            ))}
          </Grid>
        </Box>
      )}
    </Container>
  );
}
