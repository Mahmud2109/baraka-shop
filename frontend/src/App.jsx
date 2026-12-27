import { Component, Suspense, lazy, useEffect, useMemo } from 'react';
import { BrowserRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { Alert, Box, Button, CircularProgress, Container, CssBaseline, Snackbar, ThemeProvider, Typography } from '@mui/material';
import { StoreProvider, useStore } from './context/StoreContext';
import { buildZilqaTheme } from './theme/theme';
import { Header } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { BottomNav } from './components/layout/BottomNav';
import { SplashScreen } from './components/feedback/SplashScreen';
import { TopLoader } from './components/feedback/TopLoader';
import { HomePage } from './pages/shop/HomePage';

const AuthModal = lazy(() => import('./components/modals/AuthModal'));
const CityModal = lazy(() => import('./components/modals/CityModal'));
const PvzQrModal = lazy(() => import('./components/modals/PvzQrModal'));

const CatalogPage = lazy(() => import('./pages/shop/CatalogPage').then((m) => ({ default: m.CatalogPage })));
const ProductPage = lazy(() => import('./pages/shop/ProductPage').then((m) => ({ default: m.ProductPage })));
const CartPage = lazy(() => import('./pages/shop/CartPage').then((m) => ({ default: m.CartPage })));
const ProfilePage = lazy(() => import('./pages/account/ProfilePage').then((m) => ({ default: m.ProfilePage })));
const SellerPage = lazy(() => import('./pages/shop/SellerPage').then((m) => ({ default: m.SellerPage })));
const SellerDashPage = lazy(() => import('./pages/dashboards/SellerDashPage').then((m) => ({ default: m.SellerDashPage })));
const WishlistPage = lazy(() => import('./pages/shop/WishlistPage').then((m) => ({ default: m.WishlistPage })));
const ComparePage = lazy(() => import('./pages/shop/ComparePage').then((m) => ({ default: m.ComparePage })));
const AdminPage = lazy(() => import('./pages/dashboards/AdminPage').then((m) => ({ default: m.AdminPage })));

function RouteFallback() {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', py: 12 }}>
      <CircularProgress size={32} aria-label="Загрузка страницы" />
    </Box>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    const scroller = document.getElementById('birklik-scroll-container');
    if (scroller) {
      scroller.scrollTo({ top: 0, behavior: 'instant' });
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [pathname]);
  return null;
}

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <Container maxWidth="sm" sx={{ py: 10, textAlign: 'center' }}>
          <Typography variant="h5" fontWeight={800} mb={1.5}>
            Что-то пошло не так
          </Typography>
          <Typography color="text.secondary" mb={3}>
            Попробуйте обновить страницу или вернуться на главную.
          </Typography>
          <Button variant="contained" onClick={() => { this.setState({ hasError: false }); window.location.href = '/'; }}>
            На главную
          </Button>
        </Container>
      );
    }
    return this.props.children;
  }
}

function NotFoundPage() {
  const navigate = useNavigate();
  return (
    <Container maxWidth="sm" sx={{ py: 10, textAlign: 'center' }}>
      <Typography variant="h2" fontWeight={800} color="primary.main" mb={1}>
        404
      </Typography>
      <Typography variant="h6" fontWeight={700} mb={1}>
        Страница не найдена
      </Typography>
      <Typography color="text.secondary" mb={3}>
        Возможно, ссылка устарела или товар был удалён.
      </Typography>
      <Button variant="contained" onClick={() => navigate('/')}>
        На главную
      </Button>
    </Container>
  );
}

function AppShell() {
  const { isDark, accent, loading, toast, setToast } = useStore();
  const theme = useMemo(() => buildZilqaTheme(isDark, accent), [isDark, accent]);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <SplashScreen ready={!loading} />
      <TopLoader />
      <ScrollToTop />
      <Box
        sx={{
          height: '100dvh',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          bgcolor: 'background.default',
        }}
      >
        <Header />
        <Box
          id="birklik-scroll-container"
          sx={{
            flex: 1,
            minHeight: 0,
            overflowY: 'auto',
            overflowX: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            WebkitOverflowScrolling: 'touch',
            overscrollBehaviorY: 'contain',
          }}
        >
          <Box component="main" sx={{ flex: 1 }}>
            <ErrorBoundary>
              <Suspense fallback={<RouteFallback />}>
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/catalog" element={<CatalogPage />} />
                  <Route path="/product/:id" element={<ProductPage />} />
                  <Route path="/cart" element={<CartPage />} />
                  <Route path="/profile" element={<ProfilePage />} />
                  <Route path="/seller/:id" element={<SellerPage />} />
                  <Route path="/seller-dash" element={<SellerDashPage />} />
                  <Route path="/wishlist" element={<WishlistPage />} />
                  <Route path="/compare" element={<ComparePage />} />
                  <Route path="/admin" element={<AdminPage />} />
                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </Suspense>
            </ErrorBoundary>
          </Box>
          <Footer />
        </Box>
        <BottomNav />

        <Suspense fallback={null}>
          <AuthModal />
          <CityModal />
          <PvzQrModal />
        </Suspense>

        <Snackbar
          open={toast.open}
          autoHideDuration={2800}
          onClose={() => setToast((prev) => ({ ...prev, open: false }))}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          sx={{ bottom: { xs: 76, md: 24 } }}
        >
          <Alert
            onClose={() => setToast((prev) => ({ ...prev, open: false }))}
            severity={toast.severity || 'success'}
            variant="filled"
            sx={{ borderRadius: '8px' }}
          >
            {toast.message}
          </Alert>
        </Snackbar>
      </Box>
    </ThemeProvider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <StoreProvider>
        <AppShell />
      </StoreProvider>
    </BrowserRouter>
  );
}
