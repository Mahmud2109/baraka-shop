import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Avatar,
  Box,
  Button,
  Chip,
  Container,
  Grid,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import StorefrontIcon from '@mui/icons-material/Storefront';
import VerifiedRoundedIcon from '@mui/icons-material/VerifiedRounded';
import { useStore } from '../../context/StoreContext';
import { apiRequest } from '../../api/client';
import ProductCard from '../../components/catalog/ProductCard';
import { ScrollReveal } from '../../components/feedback/ScrollReveal';

export function SellerPage() {
  const { id } = useParams();
  const { sellers, setSellers, products, user, setUser, setAuthOpen, showToast } = useStore();
  const [query, setQuery] = useState('');

  const seller = useMemo(() => sellers.find((s) => s.id === id), [sellers, id]);
  const isSubscribed = Boolean(user?.subscriptions?.includes(id));

  const sellerProducts = useMemo(() => {
    const ql = query.trim().toLowerCase();
    return products.filter(
      (p) => p.sellerId === id && (!ql || `${p.name} ${p.cat} ${p.subcat}`.toLowerCase().includes(ql))
    );
  }, [products, id, query]);

  const handleSubscribe = async () => {
    if (!user) return setAuthOpen(true);
    if (!seller) return;
    try {
      const res = await apiRequest(`/api/sellers/${encodeURIComponent(seller.id)}/subscribe`, { method: 'POST' });
      setSellers((prev) =>
        prev.map((s) => (s.id === seller.id ? { ...s, subs: res.subsCount } : s))
      );
      setUser((prev) => (prev ? { ...prev, subscriptions: res.subscriptions } : prev));
      showToast(res.subscribed ? 'Вы подписались на магазин' : 'Подписка отменена', res.subscribed ? 'success' : 'info');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (!seller) {
    return (
      <Container maxWidth="xl" sx={{ py: 8, textAlign: 'center' }}>
        <Paper sx={{ p: 6, borderRadius: '18px', maxWidth: 420, mx: 'auto' }}>
          <Typography variant="h6" fontWeight={700}>Магазин не найден</Typography>
        </Paper>
      </Container>
    );
  }

  return (
    <Container maxWidth="xl" sx={{ py: { xs: 2.5, md: 3.5 } }}>
      <Paper
        elevation={0}
        sx={{
          p: { xs: 3, md: 4.5 },
          mb: 3,
          borderRadius: '18px',
          color: '#fff',
          position: 'relative',
          overflow: 'hidden',
          background: seller.banner || 'linear-gradient(135deg,#1D4ED8,#3B82F6)',
        }}
      >
        <Box
          aria-hidden="true"
          sx={{
            position: 'absolute',
            right: -60,
            top: -80,
            width: 260,
            height: 260,
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(255,255,255,0.22) 0%, transparent 70%)',
            pointerEvents: 'none',
          }}
        />
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2.5} alignItems={{ sm: 'center' }} justifyContent="space-between" position="relative">
          <Stack direction="row" spacing={2.25} alignItems="center">
            <Avatar
              sx={{
                width: 72,
                height: 72,
                borderRadius: '18px',
                bgcolor: 'rgba(255,255,255,0.2)',
                backdropFilter: 'blur(8px)',
                color: '#fff',
                fontSize: 24,
                fontWeight: 800,
              }}
            >
              {seller.logo || <StorefrontIcon fontSize="large" />}
            </Avatar>
            <Box>
              <Stack direction="row" spacing={0.75} alignItems="center">
                <Typography variant="h4" component="h1" fontWeight={800} sx={{ fontSize: { xs: 24, md: 30 } }}>
                  {seller.name}
                </Typography>
                <VerifiedRoundedIcon sx={{ fontSize: 22, color: '#FDE68A' }} />
              </Stack>
              <Typography variant="body2" sx={{ opacity: 0.92 }} mt={0.4}>
                {seller.desc}
              </Typography>
              <Stack direction="row" spacing={1} mt={1.25} flexWrap="wrap" gap={0.75}>
                <Chip size="small" label={`★ ${seller.rating}`} sx={{ bgcolor: 'rgba(255,255,255,0.2)', backdropFilter: 'blur(6px)', color: '#fff', fontWeight: 700 }} />
                <Chip size="small" label={`Заказов: ${seller.orders}`} sx={{ bgcolor: 'rgba(255,255,255,0.2)', backdropFilter: 'blur(6px)', color: '#fff' }} />
                <Chip size="small" label={`Подписчиков: ${seller.subs}`} sx={{ bgcolor: 'rgba(255,255,255,0.2)', backdropFilter: 'blur(6px)', color: '#fff' }} />
              </Stack>
            </Box>
          </Stack>

          <Button
            variant={isSubscribed ? 'outlined' : 'contained'}
            size="large"
            onClick={handleSubscribe}
            sx={{
              borderRadius: '10px',
              px: 3,
              bgcolor: isSubscribed ? 'rgba(255,255,255,0.12)' : '#fff',
              color: isSubscribed ? '#fff' : '#0F172A',
              borderColor: 'rgba(255,255,255,0.6)',
              '&:hover': { bgcolor: isSubscribed ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.92)' },
            }}
          >
            {isSubscribed ? 'Вы подписаны' : 'Подписаться'}
          </Button>
        </Stack>
      </Paper>

      <Paper sx={{ p: { xs: 1.75, sm: 2 }, mb: 3, borderRadius: '14px' }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={2}>
          <Stack direction="row" spacing={1.25} alignItems="center">
            <Typography variant="h6" fontWeight={700}>
              Товары магазина
            </Typography>
            <Chip size="small" label={sellerProducts.length} sx={{ bgcolor: 'primary.light', color: 'primary.main', fontWeight: 700, borderRadius: '8px' }} />
          </Stack>
          <TextField
            size="small"
            placeholder="Поиск в магазине..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            sx={{ width: { xs: '100%', sm: 280 } }}
          />
        </Stack>
      </Paper>

      {sellerProducts.length === 0 ? (
        <Paper sx={{ p: 5, textAlign: 'center', borderRadius: '16px' }}>
          <Typography color="text.secondary">Товары не найдены.</Typography>
        </Paper>
      ) : (
        <Grid container spacing={2.2}>
          {sellerProducts.map((p, idx) => (
            <Grid item xs={6} sm={4} md={3} lg={2.4} key={p.id}>
              <ScrollReveal delay={(idx % 5) * 55} y={22}>
                <ProductCard product={p} />
              </ScrollReveal>
            </Grid>
          ))}
        </Grid>
      )}
    </Container>
  );
}
