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
      <Container maxWidth="xl" sx={{ py: 6 }}>
        <Typography variant="h6">Магазин не найден</Typography>
      </Container>
    );
  }

  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2.5, md: 4 },
          mb: 3,
          borderRadius: '14px',
          color: '#fff',
          background: seller.banner || 'linear-gradient(135deg,#121316,#6D28D9)',
        }}
      >
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2.5} alignItems={{ sm: 'center' }} justifyContent="space-between">
          <Stack direction="row" spacing={2} alignItems="center">
            <Avatar sx={{ width: 64, height: 64, bgcolor: 'rgba(255,255,255,0.2)', color: '#fff', fontSize: 22, fontWeight: 700 }}>
              {seller.logo || <StorefrontIcon fontSize="large" />}
            </Avatar>
            <Box>
              <Typography variant="h5" fontWeight={800}>
                {seller.name}
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.9 }} mt={0.5}>
                {seller.desc}
              </Typography>
              <Stack direction="row" spacing={1} mt={1} flexWrap="wrap" gap={0.5}>
                <Chip size="small" label={`★ ${seller.rating}`} sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: '#fff' }} />
                <Chip size="small" label={`Заказов: ${seller.orders}`} sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: '#fff' }} />
                <Chip size="small" label={`Подписчиков: ${seller.subs}`} sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: '#fff' }} />
              </Stack>
            </Box>
          </Stack>

          <Button
            variant={isSubscribed ? 'outlined' : 'contained'}
            onClick={handleSubscribe}
            sx={{
              bgcolor: isSubscribed ? 'transparent' : '#fff',
              color: isSubscribed ? '#fff' : '#121316',
              borderColor: 'rgba(255,255,255,0.6)',
              '&:hover': { bgcolor: isSubscribed ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.9)' },
            }}
          >
            {isSubscribed ? 'Вы подписаны' : 'Подписаться'}
          </Button>
        </Stack>
      </Paper>

      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={2} mb={2.5}>
        <Typography variant="h6" fontWeight={700}>
          Товары магазина ({sellerProducts.length})
        </Typography>
        <TextField
          size="small"
          placeholder="Поиск в магазине..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          sx={{ width: { xs: '100%', sm: 280 } }}
        />
      </Stack>

      {sellerProducts.length === 0 ? (
        <Typography color="text.secondary">Товары не найдены.</Typography>
      ) : (
        <Grid container spacing={2}>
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
