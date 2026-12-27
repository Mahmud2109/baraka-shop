import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Button,
  Chip,
  Container,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import CompareArrowsRoundedIcon from '@mui/icons-material/CompareArrowsRounded';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import StarRoundedIcon from '@mui/icons-material/StarRounded';
import { useStore } from '../../context/StoreContext';
import { fmtPrice, optimizeImgUrl } from '../../i18n/translations';

export function ComparePage() {
  const navigate = useNavigate();
  const { products, sellers, compareIds, toggleCompare, addToCart, getCatLabel, t } = useStore();

  const items = useMemo(
    () => compareIds.map((id) => products.find((p) => p.id === id)).filter(Boolean),
    [compareIds, products]
  );

  const sellerName = (sid) => sellers.find((s) => s.id === sid)?.name || '—';
  const minPrice = items.length > 1 ? Math.min(...items.map((p) => p.price)) : -1;

  return (
    <Container maxWidth="xl" sx={{ py: { xs: 2.5, md: 3.5 } }}>
      <Stack direction="row" alignItems="center" spacing={1.25} mb={2.75}>
        <Typography variant="h5" component="h1" fontWeight={800}>
          {t('compare')}
        </Typography>
        <Chip
          size="small"
          label={`${items.length} / 4`}
          sx={{ borderRadius: '8px', bgcolor: 'primary.light', color: 'primary.main', fontWeight: 700 }}
        />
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
            <CompareArrowsRoundedIcon sx={{ fontSize: 34 }} />
          </Box>
          <Typography variant="h6" fontWeight={700} mb={0.75}>
            Список сравнения пуст
          </Typography>
          <Typography variant="body2" color="text.secondary" mb={3} maxWidth={380} mx="auto">
            Добавляйте до 4 товаров с помощью иконки стрелок на карточке, чтобы сравнить цены, рейтинги и продавцов.
          </Typography>
          <Button variant="contained" size="large" onClick={() => navigate('/catalog')} sx={{ px: 3.5, borderRadius: '10px' }}>
            {t('goCatalog')}
          </Button>
        </Paper>
      ) : (
        <TableContainer component={Paper} elevation={0} sx={{ borderRadius: '16px', bgcolor: 'background.paper', p: 1 }}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 700, minWidth: 160, borderBottomColor: 'divider' }}>Характеристика</TableCell>
                {items.map((p) => (
                  <TableCell key={p.id} sx={{ minWidth: 220, verticalAlign: 'top', borderBottomColor: 'divider' }}>
                    <Box
                      onClick={() => navigate(`/product/${p.id}`)}
                      sx={{
                        width: 112,
                        height: 112,
                        borderRadius: '12px',
                        overflow: 'hidden',
                        cursor: 'pointer',
                        mb: 1.25,
                        bgcolor: 'action.hover',
                      }}
                    >
                      <img
                        src={optimizeImgUrl(p.img, 240, 78)}
                        alt={p.name}
                        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                      />
                    </Box>
                    <Typography
                      variant="subtitle2"
                      fontWeight={700}
                      sx={{ cursor: 'pointer', lineHeight: 1.35, mb: 0.75 }}
                      onClick={() => navigate(`/product/${p.id}`)}
                    >
                      {p.name}
                    </Typography>
                    <Button
                      size="small"
                      color="error"
                      startIcon={<DeleteOutlineIcon fontSize="small" />}
                      onClick={() => toggleCompare(p.id)}
                      sx={{ borderRadius: '8px', px: 1 }}
                    >
                      Убрать
                    </Button>
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              <TableRow>
                <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>Цена</TableCell>
                {items.map((p) => (
                  <TableCell key={p.id}>
                    <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                      <Typography fontWeight={800} color="primary.main" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                        {fmtPrice(p.price)}
                      </Typography>
                      {p.price === minPrice && (
                        <Chip size="small" label="Лучшая цена" color="success" sx={{ height: 22, fontSize: 11 }} />
                      )}
                    </Stack>
                  </TableCell>
                ))}
              </TableRow>
              <TableRow sx={{ bgcolor: 'action.hover' }}>
                <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>Категория</TableCell>
                {items.map((p) => (
                  <TableCell key={p.id} sx={{ fontWeight: 500 }}>{getCatLabel(p.cat)} · {p.subcat || '—'}</TableCell>
                ))}
              </TableRow>
              <TableRow>
                <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>Продавец</TableCell>
                {items.map((p) => (
                  <TableCell key={p.id} sx={{ fontWeight: 600 }}>{sellerName(p.sellerId)}</TableCell>
                ))}
              </TableRow>
              <TableRow sx={{ bgcolor: 'action.hover' }}>
                <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>Рейтинг</TableCell>
                {items.map((p) => (
                  <TableCell key={p.id}>
                    <Stack direction="row" spacing={0.4} alignItems="center">
                      <StarRoundedIcon sx={{ fontSize: 18, color: '#F59E0B' }} />
                      <Typography variant="body2" fontWeight={700}>{p.rating}</Typography>
                      <Typography variant="caption" color="text.secondary">({p.reviews})</Typography>
                    </Stack>
                  </TableCell>
                ))}
              </TableRow>
              <TableRow>
                <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>В наличии</TableCell>
                {items.map((p) => (
                  <TableCell key={p.id} sx={{ fontWeight: 500 }}>
                    {p.stock ?? 0} {t('pcs')}
                  </TableCell>
                ))}
              </TableRow>
              <TableRow>
                <TableCell sx={{ borderBottom: 'none' }} />
                {items.map((p) => (
                  <TableCell key={p.id} sx={{ borderBottom: 'none', pt: 2 }}>
                    <Button
                      variant="contained"
                      size="medium"
                      fullWidth
                      disabled={p.stock <= 0}
                      onClick={() => addToCart(p.id)}
                      sx={{ borderRadius: '10px' }}
                    >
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
