import { useCallback, useEffect, useState } from 'react';
import {
  Box,
  Button,
  Chip,
  Container,
  Grid,
  MenuItem,
  Paper,
  Select,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import DownloadIcon from '@mui/icons-material/Download';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import { useStore } from '../../context/StoreContext';
import { apiRequest } from '../../api/client';
import { CATEGORIES, ORDER_STATUS_META, fmtDate, fmtPrice } from '../../i18n/translations';

const EMPTY_FORM = {
  name: '',
  desc: '',
  price: '',
  oldPrice: '',
  cat: 'Электроника',
  subcat: 'Смартфоны',
  stock: 20,
  img: '',
};

export function SellerDashPage() {
  const { user, setUser, setAuthOpen, loadBootstrap, showToast, t } = useStore();
  const [seller, setSeller] = useState(null);
  const [myProducts, setMyProducts] = useState([]);
  const [sellerOrders, setSellerOrders] = useState([]);
  const [tab, setTab] = useState(0);
  const [storeForm, setStoreForm] = useState({ name: '', desc: '' });
  const [prodForm, setProdForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);

  const loadDash = useCallback(async () => {
    try {
      const res = await apiRequest('/api/seller/me');
      setSeller(res.seller);
      setMyProducts(res.products || []);
      setSellerOrders(res.orders || []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (user) loadDash();
  }, [user, loadDash]);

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
      const res = await apiRequest('/api/sellers', {
        method: 'POST',
        body: JSON.stringify(storeForm),
      });
      setSeller(res.seller);
      if (res.user) setUser(res.user);
      showToast('Магазин создан!');
      loadBootstrap();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleUploadImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1572864) {
      showToast('Файл слишком большой (макс 1.5 МБ)', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await apiRequest('/api/upload', {
          method: 'POST',
          body: JSON.stringify({ dataUrl: reader.result }),
        });
        setProdForm((prev) => ({ ...prev, img: res.url }));
        showToast('Фото загружено');
      } catch (err) {
        showToast(err.message, 'error');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitProduct = async (e) => {
    e.preventDefault();
    const payload = {
      name: prodForm.name.trim(),
      desc: prodForm.desc.trim(),
      cat: prodForm.cat,
      subcat: prodForm.subcat,
      price: Number(prodForm.price),
      oldPrice: prodForm.oldPrice ? Number(prodForm.oldPrice) : null,
      stock: Number(prodForm.stock),
      img: prodForm.img.trim(),
    };
    try {
      if (editingId) {
        await apiRequest(`/api/products/${encodeURIComponent(editingId)}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('Товар обновлён!');
      } else {
        await apiRequest('/api/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('Товар добавлен!');
      }
      setEditingId(null);
      setProdForm(EMPTY_FORM);
      await loadDash();
      loadBootstrap();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleEditStart = (p) => {
    setEditingId(p.id);
    setProdForm({
      name: p.name || '',
      desc: p.desc || '',
      price: p.price || '',
      oldPrice: p.oldPrice || '',
      cat: p.cat || 'Электроника',
      subcat: p.subcat || 'Смартфоны',
      stock: p.stock ?? 0,
      img: p.img || '',
    });
    setTab(0);
  };

  const handleDeleteProduct = async (pid) => {
    try {
      await apiRequest(`/api/products/${encodeURIComponent(pid)}`, { method: 'DELETE' });
      setMyProducts((prev) => prev.filter((p) => p.id !== pid));
      loadBootstrap();
      showToast('Товар удалён', 'info');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleOrderStatus = async (orderId, status) => {
    try {
      const res = await apiRequest(`/api/seller/orders/${encodeURIComponent(orderId)}/status`, {
        method: 'POST',
        body: JSON.stringify({ status }),
      });
      setSellerOrders((prev) => prev.map((o) => (o.id === orderId ? res.order : o)));
      showToast('Статус заказа обновлён');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleExportCsv = () => {
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = [
      ['ID', 'Name', 'Category', 'Subcategory', 'Price', 'Stock'].join(','),
      ...myProducts.map((p) => [esc(p.id), esc(p.name), esc(p.cat), esc(p.subcat), p.price, p.stock].join(',')),
    ].join('\n');
    const blob = new Blob([rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'birklik-products.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const subcats = CATEGORIES.find((c) => c.name === prodForm.cat)?.subcats || [];

  return (
    <Container maxWidth="lg" sx={{ py: 3 }}>
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} mb={3} spacing={1}>
        <Typography variant="h5" fontWeight={800}>
          {t('sellerDash')}{seller ? ` — ${seller.name}` : ''}
        </Typography>
        {seller && (
          <Stack direction="row" spacing={1}>
            <Chip label={`★ ${seller.rating}`} color="warning" variant="outlined" />
            <Chip label={`Заказов: ${seller.orders}`} variant="outlined" />
            <Chip label={`Подписчиков: ${seller.subs}`} variant="outlined" />
          </Stack>
        )}
      </Stack>

      {!seller ? (
        <Paper elevation={0} sx={{ p: 3, borderRadius: '12px', bgcolor: 'background.paper', maxWidth: 480 }}>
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
        <>
          <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 3 }}>
            <Tab label={`Товары (${myProducts.length})`} />
            <Tab label={`Заказы (${sellerOrders.length})`} />
          </Tabs>

          {tab === 0 && (
            <Grid container spacing={3}>
              <Grid item xs={12} md={5}>
                <Paper elevation={0} sx={{ p: 3, borderRadius: '12px', bgcolor: 'background.paper' }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
                    <Typography variant="h6" fontWeight={700}>
                      {editingId ? 'Редактировать товар' : 'Добавить товар'}
                    </Typography>
                    {editingId && (
                      <Button size="small" onClick={() => { setEditingId(null); setProdForm(EMPTY_FORM); }}>
                        Отмена
                      </Button>
                    )}
                  </Stack>
                  <Box component="form" onSubmit={handleSubmitProduct}>
                    <Stack spacing={1.8}>
                      <TextField required label="Название" value={prodForm.name} onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })} />
                      <TextField label="Краткое описание" multiline rows={2} value={prodForm.desc} onChange={(e) => setProdForm({ ...prodForm, desc: e.target.value })} inputProps={{ maxLength: 240 }} />
                      <TextField required type="number" label="Цена (UZS)" value={prodForm.price} onChange={(e) => setProdForm({ ...prodForm, price: e.target.value })} />
                      <TextField type="number" label="Старая цена" value={prodForm.oldPrice} onChange={(e) => setProdForm({ ...prodForm, oldPrice: e.target.value })} />
                      <TextField
                        select
                        label="Категория"
                        value={prodForm.cat}
                        onChange={(e) => {
                          const catObj = CATEGORIES.find((c) => c.name === e.target.value);
                          setProdForm({ ...prodForm, cat: e.target.value, subcat: catObj?.subcats?.[0] || 'Общее' });
                        }}
                      >
                        {CATEGORIES.map((c) => (
                          <MenuItem key={c.name} value={c.name}>{c.name}</MenuItem>
                        ))}
                      </TextField>
                      {subcats.length > 0 && (
                        <TextField
                          select
                          label="Подкатегория"
                          value={subcats.includes(prodForm.subcat) ? prodForm.subcat : subcats[0]}
                          onChange={(e) => setProdForm({ ...prodForm, subcat: e.target.value })}
                        >
                          {subcats.map((s) => (
                            <MenuItem key={s} value={s}>{s}</MenuItem>
                          ))}
                        </TextField>
                      )}
                      <TextField type="number" label="Остаток (шт)" value={prodForm.stock} onChange={(e) => setProdForm({ ...prodForm, stock: e.target.value })} />
                      <TextField label="URL изображения" value={prodForm.img} onChange={(e) => setProdForm({ ...prodForm, img: e.target.value })} />
                      <Button component="label" variant="outlined" startIcon={<CloudUploadIcon />}>
                        Загрузить фото (PNG/JPG/WEBP)
                        <input type="file" hidden accept="image/png,image/jpeg,image/webp" onChange={handleUploadImage} />
                      </Button>
                      <Button type="submit" variant="contained">
                        {editingId ? 'Сохранить изменения' : 'Опубликовать товар'}
                      </Button>
                    </Stack>
                  </Box>
                </Paper>
              </Grid>

              <Grid item xs={12} md={7}>
                <Paper elevation={0} sx={{ p: 3, borderRadius: '12px', bgcolor: 'background.paper' }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
                    <Typography variant="h6" fontWeight={700}>
                      Мои товары ({myProducts.length})
                    </Typography>
                    <Button size="small" startIcon={<DownloadIcon />} onClick={handleExportCsv} disabled={!myProducts.length}>
                      CSV
                    </Button>
                  </Stack>
                  {myProducts.length === 0 ? (
                    <Typography color="text.secondary">Вы ещё не добавили ни одного товара.</Typography>
                  ) : (
                    <Stack spacing={1.5}>
                      {myProducts.map((p) => (
                        <Stack key={p.id} direction="row" alignItems="center" justifyContent="space-between" sx={{ p: 1.5, borderRadius: '10px', bgcolor: 'action.hover' }}>
                          <Stack direction="row" spacing={1.5} alignItems="center" sx={{ minWidth: 0 }}>
                            <Box
                              component="img"
                              src={p.img || 'https://placehold.co/96x96?text=No+Img'}
                              alt={p.name}
                              sx={{ width: 48, height: 48, borderRadius: '8px', objectFit: 'cover', flexShrink: 0 }}
                            />
                            <Box sx={{ minWidth: 0 }}>
                              <Typography fontWeight={700} variant="body2" noWrap>{p.name}</Typography>
                              <Typography variant="caption" color="text.secondary">
                                {fmtPrice(p.price)} · Остаток: {p.stock} шт.
                              </Typography>
                            </Box>
                          </Stack>
                          <Stack direction="row" spacing={0.5} flexShrink={0}>
                            <Button size="small" startIcon={<EditOutlinedIcon />} onClick={() => handleEditStart(p)}>
                              Изм.
                            </Button>
                            <Button size="small" color="error" onClick={() => handleDeleteProduct(p.id)}>
                              Удалить
                            </Button>
                          </Stack>
                        </Stack>
                      ))}
                    </Stack>
                  )}
                </Paper>
              </Grid>
            </Grid>
          )}

          {tab === 1 && (
            <Paper elevation={0} sx={{ p: 3, borderRadius: '12px', bgcolor: 'background.paper' }}>
              {sellerOrders.length === 0 ? (
                <Typography color="text.secondary">Пока нет заказов на ваши товары.</Typography>
              ) : (
                <Stack spacing={1.5}>
                  {sellerOrders.map((ord) => {
                    const meta = ORDER_STATUS_META[ord.status] || { label: ord.status, color: 'default' };
                    return (
                      <Stack key={ord.id} direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={1.5} sx={{ p: 2, borderRadius: '10px', bgcolor: 'action.hover' }}>
                        <Box>
                          <Typography fontWeight={700}>#{ord.id} — {ord.userName || ord.userEmail}</Typography>
                          <Typography variant="caption" color="text.secondary">
                            {fmtDate(ord.date)} · {fmtPrice(ord.total)} · {ord.pickupPoint}
                          </Typography>
                        </Box>
                        {ord.status === 'cancelled' ? (
                          <Chip label={meta.label} color="error" size="small" />
                        ) : (
                          <Select size="small" value={ord.status} onChange={(e) => handleOrderStatus(ord.id, e.target.value)}>
                            <MenuItem value="processing">В обработке</MenuItem>
                            <MenuItem value="shipping">В пути</MenuItem>
                            <MenuItem value="delivered">Доставлен</MenuItem>
                          </Select>
                        )}
                      </Stack>
                    );
                  })}
                </Stack>
              )}
            </Paper>
          )}
        </>
      )}
    </Container>
  );
}
