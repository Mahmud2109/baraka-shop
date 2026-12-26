import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Box,
  Breadcrumbs,
  Button,
  Chip,
  Container,
  FormControl,
  Grid,
  InputLabel,
  Link,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useStore } from '../context/StoreContext';
import { CATEGORIES } from '../i18n/translations';
import ProductCard from '../components/ProductCard';
import { ProductCardSkeleton } from '../components/ProductCardSkeleton';
import { ScrollReveal } from '../components/ScrollReveal';

export function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { products, loading, t, getCatLabel } = useStore();

  const cat = searchParams.get('cat') || '';
  const sub = searchParams.get('sub') || '';
  const q = searchParams.get('q') || '';
  const [sortBy, setSortBy] = useState('popular');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  const updateFilter = (nextCat, nextSub = '', nextQ = q) => {
    const next = new URLSearchParams();
    if (nextCat) next.set('cat', nextCat);
    if (nextSub) next.set('sub', nextSub);
    if (nextQ) next.set('q', nextQ);
    setSearchParams(next);
  };

  const resetAll = () => {
    setMinPrice('');
    setMaxPrice('');
    setSortBy('popular');
    updateFilter('', '', '');
  };

  const filtered = useMemo(() => {
    const ql = q.trim().toLowerCase();
    const min = minPrice ? Number(minPrice) : 0;
    const max = maxPrice ? Number(maxPrice) : Infinity;

    const list = products.filter((p) => {
      if (cat && p.cat !== cat) return false;
      if (sub && p.subcat !== sub) return false;
      if (p.price < min || p.price > max) return false;
      if (ql && !`${p.name} ${p.desc || ''} ${p.cat} ${p.subcat}`.toLowerCase().includes(ql)) {
        return false;
      }
      return true;
    });

    if (sortBy === 'price_asc') return [...list].sort((a, b) => a.price - b.price);
    if (sortBy === 'price_desc') return [...list].sort((a, b) => b.price - a.price);
    if (sortBy === 'rating') return [...list].sort((a, b) => (b.rating || 0) - (a.rating || 0));
    if (sortBy === 'discount') {
      const pct = (p) => (p.oldPrice && p.oldPrice > p.price ? (p.oldPrice - p.price) / p.oldPrice : 0);
      return [...list].sort((a, b) => pct(b) - pct(a));
    }
    return list;
  }, [products, cat, sub, q, sortBy, minPrice, maxPrice]);

  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      <Breadcrumbs sx={{ mb: 2 }}>
        <Link underline="hover" color="inherit" sx={{ cursor: 'pointer' }} onClick={() => updateFilter('', '', '')}>
          {t('home')}
        </Link>
        <Typography color={cat ? 'inherit' : 'text.primary'}>{t('catalog')}</Typography>
        {cat && (
          <Link underline="hover" color="inherit" sx={{ cursor: 'pointer' }} onClick={() => updateFilter(cat, '', q)}>
            {getCatLabel(cat)}
          </Link>
        )}
        {sub && <Typography color="text.primary">{sub}</Typography>}
      </Breadcrumbs>

      {q && (
        <Typography variant="h6" fontWeight={700} mb={2}>
          Поиск: «{q}»
        </Typography>
      )}

      {/* Category Chips */}
      <Stack direction="row" spacing={1} flexWrap="wrap" gap={1} mb={2}>
        <Chip
          label={t('allProducts')}
          color={!cat ? 'primary' : 'default'}
          onClick={() => updateFilter('', '', q)}
        />
        {CATEGORIES.map((c) => (
          <Chip
            key={c.name}
            label={getCatLabel(c.name)}
            color={cat === c.name ? 'primary' : 'default'}
            onClick={() => updateFilter(c.name, '', q)}
          />
        ))}
      </Stack>

      {/* Subcategories */}
      {cat && (CATEGORIES.find((c) => c.name === cat)?.subcats || []).length > 0 && (
        <Stack direction="row" spacing={1} flexWrap="wrap" gap={1} mb={2.5}>
          <Chip
            size="small"
            variant={!sub ? 'filled' : 'outlined'}
            color={!sub ? 'primary' : 'default'}
            label="Все подкатегории"
            onClick={() => updateFilter(cat, '', q)}
          />
          {(CATEGORIES.find((c) => c.name === cat)?.subcats || []).map((s) => (
            <Chip
              key={s}
              size="small"
              variant={sub === s ? 'filled' : 'outlined'}
              color={sub === s ? 'primary' : 'default'}
              label={s}
              onClick={() => updateFilter(cat, s, q)}
            />
          ))}
        </Stack>
      )}

      {/* Filter & Sort Controls */}
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }} justifyContent="space-between" mb={3}>
        <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" gap={1}>
          <TextField
            size="small"
            type="number"
            label="Цена от"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            sx={{ width: 130 }}
          />
          <TextField
            size="small"
            type="number"
            label="Цена до"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            sx={{ width: 130 }}
          />
          {(cat || sub || q || minPrice || maxPrice) && (
            <Button size="small" onClick={resetAll}>
              Сбросить
            </Button>
          )}
        </Stack>

        <Stack direction="row" spacing={2} alignItems="center">
          <Typography variant="body2" color="text.secondary">
            Найдено: {filtered.length}
          </Typography>
          <FormControl size="small" sx={{ minWidth: 190 }}>
            <InputLabel>Сортировка</InputLabel>
            <Select value={sortBy} label="Сортировка" onChange={(e) => setSortBy(e.target.value)}>
              <MenuItem value="popular">По популярности</MenuItem>
              <MenuItem value="price_asc">Сначала дешевле</MenuItem>
              <MenuItem value="price_desc">Сначала дороже</MenuItem>
              <MenuItem value="rating">По рейтингу</MenuItem>
              <MenuItem value="discount">По скидке</MenuItem>
            </Select>
          </FormControl>
        </Stack>
      </Stack>

      {loading && products.length === 0 ? (
        <Grid container spacing={2}>
          {Array.from({ length: 10 }).map((_, i) => (
            <Grid item xs={6} sm={4} md={3} lg={2.4} key={i}>
              <ProductCardSkeleton />
            </Grid>
          ))}
        </Grid>
      ) : filtered.length === 0 ? (
        <Box textAlign="center" py={8}>
          <Typography variant="h6" gutterBottom>
            Ничего не найдено
          </Typography>
          <Typography color="text.secondary" mb={2.5}>
            Попробуйте изменить запрос или сбросить фильтры.
          </Typography>
          <Button variant="contained" onClick={resetAll}>
            Показать все товары
          </Button>
        </Box>
      ) : (
        <Grid container spacing={2}>
          {filtered.map((p, idx) => (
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
