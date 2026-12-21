import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Container,
  Grid,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import DownloadIcon from '@mui/icons-material/Download';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import { useStore } from '../context/StoreContext';
import { apiRequest } from '../api/client';
import { CATEGORIES, fmtPrice } from '../i18n/translations';

export function SellerDashPage() {
  const { user, setAuthOpen, loadBootstrap, showToast, t } = useStore();
  const [seller, setSeller] = useState(null);
  const [myProducts, setMyProducts] = useState([]);
  const [storeForm, setStoreForm] = useState({ name: '', desc: '' });
  const [prodForm, setProdForm] = useState({
    title: '',
    price: '',
    oldPrice: '',
    cat: 'Электроника',
    sub: 'Смартфоны',
    stock: 20,
    img: '',
    desc: '',
  });

  const loadDash = async () => {
    try {
      const res = await apiRequest('/api/seller/me');
      setSeller(res.seller);
      setMyProducts(res.products || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (user) loadDash();
  }, [user]);

  if (!user) {
    return (
      <Container maxWidth="md" sx={{ py: 8, textAlign: 'center' }}>
        <Typography variant="h5" fontWeight={800} mb={2}>
          Войдите, чтобы открыть кабинет продавца
        </Typography>
        <Button variant="contained" onClick={() => setAuthOpen(true)}>
          {t('loginBtn')}
        </Button>
      </Container>
    );
  }

  const handleCreateStore = async (e) => {
    e.preventDefault();
    try {
      const res = await apiRequest('/api/seller/store', {
        method: 'POST',
        body: JSON.stringify(storeForm),
      });
      setSeller(res.seller);
      showToast('Магазин создан!');
      loadBootstrap();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleUploadImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await apiRequest('/api/upload', {
          method: 'POST',
          body: JSON.stringify({ dataUrl: reader.result, filename: file.name }),
        });
        setProdForm((prev) => ({ ...prev, img: res.url }));
        showToast('Фото загружено');
      } catch (err) {
        showToast(err.message, 'error');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddProduct = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/api/seller/products', {
        method: 'POST',
        body: JSON.stringify({
          ...prodForm,
          price: Number(prodForm.price),
          oldPrice: prodForm.oldPrice ? Number(prodForm.oldPrice) : null,
          stock: Number(prodForm.stock),
        }),
      });
      showToast('Товар добавлен!');
      setProdForm({ title: '', price: '', oldPrice: '', cat: 'Электроника', sub: 'Смартфоны', stock: 20, img: '', desc: '' });
      await loadDash();
      loadBootstrap();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteProduct = async (pid) => {
    try {
      await apiRequest(`/api/seller/products/${pid}`, { method: 'DELETE' });
      setMyProducts((prev) => prev.filter((p) => p.id !== pid));
      loadBootstrap();
      showToast('Товар удалён', 'info');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleExportCsv = () => {
    const rows = [
      ['ID', 'Title', 'Category', 'Price', 'Stock'].join(','),
      ...myProducts.map((p) => [p.id, `"${p.title}"`, p.cat, p.price, p.stock].join(',')),
    ].join('\n');
    const blob = new Blob([rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'baraka-products.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Container maxWidth="lg" sx={{ py: 3 }}>
      <Typography variant="h5" fontWeight={800} mb={3}>
        Кабинет продавца
      </Typography>

      {!seller ? (
        <Paper elevation={0} sx={{ p: 3, borderRadius: 4, bgcolor: 'background.paper', maxWidth: 480 }}>
          <Typography variant="h6" fontWeight={700} mb={2}>
            Откройте свой магазин
          </Typography>
          <Box component="form" onSubmit={handleCreateStore}>
            <Stack spacing={2}>
              <TextField
                required
                label="Название магазина"
                value={storeForm.name}
                onChange={(e) => setStoreForm({ ...storeForm, name: e.target.value })}
              />
              <TextField
                label="Описание"
                multiline
                rows={2}
                value={storeForm.desc}
                onChange={(e) => setStoreForm({ ...storeForm, desc: e.target.value })}
              />
              <Button type="submit" variant="contained">
                Создать магазин
              </Button>
            </Stack>
          </Box>
        </Paper>
      ) : (
        <Grid container spacing={3}>
          <Grid item xs={12} md={5}>
            <Paper elevation={0} sx={{ p: 3, borderRadius: 4, bgcolor: 'background.paper' }}>
              <Typography variant="h6" fontWeight={700} mb={2}>
                Добавить товар ({seller.name})
              </Typography>
              <Box component="form" onSubmit={handleAddProduct}>
                <Stack spacing={1.8}>
                  <TextField required label="Название" value={prodForm.title} onChange={(e) => setProdForm({ ...prodForm, title: e.target.value })} />
                  <TextField required type="number" label="Цена (UZS)" value={prodForm.price} onChange={(e) => setProdForm({ ...prodForm, price: e.target.value })} />
                  <TextField type="number" label="Старая цена" value={prodForm.oldPrice} onChange={(e) => setProdForm({ ...prodForm, oldPrice: e.target.value })} />
                  <TextField
                    select
                    label="Категория"
                    value={prodForm.cat}
                    onChange={(e) => {
                      const catObj = CATEGORIES.find((c) => c.name === e.target.value);
                      setProdForm({ ...prodForm, cat: e.target.value, sub: catObj?.subcats?.[0] || '' });
                    }}
                  >
                    {CATEGORIES.map((c) => (
                      <MenuItem key={c.name} value={c.name}>{c.name}</MenuItem>
                    ))}
                  </TextField>
                  <TextField type="number" label="Остаток (шт)" value={prodForm.stock} onChange={(e) => setProdForm({ ...prodForm, stock: e.target.value })} />
                  <TextField label="URL изображения" value={prodForm.img} onChange={(e) => setProdForm({ ...prodForm, img: e.target.value })} />
                  <Button component="label" variant="outlined" startIcon={<CloudUploadIcon />}>
                    Загрузить фото
                    <input type="file" hidden accept="image/*" onChange={handleUploadImage} />
                  </Button>
                  <TextField label="Описание" multiline rows={2} value={prodForm.desc} onChange={(e) => setProdForm({ ...prodForm, desc: e.target.value })} />
                  <Button type="submit" variant="contained">
                    Опубликовать товар
                  </Button>
                </Stack>
              </Box>
            </Paper>
          </Grid>

          <Grid item xs={12} md={7}>
            <Paper elevation={0} sx={{ p: 3, borderRadius: 4, bgcolor: 'background.paper' }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
                <Typography variant="h6" fontWeight={700}>
                  Мои товары ({myProducts.length})
                </Typography>
                <Button size="small" startIcon={<DownloadIcon />} onClick={handleExportCsv}>
                  CSV
                </Button>
              </Stack>
              <Stack spacing={1.5}>
                {myProducts.map((p) => (
                  <Stack key={p.id} direction="row" alignItems="center" justifyContent="space-between" sx={{ p: 1.5, borderRadius: 2.5, bgcolor: 'action.hover' }}>
                    <Stack direction="row" spacing={1.5} alignItems="center">
                      <Box component="img" src={p.img} alt={p.title} sx={{ width: 48, height: 48, borderRadius: 1.5, objectFit: 'cover' }} />
                      <Box>
                        <Typography fontWeight={700} variant="body2">{p.title}</Typography>
                        <Typography variant="caption" color="text.secondary">
                          {fmtPrice(p.price)} · Остаток: {p.stock}
                        </Typography>
                      </Box>
                    </Stack>
                    <Button size="small" color="error" onClick={() => handleDeleteProduct(p.id)}>
                      Удалить
                    </Button>
                  </Stack>
                ))}
              </Stack>
            </Paper>
          </Grid>
        </Grid>
      )}
    </Container>
  );
}
