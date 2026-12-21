import { useMemo } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Alert, Box, CssBaseline, Snackbar, ThemeProvider } from '@mui/material';
import { StoreProvider, useStore } from './context/StoreContext';
import { buildBarakaTheme } from './theme/theme';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { BottomNav } from './components/BottomNav';
import AuthModal from './components/AuthModal';
import CityModal from './components/CityModal';
import PvzQrModal from './components/PvzQrModal';
import { HomePage } from './pages/HomePage';
import { CatalogPage } from './pages/CatalogPage';
import { ProductPage } from './pages/ProductPage';
import { CartPage } from './pages/CartPage';
import { ProfilePage } from './pages/ProfilePage';
import { SellerPage } from './pages/SellerPage';
import { SellerDashPage } from './pages/SellerDashPage';
import { WishlistPage } from './pages/WishlistPage';
import { ComparePage } from './pages/ComparePage';
import { AdminPage } from './pages/AdminPage';

function AppShell() {
  const { isDark, accent, toast, setToast } = useStore();
  const theme = useMemo(() => buildBarakaTheme(isDark, accent), [isDark, accent]);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', bgcolor: 'background.default' }}>
        <Header />
        <Box component="main" sx={{ flex: 1 }}>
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
          </Routes>
        </Box>
        <Footer />
        <BottomNav />

        <AuthModal />
        <CityModal />
        <PvzQrModal />

        <Snackbar
          open={toast.open}
          autoHideDuration={2800}
          onClose={() => setToast((prev) => ({ ...prev, open: false }))}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        >
          <Alert
            onClose={() => setToast((prev) => ({ ...prev, open: false }))}
            severity={toast.severity || 'success'}
            variant="filled"
            sx={{ borderRadius: 2.5 }}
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
