import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Button, Container, Grid, Paper, Stack, Typography } from '@mui/material';
import FavoriteBorderRoundedIcon from '@mui/icons-material/FavoriteBorderRounded';
import { useStore } from '../../context/StoreContext';
import ProductCard from '../../components/catalog/ProductCard';
import { ScrollReveal } from '../../components/feedback/ScrollReveal';

export function WishlistPage() {
  const navigate = useNavigate();
  const { products, wishlist, t } = useStore();

  const items = useMemo(
    () => products.filter((p) => wishlist.includes(p.id)),
    [products, wishlist]
  );

  return (
    <Container maxWidth="xl" sx={{ py: { xs: 2.5, md: 3.5 } }}>
      <Stack direction="row" alignItems="center" spacing={1.25} mb={2.75}>
        <Typography variant="h5" component="h1" fontWeight={800}>
          {t('wishlist')}
        </Typography>
        <Box
          component="span"
          sx={{
            px: 1.1,
            py: 0.2,
            borderRadius: '8px',
            bgcolor: 'primary.light',
            color: 'primary.main',
            fontWeight: 700,
            fontSize: 13,
          }}
        >
          {items.length}
        </Box>
      </Stack>

      {items.length === 0 ? (
        <Paper elevation={0} sx={{ p: { xs: 5, md: 7 }, textAlign: 'center', borderRadius: '18px', bgcolor: 'background.paper' }}>
          <Box
            sx={{
              width: 72,
              height: 72,
              borderRadius: '20px',
              mx: 'auto',
              mb: 2,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              bgcolor: 'primary.light',
              color: 'primary.main',
            }}
          >
            <FavoriteBorderRoundedIcon sx={{ fontSize: 34 }} />
          </Box>
          <Typography variant="h6" fontWeight={700} mb={0.75}>
            В избранном пока пусто
          </Typography>
          <Typography variant="body2" color="text.secondary" mb={3} maxWidth={360} mx="auto">
            Нажимайте сердечко на понравившихся товарах, чтобы быстро находить их и следить за скидками.
          </Typography>
          <Button variant="contained" size="large" onClick={() => navigate('/catalog')} sx={{ px: 3.5, borderRadius: '10px' }}>
            {t('goCatalog')}
          </Button>
        </Paper>
      ) : (
        <Grid container spacing={2.2}>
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
