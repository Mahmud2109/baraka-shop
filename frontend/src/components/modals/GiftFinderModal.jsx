import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogContent,
  DialogTitle,
  Grid,
  IconButton,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import AddShoppingCartOutlinedIcon from '@mui/icons-material/AddShoppingCartOutlined';
import { useStore } from '../../context/StoreContext';
import { CATEGORIES, fmtPrice, optimizeImgUrl } from '../../i18n/translations';

const BUDGETS = [
  { id: '500k', max: 500000, RU: 'До 500 000 сум', UZ: '500 000 so‘mgacha', EN: 'Up to 500k' },
  { id: '1.5m', max: 1500000, RU: 'До 1 500 000 сум', UZ: '1 500 000 so‘mgacha', EN: 'Up to 1.5M' },
  { id: '5m', max: 5000000, RU: 'До 5 000 000 сум', UZ: '5 000 000 so‘mgacha', EN: 'Up to 5M' },
  { id: 'all', max: Infinity, RU: 'Любой бюджет', UZ: 'Istalgan byudjet', EN: 'Any budget' },
];

export default function GiftFinderModal({ open, onClose }) {
  const navigate = useNavigate();
  const { products, addToCart, lang, getCatLabel } = useStore();
  const [selectedCat, setSelectedCat] = useState('');
  const [budgetId, setBudgetId] = useState('1.5m');

  const budget = BUDGETS.find((b) => b.id === budgetId) || BUDGETS[3];

  const recommendations = useMemo(() => {
    return products
      .filter((p) => {
        if (selectedCat && p.cat !== selectedCat) return false;
        if (p.price > budget.max) return false;
        return (p.stock ?? 0) > 0;
      })
      .sort((a, b) => (b.rating || 0) - (a.rating || 0) || (b.reviews || 0) - (a.reviews || 0))
      .slice(0, 6);
  }, [products, selectedCat, budget.max]);

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pb: 1 }}>
        <Stack direction="row" spacing={1} alignItems="center">
          <AutoAwesomeRoundedIcon color="primary" />
          <Typography variant="h6" fontWeight={700}>
            {lang === 'UZ' ? 'Aqlli sovg‘a tanlash' : lang === 'EN' ? 'Smart Gift Finder' : 'Умный подбор подарка'}
          </Typography>
        </Stack>
        <IconButton onClick={onClose} aria-label="Close">
          <CloseRoundedIcon fontSize="small" />
        </IconButton>
      </DialogTitle>

      <DialogContent>
        <Typography variant="body2" color="text.secondary" mb={2}>
          {lang === 'UZ'
            ? 'Toifa va byudjetni tanlang — eng yaxshi baholangan mahsulotlarni darhol topib beramiz.'
            : lang === 'EN'
              ? 'Pick a category and budget to get top-rated recommendations from our catalog.'
              : 'Выберите категорию и бюджет — мы сразу подберём лучшие товары с высоким рейтингом.'}
        </Typography>

        <Stack spacing={2} mb={3}>
          <Box>
            <Typography variant="caption" fontWeight={700} color="text.secondary" display="block" mb={0.75}>
              {lang === 'UZ' ? 'TOIFA' : lang === 'EN' ? 'CATEGORY' : 'КАТЕГОРИЯ'}
            </Typography>
            <Stack direction="row" spacing={0.75} flexWrap="wrap" gap={0.75}>
              <Chip
                label={lang === 'UZ' ? 'Barchasi' : lang === 'EN' ? 'All' : 'Любая'}
                clickable
                onClick={() => setSelectedCat('')}
                color={!selectedCat ? 'primary' : 'default'}
                sx={{ borderRadius: '8px' }}
              />
              {CATEGORIES.map((c) => (
                <Chip
                  key={c.name}
                  label={getCatLabel(c.name)}
                  clickable
                  onClick={() => setSelectedCat(c.name)}
                  color={selectedCat === c.name ? 'primary' : 'default'}
                  sx={{ borderRadius: '8px' }}
                />
              ))}
            </Stack>
          </Box>

          <Box>
            <Typography variant="caption" fontWeight={700} color="text.secondary" display="block" mb={0.75}>
              {lang === 'UZ' ? 'BYUDJET' : lang === 'EN' ? 'BUDGET' : 'БЮДЖЕТ'}
            </Typography>
            <Stack direction="row" spacing={0.75} flexWrap="wrap" gap={0.75}>
              {BUDGETS.map((b) => (
                <Chip
                  key={b.id}
                  label={b[lang] || b.RU}
                  clickable
                  onClick={() => setBudgetId(b.id)}
                  color={budgetId === b.id ? 'primary' : 'default'}
                  variant={budgetId === b.id ? 'filled' : 'outlined'}
                  sx={{ borderRadius: '8px' }}
                />
              ))}
            </Stack>
          </Box>
        </Stack>

        {recommendations.length === 0 ? (
          <Paper sx={{ p: 4, textAlign: 'center', bgcolor: 'action.hover', borderRadius: '12px' }}>
            <Typography color="text.secondary">
              {lang === 'UZ'
                ? 'Ushbu byudjetga mos mahsulot topilmadi. Byudjetni oshirib ko‘ring.'
                : lang === 'EN'
                  ? 'No matches for this budget. Try increasing the limit.'
                  : 'В этом бюджете товаров не нашлось. Попробуйте увеличить лимит.'}
            </Typography>
          </Paper>
        ) : (
          <Grid container spacing={2}>
            {recommendations.map((p) => (
              <Grid item xs={12} sm={6} key={p.id}>
                <Paper
                  sx={{
                    p: 1.5,
                    borderRadius: '12px',
                    bgcolor: 'action.hover',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1.5,
                  }}
                >
                  <Box
                    onClick={() => {
                      onClose();
                      navigate(`/product/${p.id}`);
                    }}
                    sx={{ width: 68, height: 68, borderRadius: '10px', overflow: 'hidden', flexShrink: 0, cursor: 'pointer' }}
                  >
                    <img
                      src={optimizeImgUrl(p.img, 160, 75)}
                      alt={p.name}
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                  </Box>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography
                      variant="body2"
                      fontWeight={700}
                      noWrap
                      sx={{ cursor: 'pointer' }}
                      onClick={() => {
                        onClose();
                        navigate(`/product/${p.id}`);
                      }}
                    >
                      {p.name}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" display="block">
                      ★ {p.rating} · {getCatLabel(p.cat)}
                    </Typography>
                    <Typography variant="subtitle2" fontWeight={700} color="primary.main">
                      {fmtPrice(p.price)}
                    </Typography>
                  </Box>
                  <Button
                    size="small"
                    variant="contained"
                    onClick={() => addToCart(p.id)}
                    aria-label="Add to cart"
                    sx={{ minWidth: 40, px: 1, borderRadius: '8px' }}
                  >
                    <AddShoppingCartOutlinedIcon fontSize="small" />
                  </Button>
                </Paper>
              </Grid>
            ))}
          </Grid>
        )}
      </DialogContent>
    </Dialog>
  );
}
