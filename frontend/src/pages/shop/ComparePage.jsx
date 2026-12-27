import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Button,
  Container,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { useStore } from '../../context/StoreContext';
import { fmtPrice } from '../../i18n/translations';

export function ComparePage() {
  const navigate = useNavigate();
  const { products, sellers, compareIds, toggleCompare, addToCart, getCatLabel, t } = useStore();

  const items = useMemo(
    () => compareIds.map((id) => products.find((p) => p.id === id)).filter(Boolean),
    [compareIds, products]
  );

  const sellerName = (sid) => sellers.find((s) => s.id === sid)?.name || '—';

  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      <Typography variant="h5" fontWeight={800} mb={3}>
        {t('compare')} ({items.length}/4)
      </Typography>

      {items.length === 0 ? (
        <Box textAlign="center" py={8}>
          <Typography color="text.secondary" mb={2}>
            Добавьте товары для сравнения с помощью иконки стрелок на карточке товара.
          </Typography>
          <Button variant="contained" onClick={() => navigate('/catalog')}>
            {t('catalog')}
          </Button>
        </Box>
      ) : (
        <TableContainer component={Paper} elevation={0} sx={{ borderRadius: '12px', bgcolor: 'background.paper' }}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 700, minWidth: 160 }}>Характеристика</TableCell>
                {items.map((p) => (
                  <TableCell key={p.id} sx={{ minWidth: 210 }}>
                    <Box
                      component="img"
                      src={p.img}
                      alt={p.name}
                      onClick={() => navigate(`/product/${p.id}`)}
                      sx={{ width: 96, height: 96, borderRadius: '8px', objectFit: 'cover', cursor: 'pointer', mb: 1 }}
                    />
                    <Typography variant="subtitle2" fontWeight={700}>
                      {p.name}
                    </Typography>
                    <Button size="small" color="error" onClick={() => toggleCompare(p.id)} sx={{ mt: 0.5 }}>
                      Убрать
                    </Button>
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              <TableRow>
                <TableCell sx={{ fontWeight: 600 }}>Цена</TableCell>
                {items.map((p) => (
                  <TableCell key={p.id} sx={{ fontWeight: 800, color: 'primary.main' }}>
                    {fmtPrice(p.price)}
                  </TableCell>
                ))}
              </TableRow>
              <TableRow>
                <TableCell sx={{ fontWeight: 600 }}>Категория</TableCell>
                {items.map((p) => (
                  <TableCell key={p.id}>{getCatLabel(p.cat)} · {p.subcat || '—'}</TableCell>
                ))}
              </TableRow>
              <TableRow>
                <TableCell sx={{ fontWeight: 600 }}>Продавец</TableCell>
                {items.map((p) => (
                  <TableCell key={p.id}>{sellerName(p.sellerId)}</TableCell>
                ))}
              </TableRow>
              <TableRow>
                <TableCell sx={{ fontWeight: 600 }}>Рейтинг</TableCell>
                {items.map((p) => (
                  <TableCell key={p.id}>
                    ★ {p.rating} ({p.reviews})
                  </TableCell>
                ))}
              </TableRow>
              <TableRow>
                <TableCell sx={{ fontWeight: 600 }}>В наличии</TableCell>
                {items.map((p) => (
                  <TableCell key={p.id}>{p.stock ?? 0} {t('pcs')}</TableCell>
                ))}
              </TableRow>
              <TableRow>
                <TableCell />
                {items.map((p) => (
                  <TableCell key={p.id}>
                    <Button variant="contained" size="small" disabled={p.stock <= 0} onClick={() => addToCart(p.id)}>
                      {p.stock > 0 ? t('addToCart') : t('outOfStock')}
                    </Button>
                  </TableCell>
                ))}
              </TableRow>
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Container>
  );
}
