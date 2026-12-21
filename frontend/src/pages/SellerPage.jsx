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
import { useStore } from '../context/StoreContext';
import { apiRequest } from '../api/client';
import ProductCard from '../components/ProductCard';

export function SellerPage() {
  const { id } = useParams();
  const { sellers, setSellers, products, showToast } = useStore();
  const [query, setQuery] = useState('');

  const seller = useMemo(() => sellers.find((s) => s.id === id), [sellers, id]);
  const sellerProducts = useMemo(() => {
    const ql = query.trim().toLowerCase();
    return products.filter(
      (p) => p.sellerId === id && (!ql || p.title.toLowerCase().includes(ql))
    );
  }, [products, id, query]);

  const handleSubscribe = async () => {
    if (!seller) return;
    try {
      const res = await apiRequest(`/api/sellers/${seller.id}/subscribe`, { method: 'POST' });
      setSellers((prev) =>
        prev.map((s) => (s.id === seller.id ? { ...s, followers: res.followers } : s))
      );
      showToast('Вы подписались на магазин');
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
          borderRadius: 4,
          border: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2.5} alignItems={{ sm: 'center' }} justifyContent="space-between">
          <Stack direction="row" spacing={2} alignItems="center">
            <Avatar sx={{ width: 64, height: 64, bgcolor: 'primary.main', fontSize: 28 }}>
              <StorefrontIcon fontSize="large" />
            </Avatar>
            <Box>
              <Typography variant="h5" fontWeight={800}>
                {seller.name}
              </Typography>
              <Typography variant="body2" color="text.secondary" mt={0.5}>
                {seller.desc}
              </Typography>
              <Stack direction="row" spacing={1} mt={1}>
                <Chip size="small" label={`★ ${seller.rating}`} color="warning" variant="outlined" />
                <Chip size="small" label={`Заказов: ${seller.ordersCount}`} variant="outlined" />
                <Chip size="small" label={`Подписчиков: ${seller.followers}`} variant="outlined" />
              </Stack>
            </Box>
          </Stack>

          <Button variant="contained" onClick={handleSubscribe}>
            Подписаться на магазин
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

      <Grid container spacing={2}>
        {sellerProducts.map((p) => (
          <Grid item xs={6} sm={4} md={3} lg={2.4} key={p.id}>
            <ProductCard product={p} />
          </Grid>
        ))}
      </Grid>
    </Container>
  );
}
