import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  CircularProgress,
  Container,
  Divider,
  FormControlLabel,
  Grid,
  IconButton,
  MenuItem,
  LinearProgress,
  Paper,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import QrCode2Icon from '@mui/icons-material/QrCode2';
import ShoppingBagOutlinedIcon from '@mui/icons-material/ShoppingBagOutlined';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import CreditCardOutlinedIcon from '@mui/icons-material/CreditCardOutlined';
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import MapOutlinedIcon from '@mui/icons-material/MapOutlined';
import { useStore } from '../../context/StoreContext';
import { CITIES_PVZ, fmtPrice } from '../../i18n/translations';
import { apiRequest } from '../../api/client';
import ProductCard from '../../components/catalog/ProductCard';

const PvzMapModal = lazy(() => import('../../components/modals/PvzMapModal'));
const PaymentModal = lazy(() => import('../../components/modals/PaymentModal'));

export function CartPage() {
  const navigate = useNavigate();
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const primary = theme.palette.primary.main;
  const {
    products,
    setProducts,
    cart,
    setCart,
    persistCart,
    changeCartQty,
    removeFromCart,
    toggleCartItem,
    toggleSelectAllCart,
    promos,
    user,
    setUser,
    setOrders,
    setAuthOpen,
    city,
    recentIds,
    setQrOrder,
    showToast,
    t,
  } = useStore();

  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [promoErr, setPromoErr] = useState('');
  const [deliveryType, setDeliveryType] = useState('pvz');
  const [pvz, setPvz] = useState((CITIES_PVZ[city] || [])[0] || '');
  const [courierAddr, setCourierAddr] = useState('');
  const [payMethod, setPayMethod] = useState('card');
  const [useBonus, setUseBonus] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [successOrder, setSuccessOrder] = useState(null);
  const [mapOpen, setMapOpen] = useState(false);
  const [payOrder, setPayOrder] = useState(null);

  // Sync selected PVZ whenever the user changes city
  useEffect(() => {
    const options = CITIES_PVZ[city] || [];
    if (!options.includes(pvz)) {
      setPvz(options[0] || '');
    }
  }, [city, pvz]);

  const detailedCart = useMemo(
    () =>
      cart
        .map((item) => {
          const product = products.find((p) => p.id === item.id);
          return product ? { ...item, product } : null;
        })
        .filter(Boolean),
    [cart, products]
  );

  const selectedItems = useMemo(() => detailedCart.filter((i) => i.checked), [detailedCart]);
  const subtotal = useMemo(
    () => selectedItems.reduce((sum, i) => sum + i.product.price * i.qty, 0),
    [selectedItems]
  );

  // Exact parity with backend promo, delivery fee, bonus cap (50%), and cashback (2%)
  const promoDiscount = useMemo(() => {
    if (!appliedPromo) return 0;
    if (appliedPromo.minOrder && subtotal < appliedPromo.minOrder) return 0;
    if (appliedPromo.type === 'percent') return Math.round((subtotal * appliedPromo.value) / 100);
    return Math.min(subtotal, appliedPromo.value);
  }, [appliedPromo, subtotal]);

  const deliveryFee = useMemo(
    () => (deliveryType === 'courier' && subtotal > 0 && subtotal < 500000 ? 25000 : 0),
    [deliveryType, subtotal]
  );

  const afterPromo = Math.max(0, subtotal - promoDiscount);
  const bonusAvailable = user?.bonus || 0;
  const maxBonusUsable = Math.min(bonusAvailable, Math.round(afterPromo * 0.5));
  const bonusUsed = useBonus && maxBonusUsable > 0 ? maxBonusUsable : 0;
  const total = Math.max(0, afterPromo - bonusUsed + deliveryFee);
  const estimatedCashback = Math.round(total * 0.02);

  const recentProducts = useMemo(
    () => recentIds.map((id) => products.find((p) => p.id === id)).filter(Boolean).slice(0, 4),
    [recentIds, products]
  );

  const handleApplyPromo = () => {
    const code = promoInput.trim().toUpperCase();
    const found = promos[code];
    if (!found) {
      const hint = Object.keys(promos).slice(0, 3).join(', ');
      setPromoErr(hint ? `Промокод не найден (попробуйте: ${hint})` : 'Промокод не найден');
      return;
    }
    if (found.minOrder && subtotal < found.minOrder) {
      setPromoErr(`Минимальная сумма заказа: ${fmtPrice(found.minOrder)}`);
      return;
    }
    setPromoErr('');
    setAppliedPromo(found);
    showToast(`Промокод ${found.code} применён!`);
  };

  const handleCheckout = async () => {
    if (!user) return setAuthOpen(true);
    if (selectedItems.length === 0) return showToast('Выберите товары для заказа', 'warning');
    if (deliveryType === 'courier' && !courierAddr.trim()) {
      return showToast('Укажите адрес для курьерской доставки', 'warning');
    }

    const pickupPoint =
      deliveryType === 'pvz'
        ? pvz || (CITIES_PVZ[city] || [])[0] || `${city} — ПВЗ`
        : `${city}, ${courierAddr.trim()}`;

    setSubmitting(true);
    try {
      const res = await apiRequest('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          items: selectedItems.map((i) => ({
            id: i.id,
            qty: i.qty,
            variant: i.variant || '',
          })),
          promoCode: appliedPromo?.code || '',
          deliveryType,
          city,
          pickupPoint,
          paymentMethod: payMethod,
          useBonus,
        }),
      });

      setOrders((prev) => [res.order, ...prev]);
      // Reflect deducted stock immediately in local catalog
      setProducts((prev) =>
        prev.map((p) => {
          const ordered = selectedItems.find((i) => i.id === p.id);
          return ordered ? { ...p, stock: Math.max(0, p.stock - ordered.qty) } : p;
        })
      );

      const remaining = cart.filter((i) => !i.checked);
      setCart(remaining);
      persistCart(remaining);
      setAppliedPromo(null);
      setPromoInput('');
      setUseBonus(false);
      setSuccessOrder(res.order);
      if (payMethod !== 'cash') {
        setPayOrder(res.order);
      }
      if (typeof res.bonus === 'number') {
        setUser((prev) => (prev ? { ...prev, bonus: res.bonus } : prev));
      }
      showToast('Заказ успешно оформлен!');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const FREE_COURIER_THRESHOLD = 500000;
  const freeCourierLeft = Math.max(0, FREE_COURIER_THRESHOLD - subtotal);
  const freeCourierPct = Math.min(100, Math.round((subtotal / FREE_COURIER_THRESHOLD) * 100));

  if (successOrder) {
    return (
      <Container maxWidth="lg" sx={{ py: 5 }}>
        <Paper
          elevation={0}
          sx={{
            p: { xs: 3.5, sm: 5 },
            borderRadius: '18px',
            textAlign: 'center',
            bgcolor: 'background.paper',
            mb: 4,
          }}
        >
          <Box
            sx={{
              width: 72,
              height: 72,
              borderRadius: '50%',
              mx: 'auto',
              mb: 2,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              bgcolor: isDark ? 'rgba(16,185,129,0.18)' : '#E8F7F1',
              color: isDark ? '#34D399' : '#059669',
            }}
          >
            <CheckCircleRoundedIcon sx={{ fontSize: 42 }} />
          </Box>
          <Typography variant="h4" component="h1" fontWeight={800} gutterBottom>
            Заказ #{successOrder.id} оформлен!
          </Typography>
          <Typography color="text.secondary" mb={1.5}>
            Код получения:{' '}
            <Box
              component="span"
              sx={{
                px: 1.2,
                py: 0.3,
                borderRadius: '8px',
                bgcolor: 'primary.light',
                color: 'primary.main',
                fontWeight: 700,
              }}
            >
              {successOrder.pickupCode}
            </Box>{' '}
            · Итого: <strong>{fmtPrice(successOrder.total)}</strong>
          </Typography>
          {successOrder.earnedBonus > 0 && (
            <Typography variant="body2" color="success.main" fontWeight={600} mb={3}>
              Начислено бонусов: +{fmtPrice(successOrder.earnedBonus)}
            </Typography>
          )}
          <Stack direction="row" spacing={1.5} justifyContent="center" flexWrap="wrap" gap={1}>
            <Button variant="contained" size="large" startIcon={<QrCode2Icon />} onClick={() => setQrOrder(successOrder)} sx={{ borderRadius: '10px' }}>
              Показать QR-код
            </Button>
            {successOrder.paymentMethod !== 'cash' && successOrder.paymentStatus !== 'paid' && (
              <Button variant="outlined" size="large" color="success" onClick={() => setPayOrder(successOrder)} sx={{ borderRadius: '10px' }}>
                Оплатить онлайн (sandbox)
              </Button>
            )}
            <Button variant="outlined" size="large" onClick={() => navigate('/profile?tab=orders')} sx={{ borderRadius: '10px' }}>
              Мои заказы
            </Button>
          </Stack>
        </Paper>

        {payOrder && (
          <Suspense fallback={null}>
            <PaymentModal
              order={payOrder}
              onClose={() => setPayOrder(null)}
              onPaid={(updated, provider) => {
                setSuccessOrder(updated);
                setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
                setPayOrder(null);
                showToast(`Оплачено через ${provider.toUpperCase()} (sandbox)`);
              }}
            />
          </Suspense>
        )}

        {recentProducts.length > 0 && (
          <Box>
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

  return (
    <Container maxWidth="xl" sx={{ py: { xs: 2.5, md: 3.5 } }}>
      <Stack direction="row" alignItems="center" spacing={1.25} mb={2.75}>
        <Typography variant="h5" component="h1" fontWeight={800}>
          {t('cart')}
        </Typography>
        <Box
          component="span"
          sx={{
            px: 1.1,
            py: 0.2,
            borderRadius: '8px',
            bgcolor: 'primary.light',
            color: 'primary.main',
            fontWeight: 700,
            fontSize: 13,
          }}
        >
          {detailedCart.length}
        </Box>
      </Stack>

      {detailedCart.length === 0 ? (
        <Paper elevation={0} sx={{ p: { xs: 5, md: 7 }, textAlign: 'center', borderRadius: '18px', bgcolor: 'background.paper', mb: 4 }}>
          <Box
            sx={{
              width: 72,
              height: 72,
              borderRadius: '20px',
              mx: 'auto',
              mb: 2,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              bgcolor: 'primary.light',
              color: 'primary.main',
            }}
          >
            <ShoppingBagOutlinedIcon sx={{ fontSize: 34 }} />
          </Box>
          <Typography variant="h6" fontWeight={700} mb={0.75}>
            {t('emptyCart')}
          </Typography>
          <Typography variant="body2" color="text.secondary" mb={3} maxWidth={360} mx="auto">
            Загляните в каталог — у нас быстрая доставка за 1 день и скидки по промокоду BIRKLIK10.
          </Typography>
          <Button variant="contained" size="large" onClick={() => navigate('/catalog')} sx={{ px: 3.5, borderRadius: '10px' }}>
            {t('goCatalog')}
          </Button>
        </Paper>
      ) : (
        <Grid container spacing={3}>
          <Grid item xs={12} lg={8}>
            {/* Free Courier Delivery Progress */}
            {deliveryType === 'courier' && subtotal > 0 && (
              <Paper
                elevation={0}
                sx={{
                  p: 2,
                  mb: 2,
                  borderRadius: '14px',
                  bgcolor: 'background.paper',
                }}
              >
                <Stack direction="row" spacing={1.25} alignItems="center" mb={1}>
                  <LocalShippingOutlinedIcon fontSize="small" color={freeCourierLeft === 0 ? 'success' : 'primary'} />
                  <Typography variant="body2" fontWeight={600}>
                    {freeCourierLeft === 0
                      ? 'Бесплатная курьерская доставка активирована!'
                      : `Добавьте товаров ещё на ${fmtPrice(freeCourierLeft)} для бесплатной доставки курьером`}
                  </Typography>
                </Stack>
                <LinearProgress
                  variant="determinate"
                  value={freeCourierPct}
                  color={freeCourierLeft === 0 ? 'success' : 'primary'}
                  sx={{ height: 6, borderRadius: 99, bgcolor: 'action.hover' }}
                />
              </Paper>
            )}

            <Paper elevation={0} sx={{ p: { xs: 2, sm: 2.75 }, borderRadius: '16px', bgcolor: 'background.paper' }}>
              <FormControlLabel
                control={
                  <Checkbox
                    checked={detailedCart.length > 0 && detailedCart.every((i) => i.checked)}
                    onChange={(e) => toggleSelectAllCart(e.target.checked)}
                  />
                }
                label={<Typography variant="body2" fontWeight={600}>Выбрать все ({detailedCart.length})</Typography>}
              />
              <Divider sx={{ my: 1.5 }} />
              <Stack spacing={1.5}>
                {detailedCart.map(({ id, qty, checked, variant, product }) => (
                  <Stack
                    key={id}
                    direction={{ xs: 'column', sm: 'row' }}
                    alignItems={{ sm: 'center' }}
                    justifyContent="space-between"
                    spacing={2}
                    sx={{
                      p: 1.5,
                      borderRadius: '12px',
                      bgcolor: isDark ? 'rgba(255,255,255,0.025)' : '#F8FAFC',
                      transition: 'background-color 0.18s ease',
                      '&:hover': { bgcolor: isDark ? 'rgba(255,255,255,0.045)' : '#F1F5F9' },
                    }}
                  >
                    <Stack direction="row" spacing={1.5} alignItems="center">
                      <Checkbox checked={Boolean(checked)} onChange={() => toggleCartItem(id)} />
                      <Box
                        component="img"
                        src={product.img}
                        alt={product.name}
                        onClick={() => navigate(`/product/${product.id}`)}
                        sx={{ width: 80, height: 80, borderRadius: '10px', objectFit: 'cover', cursor: 'pointer', flexShrink: 0 }}
                      />
                      <Box>
                        <Typography fontWeight={700} sx={{ cursor: 'pointer', lineHeight: 1.3 }} onClick={() => navigate(`/product/${product.id}`)}>
                          {product.name}
                        </Typography>
                        {variant && (
                          <Typography variant="caption" color="text.secondary" display="block">
                            Вариант: {variant}
                          </Typography>
                        )}
                        <Typography variant="body1" color="primary.main" fontWeight={700} mt={0.5} sx={{ fontVariantNumeric: 'tabular-nums' }}>
                          {fmtPrice(product.price * qty)}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          В наличии: {product.stock} {t('pcs')}
                        </Typography>
                      </Box>
                    </Stack>

                    <Stack direction="row" spacing={1} alignItems="center">
                      <Stack
                        direction="row"
                        alignItems="center"
                        sx={{
                          height: 36,
                          borderRadius: '10px',
                          bgcolor: 'primary.light',
                          px: 0.4,
                        }}
                      >
                        <IconButton size="small" color="primary" onClick={() => changeCartQty(id, -1)} aria-label="Decrease quantity">
                          <RemoveIcon fontSize="small" />
                        </IconButton>
                        <Typography fontWeight={700} minWidth={24} textAlign="center" color="primary.main" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                          {qty}
                        </Typography>
                        <IconButton
                          size="small"
                          color="primary"
                          disabled={qty >= product.stock}
                          onClick={() => changeCartQty(id, 1)}
                          aria-label="Increase quantity"
                        >
                          <AddIcon fontSize="small" />
                        </IconButton>
                      </Stack>
                      <IconButton
                        color="error"
                        onClick={() => removeFromCart(id)}
                        aria-label="Remove item"
                        sx={{ bgcolor: isDark ? 'rgba(239,68,68,0.12)' : '#FEF2F2', borderRadius: '10px' }}
                      >
                        <DeleteOutlineIcon fontSize="small" />
                      </IconButton>
                    </Stack>
                  </Stack>
                ))}
              </Stack>
            </Paper>
          </Grid>

          {/* Summary */}
          <Grid item xs={12} lg={4}>
            <Paper elevation={0} sx={{ p: { xs: 2.5, sm: 3 }, borderRadius: '16px', bgcolor: 'background.paper' }}>
              <Typography variant="h6" fontWeight={800} mb={2}>
                Итого к заказу
              </Typography>

              <Stack spacing={1.75} mb={2}>
                {/* Sleek Segmented Delivery Picker */}
                <Box
                  sx={{
                    p: 0.5,
                    borderRadius: '10px',
                    bgcolor: isDark ? '#0F172A' : '#F1F5F9',
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: 0.5,
                  }}
                >
                  {[
                    { id: 'pvz', label: 'В ПВЗ', icon: <StorefrontOutlinedIcon sx={{ fontSize: 16 }} /> },
                    { id: 'courier', label: 'Курьер', icon: <LocalShippingOutlinedIcon sx={{ fontSize: 16 }} /> },
                  ].map((opt) => (
                    <Button
                      key={opt.id}
                      size="small"
                      startIcon={opt.icon}
                      onClick={() => setDeliveryType(opt.id)}
                      sx={{
                        borderRadius: '8px',
                        py: 0.75,
                        fontSize: 13,
                        bgcolor: deliveryType === opt.id ? 'background.paper' : 'transparent',
                        color: deliveryType === opt.id ? 'primary.main' : 'text.secondary',
                        boxShadow: deliveryType === opt.id ? '0 2px 8px rgba(15,23,42,0.08)' : 'none',
                        '&:hover': { bgcolor: deliveryType === opt.id ? 'background.paper' : 'action.hover' },
                      }}
                    >
                      {opt.label}
                    </Button>
                  ))}
                </Box>

                {deliveryType === 'pvz' ? (
                  <>
                    <TextField
                      select
                      size="small"
                      label={`ПВЗ (${city})`}
                      value={pvz || (CITIES_PVZ[city] || [])[0] || ''}
                      onChange={(e) => setPvz(e.target.value)}
                    >
                      {(CITIES_PVZ[city] || []).map((loc) => (
                        <MenuItem key={loc} value={loc}>
                          {loc}
                        </MenuItem>
                      ))}
                    </TextField>
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<MapOutlinedIcon fontSize="small" />}
                      onClick={() => setMapOpen(true)}
                      sx={{ borderRadius: '8px', alignSelf: 'flex-start' }}
                    >
                      Выбрать на карте
                    </Button>
                  </>
                ) : (
                  <TextField
                    size="small"
                    label={`Адрес доставки (${city})`}
                    placeholder="Улица, дом, квартира"
                    value={courierAddr}
                    onChange={(e) => setCourierAddr(e.target.value)}
                  />
                )}

                {/* Sleek Payment Picker */}
                <Box
                  sx={{
                    p: 0.5,
                    borderRadius: '10px',
                    bgcolor: isDark ? '#0F172A' : '#F1F5F9',
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr 1fr',
                    gap: 0.5,
                  }}
                >
                  {[
                    { id: 'card', label: 'Карта', icon: <CreditCardOutlinedIcon sx={{ fontSize: 15 }} /> },
                    { id: 'cash', label: 'Наличные', icon: <PaymentsOutlinedIcon sx={{ fontSize: 15 }} /> },
                    { id: 'installment', label: '0% мес', icon: <CalendarMonthOutlinedIcon sx={{ fontSize: 15 }} /> },
                  ].map((opt) => (
                    <Button
                      key={opt.id}
                      size="small"
                      startIcon={opt.icon}
                      onClick={() => setPayMethod(opt.id)}
                      sx={{
                        borderRadius: '8px',
                        py: 0.75,
                        px: 0.5,
                        fontSize: 12,
                        bgcolor: payMethod === opt.id ? 'background.paper' : 'transparent',
                        color: payMethod === opt.id ? 'primary.main' : 'text.secondary',
                        boxShadow: payMethod === opt.id ? '0 2px 8px rgba(15,23,42,0.08)' : 'none',
                        '&:hover': { bgcolor: payMethod === opt.id ? 'background.paper' : 'action.hover' },
                      }}
                    >
                      {opt.label}
                    </Button>
                  ))}
                </Box>

                <Stack direction="row" spacing={1}>
                  <TextField
                    size="small"
                    fullWidth
                    placeholder="Промокод (BIRKLIK10)"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                  />
                  <Button variant="outlined" onClick={handleApplyPromo} sx={{ borderRadius: '8px', px: 2.5 }}>
                    ОК
                  </Button>
                </Stack>
                {promoErr && <Alert severity="error">{promoErr}</Alert>}
                {appliedPromo && (
                  <Alert
                    severity="success"
                    onClose={() => {
                      setAppliedPromo(null);
                      setPromoInput('');
                    }}
                  >
                    {appliedPromo.code}: -{fmtPrice(promoDiscount)}
                  </Alert>
                )}

                {bonusAvailable > 0 && (
                  <FormControlLabel
                    control={<Switch checked={useBonus} onChange={(e) => setUseBonus(e.target.checked)} />}
                    label={`Списать до ${fmtPrice(maxBonusUsable)} бонусов (макс 50%)`}
                  />
                )}
              </Stack>

              <Divider sx={{ my: 2 }} />
              <Stack spacing={1} mb={2.5}>
                <Stack direction="row" justifyContent="space-between">
                  <Typography color="text.secondary">Товары ({selectedItems.length})</Typography>
                  <Typography fontWeight={600} sx={{ fontVariantNumeric: 'tabular-nums' }}>{fmtPrice(subtotal)}</Typography>
                </Stack>
                <Stack direction="row" justifyContent="space-between">
                  <Typography color="text.secondary">Доставка</Typography>
                  <Typography fontWeight={600} color={deliveryFee === 0 ? 'success.main' : 'text.primary'}>
                    {deliveryFee === 0 ? 'Бесплатно' : fmtPrice(deliveryFee)}
                  </Typography>
                </Stack>
                {promoDiscount > 0 && (
                  <Stack direction="row" justifyContent="space-between">
                    <Typography color="success.main">Скидка ({appliedPromo?.code})</Typography>
                    <Typography color="success.main" fontWeight={600}>-{fmtPrice(promoDiscount)}</Typography>
                  </Stack>
                )}
                {bonusUsed > 0 && (
                  <Stack direction="row" justifyContent="space-between">
                    <Typography color="primary.main">Бонусы</Typography>
                    <Typography color="primary.main" fontWeight={600}>-{fmtPrice(bonusUsed)}</Typography>
                  </Stack>
                )}
                <Stack direction="row" justifyContent="space-between" pt={0.75}>
                  <Typography variant="h6" fontWeight={800}>К оплате</Typography>
                  <Typography variant="h6" fontWeight={800} color="primary.main" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                    {fmtPrice(total)}
                  </Typography>
                </Stack>
                {total > 0 && (
                  <Typography variant="caption" color="success.main" fontWeight={600} textAlign="right">
                    Кэшбэк бонусами: +{fmtPrice(estimatedCashback)} (2%)
                  </Typography>
                )}
              </Stack>

              <Button
                variant="contained"
                size="large"
                fullWidth
                disabled={submitting || selectedItems.length === 0}
                onClick={handleCheckout}
                sx={{
                  py: 1.3,
                  borderRadius: '10px',
                  fontSize: 15,
                  boxShadow: `0 8px 20px ${alpha(primary, 0.25)}`,
                }}
              >
                {submitting ? <CircularProgress size={22} color="inherit" /> : t('checkout')}
              </Button>
            </Paper>
          </Grid>
        </Grid>
      )}

      {recentProducts.length > 0 && (
        <Box mt={5}>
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

      {mapOpen && (
        <Suspense fallback={null}>
          <PvzMapModal
            open={mapOpen}
            onClose={() => setMapOpen(false)}
            city={city}
            selectedPvz={pvz}
            onSelect={(loc) => setPvz(loc)}
          />
        </Suspense>
      )}
    </Container>
  );
}
