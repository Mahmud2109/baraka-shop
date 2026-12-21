import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Chip,
  Container,
  Grid,
  MenuItem,
  Paper,
  Select,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import { useStore } from '../context/StoreContext';
import { apiRequest } from '../api/client';
import { fmtPrice } from '../i18n/translations';

export function AdminPage() {
  const { user, setAuthOpen, showToast } = useStore();
  const [data, setData] = useState(null);
  const [tab, setTab] = useState(0);
  const [promoForm, setPromoForm] = useState({ code: '', type: 'pct', val: 10, minSum: 0, desc: '' });

  const loadAdmin = async () => {
    try {
      const res = await apiRequest('/api/admin/overview');
      setData(res);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  useEffect(() => {
    if (user?.role === 'admin') loadAdmin();
  }, [user]);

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
      await apiRequest(`/api/admin/orders/${orderId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      loadAdmin();
      showToast('Статус обновлён');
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
          ...promoForm,
          val: Number(promoForm.val),
          minSum: Number(promoForm.minSum || 0),
        }),
      });
      setPromoForm({ code: '', type: 'pct', val: 10, minSum: 0, desc: '' });
      loadAdmin();
      showToast('Промокод сохранён');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const stats = data?.stats || {};

  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      <Typography variant="h5" fontWeight={800} mb={3}>
        Панель администратора BarakaShop
      </Typography>

      <Grid container spacing={2} mb={3}>
        {[
          { label: 'Выручка', value: fmtPrice(stats.revenue || 0) },
          { label: 'Заказы', value: stats.orders || 0 },
          { label: 'Товары', value: stats.products || 0 },
          { label: 'Пользователи', value: stats.users || 0 },
        ].map((card) => (
          <Grid item xs={6} md={3} key={card.label}>
            <Paper elevation={0} sx={{ p: 2.5, borderRadius: 3.5, bgcolor: 'background.paper' }}>
              <Typography variant="caption" color="text.secondary">{card.label}</Typography>
              <Typography variant="h5" fontWeight={800}>{card.value}</Typography>
            </Paper>
          </Grid>
        ))}
      </Grid>

      <Paper elevation={0} sx={{ p: 3, borderRadius: 4, bgcolor: 'background.paper' }}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 3 }}>
          <Tab label={`Заказы (${data?.orders?.length || 0})`} />
          <Tab label={`Промокоды (${data?.promos?.length || 0})`} />
          <Tab label={`Пользователи (${data?.users?.length || 0})`} />
        </Tabs>

        {tab === 0 && (
          <Stack spacing={1.5}>
            {(data?.orders || []).map((ord) => (
              <Stack key={ord.id} direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} sx={{ p: 2, borderRadius: 2.5, bgcolor: 'action.hover' }}>
                <Box>
                  <Typography fontWeight={700}>#{ord.id} — {ord.userEmail}</Typography>
                  <Typography variant="caption" color="text.secondary">{ord.date} · {fmtPrice(ord.total)}</Typography>
                </Box>
                <Select size="small" value={ord.status} onChange={(e) => handleOrderStatus(ord.id, e.target.value)}>
                  <MenuItem value="Готовится">Готовится</MenuItem>
                  <MenuItem value="В пути">В пути</MenuItem>
                  <MenuItem value="Доставлен">Доставлен</MenuItem>
                  <MenuItem value="Отменён">Отменён</MenuItem>
                </Select>
              </Stack>
            ))}
          </Stack>
        )}

        {tab === 1 && (
          <Grid container spacing={3}>
            <Grid item xs={12} md={4}>
              <Box component="form" onSubmit={handleCreatePromo}>
                <Stack spacing={1.5}>
                  <TextField required label="Код" value={promoForm.code} onChange={(e) => setPromoForm({ ...promoForm, code: e.target.value.toUpperCase() })} />
                  <TextField select label="Тип" value={promoForm.type} onChange={(e) => setPromoForm({ ...promoForm, type: e.target.value })}>
                    <MenuItem value="pct">Процент (%)</MenuItem>
                    <MenuItem value="fixed">Фиксированная (UZS)</MenuItem>
                  </TextField>
                  <TextField required type="number" label="Значение" value={promoForm.val} onChange={(e) => setPromoForm({ ...promoForm, val: e.target.value })} />
                  <TextField type="number" label="Мин. сумма" value={promoForm.minSum} onChange={(e) => setPromoForm({ ...promoForm, minSum: e.target.value })} />
                  <Button type="submit" variant="contained">Добавить промокод</Button>
                </Stack>
              </Box>
            </Grid>
            <Grid item xs={12} md={8}>
              <Stack spacing={1}>
                {(data?.promos || []).map((pr) => (
                  <Stack key={pr.code} direction="row" justifyContent="space-between" sx={{ p: 1.5, borderRadius: 2, bgcolor: 'action.hover' }}>
                    <Typography fontWeight={700}>{pr.code}</Typography>
                    <Chip size="small" label={pr.type === 'pct' ? `${pr.val}%` : fmtPrice(pr.val)} />
                  </Stack>
                ))}
              </Stack>
            </Grid>
          </Grid>
        )}

        {tab === 2 && (
          <Stack spacing={1}>
            {(data?.users || []).map((u) => (
              <Stack key={u.id} direction="row" justifyContent="space-between" sx={{ p: 1.5, borderRadius: 2, bgcolor: 'action.hover' }}>
                <Typography fontWeight={600}>{u.name || 'User'} ({u.email})</Typography>
                <Chip size="small" label={u.role === 'admin' ? 'Admin' : 'Buyer'} color={u.role === 'admin' ? 'primary' : 'default'} />
              </Stack>
            ))}
          </Stack>
        )}
      </Paper>
    </Container>
  );
}
