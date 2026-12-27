import { useEffect, useMemo, useState } from 'react';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom';
import {
  AppBar,
  Avatar,
  Badge,
  Box,
  Button,
  Container,
  Divider,
  Drawer,
  IconButton,
  InputBase,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Paper,
  Popover,
  Stack,
  Toolbar,
  Tooltip,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import MenuIcon from '@mui/icons-material/Menu';
import SearchIcon from '@mui/icons-material/Search';
import GridViewIcon from '@mui/icons-material/GridView';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined';
import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined';
import SettingsBrightnessOutlinedIcon from '@mui/icons-material/SettingsBrightnessOutlined';
import PaletteOutlinedIcon from '@mui/icons-material/PaletteOutlined';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import ShoppingBagOutlinedIcon from '@mui/icons-material/ShoppingBagOutlined';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import CompareArrowsIcon from '@mui/icons-material/CompareArrows';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined';
import LogoutIcon from '@mui/icons-material/Logout';
import CloseIcon from '@mui/icons-material/Close';
import { useStore } from '../../context/StoreContext';
import { CATEGORIES, fmtPrice } from '../../i18n/translations';
import { THEME_ACCENTS } from '../../theme/theme';
import { getClickOrigin } from '../../theme/themeTransition';
import { PwaInstallButton } from './PwaInstallButton';
import ZilqaLogo from './Logo';

export function Header() {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    products,
    user,
    cart,
    wishlist,
    compareIds,
    city,
    setCityOpen,
    lang,
    setLang,
    themeMode,
    setThemeMode,
    accent,
    setAccent,
    t,
    getCatLabel,
    setAuthOpen,
    logout,
  } = useStore();

  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [catAnchor, setCatAnchor] = useState(null);
  const [activeCat, setActiveCat] = useState('Электроника');
  const [themeAnchor, setThemeAnchor] = useState(null);
  const [langAnchor, setLangAnchor] = useState(null);
  const [userAnchor, setUserAnchor] = useState(null);
  const [searchHistory, setSearchHistory] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('zilqa_search_hist') || '[]');
      return Array.isArray(saved) ? saved.slice(0, 6) : [];
    } catch {
      return [];
    }
  });

  const saveSearchHistory = (term) => {
    const clean = term.trim();
    if (!clean) return;
    setSearchHistory((prev) => {
      const next = [clean, ...prev.filter((x) => x.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
      try { localStorage.setItem('zilqa_search_hist', JSON.stringify(next)); } catch {}
      return next;
    });
  };

  useEffect(() => {
    if (location.pathname === '/catalog') {
      const sp = new URLSearchParams(location.search);
      setQuery(sp.get('q') || '');
    }
  }, [location.pathname, location.search]);

  const cartCount = useMemo(() => cart.reduce((sum, i) => sum + (i.qty || 0), 0), [cart]);

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter((p) => `${p.name} ${p.desc || ''} ${p.cat} ${p.subcat}`.toLowerCase().includes(q))
      .slice(0, 6);
  }, [products, query]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    saveSearchHistory(query);
    setSearchFocused(false);
    setDrawerOpen(false);
    navigate(query.trim() ? `/catalog?q=${encodeURIComponent(query.trim())}` : '/catalog');
  };

  const cycleTheme = (e) => {
    const order = ['light', 'dark', 'system'];
    const next = order[(order.indexOf(themeMode) + 1) % order.length];
    setThemeMode(next, getClickOrigin(e));
  };

  const ThemeIcon =
    themeMode === 'dark'
      ? DarkModeOutlinedIcon
      : themeMode === 'light'
      ? LightModeOutlinedIcon
      : SettingsBrightnessOutlinedIcon;

  return (
    <>
      <AppBar
        position="relative"
        color="inherit"
        elevation={0}
        sx={{
          flexShrink: 0,
          zIndex: 1100,
          borderBottom: '1px solid',
          borderColor: 'divider',
          bgcolor: (theme) =>
            theme.palette.mode === 'dark' ? 'rgba(24,34,53,0.88)' : 'rgba(255,255,255,0.9)',
          backdropFilter: 'blur(16px)',
          boxShadow: (theme) =>
            theme.palette.mode === 'dark'
              ? '0 4px 20px rgba(0,0,0,0.2)'
              : '0 4px 20px rgba(15,23,42,0.03)',
        }}
      >
        {/* Top Utility Strip (Desktop) */}
        <Box
          sx={{
            display: { xs: 'none', md: 'block' },
            borderBottom: '1px solid',
            borderColor: 'divider',
            py: 0.6,
            fontSize: 12,
          }}
        >
          <Container maxWidth="xl">
            <Stack direction="row" alignItems="center" justifyContent="space-between">
              <Stack direction="row" spacing={2} alignItems="center">
                <Button
                  size="small"
                  color="inherit"
                  startIcon={<LocationOnOutlinedIcon fontSize="small" />}
                  onClick={() => setCityOpen(true)}
                  sx={{ fontSize: 12, py: 0.25 }}
                >
                  {city}
                </Button>
                <Typography variant="caption" color="text.secondary">
                  {t('deliveryFree')}
                </Typography>
              </Stack>

              <Stack direction="row" spacing={1.5} alignItems="center">
                <PwaInstallButton />
                <Button
                  size="small"
                  color="inherit"
                  component={RouterLink}
                  to="/compare"
                  startIcon={<CompareArrowsIcon fontSize="small" />}
                  sx={{ fontSize: 12, py: 0.25 }}
                >
                  {t('compare')} {compareIds.length > 0 ? `(${compareIds.length})` : ''}
                </Button>
                <Button
                  size="small"
                  color="inherit"
                  component={RouterLink}
                  to="/seller-dash"
                  startIcon={<StorefrontOutlinedIcon fontSize="small" />}
                  sx={{ fontSize: 12, py: 0.25 }}
                >
                  {t('sellerDash')}
                </Button>
                {user?.role === 'admin' && (
                  <Button
                    size="small"
                    color="primary"
                    component={RouterLink}
                    to="/admin"
                    startIcon={<AdminPanelSettingsOutlinedIcon fontSize="small" />}
                    sx={{ fontSize: 12, py: 0.25 }}
                  >
                    {t('adminPanel')}
                  </Button>
                )}
              </Stack>
            </Stack>
          </Container>
        </Box>

        {/* Main Toolbar */}
        <Container maxWidth="xl">
          <Toolbar disableGutters sx={{ gap: { xs: 0.75, md: 2 }, minHeight: { xs: 60, md: 70 } }}>
            {/* Mobile Burger Button */}
            <IconButton
              edge="start"
              onClick={() => setDrawerOpen(true)}
              sx={{ display: { xs: 'inline-flex', md: 'none' } }}
              aria-label="menu"
            >
              <MenuIcon />
            </IconButton>

            {/* Logo */}
            <Box
              component={RouterLink}
              to="/"
              sx={{ textDecoration: 'none', color: 'inherit', display: 'flex', alignItems: 'center', mr: { xs: 'auto', md: 1 } }}
            >
              <ZilqaLogo size={38} />
            </Box>

            {/* Desktop Catalog Button */}
            <Button
              variant="contained"
              disableElevation
              startIcon={<GridViewIcon />}
              onClick={(e) => setCatAnchor(e.currentTarget)}
              sx={{ display: { xs: 'none', md: 'inline-flex' }, px: 2.3, py: 1, borderRadius: '10px' }}
            >
              {t('catalog')}
            </Button>

            {/* Desktop Search */}
            <Box
              component="form"
              onSubmit={handleSearchSubmit}
              sx={{
                display: { xs: 'none', md: 'flex' },
                flex: 1,
                position: 'relative',
                alignItems: 'center',
                bgcolor: (theme) => (theme.palette.mode === 'dark' ? '#1E293B' : '#F1F5F9'),
                borderRadius: '10px',
                px: 1.5,
                py: 0.45,
                border: '1.5px solid',
                borderColor: searchFocused ? 'primary.main' : 'transparent',
                boxShadow: (theme) =>
                  searchFocused
                    ? `0 0 0 3px ${alpha(theme.palette.primary.main, theme.palette.mode === 'dark' ? 0.22 : 0.14)}`
                    : 'none',
                transition: 'border-color 0.16s ease, box-shadow 0.16s ease',
              }}
            >
              <InputBase
                fullWidth
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                placeholder={t('searchPlaceholder')}
                inputProps={{ 'aria-label': t('searchPlaceholder') }}
                sx={{ fontSize: 14 }}
              />
              {query && (
                <IconButton
                  size="small"
                  aria-label="clear search"
                  onClick={() => setQuery('')}
                  sx={{ mr: 0.25 }}
                >
                  <CloseIcon fontSize="small" />
                </IconButton>
              )}
              <IconButton type="submit" size="small" color="primary" aria-label={t('search')}>
                <SearchIcon />
              </IconButton>

              {searchFocused && !query.trim() && (
                <Paper
                  elevation={8}
                  sx={{
                    position: 'absolute',
                    top: '100%',
                    left: 0,
                    right: 0,
                    mt: 1,
                    p: 1.75,
                    zIndex: 1300,
                    borderRadius: '10px',
                  }}
                >
                  {searchHistory.length > 0 && (
                    <Box mb={1.25}>
                      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={0.75}>
                        <Typography variant="caption" fontWeight={700} color="text.secondary">
                          {lang === 'UZ' ? 'OXIRGI QIDIRUVLAR' : lang === 'EN' ? 'RECENT SEARCHES' : 'НЕДАВНИЕ ЗАПРОСЫ'}
                        </Typography>
                        <Button
                          size="small"
                          sx={{ fontSize: 11, py: 0, minWidth: 'auto' }}
                          onMouseDown={(e) => {
                            e.preventDefault();
                            setSearchHistory([]);
                            try { localStorage.removeItem('zilqa_search_hist'); } catch {}
                          }}
                        >
                          {lang === 'UZ' ? 'Tozalash' : lang === 'EN' ? 'Clear' : 'Очистить'}
                        </Button>
                      </Stack>
                      <Stack direction="row" spacing={0.75} flexWrap="wrap" gap={0.75}>
                        {searchHistory.map((item) => (
                          <Button
                            key={item}
                            size="small"
                            variant="outlined"
                            sx={{ borderRadius: '8px', py: 0.25, px: 1.2, fontSize: 12 }}
                            onMouseDown={(e) => {
                              e.preventDefault();
                              setQuery(item);
                              setSearchFocused(false);
                              navigate(`/catalog?q=${encodeURIComponent(item)}`);
                            }}
                          >
                            {item}
                          </Button>
                        ))}
                      </Stack>
                    </Box>
                  )}
                  <Typography variant="caption" fontWeight={700} color="text.secondary" display="block" mb={0.75}>
                    {lang === 'UZ' ? 'OMMABOP' : lang === 'EN' ? 'POPULAR' : 'ПОПУЛЯРНОЕ'}
                  </Typography>
                  <Stack direction="row" spacing={0.75} flexWrap="wrap" gap={0.75}>
                    {['iPhone', 'Samsung', 'Nike', 'Xiaomi', 'Chanel', 'MacBook'].map((tag) => (
                      <Button
                        key={tag}
                        size="small"
                        sx={{ borderRadius: '8px', py: 0.25, px: 1.2, fontSize: 12, bgcolor: 'action.hover' }}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          saveSearchHistory(tag);
                          setQuery(tag);
                          setSearchFocused(false);
                          navigate(`/catalog?q=${encodeURIComponent(tag)}`);
                        }}
                      >
                        {tag}
                      </Button>
                    ))}
                  </Stack>
                </Paper>
              )}

              {searchFocused && suggestions.length > 0 && (
                <Paper
                  elevation={8}
                  sx={{
                    position: 'absolute',
                    top: '100%',
                    left: 0,
                    right: 0,
                    mt: 1,
                    zIndex: 1300,
                    borderRadius: '10px',
                    overflow: 'hidden',
                  }}
                >
                  <List dense disablePadding>
                    {suggestions.map((p) => (
                      <ListItemButton
                        key={p.id}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          setSearchFocused(false);
                          navigate(`/product/${p.id}`);
                        }}
                      >
                        <Box
                          component="img"
                          src={p.img}
                          alt={p.name}
                          sx={{ width: 38, height: 38, borderRadius: '6px', objectFit: 'cover', mr: 1.5, bgcolor: 'action.hover' }}
                        />
                        <ListItemText
                          primary={p.name}
                          secondary={`${getCatLabel(p.cat)} · ${fmtPrice(p.price)}`}
                          primaryTypographyProps={{ noWrap: true, fontWeight: 600, fontSize: 13 }}
                          secondaryTypographyProps={{ fontSize: 12 }}
                        />
                      </ListItemButton>
                    ))}
                  </List>
                </Paper>
              )}
            </Box>

            {/* Mobile City + Theme + Lang */}
            <Stack direction="row" spacing={0.25} alignItems="center">
              <Tooltip title={city}>
                <IconButton
                  size="small"
                  aria-label={city}
                  onClick={() => setCityOpen(true)}
                  sx={{ display: { xs: 'inline-flex', md: 'none' } }}
                >
                  <LocationOnOutlinedIcon fontSize="small" />
                </IconButton>
              </Tooltip>

              <Tooltip title={`Theme: ${themeMode}`}>
                <IconButton size="small" aria-label="theme settings" onClick={(e) => setThemeAnchor(e.currentTarget)}>
                  <Box key={themeMode} className="birklik-theme-icon" component="span">
                    <ThemeIcon fontSize="small" />
                  </Box>
                </IconButton>
              </Tooltip>

              <Button
                size="small"
                color="inherit"
                onClick={(e) => setLangAnchor(e.currentTarget)}
                sx={{ minWidth: 36, px: 1, fontWeight: 700, fontSize: 12 }}
              >
                {lang}
              </Button>
            </Stack>

            {/* Desktop Action Buttons */}
            <Stack direction="row" spacing={0.5} alignItems="center" sx={{ display: { xs: 'none', md: 'flex' } }}>
              <Tooltip title={t('wishlist')}>
                <IconButton
                  component={RouterLink}
                  to="/wishlist"
                  color="inherit"
                >
                  <Badge badgeContent={wishlist.length} color="primary">
                    <FavoriteBorderIcon />
                  </Badge>
                  <Box component="span" sx={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
                    {t('wishlist')}
                  </Box>
                </IconButton>
              </Tooltip>

              <Tooltip title={t('cart')}>
                <IconButton
                  component={RouterLink}
                  to="/cart"
                  color="inherit"
                >
                  <Badge badgeContent={cartCount} color="primary">
                    <ShoppingBagOutlinedIcon />
                  </Badge>
                  <Box component="span" sx={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
                    {t('cart')}
                  </Box>
                </IconButton>
              </Tooltip>

              {user ? (
                <Button
                  color="inherit"
                  onClick={(e) => setUserAnchor(e.currentTarget)}
                  startIcon={
                    <Avatar sx={{ width: 28, height: 28, fontSize: 13, bgcolor: 'primary.main', color: 'primary.contrastText' }}>
                      {(user.name || user.email || 'U')[0].toUpperCase()}
                    </Avatar>
                  }
                  sx={{ ml: 0.5 }}
                >
                  {user.name || t('profile')}
                </Button>
              ) : (
                <Button
                  variant="outlined"
                  startIcon={<PersonOutlineIcon />}
                  onClick={() => setAuthOpen(true)}
                  sx={{ ml: 0.5, borderRadius: '10px' }}
                >
                  {t('loginBtn')}
                </Button>
              )}
            </Stack>
          </Toolbar>
        </Container>
      </AppBar>

      {/* Desktop Category Mega Popover */}
      <Popover
        open={Boolean(catAnchor)}
        anchorEl={catAnchor}
        onClose={() => setCatAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        PaperProps={{ sx: { width: 580, maxWidth: '95vw', p: 2, mt: 1, borderRadius: '12px' } }}
      >
        <Stack direction="row" spacing={2}>
          <List dense sx={{ width: 220, borderRight: '1px solid', borderColor: 'divider', pr: 1 }}>
            {CATEGORIES.map((c) => (
              <ListItemButton
                key={c.name}
                selected={activeCat === c.name}
                onMouseEnter={() => setActiveCat(c.name)}
                onClick={() => {
                  setCatAnchor(null);
                  navigate(`/catalog?cat=${encodeURIComponent(c.name)}`);
                }}
                sx={{ borderRadius: 1.5 }}
              >
                <ListItemText primary={getCatLabel(c.name)} />
              </ListItemButton>
            ))}
          </List>
          <Box sx={{ flex: 1, pl: 1 }}>
            <Typography variant="subtitle1" fontWeight={700} gutterBottom>
              {getCatLabel(activeCat)}
            </Typography>
            <Stack direction="row" flexWrap="wrap" gap={1}>
              {(CATEGORIES.find((c) => c.name === activeCat)?.subcats || []).map((sub) => (
                <Button
                  key={sub}
                  size="small"
                  variant="outlined"
                  onClick={() => {
                    setCatAnchor(null);
                    navigate(`/catalog?cat=${encodeURIComponent(activeCat)}&sub=${encodeURIComponent(sub)}`);
                  }}
                >
                  {sub}
                </Button>
              ))}
            </Stack>
          </Box>
        </Stack>
      </Popover>

      {/* Theme & Accent Popover */}
      <Popover
        open={Boolean(themeAnchor)}
        anchorEl={themeAnchor}
        onClose={() => setThemeAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        PaperProps={{ sx: { p: 2, width: 250, borderRadius: '12px' } }}
      >
        <Typography variant="caption" fontWeight={700} color="text.secondary" display="block" mb={1}>
          THEME MODE
        </Typography>
        <Stack direction="row" spacing={0.75} mb={2}>
          {[
            { id: 'light', label: 'Light' },
            { id: 'dark', label: 'Dark' },
            { id: 'system', label: 'System' },
          ].map((m) => (
            <Button
              key={m.id}
              size="small"
              fullWidth
              variant={themeMode === m.id ? 'contained' : 'outlined'}
              onClick={(e) => setThemeMode(m.id, getClickOrigin(e))}
            >
              {m.label}
            </Button>
          ))}
        </Stack>

        <Stack direction="row" alignItems="center" spacing={0.75} mb={1}>
          <PaletteOutlinedIcon fontSize="small" color="action" />
          <Typography variant="caption" fontWeight={700} color="text.secondary">
            PRIMARY COLOR
          </Typography>
        </Stack>
        <Stack direction="row" spacing={1} flexWrap="wrap">
          {Object.entries(THEME_ACCENTS).map(([key, val]) => (
            <Tooltip key={key} title={val.name}>
              <Box
                component="button"
                type="button"
                aria-label={val.name}
                aria-pressed={accent === key}
                onClick={(e) => setAccent(key, getClickOrigin(e))}
                sx={{
                  p: 0,
                  width: 26,
                  height: 26,
                  borderRadius: '50%',
                  bgcolor: val.main,
                  cursor: 'pointer',
                  border: accent === key ? '3px solid' : '2px solid transparent',
                  borderColor: accent === key ? 'text.primary' : 'transparent',
                  '&:focus-visible': {
                    outline: '2px solid',
                    outlineColor: 'primary.main',
                    outlineOffset: 2,
                  },
                }}
              />
            </Tooltip>
          ))}
        </Stack>
      </Popover>

      {/* Language Menu */}
      <Menu anchorEl={langAnchor} open={Boolean(langAnchor)} onClose={() => setLangAnchor(null)}>
        {['RU', 'UZ', 'EN'].map((code) => (
          <MenuItem
            key={code}
            selected={lang === code}
            onClick={() => {
              setLang(code);
              setLangAnchor(null);
            }}
          >
            {code === 'RU' ? 'Русский (RU)' : code === 'UZ' ? "O'zbekcha (UZ)" : 'English (EN)'}
          </MenuItem>
        ))}
      </Menu>

      {/* User Account Menu */}
      <Menu anchorEl={userAnchor} open={Boolean(userAnchor)} onClose={() => setUserAnchor(null)}>
        <MenuItem
          onClick={() => {
            setUserAnchor(null);
            navigate('/profile');
          }}
        >
          <ListItemIcon><PersonOutlineIcon fontSize="small" /></ListItemIcon>
          {t('profile')}
        </MenuItem>
        <MenuItem
          onClick={() => {
            setUserAnchor(null);
            navigate('/seller-dash');
          }}
        >
          <ListItemIcon><StorefrontOutlinedIcon fontSize="small" /></ListItemIcon>
          {t('sellerDash')}
        </MenuItem>
        {user?.role === 'admin' && (
          <MenuItem
            onClick={() => {
              setUserAnchor(null);
              navigate('/admin');
            }}
          >
            <ListItemIcon><AdminPanelSettingsOutlinedIcon fontSize="small" /></ListItemIcon>
            {t('adminPanel')}
          </MenuItem>
        )}
        <Divider />
        <MenuItem
          onClick={() => {
            setUserAnchor(null);
            logout();
          }}
        >
          <ListItemIcon><LogoutIcon fontSize="small" /></ListItemIcon>
          {t('logout')}
        </MenuItem>
      </Menu>

      {/* Mobile Burger Drawer */}
      <Drawer anchor="left" open={drawerOpen} onClose={() => setDrawerOpen(false)} PaperProps={{ sx: { width: 310, p: 2 } }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between" mb={2}>
          <ZilqaLogo size={32} />
          <IconButton onClick={() => setDrawerOpen(false)} aria-label="close menu">
            <CloseIcon />
          </IconButton>
        </Stack>

        <Box
          component="form"
          onSubmit={handleSearchSubmit}
          sx={{
            display: 'flex',
            alignItems: 'center',
            bgcolor: 'action.hover',
            borderRadius: 2,
            px: 1.5,
            py: 0.5,
            mb: 2,
          }}
        >
          <InputBase
            fullWidth
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('searchPlaceholder')}
            sx={{ fontSize: 14 }}
          />
          <IconButton type="submit" size="small" color="primary" aria-label={t('search')}>
            <SearchIcon />
          </IconButton>
        </Box>

        <List dense>
          <ListItemButton
            onClick={() => {
              setDrawerOpen(false);
              if (user) navigate('/profile');
              else setAuthOpen(true);
            }}
          >
            <ListItemIcon><PersonOutlineIcon /></ListItemIcon>
            <ListItemText primary={user ? user.name || t('profile') : t('loginBtn')} />
          </ListItemButton>
          <ListItemButton onClick={() => { setDrawerOpen(false); navigate('/compare'); }}>
            <ListItemIcon><CompareArrowsIcon /></ListItemIcon>
            <ListItemText primary={`${t('compare')} (${compareIds.length})`} />
          </ListItemButton>
          <ListItemButton onClick={() => { setDrawerOpen(false); navigate('/seller-dash'); }}>
            <ListItemIcon><StorefrontOutlinedIcon /></ListItemIcon>
            <ListItemText primary={t('sellerDash')} />
          </ListItemButton>
          {user?.role === 'admin' && (
            <ListItemButton onClick={() => { setDrawerOpen(false); navigate('/admin'); }}>
              <ListItemIcon><AdminPanelSettingsOutlinedIcon /></ListItemIcon>
              <ListItemText primary={t('adminPanel')} />
            </ListItemButton>
          )}
          <ListItemButton onClick={cycleTheme}>
            <ListItemIcon><ThemeIcon /></ListItemIcon>
            <ListItemText primary={`Theme: ${themeMode}`} />
          </ListItemButton>
        </List>

        <Divider sx={{ my: 1.5 }} />
        <Typography variant="caption" fontWeight={700} color="text.secondary" px={1}>
          {t('catalog')}
        </Typography>
        <List dense>
          {CATEGORIES.map((c) => (
            <ListItemButton
              key={c.name}
              onClick={() => {
                setDrawerOpen(false);
                navigate(`/catalog?cat=${encodeURIComponent(c.name)}`);
              }}
            >
              <ListItemText primary={getCatLabel(c.name)} />
            </ListItemButton>
          ))}
        </List>
      </Drawer>
    </>
  );
}
