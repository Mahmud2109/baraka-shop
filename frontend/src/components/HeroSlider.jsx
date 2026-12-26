import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Button, Chip, Grid, IconButton, Paper, Stack, Typography } from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded';
import { useStore } from '../context/StoreContext';

const AUTO_PLAY_MS = 5500;

export function HeroSlider() {
  const navigate = useNavigate();
  const theme = useTheme();
  const { t, lang, showToast } = useStore();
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
      promoLabel: lang === 'UZ' ? '-10%' : '-10%',
      imgs: [
        'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=560&q=78',
        'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=420&q=75',
        'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=420&q=75',
      ],
      bg: isDark
        ? `linear-gradient(125deg, ${alpha(primary, 0.28)} 0%, #152236 55%, ${alpha(primary, 0.14)} 100%)`
        : `linear-gradient(125deg, ${alpha(primary, 0.13)} 0%, #FFFFFF 55%, ${alpha(primary, 0.11)} 100%)`,
    },
    {
      badge: lang === 'UZ' ? 'Texnika · Yangi avlod' : lang === 'EN' ? 'Next-Gen Tech' : 'Электроника · Новинки',
      title: lang === 'UZ' ? 'Flagman smartfon va gadjetlar' : lang === 'EN' ? 'Flagship phones & smart gear' : 'Флагманы и умные гаджеты',
      sub: lang === 'UZ' ? 'Rasmiy kafolat, 0% muddatli to‘lov va 50 000 so‘m chegirma.' : lang === 'EN' ? 'Official warranty, 0% installments, and instant pickup.' : 'Официальная гарантия, рассрочка 0% и скидка 50 000 сум от 500 000 сум.',
      cta: lang === 'UZ' ? 'Elektronikani ko‘rish' : lang === 'EN' ? 'Shop electronics' : 'Открыть раздел',
      to: `/catalog?cat=${encodeURIComponent('Электроника')}`,
      promoCode: 'SALE50',
      promoLabel: lang === 'UZ' ? '-50 000' : '-50 000 сум',
      imgs: [
        'https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?auto=format&fit=crop&w=560&q=78',
        'https://images.unsplash.com/photo-1507582020474-9a35b7d455d9?auto=format&fit=crop&w=420&q=75',
        'https://images.unsplash.com/photo-1593359677879-a4bb92f829d1?auto=format&fit=crop&w=420&q=75',
      ],
      bg: isDark
        ? `linear-gradient(125deg, #162B3D 0%, ${alpha(primary, 0.24)} 55%, #122033 100%)`
        : `linear-gradient(125deg, #EFF6FF 0%, #FFFFFF 55%, ${alpha(primary, 0.13)} 100%)`,
    },
    {
      badge: lang === 'UZ' ? 'Uy va uslub · Aksiya' : lang === 'EN' ? 'Home & Style' : 'Дом и стиль · Акция',
      title: lang === 'UZ' ? 'Uyingiz va garderobingiz uchun' : lang === 'EN' ? 'Refresh your home & wardrobe' : 'Обновите стиль и уют дома',
      sub: lang === 'UZ' ? 'Yangi mijozlar uchun birinchi buyurtmaga 15% chegirma.' : lang === 'EN' ? 'New accounts get 15% off on their first order.' : 'Одежда, косметика и товары для дома. Новым аккаунтам — 15% на первый заказ.',
      cta: lang === 'UZ' ? 'Katalogga o‘tish' : lang === 'EN' ? 'Explore home' : 'Смотреть каталог',
      to: `/catalog?cat=${encodeURIComponent('Дом')}`,
      promoCode: 'WELCOME15',
      promoLabel: lang === 'UZ' ? '-15%' : '-15% новичкам',
      imgs: [
        'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=560&q=78',
        'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=420&q=75',
        'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=420&q=75',
      ],
      bg: isDark
        ? `linear-gradient(125deg, #1E2538 0%, ${alpha('#F59E0B', 0.14)} 55%, ${alpha(primary, 0.22)} 100%)`
        : `linear-gradient(125deg, #FFF7ED 0%, #FFFFFF 55%, ${alpha(primary, 0.12)} 100%)`,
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
        mb: 3.5,
        borderRadius: '18px',
        overflow: 'hidden',
        position: 'relative',
        height: { xs: 'auto', md: 316 },
        background: current.bg,
        boxShadow: isDark
          ? '0 8px 28px rgba(0,0,0,0.3)'
          : `0 8px 28px ${alpha(primary, 0.08)}`,
        transition: 'background 0.45s ease',
      }}
    >
      {/* Subtle decorative radial glow */}
      <Box
        aria-hidden="true"
        sx={{
          position: 'absolute',
          left: -60,
          top: -80,
          width: 280,
          height: 280,
          borderRadius: '50%',
          background: `radial-gradient(circle, ${alpha(primary, isDark ? 0.2 : 0.14)} 0%, transparent 70%)`,
          pointerEvents: 'none',
        }}
      />

      <Grid
        container
        key={index}
        sx={{
          height: { xs: 'auto', md: 316 },
          animation: 'zilqaFadeUp 0.4s cubic-bezier(.22,1,.36,1)',
        }}
      >
        {/* Left: Compact, crisp editorial text */}
        <Grid
          item
          xs={12}
          md={6.2}
          sx={{
            px: { xs: 3, sm: 5.5, md: 7 },
            py: { xs: 3.5, md: 3 },
            pb: { xs: 5.5, md: 4.5 },
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            position: 'relative',
            zIndex: 1,
          }}
        >
          <Chip
            label={current.badge}
            size="small"
            sx={{
              alignSelf: 'flex-start',
              mb: 1.5,
              px: 0.6,
              height: 26,
              fontSize: 12,
              borderRadius: '6px',
              bgcolor: alpha(primary, isDark ? 0.26 : 0.13),
              color: 'primary.main',
              fontWeight: 700,
            }}
          />
          <Typography
            variant="h3"
            component="h1"
            sx={{
              fontSize: { xs: 24, sm: 30, md: 34 },
              lineHeight: 1.15,
              mb: 1.2,
              color: 'text.primary',
              maxWidth: 480,
            }}
          >
            {current.title}
          </Typography>
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{
              mb: 2.5,
              maxWidth: 440,
              lineHeight: 1.55,
              fontSize: { xs: 13.5, md: 14.5 },
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {current.sub}
          </Typography>

          <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" gap={1}>
            <Button
              variant="contained"
              endIcon={<ArrowForwardIcon />}
              onClick={() => navigate(current.to)}
              sx={{
                px: 2.8,
                py: 1.05,
                borderRadius: '10px',
                fontSize: 14,
                whiteSpace: 'nowrap',
                flexShrink: 0,
              }}
            >
              {current.cta}
            </Button>

            <Chip
              icon={<ContentCopyRoundedIcon sx={{ fontSize: 13 }} />}
              label={`${current.promoCode} · ${current.promoLabel}`}
              size="small"
              clickable
              onClick={() => handleCopyPromo(current.promoCode)}
              sx={{
                height: 38,
                px: 0.75,
                borderRadius: '10px',
                bgcolor: isDark ? 'rgba(255,255,255,0.09)' : 'rgba(255,255,255,0.92)',
                color: 'text.primary',
                fontWeight: 600,
                fontSize: 12.5,
                boxShadow: isDark ? 'none' : '0 2px 10px rgba(15,23,42,0.06)',
                transition: 'transform 0.18s ease, background-color 0.18s ease',
                '& .MuiChip-icon': { color: 'primary.main' },
                '&:hover': {
                  bgcolor: isDark ? 'rgba(255,255,255,0.16)' : '#FFFFFF',
                  transform: 'translateY(-1px)',
                },
              }}
            />
          </Stack>
        </Grid>

        {/* Right: Strictly bounded 316px bento collage */}
        <Grid
          item
          xs={12}
          md={5.8}
          sx={{
            display: { xs: 'none', md: 'grid' },
            gridTemplateColumns: '1.15fr 1fr',
            gridTemplateRows: '1fr 1fr',
            gap: 1.25,
            p: 1.75,
            height: 316,
            overflow: 'hidden',
          }}
        >
          <Box
            sx={{
              gridRow: '1 / span 2',
              borderRadius: '12px',
              overflow: 'hidden',
              bgcolor: 'action.hover',
            }}
          >
            <Box
              component="img"
              src={current.imgs[0]}
              alt={current.title}
              width={400}
              height={288}
              loading="eager"
              decoding="async"
              fetchPriority={index === 0 ? 'high' : 'auto'}
              sx={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: 'center',
                display: 'block',
                transition: 'transform 0.55s cubic-bezier(.22,1,.36,1)',
                '&:hover': { transform: 'scale(1.04)' },
              }}
            />
          </Box>
          <Box sx={{ borderRadius: '12px', overflow: 'hidden', bgcolor: 'action.hover' }}>
            <Box
              component="img"
              src={current.imgs[1]}
              alt={current.title}
              width={320}
              height={140}
              loading="eager"
              decoding="async"
              sx={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: 'center',
                display: 'block',
                transition: 'transform 0.55s cubic-bezier(.22,1,.36,1)',
                '&:hover': { transform: 'scale(1.05)' },
              }}
            />
          </Box>
          <Box sx={{ borderRadius: '12px', overflow: 'hidden', bgcolor: 'action.hover' }}>
            <Box
              component="img"
              src={current.imgs[2]}
              alt={current.title}
              width={320}
              height={140}
              loading="eager"
              decoding="async"
              sx={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: 'center',
                display: 'block',
                transition: 'transform 0.55s cubic-bezier(.22,1,.36,1)',
                '&:hover': { transform: 'scale(1.05)' },
              }}
            />
          </Box>
        </Grid>
      </Grid>

      {/* Prev / Next Controls */}
      <IconButton
        size="small"
        aria-label="Previous slide"
        onClick={goPrev}
        sx={{
          position: 'absolute',
          left: 10,
          top: '50%',
          transform: 'translateY(-50%)',
          width: 34,
          height: 34,
          bgcolor: isDark ? 'rgba(15,23,42,0.72)' : 'rgba(255,255,255,0.9)',
          backdropFilter: 'blur(8px)',
          color: 'text.primary',
          boxShadow: '0 2px 10px rgba(15,23,42,0.1)',
          display: { xs: 'none', sm: 'inline-flex' },
          '&:hover': { bgcolor: 'background.paper', color: 'primary.main' },
        }}
      >
        <ChevronLeftRoundedIcon fontSize="small" />
      </IconButton>

      <IconButton
        size="small"
        aria-label="Next slide"
        onClick={goNext}
        sx={{
          position: 'absolute',
          right: 10,
          top: '50%',
          transform: 'translateY(-50%)',
          width: 34,
          height: 34,
          bgcolor: isDark ? 'rgba(15,23,42,0.72)' : 'rgba(255,255,255,0.9)',
          backdropFilter: 'blur(8px)',
          color: 'text.primary',
          boxShadow: '0 2px 10px rgba(15,23,42,0.1)',
          display: { xs: 'none', sm: 'inline-flex' },
          '&:hover': { bgcolor: 'background.paper', color: 'primary.main' },
        }}
      >
        <ChevronRightRoundedIcon fontSize="small" />
      </IconButton>

      {/* Elongated Dot Indicators */}
      <Stack
        direction="row"
        spacing={0.8}
        sx={{
          position: 'absolute',
          bottom: 14,
          left: { xs: 24, sm: 44, md: 56 },
          zIndex: 2,
        }}
      >
        {slides.map((s, idx) => (
          <Box
            key={s.promoCode}
            component="button"
            type="button"
            aria-label={`Slide ${idx + 1}: ${s.badge}`}
            aria-current={index === idx ? 'true' : undefined}
            onClick={() => setIndex(idx)}
            sx={{
              p: 0,
              py: '8px',
              border: 'none',
              bgcolor: 'transparent',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              '&:focus-visible > span': {
                outline: '2px solid',
                outlineColor: 'primary.main',
                outlineOffset: 2,
              },
            }}
          >
            <Box
              component="span"
              sx={{
                display: 'block',
                height: 5,
                width: index === idx ? 26 : 8,
                borderRadius: 99,
                bgcolor: index === idx ? 'primary.main' : alpha(theme.palette.text.primary, 0.28),
                transition: 'width 0.28s ease, background-color 0.28s ease',
              }}
            />
          </Box>
        ))}
      </Stack>

      {/* Auto-play progress line */}
      <Box
        sx={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: 3,
          bgcolor: alpha(primary, 0.1),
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
