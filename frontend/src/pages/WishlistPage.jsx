import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Button, Container, Grid, Typography } from '@mui/material';
import { useStore } from '../context/StoreContext';
import ProductCard from '../components/ProductCard';
import { ScrollReveal } from '../components/ScrollReveal';

export function WishlistPage() {
  const navigate = useNavigate();
  const { products, wishlist, t } = useStore();

  const items = useMemo(
    () => products.filter((p) => wishlist.includes(p.id)),
    [products, wishlist]
  );

  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      <Typography variant="h5" fontWeight={800} mb={3}>
        {t('wishlist')} ({items.length})
      </Typography>
      {items.length === 0 ? (
        <Box textAlign="center" py={8}>
          <Typography color="text.secondary" mb={2}>
            В избранном пока пусто
          </Typography>
          <Button variant="contained" onClick={() => navigate('/catalog')}>
            {t('catalog')}
          </Button>
        </Box>
      ) : (
        <Grid container spacing={2}>
          {items.map((p, idx) => (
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
