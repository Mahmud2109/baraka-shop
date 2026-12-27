import { useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Badge, BottomNavigation, BottomNavigationAction, Paper } from '@mui/material';
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import GridViewIcon from '@mui/icons-material/GridView';
import ShoppingBagOutlinedIcon from '@mui/icons-material/ShoppingBagOutlined';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import { useStore } from '../../context/StoreContext';

export function BottomNav() {
  const location = useLocation();
  const navigate = useNavigate();
  const { cart, wishlist, user, setAuthOpen, t } = useStore();

  const cartCount = useMemo(() => cart.reduce((sum, i) => sum + (i.qty || 0), 0), [cart]);

  const currentTab = useMemo(() => {
    if (location.pathname.startsWith('/catalog')) return '/catalog';
    if (location.pathname.startsWith('/cart')) return '/cart';
    if (location.pathname.startsWith('/wishlist')) return '/wishlist';
    if (location.pathname.startsWith('/profile')) return '/profile';
    if (location.pathname === '/') return '/';
    return false;
  }, [location.pathname]);

  return (
    <Paper
      elevation={8}
      sx={{
        display: { xs: 'block', md: 'none' },
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 1100,
        borderRadius: 0,
        borderTop: '1px solid',
        borderColor: 'divider',
        bgcolor: (theme) =>
          theme.palette.mode === 'dark' ? 'rgba(24,34,53,0.9)' : 'rgba(255,255,255,0.92)',
        backdropFilter: 'blur(16px)',
      }}
    >
      <BottomNavigation
        showLabels
        value={currentTab}
        sx={{ bgcolor: 'transparent' }}
        onChange={(_, val) => {
          if (val === '/profile' && !user) {
            setAuthOpen(true);
            return;
          }
          navigate(val);
        }}
      >
        <BottomNavigationAction label={t('home')} value="/" icon={<HomeOutlinedIcon />} />
        <BottomNavigationAction label={t('catalog')} value="/catalog" icon={<GridViewIcon />} />
        <BottomNavigationAction
          label={t('cart')}
          value="/cart"
          icon={
            <Badge badgeContent={cartCount} color="primary">
              <ShoppingBagOutlinedIcon />
            </Badge>
          }
        />
        <BottomNavigationAction
          label={t('wishlist')}
          value="/wishlist"
          icon={
            <Badge badgeContent={wishlist.length} color="primary">
              <FavoriteBorderIcon />
            </Badge>
          }
        />
        <BottomNavigationAction label={t('profile')} value="/profile" icon={<PersonOutlineIcon />} />
      </BottomNavigation>
    </Paper>
  );
}
