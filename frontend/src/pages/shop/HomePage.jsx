import { Suspense, lazy, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Button,
  Chip,
  Container,
  Grid,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import CreditScoreOutlinedIcon from '@mui/icons-material/CreditScoreOutlined';
import AutorenewOutlinedIcon from '@mui/icons-material/AutorenewOutlined';
import LocalOfferOutlinedIcon from '@mui/icons-material/LocalOfferOutlined';
import { useStore } from '../../context/StoreContext';
import { CATEGORIES } from '../../i18n/translations';
import ProductCard from '../../components/catalog/ProductCard';
import { HeroSlider } from '../../components/catalog/HeroSlider';
import { ProductCardSkeleton } from '../../components/catalog/ProductCardSkeleton';
import { ScrollReveal } from '../../components/feedback/ScrollReveal';

const GiftFinderModal = lazy(() => import('../../components/modals/GiftFinderModal'));

export function HomePage() {
  const navigate = useNavigate();
  const theme = useTheme();
  const { products, loading, recentIds, t, getCatLabel, showToast, lang } = useStore();
  const [feedFilter, setFeedFilter] = useState('all');
  const [showAllPopular, setShowAllPopular] = useState(false);
  const [giftOpen, setGiftOpen] = useState(false);

  const isDark = theme.palette.mode === 'dark';
  const primary = theme.palette.primary.main;

  const allFilteredPopular = useMemo(() => {
    if (feedFilter === 'sale') {
      return products.filter((p) => p.oldPrice && p.oldPrice > p.price);
    }
    if (feedFilter === 'hit') {
      return products.filter((p) => p.badge === 'Хит');
    }
    if (feedFilter === 'new') {
      return products.filter((p) => p.badge === 'Новинка');
    }
    return products;
  }, [products, feedFilter]);

  const filteredPopular = useMemo(
    () => (showAllPopular ? allFilteredPopular.slice(0, 20) : allFilteredPopular.slice(0, 10)),
    [allFilteredPopular, showAllPopular]
  );

  const recentProducts = useMemo(
    () => recentIds.map((id) => products.find((p) => p.id === id)).filter(Boolean).slice(0, 5),
    [recentIds, products]
  );

  const handleCopyPromo = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      showToast(
        lang === 'UZ'
          ? `Promokod ${code} nusxalandi`
          : lang === 'EN'
            ? `Promo code ${code} copied`
            : `Промокод ${code} скопирован`
      );
    } catch {
      showToast(code, 'info');
    }
  };

  return (
    <Container maxWidth="xl" sx={{ py: { xs: 2.5, md: 3.5 } }}>
      {/* Interactive Full-Width Hero Slider */}
      <HeroSlider />

      {/* Value Strip — staggered scroll reveal */}
      <Grid container spacing={2} mb={4.5}>
        {[
          {
            icon: <LocalShippingOutlinedIcon />,
            title: lang === 'UZ' ? 'PVZga bepul' : lang === 'EN' ? 'Free pickup' : 'Бесплатно в ПВЗ',
            sub: lang === 'UZ' ? '1 kunda yetkazish' : lang === 'EN' ? 'Next-day delivery' : 'Доставка за 1 день',
          },
          {
            icon: <VerifiedUserOutlinedIcon />,
            title: lang === 'UZ' ? '100% original' : lang === 'EN' ? '100% authentic' : '100% оригинал',
            sub: lang === 'UZ' ? 'Ishonchli sotuvchilar' : lang === 'EN' ? 'Verified sellers' : 'Проверенные продавцы',
          },
          {
            icon: <CreditScoreOutlinedIcon />,
            title: lang === 'UZ' ? '0% muddatli to‘lov' : lang === 'EN' ? '0% installments' : 'Рассрочка 0%',
            sub: lang === 'UZ' ? '3 · 6 · 12 · 24 oy' : lang === 'EN' ? '3 · 6 · 12 · 24 mo' : '3 · 6 · 12 · 24 мес',
          },
          {
            icon: <AutorenewOutlinedIcon />,
            title: lang === 'UZ' ? '10 kun qaytarish' : lang === 'EN' ? '10-day returns' : 'Возврат 10 дней',
            sub: lang === 'UZ' ? 'Ortiqcha savollarsiz' : lang === 'EN' ? 'Hassle-free returns' : 'Без лишних вопросов',
          },
        ].map((item, idx) => (
          <Grid item xs={6} md={3} key={item.title}>
            <ScrollReveal delay={idx * 70} y={18}>
              <Paper
                sx={{
                  p: 2,
                  height: '100%',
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
                  }}
                >
                  {item.icon}
                </Box>
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="subtitle2" component="p" fontWeight={600} noWrap>{item.title}</Typography>
                  <Typography variant="caption" color="text.secondary" noWrap display="block">{item.sub}</Typography>
                </Box>
              </Paper>
            </ScrollReveal>
          </Grid>
        ))}
      </Grid>

      {/* Visual Categories */}
      <ScrollReveal y={16} sx={{ height: 'auto' }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
          <Typography variant="h5" component="h2" fontWeight={700}>
            {t('catsTitle')}
          </Typography>
          <Button endIcon={<ArrowForwardIcon />} onClick={() => navigate('/catalog')}>
            {t('allProducts')}
          </Button>
        </Stack>
      </ScrollReveal>

      <Grid container spacing={2} mb={5}>
        {CATEGORIES.map((c, idx) => (
          <Grid item xs={6} sm={4} md={2.4} key={c.name}>
            <ScrollReveal delay={idx * 65} y={24}>
              <Paper
                onClick={() => navigate(`/catalog?cat=${encodeURIComponent(c.name)}`)}
                sx={{
                  position: 'relative',
                  borderRadius: '16px',
                  overflow: 'hidden',
                  cursor: 'pointer',
                  height: 162,
                  bgcolor: 'action.hover',
                  transition: 'transform 0.26s cubic-bezier(.22,1,.36,1), box-shadow 0.26s ease',
                  '&:hover': {
                    transform: 'translateY(-4px)',
                    boxShadow: isDark
                      ? '0 14px 30px rgba(0,0,0,0.46)'
                      : `0 14px 28px ${alpha(primary, 0.14)}`,
                  },
                  '&:hover .cat-card-img': { transform: 'scale(1.07)' },
                  '&:hover .cat-card-arrow': { transform: 'translateX(3px)', opacity: 1 },
                }}
              >
                <img
                  className="cat-card-img"
                  src={c.img}
                  alt={getCatLabel(c.name)}
                  width={280}
                  height={162}
                  loading="eager"
                  decoding="async"
                  fetchPriority={idx <= 1 ? 'high' : 'auto'}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    display: 'block',
                    transition: 'transform 0.5s cubic-bezier(.22,1,.36,1)',
                  }}
                />
                <Box
                  sx={{
                    position: 'absolute',
                    inset: 0,
                    background: 'linear-gradient(180deg, rgba(15,23,42,0.02) 32%, rgba(15,23,42,0.72) 100%)',
                    display: 'flex',
                    alignItems: 'flex-end',
                    justifyContent: 'space-between',
                    p: 1.75,
                  }}
                >
                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="subtitle1" component="h3" fontWeight={700} noWrap sx={{ color: '#FFFFFF', lineHeight: 1.2 }}>
                      {getCatLabel(c.name)}
                    </Typography>
                    <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.82)', fontWeight: 500 }}>
                      {c.subcats.length} разделов
                    </Typography>
                  </Box>
                  <Box
                    className="cat-card-arrow"
                    sx={{
                      width: 28,
                      height: 28,
                      borderRadius: '50%',
                      bgcolor: 'rgba(255,255,255,0.2)',
                      backdropFilter: 'blur(6px)',
                      color: '#FFFFFF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      opacity: 0.85,
                      flexShrink: 0,
                      transition: 'transform 0.22s ease, opacity 0.22s ease',
                    }}
                  >
                    <ArrowForwardIcon sx={{ fontSize: 15 }} />
                  </Box>
                </Box>
              </Paper>
            </ScrollReveal>
          </Grid>
        ))}
      </Grid>

      {/* Popular Products */}
      <ScrollReveal y={16} sx={{ height: 'auto' }}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          justifyContent="space-between"
          alignItems={{ xs: 'flex-start', sm: 'center' }}
          spacing={1.5}
          mb={2.5}
        >
          <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" gap={1}>
            <Typography variant="h5" component="h2" fontWeight={700}>
              {t('popularTitle')}
            </Typography>
            <Stack direction="row" spacing={0.75} flexWrap="wrap" gap={0.5}>
              {[
                { id: 'all', label: lang === 'UZ' ? 'Barchasi' : lang === 'EN' ? 'All' : 'Все' },
                { id: 'sale', label: lang === 'UZ' ? 'Chegirmalar' : lang === 'EN' ? 'Deals' : 'Скидки' },
                { id: 'hit', label: lang === 'UZ' ? 'Xitlar' : lang === 'EN' ? 'Hits' : 'Хиты' },
                { id: 'new', label: lang === 'UZ' ? 'Yangilar' : lang === 'EN' ? 'New' : 'Новинки' },
              ].map((f) => (
                <Chip
                  key={f.id}
                  label={f.label}
                  size="small"
                  clickable
                  onClick={() => setFeedFilter(f.id)}
                  sx={{
                    height: 30,
                    px: 0.6,
                    borderRadius: '8px',
                    fontWeight: 600,
                    fontSize: 12.5,
                    bgcolor: feedFilter === f.id ? 'primary.main' : 'background.paper',
                    color: feedFilter === f.id ? 'primary.contrastText' : 'text.secondary',
                    boxShadow: feedFilter === f.id
                      ? `0 4px 12px ${alpha(primary, 0.25)}`
                      : isDark
                        ? '0 2px 8px rgba(0,0,0,0.22)'
                        : '0 2px 8px rgba(30,41,59,0.04)',
                    '&:hover': {
                      bgcolor: feedFilter === f.id ? 'primary.dark' : 'action.hover',
                    },
                  }}
                />
              ))}
            </Stack>
          </Stack>
          <Button endIcon={<ArrowForwardIcon />} onClick={() => navigate('/catalog')}>
            {t('allProducts')}
          </Button>
        </Stack>
      </ScrollReveal>

      <Grid container spacing={2.2} mb={showAllPopular || allFilteredPopular.length <= 10 ? 5 : 2.5}>
        {loading && products.length === 0
          ? Array.from({ length: 10 }).map((_, i) => (
              <Grid item xs={6} sm={4} md={3} lg={2.4} key={i}>
                <ProductCardSkeleton />
              </Grid>
            ))
          : filteredPopular.map((p, idx) => (
              <Grid item xs={6} sm={4} md={3} lg={2.4} key={p.id}>
                <ScrollReveal delay={(idx % 5) * 60} y={24}>
                  <ProductCard product={p} />
                </ScrollReveal>
              </Grid>
            ))}
      </Grid>

      {!showAllPopular && allFilteredPopular.length > 10 && (
        <Box textAlign="center" mb={5}>
          <Button
            variant="outlined"
            size="large"
            onClick={() => setShowAllPopular(true)}
            sx={{ px: 4, borderRadius: '10px', bgcolor: 'background.paper' }}
          >
            {lang === 'UZ' ? 'Yana ko‘rsatish' : lang === 'EN' ? 'Show more' : 'Показать ещё'} ({allFilteredPopular.length - 10})
          </Button>
        </Box>
      )}

      {/* Soft Accent Promo Band */}
      <ScrollReveal y={20} sx={{ height: 'auto' }}>
        <Paper
          sx={{
            p: { xs: 2.75, md: 3.75 },
            mb: 5,
            borderRadius: '18px',
            position: 'relative',
            overflow: 'hidden',
            background: isDark
              ? `linear-gradient(120deg, ${alpha(primary, 0.26)} 0%, #182235 58%, ${alpha('#F59E0B', 0.14)} 100%)`
              : `linear-gradient(120deg, ${alpha(primary, 0.12)} 0%, #FFFFFF 58%, ${alpha('#F59E0B', 0.1)} 100%)`,
          }}
        >
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            alignItems={{ xs: 'flex-start', md: 'center' }}
            justifyContent="space-between"
            spacing={2.5}
          >
            <Stack direction="row" spacing={2} alignItems="center">
              <Box
                sx={{
                  width: 52,
                  height: 52,
                  borderRadius: '14px',
                  bgcolor: 'primary.main',
                  color: 'primary.contrastText',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  boxShadow: `0 8px 20px ${alpha(primary, 0.3)}`,
                }}
              >
                <LocalOfferOutlinedIcon />
              </Box>
              <Box>
                <Typography variant="h6" component="h2" fontWeight={700} sx={{ lineHeight: 1.25, mb: 0.4 }}>
                  {lang === 'UZ'
                    ? 'Birinchi xaridga -10% chegirma'
                    : lang === 'EN'
                      ? 'Save 10% on your basket today'
                      : 'Скидка 10% на всю корзину'}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {lang === 'UZ'
                    ? 'Buyurtma berishda promokodni kiriting va darhol chegirma oling.'
                    : lang === 'EN'
                      ? 'Apply the promo code at checkout for an instant discount.'
                      : 'Используйте промокод в корзине — скидка применится моментально.'}
                </Typography>
              </Box>
            </Stack>

            <Stack direction="row" spacing={1.25} alignItems="center" flexWrap="wrap" gap={1}>
              <Button
                variant="outlined"
                startIcon={<ContentCopyRoundedIcon fontSize="small" />}
                onClick={() => handleCopyPromo('BIRKLIK10')}
                sx={{
                  px: 2.2,
                  py: 1,
                  borderRadius: '10px',
                  bgcolor: isDark ? 'rgba(255,255,255,0.06)' : '#FFFFFF',
                  borderColor: alpha(primary, 0.35),
                  fontWeight: 700,
                  letterSpacing: '0.03em',
                }}
              >
                BIRKLIK10
              </Button>
              <Button
                variant="contained"
                startIcon={<AutoAwesomeRoundedIcon fontSize="small" />}
                onClick={() => setGiftOpen(true)}
                sx={{ px: 2.3, py: 1, borderRadius: '10px' }}
              >
                {lang === 'UZ' ? 'Sovg‘a tanlash' : lang === 'EN' ? 'Gift finder' : 'Подобрать подарок'}
              </Button>
              <Button
                variant="outlined"
                endIcon={<ArrowForwardIcon />}
                onClick={() => navigate('/catalog')}
                sx={{ px: 2.3, py: 1, borderRadius: '10px' }}
              >
                {t('catalog')}
              </Button>
            </Stack>
          </Stack>
        </Paper>
      </ScrollReveal>

      {giftOpen && (
        <Suspense fallback={null}>
          <GiftFinderModal open={giftOpen} onClose={() => setGiftOpen(false)} />
        </Suspense>
      )}

      {/* Recently Viewed */}
      {recentProducts.length > 0 && (
        <Box mt={4}>
          <ScrollReveal y={16} sx={{ height: 'auto' }}>
            <Typography variant="h6" component="h2" fontWeight={600} mb={2}>
              {t('recentTitle')}
            </Typography>
          </ScrollReveal>
          <Grid container spacing={2.2}>
            {recentProducts.map((p, idx) => (
              <Grid item xs={6} sm={4} md={3} lg={2.4} key={p.id}>
                <ScrollReveal delay={idx * 65} y={22}>
                  <ProductCard product={p} />
                </ScrollReveal>
              </Grid>
            ))}
          </Grid>
        </Box>
      )}
    </Container>
  );
}
