import { Suspense, lazy, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Card, IconButton, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import FavoriteIcon from '@mui/icons-material/Favorite';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import AddShoppingCartOutlinedIcon from '@mui/icons-material/AddShoppingCartOutlined';
import CompareArrowsIcon from '@mui/icons-material/CompareArrows';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import StarRoundedIcon from '@mui/icons-material/StarRounded';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import { useStore } from '../../context/StoreContext';
import { fmtPrice, optimizeImgUrl } from '../../i18n/translations';

const QuickViewModal = lazy(() => import('../modals/QuickViewModal'));

export default function ProductCard({ product }) {
  const navigate = useNavigate();
  const { cart, wishlist, compareIds, addToCart, changeCartQty, toggleWishlist, toggleCompare, t, lang } = useStore();
  const [quickOpen, setQuickOpen] = useState(false);
  const cartItem = cart.find((i) => i.id === product.id);
  const inWL = wishlist.includes(product.id);
  const inCmp = compareIds.includes(product.id);
  const disc = product.oldPrice && product.oldPrice > product.price
    ? Math.round((1 - product.price / product.oldPrice) * 100)
    : 0;
  const outOfStock = (product.stock ?? 0) <= 0;

  return (
    <>
    <Card
      onClick={() => navigate(`/product/${product.id}`)}
      sx={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        cursor: 'pointer',
        borderRadius: '14px',
        overflow: 'hidden',
        border: 'none',
        bgcolor: 'background.paper',
        boxShadow: (theme) =>
          theme.palette.mode === 'dark'
            ? '0 2px 12px rgba(0,0,0,0.26)'
            : '0 2px 10px rgba(30,41,59,0.04)',
        transition: 'transform 0.24s cubic-bezier(.22,1,.36,1), box-shadow 0.24s ease',
        '&:hover': {
          transform: 'translateY(-4px)',
          boxShadow: (theme) =>
            theme.palette.mode === 'dark'
              ? '0 14px 32px rgba(0,0,0,0.44)'
              : '0 14px 30px rgba(30,41,59,0.09)',
          '& .birklik-card-img': { transform: 'scale(1.05)' },
        },
      }}
    >
      {/* Clean edge-to-edge image */}
      <Box
        sx={{
          position: 'relative',
          aspectRatio: '1 / 1.02',
          width: '100%',
          overflow: 'hidden',
          bgcolor: (theme) => (theme.palette.mode === 'dark' ? '#1E293B' : '#F1F4F8'),
        }}
      >
        <img
          className="birklik-card-img"
          src={optimizeImgUrl(product.img || 'https://placehold.co/400x400?text=Birklik', 320, 72)}
          alt={product.name}
          width={320}
          height={326}
          loading="lazy"
          decoding="async"
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
            opacity: outOfStock ? 0.5 : 1,
            transition: 'transform 0.45s cubic-bezier(.22,1,.36,1)',
          }}
        />

        {/* Minimal wishlist & compare floating icons */}
        <Box
          sx={{
            position: 'absolute',
            top: 10,
            right: 10,
            display: 'flex',
            flexDirection: 'column',
            gap: 0.6,
          }}
        >
          <IconButton
            size="small"
            aria-label={inWL ? 'Remove from wishlist' : 'Add to wishlist'}
            onClick={(e) => { e.stopPropagation(); toggleWishlist(product.id); }}
            sx={{
              width: 32,
              height: 32,
              borderRadius: '50%',
              bgcolor: (theme) =>
                inWL
                  ? theme.palette.mode === 'dark'
                    ? 'rgba(220,38,38,0.24)'
                    : 'rgba(254,226,226,0.96)'
                  : theme.palette.mode === 'dark'
                    ? 'rgba(15,23,42,0.72)'
                    : 'rgba(255,255,255,0.9)',
              color: (theme) =>
                inWL
                  ? theme.palette.mode === 'dark'
                    ? '#FCA5A5'
                    : '#DC2626'
                  : theme.palette.mode === 'dark'
                    ? '#E2E8F0'
                    : '#475569',
              backdropFilter: 'blur(8px)',
              boxShadow: '0 2px 8px rgba(15,23,42,0.12)',
              animation: inWL ? 'zilqaPop 0.3s ease' : 'none',
              '&:hover': {
                bgcolor: (theme) => (theme.palette.mode === 'dark' ? 'rgba(15,23,42,0.92)' : '#FFFFFF'),
                color: '#EF4444',
                transform: 'scale(1.08)',
              },
            }}
          >
            {inWL ? <FavoriteIcon sx={{ fontSize: 16 }} /> : <FavoriteBorderIcon sx={{ fontSize: 16 }} />}
          </IconButton>

          <Tooltip title={t('compare')} placement="left">
            <IconButton
              size="small"
              aria-label="Toggle compare"
              onClick={(e) => { e.stopPropagation(); toggleCompare(product.id); }}
              sx={{
                width: 32,
                height: 32,
                borderRadius: '50%',
                bgcolor: (theme) =>
                  inCmp
                    ? theme.palette.primary.main
                    : theme.palette.mode === 'dark'
                      ? 'rgba(15,23,42,0.72)'
                      : 'rgba(255,255,255,0.9)',
                color: (theme) =>
                  inCmp
                    ? '#FFFFFF'
                    : theme.palette.mode === 'dark'
                      ? '#E2E8F0'
                      : '#475569',
                backdropFilter: 'blur(8px)',
                boxShadow: '0 2px 8px rgba(15,23,42,0.12)',
                '&:hover': {
                  bgcolor: (theme) =>
                    inCmp
                      ? theme.palette.primary.dark
                      : theme.palette.mode === 'dark'
                        ? 'rgba(15,23,42,0.92)'
                        : '#FFFFFF',
                  color: inCmp ? '#FFFFFF' : 'primary.main',
                  transform: 'scale(1.08)',
                },
              }}
            >
              <CompareArrowsIcon sx={{ fontSize: 16 }} />
            </IconButton>
          </Tooltip>

          <Tooltip title={lang === 'UZ' ? 'Tez ko‘rish' : lang === 'EN' ? 'Quick view' : 'Быстрый просмотр'} placement="left">
            <IconButton
              size="small"
              aria-label="Quick view"
              onClick={(e) => { e.stopPropagation(); setQuickOpen(true); }}
              sx={{
                width: 32,
                height: 32,
                borderRadius: '50%',
                bgcolor: (theme) => (theme.palette.mode === 'dark' ? 'rgba(15,23,42,0.72)' : 'rgba(255,255,255,0.9)'),
                color: (theme) => (theme.palette.mode === 'dark' ? '#E2E8F0' : '#475569'),
                backdropFilter: 'blur(8px)',
                boxShadow: '0 2px 8px rgba(15,23,42,0.12)',
                '&:hover': {
                  bgcolor: (theme) => (theme.palette.mode === 'dark' ? 'rgba(15,23,42,0.92)' : '#FFFFFF'),
                  color: 'primary.main',
                  transform: 'scale(1.08)',
                },
              }}
            >
              <VisibilityOutlinedIcon sx={{ fontSize: 16 }} />
            </IconButton>
          </Tooltip>
        </Box>

        {/* Clean compact discount / badge pill at bottom-left */}
        {(disc > 0 || product.badge) && (
          <Box
            sx={{
              position: 'absolute',
              bottom: 10,
              left: 10,
              px: 1,
              py: 0.25,
              borderRadius: '6px',
              fontSize: 11,
              fontWeight: 600,
              backdropFilter: 'blur(6px)',
              color: '#FFFFFF',
              bgcolor: (theme) =>
                product.badge === 'Новинка'
                  ? 'rgba(13,148,136,0.92)'
                  : product.badge === 'Хит'
                    ? 'rgba(234,88,12,0.92)'
                    : alpha(theme.palette.primary.main, 0.92),
            }}
          >
            {disc > 0 ? `-${disc}%` : product.badge}
          </Box>
        )}
      </Box>

      {/* Calm, airy content — Price first, Title, Rating + compact Cart button */}
      <Box sx={{ p: 1.75, display: 'flex', flexDirection: 'column', flex: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.9, flexWrap: 'wrap', mb: 0.6 }}>
          <Typography
            variant="subtitle1"
            component="p"
            sx={{
              fontWeight: 700,
              fontSize: 16.5,
              lineHeight: 1.15,
              letterSpacing: '-0.02em',
              fontVariantNumeric: 'tabular-nums',
              color: 'text.primary',
            }}
          >
            {fmtPrice(product.price)}
          </Typography>
          {product.oldPrice > product.price && (
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ textDecoration: 'line-through', fontSize: 12, fontVariantNumeric: 'tabular-nums', opacity: 0.8 }}
            >
              {fmtPrice(product.oldPrice)}
            </Typography>
          )}
        </Box>

        <Typography
          variant="body2"
          component="h3"
          sx={{
            fontWeight: 600,
            fontSize: 14,
            lineHeight: 1.32,
            color: 'text.primary',
            mb: 0.5,
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {product.name}
        </Typography>

        <Typography
          variant="caption"
          sx={{
            fontSize: 12,
            lineHeight: 1.4,
            color: 'text.secondary',
            mb: 1.25,
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
            minHeight: '2.8em',
          }}
        >
          {product.desc || `${product.subcat || product.cat} · В наличии ${product.stock ?? 0} ${t('pcs')}`}
        </Typography>

        <Box sx={{ mt: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.3 }}>
            <StarRoundedIcon sx={{ fontSize: 18, color: '#F59E0B' }} />
            <Typography variant="caption" sx={{ fontWeight: 600, fontSize: 12.5, color: 'text.primary' }}>
              {product.rating}
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ fontSize: 11.5, ml: 0.25 }}>
              ({product.reviews})
            </Typography>
          </Box>

          {cartItem ? (
            <Box
              onClick={(e) => e.stopPropagation()}
              sx={{
                height: 36,
                borderRadius: '10px',
                bgcolor: 'primary.light',
                color: 'primary.main',
                display: 'flex',
                alignItems: 'center',
                gap: 0.25,
                px: 0.4,
              }}
            >
              <IconButton
                size="small"
                aria-label="Decrease quantity"
                onClick={() => changeCartQty(product.id, -1)}
                sx={{ width: 28, height: 28, color: 'primary.main', borderRadius: '8px' }}
              >
                <RemoveIcon sx={{ fontSize: 16 }} />
              </IconButton>
              <Typography variant="caption" sx={{ fontWeight: 700, minWidth: 16, textAlign: 'center', fontSize: 13 }}>
                {cartItem.qty}
              </Typography>
              <IconButton
                size="small"
                aria-label="Increase quantity"
                disabled={cartItem.qty >= (product.stock ?? 99)}
                onClick={() => changeCartQty(product.id, 1)}
                sx={{ width: 28, height: 28, color: 'primary.main', borderRadius: '8px' }}
              >
                <AddIcon sx={{ fontSize: 16 }} />
              </IconButton>
            </Box>
          ) : (
            <Tooltip title={outOfStock ? t('outOfStock') : t('addToCart')}>
              <span>
                <IconButton
                  size="small"
                  disabled={outOfStock}
                  aria-label={t('addToCart')}
                  onClick={(e) => { e.stopPropagation(); addToCart(product.id); }}
                  sx={{
                    width: 38,
                    height: 38,
                    borderRadius: '10px',
                    bgcolor: 'primary.light',
                    color: 'primary.main',
                    transition: 'transform 0.2s cubic-bezier(.22,1,.36,1), background-color 0.2s ease, color 0.2s ease, box-shadow 0.2s ease',
                    '&:hover': {
                      bgcolor: 'primary.main',
                      color: '#FFFFFF',
                      transform: 'scale(1.06)',
                      boxShadow: (theme) => `0 6px 16px ${alpha(theme.palette.primary.main, 0.3)}`,
                    },
                  }}
                >
                  <AddShoppingCartOutlinedIcon sx={{ fontSize: 19 }} />
                </IconButton>
              </span>
            </Tooltip>
          )}
        </Box>
      </Box>
    </Card>
    {quickOpen && (
      <Suspense fallback={null}>
        <QuickViewModal product={product} onClose={() => setQuickOpen(false)} />
      </Suspense>
    )}
    </>
  );
}
