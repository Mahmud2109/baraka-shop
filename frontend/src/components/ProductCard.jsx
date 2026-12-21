import { useNavigate } from 'react-router-dom';
import { Box, Button, Card, Chip, IconButton, LinearProgress, Typography } from '@mui/material';
import FavoriteIcon from '@mui/icons-material/Favorite';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import ShoppingBagOutlinedIcon from '@mui/icons-material/ShoppingBagOutlined';
import StarIcon from '@mui/icons-material/Star';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import { useStore } from '../context/StoreContext';
import { fmtPrice } from '../i18n/translations';

export default function ProductCard({ product, dealStock }) {
  const navigate = useNavigate();
  const { sellers, cart, wishlist, addToCart, changeCartQty, toggleWishlist, t } = useStore();
  const seller = sellers.find((s) => s.id === product.sellerId);
  const cartItem = cart.find((i) => i.id === product.id);
  const inWL = wishlist.includes(product.id);
  const disc = product.oldPrice ? Math.round((1 - product.price / product.oldPrice) * 100) : 0;

  return (
    <Card
      onClick={() => navigate(`/product/${product.id}`)}
      sx={{
        p: 1,
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        cursor: 'pointer',
        transition: 'transform 0.25s cubic-bezier(.22,1,.36,1), box-shadow 0.25s ease',
        '&:hover': { transform: 'translateY(-4px)', boxShadow: '0 14px 30px rgba(18,19,22,0.08)' },
      }}
    >
      <Box sx={{ position: 'relative', height: { xs: 155, sm: 205 }, borderRadius: '14px', overflow: 'hidden', bgcolor: 'action.hover' }}>
        <Box
          component="img"
          src={product.img}
          alt={product.name}
          loading="lazy"
          sx={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.4s ease', '.MuiCard-root:hover &': { transform: 'scale(1.04)' } }}
        />
        {(product.badge || disc > 0) && (
          <Chip
            label={product.badge || `-${disc}%`}
            size="small"
            sx={{
              position: 'absolute',
              top: 8,
              left: 8,
              height: 24,
              fontSize: 11,
              fontWeight: 600,
              color: '#fff',
              bgcolor: product.badge === 'Sale' || !product.badge ? 'primary.main' : 'rgba(18,19,22,0.78)',
              backdropFilter: 'blur(8px)',
            }}
          />
        )}
        <IconButton
          size="small"
          onClick={(e) => { e.stopPropagation(); toggleWishlist(product.id); }}
          sx={{
            position: 'absolute',
            top: 8,
            right: 8,
            bgcolor: inWL ? '#FEF2F2' : 'rgba(255,255,255,0.88)',
            color: inWL ? 'error.main' : 'text.secondary',
            '&:hover': { bgcolor: '#fff', color: 'error.main' },
          }}
        >
          {inWL ? <FavoriteIcon fontSize="small" /> : <FavoriteBorderIcon fontSize="small" />}
        </IconButton>
      </Box>

      <Box sx={{ p: 1, pt: 1.4, display: 'flex', flexDirection: 'column', flex: 1 }}>
        <Typography
          variant="body2"
          sx={{ fontWeight: 600, lineHeight: 1.35, mb: 0.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}
        >
          {product.name}
        </Typography>

        {seller && (
          <Typography
            variant="caption"
            color="text.secondary"
            onClick={(e) => { e.stopPropagation(); navigate(`/seller/${seller.id}`); }}
            sx={{ mb: 0.8, '&:hover': { color: 'primary.main' } }}
          >
            {seller.name}
          </Typography>
        )}

        <Typography variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
          {fmtPrice(product.price)}
        </Typography>
        {product.oldPrice && (
          <Typography variant="caption" color="text.disabled" sx={{ textDecoration: 'line-through' }}>
            {fmtPrice(product.oldPrice)}
          </Typography>
        )}

        <Box sx={{ my: 0.8 }}>
          <Box
            component="span"
            sx={{
              display: 'inline-block',
              px: 1,
              py: 0.25,
              borderRadius: '6px',
              fontSize: 11,
              fontWeight: 600,
              bgcolor: (theme) => (theme.palette.mode === 'dark' ? 'rgba(245,158,11,0.16)' : '#FEF3C7'),
              color: (theme) => (theme.palette.mode === 'dark' ? '#FCD34D' : '#92400E'),
            }}
          >
            {t('fromPerMo') ? `${t('fromPerMo')} ` : ''}{fmtPrice(Math.round(product.price / 12))} {t('perMo')}
          </Box>
        </Box>

        {typeof dealStock === 'number' && (
          <Box sx={{ mb: 1 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'text.secondary', mb: 0.4 }}>
              <span>Осталось: {dealStock} {t('pcs')}</span>
              <span>-{disc}%</span>
            </Box>
            <LinearProgress variant="determinate" value={Math.min(92, Math.max(18, (dealStock / 20) * 100))} sx={{ height: 5, borderRadius: 999 }} />
          </Box>
        )}

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, fontSize: 12, color: 'text.secondary', mt: 'auto', mb: 1.2 }}>
          <StarIcon sx={{ fontSize: 15, color: '#F59E0B' }} />
          <span>{product.rating} ({product.reviews} {t('reviewsWord')})</span>
        </Box>

        {cartItem ? (
          <Box
            onClick={(e) => e.stopPropagation()}
            sx={{
              height: 36,
              bgcolor: (theme) => (theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.08)' : '#F1F2F6'),
              borderRadius: '11px',
              p: '3px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <IconButton
              size="small"
              onClick={() => changeCartQty(product.id, -1)}
              sx={{ width: 30, height: 30, borderRadius: '8px', bgcolor: 'background.paper', boxShadow: '0 1px 3px rgba(15,23,42,0.08)' }}
            >
              <RemoveIcon fontSize="small" />
            </IconButton>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>{cartItem.qty}</Typography>
            <IconButton
              size="small"
              onClick={() => changeCartQty(product.id, 1)}
              sx={{ width: 30, height: 30, borderRadius: '8px', bgcolor: 'background.paper', boxShadow: '0 1px 3px rgba(15,23,42,0.08)' }}
            >
              <AddIcon fontSize="small" />
            </IconButton>
          </Box>
        ) : (
          <Button
            variant="contained"
            fullWidth
            size="small"
            startIcon={<ShoppingBagOutlinedIcon sx={{ fontSize: 16 }} />}
            onClick={(e) => { e.stopPropagation(); addToCart(product.id); }}
            sx={{ height: 36, borderRadius: '12px', fontSize: 13 }}
          >
            {t('addToCart')}
          </Button>
        )}
      </Box>
    </Card>
  );
}
