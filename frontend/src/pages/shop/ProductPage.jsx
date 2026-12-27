import { useEffect, useMemo, useRef, useState } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import {
  Avatar,
  Box,
  Breadcrumbs,
  Button,
  Chip,
  Container,
  Grid,
  IconButton,
  Link,
  Paper,
  Rating,
  Skeleton,
  Stack,
  Tab,
  Tabs,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import FavoriteIcon from '@mui/icons-material/Favorite';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import CompareArrowsIcon from '@mui/icons-material/CompareArrows';
import ShareOutlinedIcon from '@mui/icons-material/ShareOutlined';
import ShoppingBagOutlinedIcon from '@mui/icons-material/ShoppingBagOutlined';
import FlashOnRoundedIcon from '@mui/icons-material/FlashOnRounded';
import StorefrontIcon from '@mui/icons-material/Storefront';
import VerifiedRoundedIcon from '@mui/icons-material/VerifiedRounded';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import CardGiftcardOutlinedIcon from '@mui/icons-material/CardGiftcardOutlined';
import StarRoundedIcon from '@mui/icons-material/StarRounded';
import NotificationsActiveOutlinedIcon from '@mui/icons-material/NotificationsActiveOutlined';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import { useStore } from '../../context/StoreContext';
import { fmtPrice } from '../../i18n/translations';
import { apiRequest } from '../../api/client';
import ProductCard from '../../components/catalog/ProductCard';
import { ScrollReveal } from '../../components/feedback/ScrollReveal';

export function ProductPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const tabsRef = useRef(null);
  const {
    products,
    setProducts,
    sellers,
    cart,
    addToCart,
    changeCartQty,
    wishlist,
    toggleWishlist,
    compareIds,
    toggleCompare,
    pushRecent,
    user,
    setAuthOpen,
    showToast,
    t,
    getCatLabel,
  } = useStore();

  const [detail, setDetail] = useState(null);
  const [detailSeller, setDetailSeller] = useState(null);
  const [reviewsList, setReviewsList] = useState([]);
  const [questionsList, setQuestionsList] = useState([]);
  const [loadingDetail, setLoadingDetail] = useState(true);
  const [activeImg, setActiveImg] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState('');
  const [installmentMonths, setInstallmentMonths] = useState(12);
  const [tab, setTab] = useState(0);
  const [revText, setRevText] = useState('');
  const [revStars, setRevStars] = useState(5);
  const [qText, setQText] = useState('');
  const [answerDrafts, setAnswerDrafts] = useState({});

  const product = useMemo(
    () => (detail?.id === id ? detail : products.find((p) => p.id === id)),
    [detail, products, id]
  );

  const seller = useMemo(
    () => detailSeller || sellers.find((s) => s.id === product?.sellerId),
    [detailSeller, sellers, product]
  );

  const canAnswer = Boolean(user && (user.role === 'admin' || (user.shop && user.shop.id === product?.sellerId)));

  useEffect(() => {
    if (!id) return;
    let active = true;
    pushRecent(id);
    setActiveImg(0);
    setTab(0);
    setLoadingDetail(true);

    apiRequest(`/api/products/${encodeURIComponent(id)}`)
      .then((res) => {
        if (!active) return;
        setDetail(res.product || null);
        setDetailSeller(res.seller || null);
        setReviewsList(res.reviews || []);
        setQuestionsList(res.questions || []);
      })
      .catch(() => {
        if (!active) return;
        setDetail(null);
        setReviewsList([]);
        setQuestionsList([]);
      })
      .finally(() => {
        if (active) setLoadingDetail(false);
      });

    return () => { active = false; };
  }, [id, pushRecent]);

  useEffect(() => {
    if (!product) return undefined;
    const prevTitle = document.title;
    document.title = `${product.name} — Birklik`;
    const metaDesc = document.querySelector('meta[name="description"]');
    const prevDesc = metaDesc?.getAttribute('content') || '';
    if (metaDesc && product.desc) metaDesc.setAttribute('content', product.desc);

    const ld = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.name,
      description: product.desc || product.name,
      image: product.imgs?.length ? product.imgs : [product.img],
      sku: product.id,
      brand: { '@type': 'Brand', name: seller?.name || 'Birklik' },
      offers: {
        '@type': 'Offer',
        url: `https://birklik.uz/product/${product.id}`,
        priceCurrency: 'UZS',
        price: product.price,
        availability: (product.stock ?? 0) > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      },
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: product.rating || 5,
        reviewCount: Math.max(1, product.reviews || 1),
      },
    };
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.dataset.birklikProductLd = 'true';
    script.textContent = JSON.stringify(ld);
    document.head.appendChild(script);

    return () => {
      document.title = prevTitle;
      if (metaDesc) metaDesc.setAttribute('content', prevDesc);
      script.remove();
    };
  }, [product, seller]);

  useEffect(() => {
    const vars = Array.isArray(product?.variants) ? product.variants : [];
    setSelectedVariant(vars[0]?.label || '');
  }, [product?.id, product?.variants]);

  if (loadingDetail && !product) {
    return (
      <Container maxWidth="xl" sx={{ py: 4 }}>
        <Skeleton width={260} height={28} sx={{ mb: 2 }} />
        <Grid container spacing={4}>
          <Grid item xs={12} md={6}><Skeleton variant="rounded" height={500} sx={{ borderRadius: '14px' }} /></Grid>
          <Grid item xs={12} md={6}>
            <Skeleton height={48} width="85%" />
            <Skeleton height={24} width="65%" sx={{ mt: 1 }} />
            <Skeleton variant="rounded" height={240} sx={{ mt: 3, borderRadius: '14px' }} />
            <Skeleton variant="rounded" height={120} sx={{ mt: 2, borderRadius: '14px' }} />
          </Grid>
        </Grid>
      </Container>
    );
  }

  if (!product) {
    return (
      <Container maxWidth="xl" sx={{ py: 8, textAlign: 'center' }}>
        <Typography variant="h5" fontWeight={700} mb={2}>Товар не найден</Typography>
        <Button startIcon={<ArrowBackIcon />} variant="contained" onClick={() => navigate('/catalog')}>
          {t('goCatalog')}
        </Button>
      </Container>
    );
  }

  const gallery = product.imgs?.length ? product.imgs : (product.img ? [product.img] : []);
  const variants = Array.isArray(product.variants) ? product.variants : [];
  const activeVar = variants.find((v) => v.label === selectedVariant);
  const effectivePrice = Math.max(1, (product.price || 0) + (activeVar?.priceDelta || 0));
  const effectiveStock = activeVar?.stock ?? product.stock ?? 0;
  const cartItem = cart.find((i) => i.id === product.id);
  const isWished = wishlist.includes(product.id);
  const isCompared = compareIds.includes(product.id);
  const monthlyPrice = Math.round(effectivePrice / installmentMonths);
  const savings = product.oldPrice && product.oldPrice > effectivePrice ? product.oldPrice - effectivePrice : 0;
  const disc = savings > 0 ? Math.round((savings / product.oldPrice) * 100) : 0;
  const cashback = Math.round(effectivePrice * 0.02);
  const related = products.filter((p) => p.cat === product.cat && p.id !== product.id).slice(0, 5);
  const outOfStock = effectiveStock <= 0;

  const handleAlertSubscribe = async () => {
    if (!user) return setAuthOpen(true);
    try {
      await apiRequest(`/api/products/${encodeURIComponent(product.id)}/alert`, {
        method: 'POST',
        body: JSON.stringify({ kind: outOfStock ? 'stock' : 'price', contact: user.email }),
      });
      showToast(outOfStock ? 'Сообщим, когда товар появится в наличии' : 'Сообщим о снижении цены');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const jumpToReviews = () => {
    setTab(1);
    setTimeout(() => tabsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  };

  const handleBuyNow = () => {
    if (!cartItem) addToCart(product.id, selectedVariant);
    navigate('/cart');
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast('Ссылка скопирована');
    } catch {
      showToast('Скопируйте адрес из строки браузера', 'info');
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!user) return setAuthOpen(true);
    if (!revText.trim()) return;
    try {
      const res = await apiRequest('/api/reviews', {
        method: 'POST',
        body: JSON.stringify({ productId: product.id, stars: revStars, text: revText.trim() }),
      });
      setReviewsList((prev) => [res.review, ...prev]);
      if (typeof res.productRating === 'number') {
        setDetail((prev) => (prev ? { ...prev, rating: res.productRating, reviews: res.productReviewsCount } : prev));
        setProducts((prev) =>
          prev.map((p) => (p.id === product.id ? { ...p, rating: res.productRating, reviews: res.productReviewsCount } : p))
        );
      }
      setRevText('');
      setRevStars(5);
      showToast('Отзыв опубликован');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSubmitQuestion = async (e) => {
    e.preventDefault();
    if (!user) return setAuthOpen(true);
    if (!qText.trim()) return;
    try {
      const res = await apiRequest('/api/questions', {
        method: 'POST',
        body: JSON.stringify({ productId: product.id, text: qText.trim() }),
      });
      setQuestionsList((prev) => [res.question, ...prev]);
      setQText('');
      showToast('Вопрос отправлен');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleAnswerQuestion = async (qId) => {
    const text = (answerDrafts[qId] || '').trim();
    if (!text) return;
    try {
      const res = await apiRequest(`/api/questions/${qId}/answer`, {
        method: 'POST',
        body: JSON.stringify({ text }),
      });
      setQuestionsList((prev) => prev.map((q) => (q.id === qId ? res.question : q)));
      setAnswerDrafts((prev) => ({ ...prev, [qId]: '' }));
      showToast('Ответ опубликован');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <Container maxWidth="xl" sx={{ py: { xs: 2, md: 3.5 } }}>
      {/* Top Breadcrumb Bar */}
      <Stack direction="row" alignItems="center" spacing={1.5} mb={2.5} flexWrap="wrap">
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate(-1)}
          size="small"
          sx={{ bgcolor: 'background.paper', px: 1.5, color: 'text.primary' }}
        >
          {t('back')}
        </Button>
        <Breadcrumbs sx={{ fontSize: 13 }}>
          <Link component={RouterLink} to="/" underline="hover" color="text.secondary">
            {t('home')}
          </Link>
          <Link component={RouterLink} to={`/catalog?cat=${encodeURIComponent(product.cat)}`} underline="hover" color="text.secondary">
            {getCatLabel(product.cat)}
          </Link>
          {product.subcat && (
            <Link
              component={RouterLink}
              to={`/catalog?cat=${encodeURIComponent(product.cat)}&sub=${encodeURIComponent(product.subcat)}`}
              underline="hover"
              color="text.secondary"
            >
              {product.subcat}
            </Link>
          )}
          <Typography color="text.primary" fontSize={13} fontWeight={500} noWrap maxWidth={240}>
            {product.name}
          </Typography>
        </Breadcrumbs>
      </Stack>

      <Grid container spacing={{ xs: 3, md: 4 }} alignItems="flex-start">
        {/* Left: Rich Gallery */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 1.5, borderRadius: '16px', bgcolor: 'background.paper' }}>
            <Box
              sx={{
                position: 'relative',
                aspectRatio: '1 / 0.96',
                borderRadius: '12px',
                overflow: 'hidden',
                bgcolor: (theme) => (theme.palette.mode === 'dark' ? '#1E293B' : '#F1F4F8'),
              }}
            >
              <Box
                component="img"
                src={gallery[activeImg] || product.img || 'https://placehold.co/700x700?text=Birklik'}
                alt={product.name}
                sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />

              {/* Badges */}
              <Stack direction="row" spacing={0.8} sx={{ position: 'absolute', top: 14, left: 14 }}>
                {disc > 0 && (
                  <Box
                    sx={{
                      px: 1.2,
                      py: 0.4,
                      borderRadius: '8px',
                      bgcolor: 'primary.main',
                      color: '#FFFFFF',
                      fontSize: 12,
                      fontWeight: 700,
                    }}
                  >
                    -{disc}%
                  </Box>
                )}
                {product.badge && (
                  <Box
                    sx={{
                      px: 1.2,
                      py: 0.4,
                      borderRadius: '8px',
                      bgcolor: product.badge === 'Новинка' ? '#0D9488' : product.badge === 'Хит' ? '#EA580C' : 'rgba(30,41,59,0.82)',
                      color: '#FFFFFF',
                      fontSize: 12,
                      fontWeight: 700,
                      backdropFilter: 'blur(6px)',
                    }}
                  >
                    {product.badge}
                  </Box>
                )}
              </Stack>

              {/* Prev / Next arrows when gallery > 1 */}
              {gallery.length > 1 && (
                <>
                  <IconButton
                    size="small"
                    aria-label="Previous image"
                    onClick={() => setActiveImg((prev) => (prev - 1 + gallery.length) % gallery.length)}
                    sx={{
                      position: 'absolute',
                      left: 12,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      bgcolor: 'rgba(255,255,255,0.9)',
                      color: '#1E293B',
                      backdropFilter: 'blur(6px)',
                      '&:hover': { bgcolor: '#FFFFFF' },
                    }}
                  >
                    <ChevronLeftIcon />
                  </IconButton>
                  <IconButton
                    size="small"
                    aria-label="Next image"
                    onClick={() => setActiveImg((prev) => (prev + 1) % gallery.length)}
                    sx={{
                      position: 'absolute',
                      right: 12,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      bgcolor: 'rgba(255,255,255,0.9)',
                      color: '#1E293B',
                      backdropFilter: 'blur(6px)',
                      '&:hover': { bgcolor: '#FFFFFF' },
                    }}
                  >
                    <ChevronRightIcon />
                  </IconButton>
                </>
              )}
            </Box>

            {gallery.length > 1 && (
              <Stack direction="row" spacing={1.2} mt={1.5} px={0.5} pb={0.5} sx={{ overflowX: 'auto' }}>
                {gallery.map((src, idx) => (
                  <Box
                    key={idx}
                    onClick={() => setActiveImg(idx)}
                    sx={{
                      width: 72,
                      height: 72,
                      flexShrink: 0,
                      borderRadius: '10px',
                      overflow: 'hidden',
                      cursor: 'pointer',
                      opacity: activeImg === idx ? 1 : 0.62,
                      outline: activeImg === idx ? '2.5px solid' : '2px solid transparent',
                      outlineColor: activeImg === idx ? 'primary.main' : 'transparent',
                      outlineOffset: 1,
                      transition: 'opacity 0.15s ease, transform 0.15s ease',
                      '&:hover': { opacity: 1, transform: 'translateY(-2px)' },
                    }}
                  >
                    <Box component="img" src={src} alt={`${product.name}-${idx + 1}`} sx={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </Box>
                ))}
              </Stack>
            )}
          </Paper>
        </Grid>

        {/* Right: Clean Purchase Column */}
        <Grid item xs={12} md={6}>
          <Stack spacing={2.25}>
            {/* Title, Meta & Description */}
            <Box>
              <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" gap={0.75} mb={1.2}>
                <Chip
                  size="small"
                  icon={<StarRoundedIcon sx={{ fontSize: 16, color: '#F59E0B !important' }} />}
                  label={`${product.rating} · ${product.reviews} ${t('reviewsWord')}`}
                  onClick={jumpToReviews}
                  sx={{ bgcolor: 'background.paper', cursor: 'pointer', fontWeight: 600 }}
                />
                <Stack direction="row" spacing={0.7} alignItems="center" sx={{ px: 1.2, py: 0.45, borderRadius: '6px', bgcolor: 'background.paper' }}>
                  <Box
                    sx={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      bgcolor: outOfStock ? 'error.main' : '#10B981',
                    }}
                  />
                  <Typography variant="caption" fontWeight={600} color={outOfStock ? 'error.main' : 'text.primary'}>
                    {outOfStock ? t('outOfStock') : `В наличии: ${product.stock} ${t('pcs')}`}
                  </Typography>
                </Stack>
              </Stack>

              <Typography variant="h4" fontWeight={700} sx={{ fontSize: { xs: 24, md: 30 }, lineHeight: 1.2, mb: 1 }}>
                {product.name}
              </Typography>

              {product.desc && (
                <Typography variant="body1" color="text.secondary" sx={{ lineHeight: 1.6, fontSize: 15 }}>
                  {product.desc}
                </Typography>
              )}
            </Box>

            {/* Price, Installment & CTA Card */}
            <Paper sx={{ p: { xs: 2.25, sm: 3 }, borderRadius: '16px', bgcolor: 'background.paper' }}>
              <Stack direction="row" alignItems="baseline" spacing={1.5} flexWrap="wrap" mb={savings > 0 ? 0.6 : 2}>
                <Typography variant="h4" fontWeight={800} sx={{ fontSize: { xs: 26, sm: 32 }, color: 'text.primary' }}>
                  {fmtPrice(effectivePrice)}
                </Typography>
                {savings > 0 && (
                  <Typography variant="body1" color="text.disabled" sx={{ textDecoration: 'line-through' }}>
                    {fmtPrice(product.oldPrice)}
                  </Typography>
                )}
              </Stack>

              {variants.length > 0 && (
                <Box mb={2.2}>
                  <Typography variant="caption" fontWeight={700} color="text.secondary" display="block" mb={0.8}>
                    Вариант: <Box component="span" sx={{ color: 'text.primary' }}>{selectedVariant}</Box>
                  </Typography>
                  <Stack direction="row" spacing={0.75} flexWrap="wrap" gap={0.75}>
                    {variants.map((v) => (
                      <Chip
                        key={v.label}
                        label={v.label}
                        clickable
                        onClick={() => setSelectedVariant(v.label)}
                        color={selectedVariant === v.label ? 'primary' : 'default'}
                        variant={selectedVariant === v.label ? 'filled' : 'outlined'}
                        sx={{ borderRadius: '8px', fontWeight: 600 }}
                      />
                    ))}
                  </Stack>
                </Box>
              )}

              {savings > 0 && (
                <Chip
                  size="small"
                  label={`Экономия ${fmtPrice(savings)}`}
                  sx={{
                    mb: 2.2,
                    borderRadius: '6px',
                    fontWeight: 600,
                    bgcolor: (theme) => (theme.palette.mode === 'dark' ? 'rgba(16,185,129,0.16)' : '#E8F7F1'),
                    color: (theme) => (theme.palette.mode === 'dark' ? '#34D399' : '#059669'),
                  }}
                />
              )}

              {/* Sleek Installment Segmented Bar */}
              <Box
                sx={{
                  p: 1.4,
                  mb: 2.5,
                  borderRadius: '12px',
                  bgcolor: (theme) => (theme.palette.mode === 'dark' ? '#1E293B' : '#F3F6FA'),
                }}
              >
                <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1} flexWrap="wrap" gap={0.5}>
                  <Typography variant="caption" color="text.secondary" fontWeight={600}>
                    Рассрочка 0% без переплат
                  </Typography>
                  <Typography variant="subtitle2" fontWeight={700} color="primary.main">
                    {fmtPrice(monthlyPrice)} {t('perMo')}
                  </Typography>
                </Stack>
                <Stack direction="row" spacing={0.75}>
                  {[3, 6, 12, 24].map((m) => (
                    <Button
                      key={m}
                      size="small"
                      fullWidth
                      onClick={() => setInstallmentMonths(m)}
                      sx={{
                        borderRadius: '8px',
                        py: 0.6,
                        fontSize: 12.5,
                        fontWeight: 600,
                        bgcolor: installmentMonths === m ? 'background.paper' : 'transparent',
                        color: installmentMonths === m ? 'primary.main' : 'text.secondary',
                        boxShadow: installmentMonths === m ? '0 2px 8px rgba(30,41,59,0.08)' : 'none',
                        '&:hover': {
                          bgcolor: installmentMonths === m ? 'background.paper' : 'action.hover',
                        },
                      }}
                    >
                      {m} мес
                    </Button>
                  ))}
                </Stack>
              </Box>

              {/* Main Actions */}
              <Stack direction="row" spacing={1.2} alignItems="center" mb={1.2}>
                {cartItem ? (
                  <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                    sx={{
                      flex: 1,
                      height: 48,
                      bgcolor: 'primary.light',
                      borderRadius: '10px',
                      px: 1,
                    }}
                  >
                    <IconButton onClick={() => changeCartQty(product.id, -1)} color="primary" aria-label="Decrease quantity">
                      <RemoveIcon />
                    </IconButton>
                    <Typography fontWeight={700} fontSize={17} color="primary.main">
                      {cartItem.qty} {t('pcs')}
                    </Typography>
                    <IconButton
                      disabled={cartItem.qty >= product.stock}
                      onClick={() => changeCartQty(product.id, 1)}
                      color="primary"
                      aria-label="Increase quantity"
                    >
                      <AddIcon />
                    </IconButton>
                  </Stack>
                ) : (
                  <Button
                    variant="contained"
                    size="large"
                    fullWidth
                    disabled={outOfStock}
                    startIcon={!outOfStock ? <ShoppingBagOutlinedIcon /> : null}
                    onClick={() => addToCart(product.id, selectedVariant)}
                    sx={{ height: 48, borderRadius: '10px', fontSize: 15 }}
                  >
                    {outOfStock ? t('outOfStock') : t('addToCart')}
                  </Button>
                )}

                <Tooltip title={isWished ? 'Убрать из избранного' : 'В избранное'}>
                  <IconButton
                    onClick={() => toggleWishlist(product.id)}
                    aria-label="wishlist"
                    sx={{
                      width: 48,
                      height: 48,
                      borderRadius: '10px',
                      bgcolor: isWished ? '#FEE2E2' : 'action.hover',
                      color: isWished ? '#DC2626' : 'text.secondary',
                      '&:hover': { bgcolor: isWished ? '#FECACA' : 'action.selected' },
                    }}
                  >
                    {isWished ? <FavoriteIcon /> : <FavoriteBorderIcon />}
                  </IconButton>
                </Tooltip>

                <Tooltip title={t('compare')}>
                  <IconButton
                    onClick={() => toggleCompare(product.id)}
                    aria-label="compare"
                    sx={{
                      width: 48,
                      height: 48,
                      borderRadius: '10px',
                      bgcolor: isCompared ? 'primary.light' : 'action.hover',
                      color: isCompared ? 'primary.main' : 'text.secondary',
                    }}
                  >
                    <CompareArrowsIcon />
                  </IconButton>
                </Tooltip>

                <Tooltip title="Поделиться">
                  <IconButton
                    onClick={handleShare}
                    aria-label="share"
                    sx={{ width: 48, height: 48, borderRadius: '10px', bgcolor: 'action.hover', color: 'text.secondary' }}
                  >
                    <ShareOutlinedIcon />
                  </IconButton>
                </Tooltip>
              </Stack>

              {!outOfStock && (
                <Button
                  fullWidth
                  size="large"
                  startIcon={<FlashOnRoundedIcon />}
                  onClick={handleBuyNow}
                  sx={{
                    height: 44,
                    borderRadius: '10px',
                    bgcolor: 'primary.light',
                    color: 'primary.main',
                    fontWeight: 600,
                    '&:hover': { bgcolor: 'primary.main', color: '#FFFFFF' },
                  }}
                >
                  Купить сейчас
                </Button>
              )}

              <Button
                fullWidth
                size="small"
                color="inherit"
                startIcon={<NotificationsActiveOutlinedIcon fontSize="small" />}
                onClick={handleAlertSubscribe}
                sx={{ mt: 1, fontSize: 12.5, color: 'text.secondary' }}
              >
                {outOfStock ? 'Сообщить о поступлении' : 'Следить за снижением цены'}
              </Button>
            </Paper>

            {/* Delivery, Guarantee & Bonus Highlights */}
            <Paper sx={{ p: 2.25, borderRadius: '16px', bgcolor: 'background.paper' }}>
              <Stack spacing={1.6}>
                {[
                  {
                    icon: <LocalShippingOutlinedIcon fontSize="small" />,
                    title: t('deliveryFree'),
                    sub: 'Бесплатно в пункты выдачи по всему Узбекистану',
                    tint: 'primary.light',
                    color: 'primary.main',
                  },
                  {
                    icon: <VerifiedUserOutlinedIcon fontSize="small" />,
                    title: 'Гарантия оригинала и возврат 10 дней',
                    sub: 'Проверка товара при получении в ПВЗ',
                    tint: (theme) => (theme.palette.mode === 'dark' ? 'rgba(16,185,129,0.16)' : '#E8F7F1'),
                    color: (theme) => (theme.palette.mode === 'dark' ? '#34D399' : '#059669'),
                  },
                  {
                    icon: <CardGiftcardOutlinedIcon fontSize="small" />,
                    title: `Кэшбэк +${fmtPrice(cashback)}`,
                    sub: '2% бонусами Birklik на следующую покупку',
                    tint: (theme) => (theme.palette.mode === 'dark' ? 'rgba(245,158,11,0.16)' : '#FEF3C7'),
                    color: (theme) => (theme.palette.mode === 'dark' ? '#FCD34D' : '#D97706'),
                  },
                ].map((row) => (
                  <Stack key={row.title} direction="row" spacing={1.5} alignItems="center">
                    <Box
                      sx={{
                        width: 40,
                        height: 40,
                        borderRadius: '10px',
                        bgcolor: row.tint,
                        color: row.color,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {row.icon}
                    </Box>
                    <Box>
                      <Typography variant="body2" fontWeight={600}>{row.title}</Typography>
                      <Typography variant="caption" color="text.secondary">{row.sub}</Typography>
                    </Box>
                  </Stack>
                ))}
              </Stack>
            </Paper>

            {/* Seller Card */}
            {seller && (
              <Paper sx={{ p: 2, borderRadius: '16px', bgcolor: 'background.paper' }}>
                <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1.5}>
                  <Stack direction="row" spacing={1.5} alignItems="center" sx={{ minWidth: 0 }}>
                    <Avatar
                      sx={{
                        width: 46,
                        height: 46,
                        borderRadius: '12px',
                        background: seller.banner || 'linear-gradient(135deg,#2563EB,#38BDF8)',
                        fontWeight: 700,
                        fontSize: 16,
                      }}
                    >
                      {seller.logo || <StorefrontIcon fontSize="small" />}
                    </Avatar>
                    <Box sx={{ minWidth: 0 }}>
                      <Stack direction="row" spacing={0.5} alignItems="center">
                        <Typography variant="subtitle2" fontWeight={700} noWrap>
                          {seller.name}
                        </Typography>
                        <VerifiedRoundedIcon sx={{ fontSize: 16, color: 'primary.main' }} />
                      </Stack>
                      <Typography variant="caption" color="text.secondary">
                        ★ {seller.rating} · {seller.orders} заказов · {seller.subs} подп.
                      </Typography>
                    </Box>
                  </Stack>
                  <Button
                    size="small"
                    variant="outlined"
                    component={RouterLink}
                    to={`/seller/${seller.id}`}
                    sx={{ borderRadius: '8px', flexShrink: 0 }}
                  >
                    В магазин
                  </Button>
                </Stack>
              </Paper>
            )}
          </Stack>
        </Grid>
      </Grid>

      {/* Tabs: Description, Reviews, Q&A */}
      <ScrollReveal y={22} sx={{ height: 'auto' }}>
      <Paper ref={tabsRef} sx={{ mt: 4.5, p: { xs: 2.25, md: 3.5 }, borderRadius: '16px', bgcolor: 'background.paper' }}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 3 }} variant="scrollable">
          <Tab label="Описание и характеристики" />
          <Tab label={`Отзывы (${reviewsList.length})`} />
          <Tab label={`Вопросы (${questionsList.length})`} />
        </Tabs>

        {tab === 0 && (
          <Grid container spacing={4}>
            <Grid item xs={12} md={6}>
              <Typography variant="subtitle1" fontWeight={700} mb={1}>
                О товаре
              </Typography>
              <Typography variant="body1" color="text.secondary" sx={{ lineHeight: 1.7 }}>
                {product.desc || 'Подробное описание уточняется у продавца.'}
              </Typography>
            </Grid>
            <Grid item xs={12} md={6}>
              <Typography variant="subtitle1" fontWeight={700} mb={1.2}>
                Характеристики
              </Typography>
              <Stack spacing={0.75}>
                {[
                  ['Категория', getCatLabel(product.cat)],
                  ['Подкатегория', product.subcat || 'Общее'],
                  ['Продавец', seller?.name || '—'],
                  ['Наличие на складе', `${product.stock} ${t('pcs')}`],
                  ['Рейтинг товара', `${product.rating} / 5 (${product.reviews} ${t('reviewsWord')})`],
                ].map(([k, v], i) => (
                  <Stack
                    key={k}
                    direction="row"
                    justifyContent="space-between"
                    sx={{
                      px: 1.8,
                      py: 1.1,
                      borderRadius: '8px',
                      bgcolor: i % 2 === 0 ? 'action.hover' : 'transparent',
                    }}
                  >
                    <Typography variant="body2" color="text.secondary">{k}</Typography>
                    <Typography variant="body2" fontWeight={600}>{v}</Typography>
                  </Stack>
                ))}
              </Stack>
            </Grid>
          </Grid>
        )}

        {tab === 1 && (
          <Grid container spacing={3.5}>
            <Grid item xs={12} md={4}>
              <Box sx={{ p: 2.5, borderRadius: '14px', bgcolor: 'action.hover', mb: 2.5, textAlign: 'center' }}>
                <Typography variant="h2" fontWeight={800} color="text.primary">
                  {product.rating}
                </Typography>
                <Rating value={Number(product.rating || 5)} precision={0.1} readOnly sx={{ my: 0.5 }} />
                <Typography variant="body2" color="text.secondary">
                  На основе {product.reviews} {t('reviewsWord')}
                </Typography>
              </Box>

              <Box component="form" onSubmit={handleSubmitReview}>
                <Typography variant="subtitle2" fontWeight={700} mb={0.75}>
                  Оставить отзыв
                </Typography>
                <Rating value={revStars} onChange={(_, v) => setRevStars(v || 5)} sx={{ mb: 1 }} />
                <TextField
                  fullWidth
                  multiline
                  rows={3}
                  placeholder="Поделитесь впечатлениями о товаре..."
                  value={revText}
                  onChange={(e) => setRevText(e.target.value)}
                  sx={{ mb: 1.2 }}
                />
                <Button type="submit" variant="contained" fullWidth>
                  Отправить отзыв
                </Button>
              </Box>
            </Grid>

            <Grid item xs={12} md={8}>
              {reviewsList.length === 0 ? (
                <Box sx={{ p: 4, textAlign: 'center', borderRadius: '12px', bgcolor: 'action.hover' }}>
                  <Typography color="text.secondary">Пока нет отзывов. Станьте первым!</Typography>
                </Box>
              ) : (
                <Stack spacing={1.8}>
                  {reviewsList.map((r) => (
                    <Box key={r.id} sx={{ p: 2.2, borderRadius: '12px', bgcolor: 'action.hover' }}>
                      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
                        <Stack direction="row" spacing={1.2} alignItems="center">
                          <Avatar sx={{ width: 32, height: 32, fontSize: 13, bgcolor: 'primary.light', color: 'primary.main', fontWeight: 700 }}>
                            {(r.author || 'U')[0].toUpperCase()}
                          </Avatar>
                          <Box>
                            <Typography variant="body2" fontWeight={700}>{r.author}</Typography>
                            <Typography variant="caption" color="text.secondary">{r.date}</Typography>
                          </Box>
                        </Stack>
                        <Rating value={r.stars} readOnly size="small" />
                      </Stack>
                      <Typography variant="body2" sx={{ lineHeight: 1.6 }}>{r.text}</Typography>
                    </Box>
                  ))}
                </Stack>
              )}
            </Grid>
          </Grid>
        )}

        {tab === 2 && (
          <Box>
            <Box component="form" onSubmit={handleSubmitQuestion} mb={3} maxWidth={620}>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.2}>
                <TextField
                  fullWidth
                  size="small"
                  placeholder="Задайте вопрос продавцу о товаре..."
                  value={qText}
                  onChange={(e) => setQText(e.target.value)}
                />
                <Button type="submit" variant="contained" sx={{ flexShrink: 0, px: 3 }}>
                  Задать вопрос
                </Button>
              </Stack>
            </Box>
            {questionsList.length === 0 ? (
              <Box sx={{ p: 4, textAlign: 'center', borderRadius: '12px', bgcolor: 'action.hover' }}>
                <Typography color="text.secondary">Вопросов пока нет.</Typography>
              </Box>
            ) : (
              <Stack spacing={1.8}>
                {questionsList.map((q) => (
                  <Box key={q.id} sx={{ p: 2.2, borderRadius: '12px', bgcolor: 'action.hover' }}>
                    <Stack direction="row" spacing={1.2} alignItems="center" mb={0.75}>
                      <Avatar sx={{ width: 28, height: 28, fontSize: 12, bgcolor: 'background.paper', color: 'text.primary', fontWeight: 700 }}>
                        {(q.author || 'U')[0].toUpperCase()}
                      </Avatar>
                      <Typography fontWeight={700} variant="body2">{q.author}</Typography>
                      <Typography variant="caption" color="text.secondary">{q.date}</Typography>
                    </Stack>
                    <Typography variant="body2">{q.text}</Typography>
                    {q.answer && (
                      <Box
                        sx={{
                          mt: 1.5,
                          p: 1.5,
                          borderRadius: '10px',
                          bgcolor: 'background.paper',
                          borderLeft: '3px solid',
                          borderColor: 'primary.main',
                        }}
                      >
                        <Typography variant="caption" fontWeight={700} color="primary.main">
                          {q.answer.author} · {q.answer.date}
                        </Typography>
                        <Typography variant="body2" mt={0.3}>{q.answer.text}</Typography>
                      </Box>
                    )}
                    {canAnswer && !q.answer && (
                      <Stack direction="row" spacing={1} mt={1.5}>
                        <TextField
                          size="small"
                          fullWidth
                          placeholder="Ответить покупателю..."
                          value={answerDrafts[q.id] || ''}
                          onChange={(e) => setAnswerDrafts((prev) => ({ ...prev, [q.id]: e.target.value }))}
                        />
                        <Button variant="contained" size="small" onClick={() => handleAnswerQuestion(q.id)}>
                          Ответить
                        </Button>
                      </Stack>
                    )}
                  </Box>
                ))}
              </Stack>
            )}
          </Box>
        )}
      </Paper>
      </ScrollReveal>

      {related.length > 0 && (
        <Box mt={6}>
          <ScrollReveal y={16} sx={{ height: 'auto' }}>
            <Typography variant="h5" fontWeight={700} mb={2.2}>
              Похожие товары
            </Typography>
          </ScrollReveal>
          <Grid container spacing={2.2}>
            {related.map((p, idx) => (
              <Grid item xs={6} sm={4} md={3} lg={2.4} key={p.id}>
                <ScrollReveal delay={idx * 65} y={24}>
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
