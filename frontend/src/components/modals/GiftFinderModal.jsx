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
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import RemoveRoundedIcon from '@mui/icons-material/RemoveRounded';
import { useStore } from '../../context/StoreContext';
import { CATEGORIES, fmtPrice, optimizeImgUrl } from '../../i18n/translations';

const BUDGETS = [
  { id: '500k', max: 500000, RU: 'До 500 000 сум', UZ: '500 000 so‘mgacha', EN: 'Up to 500k' },
  { id: '1.5m', max: 1500000, RU: 'До 1 500 000 сум', UZ: '1 500 000 so‘mgacha', EN: 'Up to 1.5M' },
  { id: '5m', max: 5000000, RU: 'До 5 000 000 сум', UZ: '5 000 000 so‘mgacha', EN: 'Up to 5M' },
  { id: 'all', max: Infinity, RU: 'Любой бюджет', UZ: 'Istalgan byudjet', EN: 'Any budget' },
];

const scrollRowSx = {
  display: 'flex',
  flexWrap: 'nowrap',
  overflowX: 'auto',
  gap: 0.9,
  pb: 0.5,
  scrollbarWidth: 'none',
  WebkitOverflowScrolling: 'touch',
  '&::-webkit-scrollbar': { display: 'none' },
};

export default function GiftFinderModal({ open, onClose }) {
  const navigate = useNavigate();
  const { products, cart, addToCart, changeCartQty, lang, getCatLabel } = useStore();
  const [selectedCat, setSelectedCat] = useState('');
  const [budgetId, setBudgetId] = useState('1.5m');

  const budget = BUDGETS.find((b) => b.id === budgetId) || BUDGETS[3];

  const cartQtyMap = useMemo(() => {
    const map = {};
    (cart || []).forEach((item) => {
      map[item.id] = (map[item.id] || 0) + (item.qty || 0);
    });
    return map;
  }, [cart]);

  const recommendations = useMemo(() => {
    return products
      .filter((p) => {
        if (selectedCat && p.cat !== selectedCat) return false;
        if (p.price > budget.max) return false;
        return (p.stock ?? 0) > 0;
      })
      .sort((a, b) => (b.rating || 0) - (a.rating || 0) || (b.reviews || 0) - (a.reviews || 0))
      .slice(0, 8);
  }, [products, selectedCat, budget.max]);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: {
          m: { xs: 1.5, sm: 3 },
          width: { xs: 'calc(100% - 24px)', sm: '100%' },
          maxHeight: { xs: '88vh', sm: '86vh' },
          borderRadius: { xs: '22px', sm: '20px' },
          overflow: 'hidden',
        },
      }}
    >
      <DialogTitle
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1.5,
          px: { xs: 2, sm: 3 },
          pt: { xs: 2, sm: 2.5 },
          pb: 1.25,
        }}
      >
        <Stack direction="row" spacing={1.25} alignItems="center" sx={{ minWidth: 0 }}>
          <Box
            sx={{
              width: 36,
              height: 36,
              borderRadius: '11px',
              bgcolor: 'primary.light',
              color: 'primary.main',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <AutoAwesomeRoundedIcon sx={{ fontSize: 20 }} />
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Typography
              variant="h6"
              fontWeight={800}
              lineHeight={1.15}
              sx={{ fontSize: { xs: '1.05rem', sm: '1.2rem' } }}
            >
              {lang === 'UZ' ? 'Aqlli sovg‘a tanlash' : lang === 'EN' ? 'Smart Gift Finder' : 'Умный подбор подарка'}
            </Typography>
          </Box>
        </Stack>
        <IconButton
          onClick={onClose}
          aria-label="Close"
          sx={{
            width: 34,
            height: 34,
            borderRadius: '10px',
            bgcolor: 'action.hover',
            flexShrink: 0,
          }}
        >
          <CloseRoundedIcon fontSize="small" />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ px: { xs: 2, sm: 3 }, pt: 0.5, pb: { xs: 2.5, sm: 3 } }}>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2, fontSize: { xs: 12.5, sm: 13.5 }, lineHeight: 1.45 }}>
          {lang === 'UZ'
            ? 'Toifa va byudjetni tanlang — eng yaxshi mahsulotlarni darhol topib beramiz.'
            : lang === 'EN'
              ? 'Pick a category and budget for top-rated recommendations.'
              : 'Выберите категорию и бюджет — подберём лучшие товары с высоким рейтингом.'}
        </Typography>

        <Stack spacing={1.75} mb={2.25}>
          <Box>
            <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ letterSpacing: '0.04em', display: 'block', mb: 0.75 }}>
              {lang === 'UZ' ? 'TOIFA' : lang === 'EN' ? 'CATEGORY' : 'КАТЕГОРИЯ'}
            </Typography>
            <Box sx={scrollRowSx}>
              <Chip
                label={lang === 'UZ' ? 'Barchasi' : lang === 'EN' ? 'All' : 'Любая'}
                clickable
                onClick={() => setSelectedCat('')}
                color={!selectedCat ? 'primary' : 'default'}
                sx={{ borderRadius: '10px', height: 34, fontWeight: 600, flexShrink: 0, m: 0 }}
              />
              {CATEGORIES.map((c) => (
                <Chip
                  key={c.name}
                  label={getCatLabel(c.name)}
                  clickable
                  onClick={() => setSelectedCat(c.name)}
                  color={selectedCat === c.name ? 'primary' : 'default'}
                  sx={{ borderRadius: '10px', height: 34, fontWeight: 600, flexShrink: 0, m: 0 }}
                />
              ))}
            </Box>
          </Box>

          <Box>
            <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ letterSpacing: '0.04em', display: 'block', mb: 0.75 }}>
              {lang === 'UZ' ? 'BYUDJET' : lang === 'EN' ? 'BUDGET' : 'БЮДЖЕТ'}
            </Typography>
            <Box sx={scrollRowSx}>
              {BUDGETS.map((b) => {
                const active = budgetId === b.id;
                return (
                  <Chip
                    key={b.id}
                    label={b[lang] || b.RU}
                    clickable
                    onClick={() => setBudgetId(b.id)}
                    color={active ? 'primary' : 'default'}
                    variant={active ? 'filled' : 'outlined'}
                    sx={{ borderRadius: '10px', height: 34, fontWeight: 600, flexShrink: 0, m: 0 }}
                  />
                );
              })}
            </Box>
          </Box>
        </Stack>

        {recommendations.length === 0 ? (
          <Paper elevation={0} sx={{ p: 4, textAlign: 'center', bgcolor: 'action.hover', borderRadius: '14px' }}>
            <Typography color="text.secondary" variant="body2">
              {lang === 'UZ'
                ? 'Ushbu byudjetga mos mahsulot topilmadi. Byudjetni oshirib ko‘ring.'
                : lang === 'EN'
                  ? 'No matches for this budget. Try increasing the limit.'
                  : 'В этом бюджете товаров не нашлось. Попробуйте увеличить лимит.'}
            </Typography>
          </Paper>
        ) : (
          <Grid container spacing={{ xs: 1.25, sm: 1.75 }}>
            {recommendations.map((p) => {
              const qty = cartQtyMap[p.id] || 0;
              return (
                <Grid item xs={12} sm={6} key={p.id}>
                  <Paper
                    elevation={0}
                    sx={{
                      p: { xs: 1.25, sm: 1.5 },
                      borderRadius: '14px',
                      bgcolor: 'action.hover',
                      display: 'flex',
                      alignItems: 'center',
                      gap: { xs: 1.25, sm: 1.5 },
                    }}
                  >
                    <Box
                      onClick={() => {
                        onClose();
                        navigate(`/product/${p.id}`);
                      }}
                      sx={{
                        width: { xs: 70, sm: 76 },
                        height: { xs: 70, sm: 76 },
                        borderRadius: '12px',
                        overflow: 'hidden',
                        flexShrink: 0,
                        cursor: 'pointer',
                        bgcolor: 'background.paper',
                      }}
                    >
                      <img
                        src={optimizeImgUrl(p.img, 180, 75)}
                        alt={p.name}
                        width={76}
                        height={76}
                        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                      />
                    </Box>

                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography
                        variant="body2"
                        fontWeight={700}
                        onClick={() => {
                          onClose();
                          navigate(`/product/${p.id}`);
                        }}
                        sx={{
                          cursor: 'pointer',
                          fontSize: { xs: 13, sm: 13.5 },
                          lineHeight: 1.28,
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                        }}
                      >
                        {p.name}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.35, fontSize: 11.5 }}>
                        ★ {p.rating} · {getCatLabel(p.cat)}
                      </Typography>
                      <Typography variant="subtitle2" fontWeight={800} color="primary.main" sx={{ mt: 0.25, fontSize: { xs: 13.5, sm: 14 } }}>
                        {fmtPrice(p.price)}
                      </Typography>
                    </Box>

                    {qty > 0 ? (
                      <Stack
                        direction="row"
                        alignItems="center"
                        sx={{
                          flexShrink: 0,
                          borderRadius: '10px',
                          bgcolor: 'primary.main',
                          color: 'primary.contrastText',
                          height: 36,
                          px: 0.25,
                        }}
                      >
                        <IconButton
                          size="small"
                          onClick={() => changeCartQty(p.id, -1)}
                          aria-label="Decrease quantity"
                          sx={{ color: 'inherit', p: 0.5 }}
                        >
                          <RemoveRoundedIcon sx={{ fontSize: 16 }} />
                        </IconButton>
                        <Typography
                          variant="body2"
                          fontWeight={800}
                          sx={{ minWidth: 20, textAlign: 'center', fontSize: 13, lineHeight: 1 }}
                        >
                          {qty}
                        </Typography>
                        <IconButton
                          size="small"
                          onClick={() => changeCartQty(p.id, 1)}
                          aria-label="Increase quantity"
                          sx={{ color: 'inherit', p: 0.5 }}
                        >
                          <AddRoundedIcon sx={{ fontSize: 16 }} />
                        </IconButton>
                      </Stack>
                    ) : (
                      <Button
                        size="small"
                        variant="contained"
                        onClick={() => addToCart(p.id)}
                        aria-label="Add to cart"
                        sx={{
                          minWidth: 40,
                          width: 40,
                          height: 36,
                          px: 0,
                          borderRadius: '10px',
                          flexShrink: 0,
                        }}
                      >
                        <AddShoppingCartOutlinedIcon sx={{ fontSize: 18 }} />
                      </Button>
                    )}
                  </Paper>
                </Grid>
              );
            })}
          </Grid>
        )}
      </DialogContent>
    </Dialog>
  );
}
