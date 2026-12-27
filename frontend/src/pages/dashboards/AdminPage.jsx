import { useCallback, useEffect, useState } from 'react';
import {
  Box,
  Button,
  Chip,
  Container,
  FormControlLabel,
  Grid,
  IconButton,
  MenuItem,
  Paper,
  Select,
  Skeleton,
  Stack,
  Switch,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import { useStore } from '../../context/StoreContext';
import { apiRequest } from '../../api/client';
import { fmtDate, fmtPrice } from '../../i18n/translations';

export function AdminPage() {
  const { user, setAuthOpen, loadBootstrap, showToast } = useStore();
  const [data, setData] = useState(null);
  const [tab, setTab] = useState(0);
  const [promoForm, setPromoForm] = useState({ code: '', type: 'percent', value: 10, minOrder: 0, newOnly: false, desc: '' });

  const loadAdmin = useCallback(async () => {
    try {
      const res = await apiRequest('/api/admin/overview');
      setData(res);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }, [showToast]);

  useEffect(() => {
    if (user?.role === 'admin') loadAdmin();
  }, [user, loadAdmin]);

  if (user?.role !== 'admin') {
    return (
      <Container maxWidth="md" sx={{ py: 8, textAlign: 'center' }}>
        <Typography variant="h5" fontWeight={800} mb={2}>
          Доступ только для администратора
        </Typography>
        <Button variant="contained" onClick={() => setAuthOpen(true)}>
          Войти как админ
        </Button>
      </Container>
    );
  }

  const handleOrderStatus = async (orderId, status) => {
    try {
      await apiRequest(`/api/admin/orders/${encodeURIComponent(orderId)}/status`, {
        method: 'POST',
        body: JSON.stringify({ status }),
      });
      await loadAdmin();
      loadBootstrap();
      showToast('Статус заказа обновлён');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleCreatePromo = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/promos', {
        method: 'POST',
        body: JSON.stringify({
          code: promoForm.code.trim().toUpperCase(),
          type: promoForm.type,
          value: Number(promoForm.value),
          minOrder: Number(promoForm.minOrder || 0),
          newOnly: Boolean(promoForm.newOnly),
          desc: promoForm.desc.trim(),
        }),
      });
      setPromoForm({ code: '', type: 'percent', value: 10, minOrder: 0, newOnly: false, desc: '' });
      await loadAdmin();
      loadBootstrap();
      showToast('Промокод сохранён');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeletePromo = async (code) => {
    try {
      await apiRequest(`/api/admin/promos/${encodeURIComponent(code)}`, { method: 'DELETE' });
      await loadAdmin();
      loadBootstrap();
      showToast('Промокод удалён', 'info');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleBadgeChange = async (prodId, badge) => {
    try {
      await apiRequest(`/api/admin/products/${encodeURIComponent(prodId)}/badge`, {
        method: 'POST',
        body: JSON.stringify({ badge: badge || null }),
      });
      await loadAdmin();
      loadBootstrap();
      showToast('Бейдж обновлён');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteProduct = async (prodId) => {
    try {
      await apiRequest(`/api/admin/products/${encodeURIComponent(prodId)}`, { method: 'DELETE' });
      await loadAdmin();
      loadBootstrap();
      showToast('Товар удалён', 'info');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleRoleToggle = async (targetUser) => {
    const newRole = targetUser.role === 'admin' ? 'user' : 'admin';
    try {
      await apiRequest(`/api/admin/users/${encodeURIComponent(targetUser.id)}/role`, {
        method: 'POST',
        body: JSON.stringify({ role: newRole }),
      });
      await loadAdmin();
      showToast(`Роль пользователя изменена на ${newRole}`);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const stats = data?.stats || {};

  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      <Typography variant="h5" fontWeight={800} mb={3}>
        Панель администратора Birklik
      </Typography>

      <Grid container spacing={2} mb={3}>
        {[
          { label: 'Выручка', value: fmtPrice(stats.totalRevenue || 0) },
          { label: 'Заказы (актив.)', value: `${stats.ordersCount || 0} (${stats.activeOrders || 0})` },
          { label: 'Товары', value: stats.productsCount || 0 },
          { label: 'Пользователи', value: stats.usersCount || 0 },
        ].map((card) => (
          <Grid item xs={6} md={3} key={card.label}>
            <Paper elevation={0} sx={{ p: 2.5, borderRadius: '12px', bgcolor: 'background.paper' }}>
              <Typography variant="caption" color="text.secondary">{card.label}</Typography>
              {data ? (
                <Typography variant="h5" fontWeight={800}>{card.value}</Typography>
              ) : (
                <Skeleton animation="wave" width="65%" height={34} />
              )}
            </Paper>
          </Grid>
        ))}
      </Grid>

      <Paper elevation={0} sx={{ p: 3, borderRadius: '12px', bgcolor: 'background.paper' }}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 3 }} variant="scrollable">
          <Tab label={`Заказы (${data?.orders?.length || 0})`} />
          <Tab label={`Товары (${data?.products?.length || 0})`} />
          <Tab label={`Промокоды (${data?.promos?.length || 0})`} />
          <Tab label={`Пользователи (${data?.users?.length || 0})`} />
        </Tabs>

        {tab === 0 && (
          <Stack spacing={1.5}>
            {(data?.orders || []).length === 0 ? (
              <Typography color="text.secondary">Заказов пока нет.</Typography>
            ) : (
              (data?.orders || []).map((ord) => (
                <Stack key={ord.id} direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={1.5} sx={{ p: 2, borderRadius: '10px', bgcolor: 'action.hover' }}>
                  <Box>
                    <Typography fontWeight={700}>#{ord.id} — {ord.userEmail || ord.userName}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {fmtDate(ord.date)} · {fmtPrice(ord.total)} · {ord.pickupPoint}
                    </Typography>
                  </Box>
                  <Select size="small" value={ord.status} onChange={(e) => handleOrderStatus(ord.id, e.target.value)}>
                    <MenuItem value="processing">В обработке</MenuItem>
                    <MenuItem value="shipping">В пути</MenuItem>
                    <MenuItem value="delivered">Доставлен</MenuItem>
                    <MenuItem value="cancelled">Отменён</MenuItem>
                  </Select>
                </Stack>
              ))
            )}
          </Stack>
        )}

        {tab === 1 && (
          <Stack spacing={1.2}>
            {(data?.products || []).map((p) => (
              <Stack key={p.id} direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={1.5} sx={{ p: 1.5, borderRadius: '10px', bgcolor: 'action.hover' }}>
                <Stack direction="row" spacing={1.5} alignItems="center" sx={{ minWidth: 0 }}>
                  <Box component="img" src={p.img} alt={p.name} sx={{ width: 44, height: 44, borderRadius: '8px', objectFit: 'cover' }} />
                  <Box sx={{ minWidth: 0 }}>
                    <Typography fontWeight={700} variant="body2" noWrap>{p.name}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {p.cat} · {fmtPrice(p.price)} · Остаток: {p.stock}
                    </Typography>
                  </Box>
                </Stack>
                <Stack direction="row" spacing={1} alignItems="center">
                  <Select
                    size="small"
                    displayEmpty
                    value={p.badge || ''}
                    onChange={(e) => handleBadgeChange(p.id, e.target.value)}
                    sx={{ minWidth: 120 }}
                  >
                    <MenuItem value="">Без бейджа</MenuItem>
                    <MenuItem value="Хит">Хит</MenuItem>
                    <MenuItem value="Новинка">Новинка</MenuItem>
                    <MenuItem value="Sale">Sale</MenuItem>
                  </Select>
                  <IconButton color="error" size="small" onClick={() => handleDeleteProduct(p.id)} aria-label="Delete product">
                    <DeleteOutlineIcon />
                  </IconButton>
                </Stack>
              </Stack>
            ))}
          </Stack>
        )}

        {tab === 2 && (
          <Grid container spacing={3}>
            <Grid item xs={12} md={4}>
              <Box component="form" onSubmit={handleCreatePromo}>
                <Stack spacing={1.5}>
                  <TextField required label="Код" value={promoForm.code} onChange={(e) => setPromoForm({ ...promoForm, code: e.target.value.toUpperCase() })} />
                  <TextField select label="Тип" value={promoForm.type} onChange={(e) => setPromoForm({ ...promoForm, type: e.target.value })}>
                    <MenuItem value="percent">Процент (%)</MenuItem>
                    <MenuItem value="fixed">Фиксированная (UZS)</MenuItem>
                  </TextField>
                  <TextField required type="number" label="Значение" value={promoForm.value} onChange={(e) => setPromoForm({ ...promoForm, value: e.target.value })} />
                  <TextField type="number" label="Мин. сумма" value={promoForm.minOrder} onChange={(e) => setPromoForm({ ...promoForm, minOrder: e.target.value })} />
                  <TextField label="Описание" value={promoForm.desc} onChange={(e) => setPromoForm({ ...promoForm, desc: e.target.value })} />
                  <FormControlLabel
                    control={<Switch checked={promoForm.newOnly} onChange={(e) => setPromoForm({ ...promoForm, newOnly: e.target.checked })} />}
                    label="Только для новых"
                  />
                  <Button type="submit" variant="contained">Сохранить промокод</Button>
                </Stack>
              </Box>
            </Grid>
            <Grid item xs={12} md={8}>
              <Stack spacing={1}>
                {(data?.promos || []).map((pr) => (
                  <Stack key={pr.code} direction="row" justifyContent="space-between" alignItems="center" sx={{ p: 1.5, borderRadius: '10px', bgcolor: 'action.hover' }}>
                    <Box>
                      <Typography fontWeight={700}>{pr.code}</Typography>
                      <Typography variant="caption" color="text.secondary">{pr.desc}</Typography>
                    </Box>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Chip size="small" label={pr.type === 'percent' ? `${pr.value}%` : fmtPrice(pr.value)} />
                      {pr.newOnly && <Chip size="small" label="Новые" color="info" variant="outlined" />}
                      <IconButton size="small" color="error" onClick={() => handleDeletePromo(pr.code)} aria-label="Delete promo">
                        <DeleteOutlineIcon fontSize="small" />
                      </IconButton>
                    </Stack>
                  </Stack>
                ))}
              </Stack>
            </Grid>
          </Grid>
        )}

        {tab === 3 && (
          <Stack spacing={1}>
            {(data?.users || []).map((u) => (
              <Stack key={u.id} direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={1} sx={{ p: 1.5, borderRadius: '10px', bgcolor: 'action.hover' }}>
                <Box>
                  <Typography fontWeight={600}>{u.name} {u.surname} ({u.email})</Typography>
                  <Typography variant="caption" color="text.secondary">{u.phone} · Бонусы: {fmtPrice(u.bonus || 0)}</Typography>
                </Box>
                <Stack direction="row" spacing={1} alignItems="center">
                  <Chip size="small" label={u.role === 'admin' ? 'Admin' : 'Buyer'} color={u.role === 'admin' ? 'primary' : 'default'} />
                  {String(u.id) !== String(user.id) && (
                    <Button size="small" variant="outlined" onClick={() => handleRoleToggle(u)}>
                      {u.role === 'admin' ? 'Снять admin' : 'Сделать admin'}
                    </Button>
                  )}
                </Stack>
              </Stack>
            ))}
          </Stack>
        )}
      </Paper>
    </Container>
  );
}
