import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Button, Chip, Grid, IconButton, Paper, Stack, Typography } from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import { useStore } from '../context/StoreContext';

const AUTO_PLAY_MS = 5500;

export function HeroSlider() {
  const navigate = useNavigate();
  const theme = useTheme();
  const { t, lang } = useStore();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef(null);

  const primary = theme.palette.primary.main;
  const isDark = theme.palette.mode === 'dark';

  const slides = [
    {
      badge: lang === 'UZ' ? 'Hafta tanlovi · Birklik' : lang === 'EN' ? 'Weekly Picks · Birklik' : 'Подборка недели · Birklik',
      title: t('promoTitle'),
      sub: t('promoSub'),
      cta: t('promoBtn'),
      to: '/catalog',
      promoCode: 'BIRKLIK10',
      promoLabel: lang === 'UZ' ? '10% chegirma' : lang === 'EN' ? '10% off' : 'скидка 10%',
      imgs: [
        'https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=700&q=80',
        'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=700&q=80',
      ],
      bg: isDark
        ? `linear-gradient(120deg, ${alpha(primary, 0.28)} 0%, #16243B 55%, ${alpha(primary, 0.16)} 100%)`
        : `linear-gradient(120deg, ${alpha(primary, 0.14)} 0%, #F7FAFF 52%, ${alpha(primary, 0.18)} 100%)`,
    },
    {
      badge: lang === 'UZ' ? 'Texnika · Yangi avlod' : lang === 'EN' ? 'Next-Gen Tech' : 'Электроника · Новинки',
      title: lang === 'UZ' ? 'Flagman smartfon va gadjetlar' : lang === 'EN' ? 'Flagship phones & smart gear' : 'Флагманские смартфоны и гаджеты',
      sub: lang === 'UZ' ? 'Rasmiy kafolat, 0% muddatli to‘lov va 50 000 so‘m chegirma.' : lang === 'EN' ? 'Official warranty, 0% installments, and instant pickup.' : 'Официальная гарантия, рассрочка 0% и скидка 50 000 сум от 500 000 сум.',
      cta: lang === 'UZ' ? 'Elektronikani ko‘rish' : lang === 'EN' ? 'Shop electronics' : 'Открыть электронику',
      to: `/catalog?cat=${encodeURIComponent('Электроника')}`,
      promoCode: 'SALE50',
      promoLabel: lang === 'UZ' ? '50 000 so‘m' : lang === 'EN' ? '50,000 UZS off' : '−50 000 сум',
      imgs: [
        'https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1507582020474-9a35b7d455d9?auto=format&fit=crop&w=700&q=80',
        'https://images.unsplash.com/photo-1593359677879-a4bb92f829d1?auto=format&fit=crop&w=700&q=80',
      ],
      bg: isDark
        ? `linear-gradient(120deg, #162B3D 0%, ${alpha(primary, 0.26)} 55%, #122033 100%)`
        : `linear-gradient(120deg, #EFF6FF 0%, ${alpha(primary, 0.14)} 52%, #E6F4F1 100%)`,
    },
    {
      badge: lang === 'UZ' ? 'Uy va uslub · Aksiya' : lang === 'EN' ? 'Home & Style' : 'Дом и стиль · Акция',
      title: lang === 'UZ' ? 'Uyingiz va garderobingiz uchun' : lang === 'EN' ? 'Refresh your home & wardrobe' : 'Обновите стиль и уют дома',
      sub: lang === 'UZ' ? 'Yangi mijozlar uchun birinchi buyurtmaga 15% chegirma.' : lang === 'EN' ? 'New accounts get 15% off on their first order.' : 'Одежда, косметика и товары для дома. Новым аккаунтам — 15% на первый заказ.',
      cta: lang === 'UZ' ? 'Katalogga o‘tish' : lang === 'EN' ? 'Explore home' : 'Смотреть каталог',
      to: `/catalog?cat=${encodeURIComponent('Дом')}`,
      promoCode: 'WELCOME15',
      promoLabel: lang === 'UZ' ? '15% yangi mijozlarga' : lang === 'EN' ? '15% for new users' : '−15% новичкам',
      imgs: [
        'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=700&q=80',
        'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=700&q=80',
      ],
      bg: isDark
        ? `linear-gradient(120deg, #1E2538 0%, ${alpha('#F59E0B', 0.16)} 55%, ${alpha(primary, 0.22)} 100%)`
        : `linear-gradient(120deg, #FFF7ED 0%, #FFFFFF 52%, ${alpha(primary, 0.14)} 100%)`,
    },
  ];

  useEffect(() => {
    if (paused) return undefined;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length);
    }, AUTO_PLAY_MS);
    return () => clearInterval(timer);
  }, [paused, slides.length]);

  const current = slides[index];
  const goPrev = () => setIndex((prev) => (prev - 1 + slides.length) % slides.length);
  const goNext = () => setIndex((prev) => (prev + 1) % slides.length);

  return (
    <Paper
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={(e) => { touchStartX.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const delta = e.changedTouches[0].clientX - touchStartX.current;
        if (delta > 50) goPrev();
        else if (delta < -50) goNext();
        touchStartX.current = null;
      }}
      sx={{
        mb: 4,
        borderRadius: '18px',
        overflow: 'hidden',
        position: 'relative',
        background: current.bg,
        transition: 'background 0.45s ease',
      }}
    >
      <Grid container alignItems="stretch" key={index} sx={{ animation: 'zilqaFadeUp 0.45s cubic-bezier(.22,1,.36,1)' }}>
        <Grid
          item
          xs={12}
          md={6}
          sx={{
            p: { xs: 3.5, sm: 5, md: 6.5 },
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            minHeight: { xs: 270, md: 380 },
          }}
        >
          <Chip
            label={current.badge}
            size="small"
            sx={{
              alignSelf: 'flex-start',
              mb: 2.2,
              px: 0.75,
              borderRadius: '6px',
              bgcolor: alpha(primary, isDark ? 0.24 : 0.14),
              color: 'primary.main',
              fontWeight: 700,
            }}
          />
          <Typography
            variant="h3"
            sx={{
              fontSize: { xs: 27, sm: 36, md: 42 },
              lineHeight: 1.12,
              mb: 1.8,
              color: 'text.primary',
              maxWidth: 520,
            }}
          >
            {current.title}
          </Typography>
          <Typography
            variant="body1"
            color="text.secondary"
            sx={{ mb: 3.2, maxWidth: 460, lineHeight: 1.65, fontSize: { xs: 14, md: 16 } }}
          >
            {current.sub}
          </Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
            <Button
              variant="contained"
              size="large"
              endIcon={<ArrowForwardIcon />}
              onClick={() => navigate(current.to)}
              sx={{ px: 3.2, py: 1.25, borderRadius: '10px', fontSize: 15 }}
            >
              {current.cta}
            </Button>
            <Typography variant="body2" color="text.secondary">
              Промокод{' '}
              <Box component="span" sx={{ color: 'primary.main', fontWeight: 700 }}>
                {current.promoCode}
              </Box>{' '}
              — {current.promoLabel}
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
            minHeight: 380,
          }}
        >
          <Box
            component="img"
            src={current.imgs[0]}
            alt={current.title}
            sx={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              borderRadius: '12px',
              transition: 'transform 0.6s ease',
              '&:hover': { transform: 'scale(1.02)' },
            }}
          />
          <Stack spacing={1.5} sx={{ height: '100%' }}>
            <Box
              component="img"
              src={current.imgs[1]}
              alt={current.title}
              sx={{ width: '100%', height: 'calc(50% - 6px)', objectFit: 'cover', borderRadius: '12px' }}
            />
            <Box
              component="img"
              src={current.imgs[2]}
              alt={current.title}
              sx={{ width: '100%', height: 'calc(50% - 6px)', objectFit: 'cover', borderRadius: '12px' }}
            />
          </Stack>
        </Grid>
      </Grid>

      {/* Prev / Next Floating Controls */}
      <IconButton
        size="small"
        aria-label="Previous slide"
        onClick={goPrev}
        sx={{
          position: 'absolute',
          left: 12,
          top: '50%',
          transform: 'translateY(-50%)',
          bgcolor: isDark ? 'rgba(15,23,42,0.72)' : 'rgba(255,255,255,0.88)',
          backdropFilter: 'blur(8px)',
          color: 'text.primary',
          display: { xs: 'none', sm: 'inline-flex' },
          '&:hover': { bgcolor: 'background.paper', color: 'primary.main' },
        }}
      >
        <ChevronLeftRoundedIcon />
      </IconButton>

      <IconButton
        size="small"
        aria-label="Next slide"
        onClick={goNext}
        sx={{
          position: 'absolute',
          right: 12,
          top: '50%',
          transform: 'translateY(-50%)',
          bgcolor: isDark ? 'rgba(15,23,42,0.72)' : 'rgba(255,255,255,0.88)',
          backdropFilter: 'blur(8px)',
          color: 'text.primary',
          display: { xs: 'none', sm: 'inline-flex' },
          '&:hover': { bgcolor: 'background.paper', color: 'primary.main' },
        }}
      >
        <ChevronRightRoundedIcon />
      </IconButton>

      {/* Clickable Elongated Dot Indicators */}
      <Stack
        direction="row"
        spacing={0.8}
        sx={{
          position: 'absolute',
          bottom: 14,
          left: { xs: 28, md: 52 },
          zIndex: 2,
        }}
      >
        {slides.map((s, idx) => (
          <Box
            key={s.promoCode}
            role="button"
            aria-label={`Slide ${idx + 1}`}
            onClick={() => setIndex(idx)}
            sx={{
              height: 6,
              width: index === idx ? 28 : 8,
              borderRadius: 99,
              cursor: 'pointer',
              bgcolor: index === idx ? 'primary.main' : alpha(theme.palette.text.primary, 0.24),
              transition: 'width 0.28s ease, background-color 0.28s ease',
            }}
          />
        ))}
      </Stack>

      {/* Auto-play bottom progress bar */}
      <Box
        sx={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: 3,
          bgcolor: alpha(primary, 0.12),
        }}
      >
        <Box
          key={`${index}-${paused}`}
          sx={{
            height: '100%',
            bgcolor: 'primary.main',
            transformOrigin: 'left center',
            animation: paused ? 'none' : `zilqaProgress ${AUTO_PLAY_MS}ms linear forwards`,
          }}
        />
      </Box>
    </Paper>
  );
}
