import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogContent,
  Grid,
  IconButton,
  Stack,
  Typography,
} from '@mui/material';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import ShoppingBagOutlinedIcon from '@mui/icons-material/ShoppingBagOutlined';
import StarRoundedIcon from '@mui/icons-material/StarRounded';
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded';
import { useStore } from '../../context/StoreContext';
import { fmtPrice, optimizeImgUrl } from '../../i18n/translations';

export default function QuickViewModal({ product, onClose }) {
  const navigate = useNavigate();
  const { addToCart, t, lang } = useStore();
  const variants = Array.isArray(product?.variants) ? product.variants : [];
  const [selectedVariant, setSelectedVariant] = useState(variants[0]?.label || '');

  useEffect(() => {
    setSelectedVariant(Array.isArray(product?.variants) ? product.variants[0]?.label || '' : '');
  }, [product]);

  if (!product) return null;

  const activeVar = variants.find((v) => v.label === selectedVariant);
  const price = Math.max(1, (product.price || 0) + (activeVar?.priceDelta || 0));
  const stock = activeVar?.stock ?? product.stock ?? 0;

  return (
    <Dialog open={Boolean(product)} onClose={onClose} maxWidth="md" fullWidth>
      <DialogContent sx={{ p: { xs: 2.5, sm: 3.5 }, position: 'relative' }}>
        <IconButton
          aria-label="Close"
          onClick={onClose}
          sx={{ position: 'absolute', top: 12, right: 12, bgcolor: 'action.hover' }}
        >
          <CloseRoundedIcon fontSize="small" />
        </IconButton>

        <Grid container spacing={3} alignItems="center">
          <Grid item xs={12} sm={5}>
            <Box
              sx={{
                aspectRatio: '1 / 1',
                borderRadius: '14px',
                overflow: 'hidden',
                bgcolor: 'action.hover',
              }}
            >
              <img
                src={optimizeImgUrl(product.img || 'https://placehold.co/480x480?text=Birklik', 480, 80)}
                alt={product.name}
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
            </Box>
          </Grid>

          <Grid item xs={12} sm={7}>
            <Stack spacing={1.5}>
              <Stack direction="row" spacing={1} alignItems="center">
                <Chip
                  size="small"
                  icon={<StarRoundedIcon sx={{ fontSize: 16, color: '#F59E0B !important' }} />}
                  label={`${product.rating} (${product.reviews})`}
                  sx={{ fontWeight: 600 }}
                />
                <Typography variant="caption" color={stock > 0 ? 'success.main' : 'error.main'} fontWeight={600}>
                  {stock > 0 ? `${lang === 'UZ' ? 'Mavjud' : lang === 'EN' ? 'In stock' : 'В наличии'}: ${stock}` : t('outOfStock')}
                </Typography>
              </Stack>

              <Typography variant="h5" fontWeight={700} pr={4}>
                {product.name}
              </Typography>

              <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.55 }}>
                {product.desc}
              </Typography>

              <Stack direction="row" alignItems="baseline" spacing={1.25}>
                <Typography variant="h5" fontWeight={800} sx={{ fontVariantNumeric: 'tabular-nums' }}>
                  {fmtPrice(price)}
                </Typography>
                {product.oldPrice > product.price && (
                  <Typography variant="body2" color="text.secondary" sx={{ textDecoration: 'line-through' }}>
                    {fmtPrice(product.oldPrice)}
                  </Typography>
                )}
              </Stack>

              {variants.length > 0 && (
                <Box>
                  <Typography variant="caption" fontWeight={700} color="text.secondary" display="block" mb={0.75}>
                    {lang === 'UZ' ? 'Variantni tanlang' : lang === 'EN' ? 'Choose variant' : 'Выберите вариант'}
                  </Typography>
                  <Stack direction="row" spacing={0.75} flexWrap="wrap" gap={0.75}>
                    {variants.map((v) => (
                      <Chip
                        key={v.label}
                        label={v.label}
                        clickable
                        onClick={() => setSelectedVariant(v.label)}
                        color={selectedVariant === v.label ? 'primary' : 'default'}
                        variant={selectedVariant === v.label ? 'filled' : 'outlined'}
                        sx={{ borderRadius: '8px', fontWeight: 600 }}
                      />
                    ))}
                  </Stack>
                </Box>
              )}

              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.2} pt={1}>
                <Button
                  variant="contained"
                  size="large"
                  fullWidth
                  disabled={stock <= 0}
                  startIcon={<ShoppingBagOutlinedIcon />}
                  onClick={() => {
                    addToCart(product.id, selectedVariant);
                    onClose();
                  }}
                  sx={{ borderRadius: '10px' }}
                >
                  {t('addToCart')}
                </Button>
                <Button
                  variant="outlined"
                  size="large"
                  endIcon={<OpenInNewRoundedIcon fontSize="small" />}
                  onClick={() => {
                    onClose();
                    navigate(`/product/${product.id}`);
                  }}
                  sx={{ borderRadius: '10px', whiteSpace: 'nowrap' }}
                >
                  {lang === 'UZ' ? 'Batafsil' : lang === 'EN' ? 'Details' : 'Подробнее'}
                </Button>
              </Stack>
            </Stack>
          </Grid>
        </Grid>
      </DialogContent>
    </Dialog>
  );
}
