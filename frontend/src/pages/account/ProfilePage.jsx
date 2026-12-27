import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Divider,
  Grid,
  IconButton,
  MenuItem,
  Paper,
  Stack,
  Tab,
  Tabs,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import QrCode2Icon from '@mui/icons-material/QrCode2';
import CardGiftcardOutlinedIcon from '@mui/icons-material/CardGiftcardOutlined';
import LogoutIcon from '@mui/icons-material/Logout';
import TelegramIcon from '@mui/icons-material/Telegram';
import { useStore } from '../../context/StoreContext';
import { apiRequest } from '../../api/client';
import { ORDER_STATUS_META, PAYMENT_METHOD_LABELS, fmtDate, fmtPrice } from '../../i18n/translations';
import ProductCard from '../../components/catalog/ProductCard';

const isSyntheticEmail = (val) => {
  const s = String(val || '').trim().toLowerCase();
  return !s || s.endsWith('@telegram.birklik.uz') || s.startsWith('tg_');
};

const isSyntheticPhone = (val) => {
  const s = String(val || '').trim().toLowerCase();
  return !s || s.startsWith('tg_') || s.startsWith('g_');
};

export function ProfilePage() {
  const {
    user,
    setUser,
    orders,
    setOrders,
    products,
    loadBootstrap,
    wishlist,
    setAuthOpen,
    setQrOrder,
    logout,
    showToast,
    t,
  } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') === 'orders' ? 1 : searchParams.get('tab') === 'wishlist' ? 2 : searchParams.get('tab') === 'security' ? 3 : 0;
  const [tab, setTab] = useState(initialTab);
  const [form, setForm] = useState({
    name: user?.name || '',
    surname: user?.surname || '',
    phone: isSyntheticPhone(user?.phone) ? '' : user.phone,
    email: isSyntheticEmail(user?.email) ? '' : user.email,
    gender: user?.gender || '',
    birthdate: user?.birthdate || '',
  });
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });
  const [tgLinkPending, setTgLinkPending] = useState(null);
  const [tgBusy, setTgBusy] = useState(false);
  const tgPollRef = useRef(null);

  useEffect(() => () => {
    if (tgPollRef.current) clearInterval(tgPollRef.current);
  }, []);

  const handleLinkTelegram = async () => {
    setTgBusy(true);
    try {
      const res = await apiRequest('/api/auth/telegram/start', {
        method: 'POST',
        body: JSON.stringify({ mode: 'link' }),
      });
      setTgLinkPending({ code: res.code, deepLink: res.deepLink });
      window.open(res.deepLink, '_blank', 'noopener,noreferrer');
      tgPollRef.current = setInterval(async () => {
        try {
          const st = await apiRequest(`/api/auth/telegram/status/${encodeURIComponent(res.code)}`);
          if (st.status === 'verified' && st.user) {
            clearInterval(tgPollRef.current);
            tgPollRef.current = null;
            setTgLinkPending(null);
            setTgBusy(false);
            setUser(st.user);
            showToast('Telegram ulandi! Endi bildirishnomalar botdan keladi.');
          } else if (st.status === 'expired' || st.status === 'not_found') {
            clearInterval(tgPollRef.current);
            tgPollRef.current = null;
            setTgLinkPending(null);
            setTgBusy(false);
          }
        } catch {
          // ignore transient poll error
        }
      }, 2000);
    } catch (err) {
      setTgBusy(false);
      showToast(err.message, 'error');
    }
  };

  const handleUnlinkTelegram = async () => {
    try {
      const res = await apiRequest('/api/auth/telegram/unlink', { method: 'POST' });
      setUser(res.user);
      showToast('Telegram uzildi', 'info');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  // Keep form synchronized when user loads asynchronously
  useEffect(() => {
    if (user) {
      setForm({
        name: user.name || '',
        surname: user.surname || '',
        phone: isSyntheticPhone(user.phone) ? '' : user.phone,
        email: isSyntheticEmail(user.email) ? '' : user.email,
        gender: user.gender || '',
        birthdate: user.birthdate || '',
      });
    }
  }, [user]);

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
  const cleanEmail = isSyntheticEmail(user.email) ? '' : user.email;
  const cleanPhone = isSyntheticPhone(user.phone) ? '' : user.phone;
  const contactLine = [cleanEmail, cleanPhone].filter(Boolean).join(' · ')
    || (user.telegramUsername ? `@${user.telegramUsername}` : '');
  const hasRealContacts = Boolean(cleanEmail && cleanPhone);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    const cleanedPhone = form.phone.replace(/[\s\-()]+/g, '').trim();
    const cleanedEmail = form.email.trim();
    if (cleanedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanedEmail)) {
      showToast('Введите корректный Email', 'error');
      return;
    }
    if (cleanedPhone && !/^\+998\d{9}$/.test(cleanedPhone)) {
      showToast('Телефон должен быть в формате +998901234567', 'error');
      return;
    }
    try {
      const payload = {
        name: form.name,
        surname: form.surname,
        gender: form.gender,
        birthdate: form.birthdate,
      };
      if (cleanedEmail || !isSyntheticEmail(user.email)) payload.email = cleanedEmail;
      if (cleanedPhone || !isSyntheticPhone(user.phone)) payload.phone = cleanedPhone;
      const res = await apiRequest('/api/auth/profile', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      setUser(res.user);
      showToast('Профиль сохранён');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    try {
      const res = await apiRequest('/api/auth/password', {
        method: 'POST',
        body: JSON.stringify(pwForm),
      });
      if (res.token) localStorage.setItem('zilqa_token', res.token);
      setPwForm({ currentPassword: '', newPassword: '' });
      showToast('Пароль успешно изменён');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleCancelOrder = async (orderId) => {
    try {
      const res = await apiRequest(`/api/orders/${encodeURIComponent(orderId)}/cancel`, {
        method: 'POST',
      });
      setOrders((prev) => prev.map((o) => (o.id === orderId ? res.order : o)));
      if (typeof res.bonus === 'number') {
        setUser((prev) => (prev ? { ...prev, bonus: res.bonus } : prev));
      }
      loadBootstrap();
      showToast('Заказ отменён, бонусы и остаток возвращены', 'info');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 2.5, md: 3.5 } }}>
      <Paper
        elevation={0}
        sx={{
          position: 'relative',
          p: { xs: 2, sm: 3 },
          mb: 2.5,
          borderRadius: '18px',
          bgcolor: 'background.paper',
        }}
      >
        <Tooltip title={t('logout')}>
          <IconButton
            color="error"
            onClick={logout}
            aria-label={t('logout')}
            sx={{
              display: { xs: 'inline-flex', sm: 'none' },
              position: 'absolute',
              top: 12,
              right: 12,
              width: 36,
              height: 36,
              borderRadius: '10px',
              border: '1px solid',
              borderColor: 'error.main',
              bgcolor: 'rgba(239, 68, 68, 0.08)',
            }}
          >
            <LogoutIcon sx={{ fontSize: 18 }} />
          </IconButton>
        </Tooltip>

        <Button
          variant="outlined"
          color="error"
          size="small"
          startIcon={<LogoutIcon sx={{ fontSize: 17 }} />}
          onClick={logout}
          sx={{
            display: { xs: 'none', sm: 'inline-flex' },
            position: 'absolute',
            top: 22,
            right: 24,
            borderRadius: '10px',
            px: 1.75,
          }}
        >
          {t('logout')}
        </Button>

        <Stack direction="row" spacing={{ xs: 1.5, sm: 2 }} alignItems="center" sx={{ pr: { xs: 5.5, sm: 14 } }}>
          <Avatar
            sx={{
              width: { xs: 52, sm: 60 },
              height: { xs: 52, sm: 60 },
              borderRadius: '15px',
              fontSize: { xs: 20, sm: 22 },
              fontWeight: 800,
              flexShrink: 0,
              background: (theme) => `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.primary.dark})`,
              color: 'primary.contrastText',
            }}
          >
            {(user.name || cleanEmail || user.telegramUsername || 'U')[0].toUpperCase()}
          </Avatar>
          <Box sx={{ minWidth: 0 }}>
            <Typography
              variant="h5"
              component="h1"
              fontWeight={800}
              sx={{ fontSize: { xs: '1.15rem', sm: '1.45rem' }, lineHeight: 1.2, wordBreak: 'break-word' }}
            >
              {user.name} {user.surname}
            </Typography>
            {contactLine && (
              <Typography variant="body2" color="text.secondary" noWrap sx={{ mt: 0.25, fontSize: { xs: 12.5, sm: 13.5 } }}>
                {contactLine}
              </Typography>
            )}
            <Chip
              size="small"
              icon={<CardGiftcardOutlinedIcon sx={{ fontSize: 14 }} />}
              label={`Бонусы Birklik: ${fmtPrice(user.bonus || 0)}`}
              sx={{
                mt: 0.75,
                height: 26,
                borderRadius: '8px',
                bgcolor: 'primary.light',
                color: 'primary.main',
                fontWeight: 700,
                fontSize: { xs: 11.5, sm: 12 },
                '& .MuiChip-icon': { color: 'primary.main' },
              }}
            />
          </Box>
        </Stack>
      </Paper>

      <Paper elevation={0} sx={{ p: { xs: 2, sm: 3.25 }, borderRadius: '18px', bgcolor: 'background.paper' }}>
        <Tabs
          value={tab}
          onChange={(_, v) => {
            setTab(v);
            const names = ['profile', 'orders', 'wishlist', 'security'];
            setSearchParams(v === 0 ? {} : { tab: names[v] });
          }}
          variant="scrollable"
          scrollButtons={false}
          allowScrollButtonsMobile
          sx={{
            mb: 2.5,
            minHeight: 40,
            borderBottom: 1,
            borderColor: 'divider',
            '& .MuiTabs-scroller': {
              overflowX: 'auto !important',
              scrollbarWidth: 'none',
              '&::-webkit-scrollbar': { display: 'none' },
            },
            '& .MuiTab-root': {
              minWidth: 'auto',
              minHeight: 40,
              px: { xs: 1.25, sm: 2 },
              py: 0.75,
              fontSize: { xs: 12.5, sm: 14 },
              fontWeight: 700,
              textTransform: 'none',
              whiteSpace: 'nowrap',
            },
          }}
        >
          <Tab label="Мои данные" />
          <Tab label={`Мои заказы (${orders.length})`} />
          <Tab label={`Избранное (${wishProducts.length})`} />
          <Tab label="Безопасность" />
        </Tabs>

        {tab === 0 && (
          <Box component="form" onSubmit={handleSaveProfile} maxWidth={520}>
            <Stack spacing={2}>
              <TextField label="Имя" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              <TextField label="Фамилия" value={form.surname} onChange={(e) => setForm({ ...form, surname: e.target.value })} />
              <TextField
                label="Email"
                type="email"
                placeholder="example@mail.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required={hasRealContacts}
              />
              <TextField
                label="Телефон"
                placeholder="+998 90 123 45 67"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                required={hasRealContacts}
              />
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

            <Paper elevation={0} sx={{ mt: 3, p: 2.25, borderRadius: '14px', bgcolor: 'action.hover' }}>
              <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ sm: 'center' }} justifyContent="space-between" spacing={1.5}>
                <Stack direction="row" spacing={1.25} alignItems="center">
                  <TelegramIcon sx={{ color: '#229ED9', fontSize: 28 }} />
                  <Box>
                    <Typography variant="subtitle2" fontWeight={700}>
                      Telegram уведомления
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {user.telegramConnected
                        ? `Подключён${user.telegramUsername ? ` @${user.telegramUsername}` : ''} — статусы и коды ПВЗ приходят в бот`
                        : 'Получайте уведомления о заказах и коде ПВЗ прямо в Telegram'}
                    </Typography>
                  </Box>
                </Stack>

                {user.telegramConnected ? (
                  <Button size="small" color="error" variant="outlined" onClick={handleUnlinkTelegram} sx={{ borderRadius: '8px', flexShrink: 0 }}>
                    Отключить
                  </Button>
                ) : tgLinkPending ? (
                  <Button
                    size="small"
                    variant="contained"
                    href={tgLinkPending.deepLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    startIcon={<CircularProgress size={14} color="inherit" />}
                    sx={{ bgcolor: '#229ED9', '&:hover': { bgcolor: '#1B8AC0' }, borderRadius: '8px', flexShrink: 0 }}
                  >
                    Нажать Start
                  </Button>
                ) : (
                  <Button
                    size="small"
                    variant="contained"
                    disabled={tgBusy}
                    startIcon={<TelegramIcon fontSize="small" />}
                    onClick={handleLinkTelegram}
                    sx={{ bgcolor: '#229ED9', '&:hover': { bgcolor: '#1B8AC0' }, borderRadius: '8px', flexShrink: 0 }}
                  >
                    Подключить
                  </Button>
                )}
              </Stack>
            </Paper>
          </Box>
        )}

        {tab === 1 && (
          <Stack spacing={2}>
            {orders.length === 0 ? (
              <Typography color="text.secondary">У вас пока нет заказов</Typography>
            ) : (
              orders.map((ord) => {
                const meta = ORDER_STATUS_META[ord.status] || { label: ord.status, color: 'default' };
                return (
                  <Paper key={ord.id} elevation={0} sx={{ p: 2.2, borderRadius: '10px', bgcolor: 'action.hover' }}>
                    <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" spacing={1.5}>
                      <Box>
                        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" gap={0.5}>
                          <Typography fontWeight={800}>Заказ #{ord.id}</Typography>
                          <Chip size="small" label={meta.label} color={meta.color} />
                          {ord.paymentStatus === 'paid' && (
                            <Chip size="small" label="Оплачен" color="success" variant="outlined" />
                          )}
                          {ord.paymentStatus === 'pending' && ord.status !== 'cancelled' && (
                            <Chip size="small" label="Ожидает оплаты" color="warning" variant="outlined" />
                          )}
                        </Stack>
                        <Typography variant="caption" color="text.secondary" display="block" mt={0.4}>
                          {fmtDate(ord.date)} · {ord.pickupPoint || ord.city}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Оплата: {PAYMENT_METHOD_LABELS[ord.paymentMethod] || ord.paymentMethod}
                          {ord.promoCode ? ` · Промокод: ${ord.promoCode}` : ''}
                        </Typography>
                      </Box>
                      <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                        <Typography fontWeight={800}>{fmtPrice(ord.total)}</Typography>
                        <Button size="small" startIcon={<QrCode2Icon />} onClick={() => setQrOrder(ord)}>
                          QR
                        </Button>
                        {ord.status === 'processing' && (
                          <Button size="small" color="error" onClick={() => handleCancelOrder(ord.id)}>
                            Отменить
                          </Button>
                        )}
                      </Stack>
                    </Stack>
                    {ord.status !== 'cancelled' && (
                      <Stack direction="row" alignItems="center" spacing={1} mt={1.5}>
                        {[
                          { key: 'processing', label: 'Принят' },
                          { key: 'shipping', label: 'В пути' },
                          { key: 'delivered', label: 'Доставлен' },
                        ].map((step, i, arr) => {
                          const orderIdx = ['processing', 'shipping', 'delivered'].indexOf(ord.status);
                          const done = i <= orderIdx;
                          return (
                            <Stack key={step.key} direction="row" alignItems="center" spacing={0.75} sx={{ flex: i < arr.length - 1 ? 1 : 'none' }}>
                              <Box
                                sx={{
                                  width: 10,
                                  height: 10,
                                  borderRadius: '50%',
                                  flexShrink: 0,
                                  bgcolor: done ? 'primary.main' : 'divider',
                                }}
                              />
                              <Typography variant="caption" fontWeight={done ? 700 : 500} color={done ? 'text.primary' : 'text.secondary'} noWrap>
                                {step.label}
                              </Typography>
                              {i < arr.length - 1 && (
                                <Box sx={{ flex: 1, height: 2, borderRadius: 99, bgcolor: i < orderIdx ? 'primary.main' : 'divider' }} />
                              )}
                            </Stack>
                          );
                        })}
                      </Stack>
                    )}
                    {ord.items?.length > 0 && (
                      <>
                        <Divider sx={{ my: 1.2 }} />
                        <Stack spacing={0.5}>
                          {ord.items.map((it, idx) => (
                            <Stack key={idx} direction="row" justifyContent="space-between">
                              <Typography variant="body2" color="text.secondary">
                                {it.name} × {it.qty}
                              </Typography>
                              <Typography variant="body2" fontWeight={600}>
                                {fmtPrice(it.price * it.qty)}
                              </Typography>
                            </Stack>
                          ))}
                        </Stack>
                      </>
                    )}
                  </Paper>
                );
              })
            )}
          </Stack>
        )}

        {tab === 2 && (
          wishProducts.length === 0 ? (
            <Typography color="text.secondary">В избранном пока пусто</Typography>
          ) : (
            <Grid container spacing={2}>
              {wishProducts.map((p) => (
                <Grid item xs={6} sm={4} md={3} key={p.id}>
                  <ProductCard product={p} />
                </Grid>
              ))}
            </Grid>
          )
        )}

        {tab === 3 && (
          <Box component="form" onSubmit={handleChangePassword} maxWidth={420}>
            <Typography variant="subtitle1" fontWeight={700} mb={2}>
              Смена пароля
            </Typography>
            <Stack spacing={2}>
              <TextField
                label="Текущий пароль"
                type="password"
                value={pwForm.currentPassword}
                onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                required
              />
              <TextField
                label="Новый пароль (мин. 8 симв. и цифра)"
                type="password"
                value={pwForm.newPassword}
                onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                required
              />
              <Button type="submit" variant="contained">
                Обновить пароль
              </Button>
            </Stack>
          </Box>
        )}
      </Paper>
    </Container>
  );
}
