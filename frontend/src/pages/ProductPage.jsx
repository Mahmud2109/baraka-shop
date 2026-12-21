import { useEffect, useMemo, useState } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import {
  Avatar,
  Box,
  Breadcrumbs,
  Button,
  Chip,
  Container,
  Divider,
  Grid,
  IconButton,
  Link,
  Paper,
  Rating,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import FavoriteIcon from '@mui/icons-material/Favorite';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import CompareArrowsIcon from '@mui/icons-material/CompareArrows';
import ShareIcon from '@mui/icons-material/Share';
import StorefrontIcon from '@mui/icons-material/Storefront';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import { useStore } from '../context/StoreContext';
import { fmtPrice } from '../i18n/translations';
import { apiRequest } from '../api/client';
import ProductCard from '../components/ProductCard';

export function ProductPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    products,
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
  const [activeImg, setActiveImg] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState('');
  const [installmentMonths, setInstallmentMonths] = useState(12);
  const [tab, setTab] = useState(0);
  const [revText, setRevText] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [qText, setQText] = useState('');

  const product = useMemo(
    () => detail || products.find((p) => p.id === id),
    [detail, products, id]
  );

  const seller = useMemo(
    () => sellers.find((s) => s.id === product?.sellerId),
    [sellers, product]
  );

  useEffect(() => {
    if (!id) return;
    pushRecent(id);
    setActiveImg(0);
    apiRequest(`/api/products/${id}`)
      .then((res) => {
        if (res.item) {
          setDetail(res.item);
          if (res.item.variants?.length) setSelectedVariant(res.item.variants[0]);
        }
      })
      .catch(() => {});
  }, [id, pushRecent]);

  useEffect(() => {
    if (product?.variants?.length && !selectedVariant) {
      setSelectedVariant(product.variants[0]);
    }
  }, [product, selectedVariant]);

  if (!product) {
    return (
      <Container maxWidth="xl" sx={{ py: 6 }}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate(-1)} sx={{ mb: 2 }}>
          {t('back')}
        </Button>
        <Typography variant="h6">Товар не найден</Typography>
      </Container>
    );
  }

  const gallery = product.images?.length ? product.images : [product.img];
  const cartItem = cart.find((i) => i.id === product.id);
  const isWished = wishlist.includes(product.id);
  const isCompared = compareIds.includes(product.id);
  const monthlyPrice = Math.round(product.price / installmentMonths);
  const related = products.filter((p) => p.cat === product.cat && p.id !== product.id).slice(0, 4);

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
        body: JSON.stringify({ productId: product.id, rating: revRating, text: revText.trim() }),
      });
      setDetail((prev) => ({
        ...(prev || product),
        reviews: [res.review, ...((prev || product).reviews || [])],
      }));
      setRevText('');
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
      setDetail((prev) => ({
        ...(prev || product),
        questions: [res.question, ...((prev || product).questions || [])],
      }));
      setQText('');
      showToast('Вопрос отправлен');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      <Stack direction="row" alignItems="center" spacing={2} mb={2}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate(-1)} size="small">
          {t('back')}
        </Button>
        <Breadcrumbs>
          <Link component={RouterLink} to="/" underline="hover" color="inherit">
            {t('home')}
          </Link>
          <Link component={RouterLink} to={`/catalog?cat=${encodeURIComponent(product.cat)}`} underline="hover" color="inherit">
            {getCatLabel(product.cat)}
          </Link>
          <Typography color="text.primary" noWrap maxWidth={260}>
            {product.title}
          </Typography>
        </Breadcrumbs>
      </Stack>

      <Grid container spacing={4}>
        {/* Gallery */}
        <Grid item xs={12} md={6}>
          <Paper elevation={0} sx={{ p: 2, borderRadius: 4, bgcolor: 'background.paper' }}>
            <Box
              component="img"
              src={gallery[activeImg] || product.img}
              alt={product.title}
              sx={{ width: '100%', height: { xs: 300, md: 440 }, objectFit: 'contain', borderRadius: 3 }}
            />
            {gallery.length > 1 && (
              <Stack direction="row" spacing={1.5} mt={2} justifyContent="center">
                {gallery.map((src, idx) => (
                  <Box
                    key={idx}
                    component="img"
                    src={src}
                    alt={`${product.title}-${idx}`}
                    onClick={() => setActiveImg(idx)}
                    sx={{
                      width: 68,
                      height: 68,
                      objectFit: 'cover',
                      borderRadius: 2,
                      cursor: 'pointer',
                      border: '2px solid',
                      borderColor: activeImg === idx ? 'primary.main' : 'transparent',
                    }}
                  />
                ))}
              </Stack>
            )}
          </Paper>
        </Grid>

        {/* Purchase & Info */}
        <Grid item xs={12} md={6}>
          <Stack spacing={2.5}>
            <Box>
              <Stack direction="row" spacing={1} alignItems="center" mb={1}>
                <Rating value={Number(product.rating || 4.8)} precision={0.1} readOnly size="small" />
                <Typography variant="body2" color="text.secondary">
                  {product.rating} ({product.reviewsCount} {t('reviewsWord')})
                </Typography>
                <Chip
                  size="small"
                  label={product.stock > 0 ? `В наличии: ${product.stock}` : 'Нет в наличии'}
                  color={product.stock > 0 ? 'success' : 'error'}
                  variant="outlined"
                />
              </Stack>
              <Typography variant="h4" fontWeight={800} sx={{ fontSize: { xs: 22, md: 28 } }}>
                {product.title}
              </Typography>
            </Box>

            {/* Variants */}
            {product.variants?.length > 0 && (
              <Box>
                <Typography variant="subtitle2" fontWeight={700} mb={1}>
                  Вариант: {selectedVariant}
                </Typography>
                <Stack direction="row" spacing={1} flexWrap="wrap" gap={1}>
                  {product.variants.map((v) => (
                    <Chip
                      key={v}
                      label={v}
                      color={selectedVariant === v ? 'primary' : 'default'}
                      variant={selectedVariant === v ? 'filled' : 'outlined'}
                      onClick={() => setSelectedVariant(v)}
                    />
                  ))}
                </Stack>
              </Box>
            )}

            {/* Price & Installment */}
            <Paper elevation={0} sx={{ p: 2.5, borderRadius: 3.5, bgcolor: 'background.paper' }}>
              <Stack direction="row" alignItems="baseline" spacing={1.5}>
                <Typography variant="h4" fontWeight={800} color="primary.main">
                  {fmtPrice(product.price)}
                </Typography>
                {product.oldPrice && (
                  <Typography variant="body1" color="text.secondary" sx={{ textDecoration: 'line-through' }}>
                    {fmtPrice(product.oldPrice)}
                  </Typography>
                )}
              </Stack>

              <Stack direction="row" spacing={1} alignItems="center" mt={1.5} mb={2}>
                {[3, 6, 12, 24].map((m) => (
                  <Chip
                    key={m}
                    size="small"
                    label={`${m} мес`}
                    color={installmentMonths === m ? 'warning' : 'default'}
                    onClick={() => setInstallmentMonths(m)}
                  />
                ))}
                <Typography variant="body2" fontWeight={700}>
                  {fmtPrice(monthlyPrice)} / мес
                </Typography>
              </Stack>

              <Stack direction="row" spacing={1.5} alignItems="center">
                {cartItem ? (
                  <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                    sx={{
                      flex: 1,
                      bgcolor: 'action.hover',
                      borderRadius: 2.5,
                      px: 1.5,
                      py: 0.75,
                    }}
                  >
                    <IconButton onClick={() => changeCartQty(product.id, -1)}>
                      <RemoveIcon />
                    </IconButton>
                    <Typography fontWeight={800} fontSize={18}>
                      {cartItem.qty}
                    </Typography>
                    <IconButton onClick={() => changeCartQty(product.id, 1)}>
                      <AddIcon />
                    </IconButton>
                  </Stack>
                ) : (
                  <Button
                    variant="contained"
                    size="large"
                    fullWidth
                    disabled={product.stock <= 0}
                    onClick={() => addToCart(product.id, selectedVariant)}
                  >
                    {t('addToCart')}
                  </Button>
                )}

                <IconButton onClick={() => toggleWishlist(product.id)} color={isWished ? 'error' : 'default'}>
                  {isWished ? <FavoriteIcon /> : <FavoriteBorderIcon />}
                </IconButton>
                <IconButton onClick={() => toggleCompare(product.id)} color={isCompared ? 'primary' : 'default'}>
                  <CompareArrowsIcon />
                </IconButton>
                <IconButton onClick={handleShare}>
                  <ShareIcon />
                </IconButton>
              </Stack>
            </Paper>

            {/* Delivery & Seller */}
            <Paper elevation={0} sx={{ p: 2, borderRadius: 3, bgcolor: 'background.paper' }}>
              <Stack spacing={1.2}>
                <Stack direction="row" spacing={1.5} alignItems="center">
                  <LocalShippingOutlinedIcon color="primary" />
                  <Typography variant="body2">Бесплатная доставка в ПВЗ за 1 день</Typography>
                </Stack>
                <Stack direction="row" spacing={1.5} alignItems="center">
                  <VerifiedUserOutlinedIcon color="success" />
                  <Typography variant="body2">Гарантия оригинала и лёгкий возврат 10 дней</Typography>
                </Stack>
                {seller && (
                  <>
                    <Divider />
                    <Stack direction="row" alignItems="center" justifyContent="space-between">
                      <Stack direction="row" spacing={1.2} alignItems="center">
                        <Avatar sx={{ width: 32, height: 32, bgcolor: 'primary.main' }}>
                          <StorefrontIcon fontSize="small" />
                        </Avatar>
                        <Box>
                          <Typography variant="subtitle2" fontWeight={700}>
                            {seller.name}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            ★ {seller.rating} · {seller.ordersCount} заказов
                          </Typography>
                        </Box>
                      </Stack>
                      <Button size="small" component={RouterLink} to={`/seller/${seller.id}`}>
                        В магазин
                      </Button>
                    </Stack>
                  </>
                )}
              </Stack>
            </Paper>
          </Stack>
        </Grid>
      </Grid>

      {/* Tabs: Description, Reviews, Q&A */}
      <Paper elevation={0} sx={{ mt: 4, p: 3, borderRadius: 4, bgcolor: 'background.paper' }}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2.5 }}>
          <Tab label="Описание и характеристики" />
          <Tab label={`Отзывы (${product.reviews?.length || 0})`} />
          <Tab label={`Вопросы (${product.questions?.length || 0})`} />
        </Tabs>

        {tab === 0 && (
          <Box>
            <Typography variant="body1" mb={2}>
              {product.desc}
            </Typography>
            <Stack spacing={1} maxWidth={520}>
              {Object.entries(product.specs || {}).map(([k, v]) => (
                <Stack key={k} direction="row" justifyContent="space-between" sx={{ py: 0.75, borderBottom: '1px solid', borderColor: 'divider' }}>
                  <Typography variant="body2" color="text.secondary">{k}</Typography>
                  <Typography variant="body2" fontWeight={600}>{v}</Typography>
                </Stack>
              ))}
            </Stack>
          </Box>
        )}

        {tab === 1 && (
          <Box>
            <Box component="form" onSubmit={handleSubmitReview} mb={3} maxWidth={560}>
              <Rating value={revRating} onChange={(_, v) => setRevRating(v || 5)} sx={{ mb: 1 }} />
              <TextField
                fullWidth
                multiline
                rows={2}
                placeholder="Напишите ваш отзыв о товаре..."
                value={revText}
                onChange={(e) => setRevText(e.target.value)}
                sx={{ mb: 1 }}
              />
              <Button type="submit" variant="contained" size="small">
                Отправить отзыв
              </Button>
            </Box>
            <Stack spacing={2}>
              {(product.reviews || []).map((r) => (
                <Box key={r.id} sx={{ p: 2, borderRadius: 2.5, bgcolor: 'action.hover' }}>
                  <Stack direction="row" justifyContent="space-between" mb={0.5}>
                    <Typography fontWeight={700}>{r.user}</Typography>
                    <Rating value={r.rating} readOnly size="small" />
                  </Stack>
                  <Typography variant="body2">{r.text}</Typography>
                </Box>
              ))}
            </Stack>
          </Box>
        )}

        {tab === 2 && (
          <Box>
            <Box component="form" onSubmit={handleSubmitQuestion} mb={3} maxWidth={560}>
              <TextField
                fullWidth
                placeholder="Задайте вопрос продавцу..."
                value={qText}
                onChange={(e) => setQText(e.target.value)}
                sx={{ mb: 1 }}
              />
              <Button type="submit" variant="contained" size="small">
                Задать вопрос
              </Button>
            </Box>
            <Stack spacing={2}>
              {(product.questions || []).map((q) => (
                <Box key={q.id} sx={{ p: 2, borderRadius: 2.5, bgcolor: 'action.hover' }}>
                  <Typography fontWeight={700} variant="body2">
                    {q.user}: {q.text}
                  </Typography>
                  {q.answer && (
                    <Typography variant="body2" color="primary.main" mt={0.5}>
                      Ответ продавца: {q.answer}
                    </Typography>
                  )}
                </Box>
              ))}
            </Stack>
          </Box>
        )}
      </Paper>

      {related.length > 0 && (
        <Box mt={5}>
          <Typography variant="h6" fontWeight={700} mb={2}>
            Похожие товары
          </Typography>
          <Grid container spacing={2}>
            {related.map((p) => (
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
