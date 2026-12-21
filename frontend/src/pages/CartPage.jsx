import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Checkbox,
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
  const [successOrder, setSuccessOrder] = useState(null);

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

  const promoDiscount = useMemo(() => {
    if (!appliedPromo) return 0;
    if (appliedPromo.minSum && subtotal < appliedPromo.minSum) return 0;
    if (appliedPromo.type === 'pct') return Math.round((subtotal * appliedPromo.val) / 100);
    return Math.min(subtotal, appliedPromo.val);
  }, [appliedPromo, subtotal]);

  const bonusAvailable = user?.bonus || 0;
  const bonusUsed = useBonus ? Math.min(bonusAvailable, Math.max(0, subtotal - promoDiscount)) : 0;
  const total = Math.max(0, subtotal - promoDiscount - bonusUsed);

  const recentProducts = useMemo(
    () => recentIds.map((id) => products.find((p) => p.id === id)).filter(Boolean).slice(0, 4),
    [recentIds, products]
  );

  const handleApplyPromo = () => {
    const code = promoInput.trim().toUpperCase();
    const found = promos[code];
    if (!found) {
      setPromoErr('Промокод не найден (попробуйте UZUM10, SALE50, FIRST)');
      return;
    }
    if (found.minSum && subtotal < found.minSum) {
      setPromoErr(`Минимальная сумма заказа: ${fmtPrice(found.minSum)}`);
      return;
    }
    setPromoErr('');
    setAppliedPromo(found);
    showToast(`Промокод ${found.code} применён!`);
  };

  const handleCheckout = async () => {
    if (!user) return setAuthOpen(true);
    if (selectedItems.length === 0) return showToast('Выберите товары для заказа', 'warning');

    const address =
      deliveryType === 'pvz'
        ? pvz || (CITIES_PVZ[city] || [])[0] || city
        : courierAddr.trim() || `${city}, курьер`;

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
          address,
          payMethod,
          useBonus,
        }),
      });

      setOrders((prev) => [res.order, ...prev]);
      const remaining = cart.filter((i) => !i.checked);
      setCart(remaining);
      persistCart(remaining);
      setAppliedPromo(null);
      setPromoInput('');
      setSuccessOrder(res.order);
      if (typeof res.bonus === 'number') {
        setUser((prev) => (prev ? { ...prev, bonus: res.bonus } : prev));
      }
      showToast('Заказ успешно оформлен!');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (successOrder) {
    return (
      <Container maxWidth="lg" sx={{ py: 5 }}>
        <Paper elevation={0} sx={{ p: 4, borderRadius: 4, textAlign: 'center', bgcolor: 'background.paper', mb: 4 }}>
          <Typography variant="h4" fontWeight={800} gutterBottom>
            Заказ #{successOrder.id} оформлен!
          </Typography>
          <Typography color="text.secondary" mb={2}>
            Код получения в ПВЗ: <strong>{successOrder.pickupCode}</strong> · Итого: {fmtPrice(successOrder.total)}
          </Typography>
          <Stack direction="row" spacing={2} justifyContent="center">
            <Button variant="contained" startIcon={<QrCode2Icon />} onClick={() => setQrOrder(successOrder)}>
              Показать QR-код
            </Button>
            <Button variant="outlined" onClick={() => navigate('/profile')}>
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
        <Paper elevation={0} sx={{ p: 6, textAlign: 'center', borderRadius: 4, bgcolor: 'background.paper', mb: 4 }}>
          <Typography variant="h6" mb={1}>
            {t('emptyCart')}
          </Typography>
          <Button variant="contained" onClick={() => navigate('/catalog')}>
            {t('goCatalog')}
          </Button>
        </Paper>
      ) : (
        <Grid container spacing={3}>
          <Grid item xs={12} lg={8}>
            <Paper elevation={0} sx={{ p: 2.5, borderRadius: 4, bgcolor: 'background.paper' }}>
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
                        alt={product.title}
                        onClick={() => navigate(`/product/${product.id}`)}
                        sx={{ width: 76, height: 76, borderRadius: 2, objectFit: 'cover', cursor: 'pointer' }}
                      />
                      <Box>
                        <Typography fontWeight={700} sx={{ cursor: 'pointer' }} onClick={() => navigate(`/product/${product.id}`)}>
                          {product.title}
                        </Typography>
                        {variant && (
                          <Typography variant="caption" color="text.secondary" display="block">
                            Вариант: {variant}
                          </Typography>
                        )}
                        <Typography variant="body2" color="primary.main" fontWeight={700} mt={0.5}>
                          {fmtPrice(product.price * qty)}
                        </Typography>
                      </Box>
                    </Stack>

                    <Stack direction="row" spacing={1} alignItems="center">
                      <IconButton size="small" onClick={() => changeCartQty(id, -1)}>
                        <RemoveIcon fontSize="small" />
                      </IconButton>
                      <Typography fontWeight={700} minWidth={24} textAlign="center">
                        {qty}
                      </Typography>
                      <IconButton size="small" onClick={() => changeCartQty(id, 1)}>
                        <AddIcon fontSize="small" />
                      </IconButton>
                      <IconButton color="error" onClick={() => removeFromCart(id)}>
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
            <Paper elevation={0} sx={{ p: 3, borderRadius: 4, bgcolor: 'background.paper' }}>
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
                    label="Выберите ПВЗ"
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
                  <TextField
                    size="small"
                    label="Адрес доставки"
                    placeholder="Улица, дом, квартира"
                    value={courierAddr}
                    onChange={(e) => setCourierAddr(e.target.value)}
                  />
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
                    placeholder="Промокод (UZUM10)"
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
                    label={`Списать бонусы (${fmtPrice(bonusAvailable)})`}
                  />
                )}
              </Stack>

              <Divider sx={{ my: 2 }} />
              <Stack spacing={1} mb={2.5}>
                <Stack direction="row" justifyContent="space-between">
                  <Typography color="text.secondary">Товары ({selectedItems.length})</Typography>
                  <Typography fontWeight={600}>{fmtPrice(subtotal)}</Typography>
                </Stack>
                {promoDiscount > 0 && (
                  <Stack direction="row" justifyContent="space-between">
                    <Typography color="success.main">Скидка</Typography>
                    <Typography color="success.main">-{fmtPrice(promoDiscount)}</Typography>
                  </Stack>
                )}
                {bonusUsed > 0 && (
                  <Stack direction="row" justifyContent="space-between">
                    <Typography color="primary.main">Бонусы</Typography>
                    <Typography color="primary.main">-{fmtPrice(bonusUsed)}</Typography>
                  </Stack>
                )}
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="h6" fontWeight={800}>К оплате</Typography>
                  <Typography variant="h6" fontWeight={800} color="primary.main">{fmtPrice(total)}</Typography>
                </Stack>
              </Stack>

              <Button variant="contained" size="large" fullWidth onClick={handleCheckout}>
                {t('checkout')}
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
