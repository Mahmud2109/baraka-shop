import { useEffect, useMemo, useState } from 'react';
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
  Paper,
  Stack,
  Switch,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import QrCode2Icon from '@mui/icons-material/QrCode2';
import { useStore } from '../context/StoreContext';
import { CITIES_PVZ, fmtPrice } from '../i18n/translations';
import { apiRequest } from '../api/client';
import ProductCard from '../components/ProductCard';

export function CartPage() {
  const navigate = useNavigate();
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

  if (successOrder) {
    return (
      <Container maxWidth="lg" sx={{ py: 5 }}>
        <Paper elevation={0} sx={{ p: 4, borderRadius: '12px', textAlign: 'center', bgcolor: 'background.paper', mb: 4 }}>
          <Typography variant="h4" fontWeight={800} gutterBottom>
            Заказ #{successOrder.id} оформлен!
          </Typography>
          <Typography color="text.secondary" mb={1}>
            Код получения: <strong>{successOrder.pickupCode}</strong> · Итого: <strong>{fmtPrice(successOrder.total)}</strong>
          </Typography>
          {successOrder.earnedBonus > 0 && (
            <Typography variant="body2" color="success.main" fontWeight={600} mb={2.5}>
              Начислено бонусов: +{fmtPrice(successOrder.earnedBonus)}
            </Typography>
          )}
          <Stack direction="row" spacing={2} justifyContent="center" flexWrap="wrap" gap={1}>
            <Button variant="contained" startIcon={<QrCode2Icon />} onClick={() => setQrOrder(successOrder)}>
              Показать QR-код
            </Button>
            <Button variant="outlined" onClick={() => navigate('/profile?tab=orders')}>
              Мои заказы
            </Button>
          </Stack>
        </Paper>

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
    <Container maxWidth="xl" sx={{ py: 3 }}>
      <Typography variant="h5" fontWeight={800} mb={3}>
        {t('cart')} ({detailedCart.length})
      </Typography>

      {detailedCart.length === 0 ? (
        <Paper elevation={0} sx={{ p: 6, textAlign: 'center', borderRadius: '12px', bgcolor: 'background.paper', mb: 4 }}>
          <Typography variant="h6" mb={2}>
            {t('emptyCart')}
          </Typography>
          <Button variant="contained" onClick={() => navigate('/catalog')}>
            {t('goCatalog')}
          </Button>
        </Paper>
      ) : (
        <Grid container spacing={3}>
          <Grid item xs={12} lg={8}>
            <Paper elevation={0} sx={{ p: 2.5, borderRadius: '12px', bgcolor: 'background.paper' }}>
              <FormControlLabel
                control={
                  <Checkbox
                    checked={detailedCart.length > 0 && detailedCart.every((i) => i.checked)}
                    onChange={(e) => toggleSelectAllCart(e.target.checked)}
                  />
                }
                label="Выбрать все"
              />
              <Divider sx={{ my: 1.5 }} />
              <Stack spacing={2}>
                {detailedCart.map(({ id, qty, checked, variant, product }) => (
                  <Stack
                    key={id}
                    direction={{ xs: 'column', sm: 'row' }}
                    alignItems={{ sm: 'center' }}
                    justifyContent="space-between"
                    spacing={2}
                    sx={{ py: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}
                  >
                    <Stack direction="row" spacing={1.5} alignItems="center">
                      <Checkbox checked={Boolean(checked)} onChange={() => toggleCartItem(id)} />
                      <Box
                        component="img"
                        src={product.img}
                        alt={product.name}
                        onClick={() => navigate(`/product/${product.id}`)}
                        sx={{ width: 76, height: 76, borderRadius: '8px', objectFit: 'cover', cursor: 'pointer', flexShrink: 0 }}
                      />
                      <Box>
                        <Typography fontWeight={700} sx={{ cursor: 'pointer' }} onClick={() => navigate(`/product/${product.id}`)}>
                          {product.name}
                        </Typography>
                        {variant && (
                          <Typography variant="caption" color="text.secondary" display="block">
                            Вариант: {variant}
                          </Typography>
                        )}
                        <Typography variant="body2" color="primary.main" fontWeight={700} mt={0.5}>
                          {fmtPrice(product.price * qty)}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          В наличии: {product.stock} {t('pcs')}
                        </Typography>
                      </Box>
                    </Stack>

                    <Stack direction="row" spacing={1} alignItems="center">
                      <IconButton size="small" onClick={() => changeCartQty(id, -1)} aria-label="Decrease quantity">
                        <RemoveIcon fontSize="small" />
                      </IconButton>
                      <Typography fontWeight={700} minWidth={24} textAlign="center">
                        {qty}
                      </Typography>
                      <IconButton
                        size="small"
                        disabled={qty >= product.stock}
                        onClick={() => changeCartQty(id, 1)}
                        aria-label="Increase quantity"
                      >
                        <AddIcon fontSize="small" />
                      </IconButton>
                      <IconButton color="error" onClick={() => removeFromCart(id)} aria-label="Remove item">
                        <DeleteOutlineIcon />
                      </IconButton>
                    </Stack>
                  </Stack>
                ))}
              </Stack>
            </Paper>
          </Grid>

          {/* Summary */}
          <Grid item xs={12} lg={4}>
            <Paper elevation={0} sx={{ p: 3, borderRadius: '12px', bgcolor: 'background.paper' }}>
              <Typography variant="h6" fontWeight={800} mb={2}>
                Итого
              </Typography>

              <Stack spacing={1.5} mb={2}>
                <ToggleButtonGroup
                  fullWidth
                  size="small"
                  exclusive
                  value={deliveryType}
                  onChange={(_, v) => v && setDeliveryType(v)}
                >
                  <ToggleButton value="pvz">Пункт выдачи (ПВЗ)</ToggleButton>
                  <ToggleButton value="courier">Курьер</ToggleButton>
                </ToggleButtonGroup>

                {deliveryType === 'pvz' ? (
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
                ) : (
                  <>
                    <TextField
                      size="small"
                      label={`Адрес доставки (${city})`}
                      placeholder="Улица, дом, квартира"
                      value={courierAddr}
                      onChange={(e) => setCourierAddr(e.target.value)}
                    />
                    {subtotal > 0 && subtotal < 500000 && (
                      <Typography variant="caption" color="text.secondary">
                        Бесплатная доставка курьером от {fmtPrice(500000)}
                      </Typography>
                    )}
                  </>
                )}

                <ToggleButtonGroup
                  fullWidth
                  size="small"
                  exclusive
                  value={payMethod}
                  onChange={(_, v) => v && setPayMethod(v)}
                >
                  <ToggleButton value="card">Uzcard/Humo</ToggleButton>
                  <ToggleButton value="cash">Наличными</ToggleButton>
                  <ToggleButton value="installment">Рассрочка</ToggleButton>
                </ToggleButtonGroup>

                <Stack direction="row" spacing={1}>
                  <TextField
                    size="small"
                    fullWidth
                    placeholder="Промокод (BIRKLIK10)"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                  />
                  <Button variant="outlined" onClick={handleApplyPromo}>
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
                  <Typography fontWeight={600}>{fmtPrice(subtotal)}</Typography>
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
                    <Typography color="success.main">-{fmtPrice(promoDiscount)}</Typography>
                  </Stack>
                )}
                {bonusUsed > 0 && (
                  <Stack direction="row" justifyContent="space-between">
                    <Typography color="primary.main">Бонусы</Typography>
                    <Typography color="primary.main">-{fmtPrice(bonusUsed)}</Typography>
                  </Stack>
                )}
                <Stack direction="row" justifyContent="space-between" pt={0.5}>
                  <Typography variant="h6" fontWeight={800}>К оплате</Typography>
                  <Typography variant="h6" fontWeight={800} color="primary.main">{fmtPrice(total)}</Typography>
                </Stack>
                {total > 0 && (
                  <Typography variant="caption" color="success.main" textAlign="right">
                    Кэшбэк бонусами: +{fmtPrice(estimatedCashback)} (2%)
                  </Typography>
                )}
              </Stack>

              <Button variant="contained" size="large" fullWidth disabled={submitting || selectedItems.length === 0} onClick={handleCheckout}>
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
    </Container>
  );
}
