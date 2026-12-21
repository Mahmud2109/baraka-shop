import { useState } from 'react';
import {
  Box,
  Button,
  Chip,
  Container,
  Grid,
  MenuItem,
  Paper,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import QrCode2Icon from '@mui/icons-material/QrCode2';
import { useStore } from '../context/StoreContext';
import { apiRequest } from '../api/client';
import { fmtPrice } from '../i18n/translations';
import ProductCard from '../components/ProductCard';

export function ProfilePage() {
  const { user, setUser, orders, products, wishlist, setAuthOpen, setQrOrder, logout, showToast, t } = useStore();
  const [tab, setTab] = useState(0);
  const [form, setForm] = useState({
    name: user?.name || '',
    surname: user?.surname || '',
    phone: user?.phone || '',
    gender: user?.gender || '',
    birthdate: user?.birthdate || '',
  });

  if (!user) {
    return (
      <Container maxWidth="md" sx={{ py: 8, textAlign: 'center' }}>
        <Typography variant="h5" fontWeight={800} mb={2}>
          Войдите в аккаунт
        </Typography>
        <Button variant="contained" onClick={() => setAuthOpen(true)}>
          {t('loginBtn')}
        </Button>
      </Container>
    );
  }

  const wishProducts = products.filter((p) => wishlist.includes(p.id));

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      const res = await apiRequest('/api/user/profile', {
        method: 'PUT',
        body: JSON.stringify(form),
      });
      setUser(res.user);
      showToast('Профиль сохранён');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <Container maxWidth="lg" sx={{ py: 3 }}>
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} mb={3} spacing={2}>
        <Box>
          <Typography variant="h5" fontWeight={800}>
            {user.name || user.email}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Бонусы Baraka: <strong>{fmtPrice(user.bonus || 0)}</strong>
          </Typography>
        </Box>
        <Button variant="outlined" color="error" onClick={logout}>
          Выйти
        </Button>
      </Stack>

      <Paper elevation={0} sx={{ p: 3, borderRadius: 4, bgcolor: 'background.paper' }}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 3 }} variant="scrollable">
          <Tab label="Мои данные" />
          <Tab label={`Мои заказы (${orders.length})`} />
          <Tab label={`Избранное (${wishProducts.length})`} />
        </Tabs>

        {tab === 0 && (
          <Box component="form" onSubmit={handleSaveProfile} maxWidth={520}>
            <Stack spacing={2}>
              <TextField label="Имя" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              <TextField label="Фамилия" value={form.surname} onChange={(e) => setForm({ ...form, surname: e.target.value })} />
              <TextField label="Телефон" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              <TextField select label="Пол" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                <MenuItem value="">Не указан</MenuItem>
                <MenuItem value="male">Мужской</MenuItem>
                <MenuItem value="female">Женский</MenuItem>
              </TextField>
              <TextField type="date" label="Дата рождения" InputLabelProps={{ shrink: true }} value={form.birthdate} onChange={(e) => setForm({ ...form, birthdate: e.target.value })} />
              <Button type="submit" variant="contained">
                Сохранить изменения
              </Button>
            </Stack>
          </Box>
        )}

        {tab === 1 && (
          <Stack spacing={2}>
            {orders.length === 0 ? (
              <Typography color="text.secondary">У вас пока нет заказов</Typography>
            ) : (
              orders.map((ord) => (
                <Paper key={ord.id} variant="outlined" sx={{ p: 2, borderRadius: 3 }}>
                  <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" spacing={1}>
                    <Box>
                      <Typography fontWeight={800}>Заказ #{ord.id}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {ord.date} · {ord.address}
                      </Typography>
                    </Box>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Chip size="small" label={ord.status} color="primary" />
                      <Typography fontWeight={800}>{fmtPrice(ord.total)}</Typography>
                      <Button size="small" startIcon={<QrCode2Icon />} onClick={() => setQrOrder(ord)}>
                        QR
                      </Button>
                    </Stack>
                  </Stack>
                </Paper>
              ))
            )}
          </Stack>
        )}

        {tab === 2 && (
          <Grid container spacing={2}>
            {wishProducts.map((p) => (
              <Grid item xs={6} sm={4} md={3} key={p.id}>
                <ProductCard product={p} />
              </Grid>
            ))}
          </Grid>
        )}
      </Paper>
    </Container>
  );
}
