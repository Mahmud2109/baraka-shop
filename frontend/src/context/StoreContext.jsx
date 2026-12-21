import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../api/client';
import { CITIES_PVZ, I18N, catLabel } from '../i18n/translations';

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const [products, setProducts] = useState([]);
  const [sellers, setSellers] = useState([]);
  const [promos, setPromos] = useState({});
  const [user, setUser] = useState(null);
  const [orders, setOrders] = useState([]);
  const [cart, setCart] = useState(() => {
    try { return JSON.parse(localStorage.getItem('baraka_cart') || '[]').map((i) => ({ ...i, checked: true })); } catch { return []; }
  });
  const [wishlist, setWishlist] = useState(() => {
    try { return JSON.parse(localStorage.getItem('baraka_wl') || '[]'); } catch { return []; }
  });
  const [compareIds, setCompareIds] = useState(() => {
    try { return JSON.parse(localStorage.getItem('baraka_cmp') || '[]'); } catch { return []; }
  });
  const [recentIds, setRecentIds] = useState(() => {
    try { return JSON.parse(localStorage.getItem('baraka_recent') || '[]'); } catch { return []; }
  });
  const [city, setCityState] = useState(() => localStorage.getItem('baraka_city') || 'Ташкент');
  const [lang, setLangState] = useState(() => localStorage.getItem('baraka_lang') || 'RU');
  const [themeMode, setThemeModeState] = useState(() => localStorage.getItem('baraka_theme') || 'system');
  const [accent, setAccentState] = useState(() => localStorage.getItem('baraka_accent') || 'violet');
  const [systemDark, setSystemDark] = useState(() => window.matchMedia?.('(prefers-color-scheme: dark)').matches || false);

  const [authOpen, setAuthOpen] = useState(false);
  const [cityOpen, setCityOpen] = useState(false);
  const [qrOrder, setQrOrder] = useState(null);
  const [toast, setToast] = useState({ open: false, message: '', severity: 'success' });

  const showToast = useCallback((message, severity = 'success') => {
    setToast({ open: true, message, severity });
  }, []);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return undefined;
    const handler = (e) => setSystemDark(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const isDark = themeMode === 'dark' || (themeMode === 'system' && systemDark);

  const t = useCallback((key) => (I18N[lang] || I18N.RU)[key] || I18N.RU[key] || key, [lang]);
  const getCatLabel = useCallback((name) => catLabel(name, lang), [lang]);

  const loadBootstrap = useCallback(async () => {
    try {
      const [pRes, sRes, prRes] = await Promise.all([
        apiRequest('/api/products'),
        apiRequest('/api/sellers'),
        apiRequest('/api/promos'),
      ]);
      setProducts(pRes.items || []);
      setSellers(sRes.items || []);
      const pMap = {};
      (prRes.items || []).forEach((pr) => { pMap[pr.code] = pr; });
      setPromos(pMap);
    } catch {
      // Backend offline fallback handled silently
    }

    if (localStorage.getItem('baraka_token')) {
      try {
        const me = await apiRequest('/api/auth/me');
        setUser(me.user);
        if (me.user?.cart?.length) setCart(me.user.cart.map((i) => ({ ...i, checked: true })));
        if (me.user?.wishlist?.length) setWishlist(me.user.wishlist);
        if (me.user?.recent?.length) setRecentIds(me.user.recent);
        if (me.user?.compare?.length) setCompareIds(me.user.compare);
        if (me.user?.city && CITIES_PVZ[me.user.city]) setCityState(me.user.city);
        const ord = await apiRequest('/api/orders');
        setOrders(ord.items || []);
      } catch {
        localStorage.removeItem('baraka_token');
        setUser(null);
      }
    }
  }, []);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  const syncState = useCallback((payload) => {
    if (localStorage.getItem('baraka_token')) {
      apiRequest('/api/user/state', { method: 'PUT', body: JSON.stringify(payload) }).catch(() => {});
    }
  }, []);

  const persistCart = useCallback((nextCart) => {
    const clean = nextCart.map(({ id, qty, variant }) => ({ id, qty, variant: variant || '' }));
    localStorage.setItem('baraka_cart', JSON.stringify(clean));
    if (localStorage.getItem('baraka_token')) {
      apiRequest('/api/user/cart', { method: 'PUT', body: JSON.stringify({ items: clean }) }).catch(() => {});
    }
  }, []);

  const addToCart = useCallback((pid, variant = '') => {
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.id === pid);
      const next = idx >= 0
        ? prev.map((i, k) => (k === idx ? { ...i, qty: i.qty + 1, variant: variant || i.variant } : i))
        : [...prev, { id: pid, qty: 1, checked: true, variant }];
      persistCart(next);
      return next;
    });
    showToast('Добавлено в корзину');
  }, [persistCart, showToast]);

  const changeCartQty = useCallback((pid, delta) => {
    setCart((prev) => {
      const next = prev
        .map((i) => (i.id === pid ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0);
      persistCart(next);
      return next;
    });
  }, [persistCart]);

  const removeFromCart = useCallback((pid) => {
    setCart((prev) => {
      const next = prev.filter((i) => i.id !== pid);
      persistCart(next);
      return next;
    });
  }, [persistCart]);

  const toggleCartItem = useCallback((pid) => {
    setCart((prev) => prev.map((i) => (i.id === pid ? { ...i, checked: !i.checked } : i)));
  }, []);

  const toggleSelectAllCart = useCallback((checked) => {
    setCart((prev) => prev.map((i) => ({ ...i, checked })));
  }, []);

  const toggleWishlist = useCallback((pid) => {
    setWishlist((prev) => {
      const exists = prev.includes(pid);
      const next = exists ? prev.filter((id) => id !== pid) : [...prev, pid];
      localStorage.setItem('baraka_wl', JSON.stringify(next));
      if (localStorage.getItem('baraka_token')) {
        apiRequest('/api/user/wishlist', { method: 'PUT', body: JSON.stringify({ items: next }) }).catch(() => {});
      }
      showToast(exists ? 'Убрано из избранного' : 'Добавлено в избранное', exists ? 'info' : 'success');
      return next;
    });
  }, [showToast]);

  const toggleCompare = useCallback((pid) => {
    setCompareIds((prev) => {
      if (prev.includes(pid)) {
        const next = prev.filter((id) => id !== pid);
        localStorage.setItem('baraka_cmp', JSON.stringify(next));
        syncState({ compare: next });
        return next;
      }
      if (prev.length >= 4) {
        showToast('Максимум 4 товара для сравнения', 'warning');
        return prev;
      }
      const next = [...prev, pid];
      localStorage.setItem('baraka_cmp', JSON.stringify(next));
      syncState({ compare: next });
      showToast('Добавлено к сравнению');
      return next;
    });
  }, [showToast, syncState]);

  const pushRecent = useCallback((pid) => {
    setRecentIds((prev) => {
      const next = [pid, ...prev.filter((id) => id !== pid)].slice(0, 8);
      localStorage.setItem('baraka_recent', JSON.stringify(next));
      syncState({ recent: next });
      return next;
    });
  }, [syncState]);

  const setCity = useCallback((c) => {
    setCityState(c);
    localStorage.setItem('baraka_city', c);
    syncState({ city: c });
    setCityOpen(false);
    showToast(`Город доставки: ${c}`, 'info');
  }, [showToast, syncState]);

  const setLang = useCallback((l) => {
    setLangState(l);
    localStorage.setItem('baraka_lang', l);
  }, []);

  const setThemeMode = useCallback((m) => {
    setThemeModeState(m);
    localStorage.setItem('baraka_theme', m);
  }, []);

  const setAccent = useCallback((a) => {
    setAccentState(a);
    localStorage.setItem('baraka_accent', a);
  }, []);

  const logout = useCallback(async () => {
    try { await apiRequest('/api/auth/logout', { method: 'POST' }); } catch {}
    localStorage.removeItem('baraka_token');
    setUser(null);
    setOrders([]);
    showToast('Вы вышли из аккаунта', 'info');
  }, [showToast]);

  const value = useMemo(() => ({
    products, setProducts, sellers, setSellers, promos, setPromos,
    user, setUser, orders, setOrders, loadBootstrap,
    cart, setCart, persistCart, addToCart, changeCartQty, removeFromCart, toggleCartItem, toggleSelectAllCart,
    wishlist, toggleWishlist, compareIds, toggleCompare, recentIds, pushRecent,
    city, setCity, lang, setLang, themeMode, setThemeMode, accent, setAccent, isDark,
    t, getCatLabel, showToast, toast, setToast,
    authOpen, setAuthOpen, cityOpen, setCityOpen, qrOrder, setQrOrder, logout,
  }), [
    products, sellers, promos, user, orders, loadBootstrap,
    cart, persistCart, addToCart, changeCartQty, removeFromCart, toggleCartItem, toggleSelectAllCart,
    wishlist, toggleWishlist, compareIds, toggleCompare, recentIds, pushRecent,
    city, setCity, lang, setLang, themeMode, setThemeMode, accent, setAccent, isDark,
    t, getCatLabel, showToast, toast, authOpen, cityOpen, qrOrder, logout,
  ]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  return useContext(StoreContext);
}
