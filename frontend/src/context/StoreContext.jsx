import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { apiRequest } from '../api/client';
import { CITIES_PVZ, I18N, catLabel } from '../i18n/translations';
import { runThemeTransition } from '../theme/themeTransition';

const StoreContext = createContext(null);

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function StoreProvider({ children }) {
  const [products, setProducts] = useState([]);
  const [sellers, setSellers] = useState([]);
  const [promos, setPromos] = useState({});
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [orders, setOrders] = useState([]);
  const [cart, setCart] = useState(() => {
    const saved = readJson('zilqa_cart', []);
    return Array.isArray(saved) ? saved.map((i) => ({ ...i, checked: i.checked !== false })) : [];
  });
  const [wishlist, setWishlist] = useState(() => {
    const saved = readJson('zilqa_wl', []);
    return Array.isArray(saved) ? saved : [];
  });
  const [compareIds, setCompareIds] = useState(() => {
    const saved = readJson('zilqa_cmp', []);
    return Array.isArray(saved) ? saved : [];
  });
  const [recentIds, setRecentIds] = useState(() => {
    const saved = readJson('zilqa_recent', []);
    return Array.isArray(saved) ? saved : [];
  });
  const [city, setCityState] = useState(() => localStorage.getItem('zilqa_city') || 'Ташкент');
  const [lang, setLangState] = useState(() => localStorage.getItem('zilqa_lang') || 'RU');
  const [themeMode, setThemeModeState] = useState(() => localStorage.getItem('zilqa_theme') || 'light');
  const [accent, setAccentState] = useState(() => localStorage.getItem('zilqa_accent_v3') || 'cobalt');
  const [systemDark, setSystemDark] = useState(() => window.matchMedia?.('(prefers-color-scheme: dark)').matches || false);

  const [authOpen, setAuthOpen] = useState(false);
  const [cityOpen, setCityOpen] = useState(false);
  const [qrOrder, setQrOrder] = useState(null);
  const [toast, setToast] = useState({ open: false, message: '', severity: 'success' });

  const productsRef = useRef(products);
  useEffect(() => {
    productsRef.current = products;
  }, [products]);

  const showToast = useCallback((message, severity = 'success') => {
    setToast({ open: true, message, severity });
  }, []);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return undefined;
    const handler = (e) => {
      if (localStorage.getItem('zilqa_theme') === 'system') {
        runThemeTransition(() => setSystemDark(e.matches));
      } else {
        setSystemDark(e.matches);
      }
    };
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const isDark = themeMode === 'dark' || (themeMode === 'system' && systemDark);
  const themeModeRef = useRef(themeMode);
  const accentRef = useRef(accent);
  const isDarkRef = useRef(isDark);
  useEffect(() => {
    themeModeRef.current = themeMode;
    isDarkRef.current = isDark;
  }, [themeMode, isDark]);
  useEffect(() => {
    accentRef.current = accent;
  }, [accent]);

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
      showToast('Не удалось подключиться к серверу API', 'error');
    }

    if (localStorage.getItem('zilqa_token')) {
      try {
        const me = await apiRequest('/api/auth/me');
        const u = me.user;
        setUser(u);

        if (u?.cart?.length) {
          const syncedCart = u.cart.map((i) => ({ ...i, checked: true }));
          setCart(syncedCart);
          localStorage.setItem('zilqa_cart', JSON.stringify(u.cart));
        } else {
          const localCart = readJson('zilqa_cart', []);
          if (Array.isArray(localCart) && localCart.length) {
            apiRequest('/api/user/cart', { method: 'PUT', body: JSON.stringify({ items: localCart }) }).catch(() => {});
          }
        }

        if (u?.wishlist?.length) {
          setWishlist(u.wishlist);
          localStorage.setItem('zilqa_wl', JSON.stringify(u.wishlist));
        } else {
          const localWl = readJson('zilqa_wl', []);
          if (Array.isArray(localWl) && localWl.length) {
            apiRequest('/api/user/wishlist', { method: 'PUT', body: JSON.stringify({ items: localWl }) }).catch(() => {});
          }
        }

        if (u?.recent?.length) {
          setRecentIds(u.recent);
          localStorage.setItem('zilqa_recent', JSON.stringify(u.recent));
        }
        if (u?.compare?.length) {
          setCompareIds(u.compare);
          localStorage.setItem('zilqa_cmp', JSON.stringify(u.compare));
        }
        if (u?.city && CITIES_PVZ[u.city]) {
          setCityState(u.city);
          localStorage.setItem('zilqa_city', u.city);
        }

        const ord = await apiRequest('/api/orders');
        setOrders(ord.items || []);
      } catch {
        localStorage.removeItem('zilqa_token');
        setUser(null);
      }
    }
    setLoading(false);
  }, [showToast]);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  const refreshOrders = useCallback(async () => {
    if (!localStorage.getItem('zilqa_token')) return;
    try {
      const ord = await apiRequest('/api/orders');
      setOrders(ord.items || []);
    } catch {
      // ignore
    }
  }, []);

  const syncState = useCallback((payload) => {
    if (localStorage.getItem('zilqa_token')) {
      apiRequest('/api/user/state', { method: 'PUT', body: JSON.stringify(payload) }).catch(() => {});
    }
  }, []);

  const persistCart = useCallback((nextCart) => {
    const clean = nextCart.map(({ id, qty, variant }) => ({ id, qty, variant: variant || '' }));
    localStorage.setItem('zilqa_cart', JSON.stringify(clean));
    if (localStorage.getItem('zilqa_token')) {
      apiRequest('/api/user/cart', { method: 'PUT', body: JSON.stringify({ items: clean }) }).catch(() => {});
    }
  }, []);

  const addToCart = useCallback((pid, variant = '') => {
    const prod = productsRef.current.find((p) => p.id === pid);
    const maxStock = prod ? prod.stock : 99;
    if (maxStock <= 0) {
      showToast('Товара нет в наличии', 'warning');
      return;
    }

    let capped = false;
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.id === pid);
      if (idx >= 0) {
        if (prev[idx].qty >= maxStock) {
          capped = true;
          return prev;
        }
        const next = prev.map((i, k) =>
          k === idx ? { ...i, qty: Math.min(maxStock, i.qty + 1), variant: variant || i.variant } : i
        );
        persistCart(next);
        return next;
      }
      const next = [...prev, { id: pid, qty: 1, checked: true, variant }];
      persistCart(next);
      return next;
    });
    if (capped) {
      showToast(`Доступно максимум ${maxStock} шт.`, 'warning');
    } else {
      showToast('Добавлено в корзину');
    }
  }, [persistCart, showToast]);

  const changeCartQty = useCallback((pid, delta) => {
    const prod = productsRef.current.find((p) => p.id === pid);
    const maxStock = prod ? prod.stock : 99;
    let capped = false;

    setCart((prev) => {
      const next = prev
        .map((i) => {
          if (i.id !== pid) return i;
          const desired = i.qty + delta;
          if (delta > 0 && desired > maxStock) {
            capped = true;
            return i;
          }
          return { ...i, qty: desired };
        })
        .filter((i) => i.qty > 0);
      persistCart(next);
      return next;
    });
    if (capped) {
      showToast(`Доступно максимум ${maxStock} шт.`, 'warning');
    }
  }, [persistCart, showToast]);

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
      localStorage.setItem('zilqa_wl', JSON.stringify(next));
      if (localStorage.getItem('zilqa_token')) {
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
        localStorage.setItem('zilqa_cmp', JSON.stringify(next));
        syncState({ compare: next });
        return next;
      }
      if (prev.length >= 4) {
        showToast('Максимум 4 товара для сравнения', 'warning');
        return prev;
      }
      const next = [...prev, pid];
      localStorage.setItem('zilqa_cmp', JSON.stringify(next));
      syncState({ compare: next });
      showToast('Добавлено к сравнению');
      return next;
    });
  }, [showToast, syncState]);

  const pushRecent = useCallback((pid) => {
    setRecentIds((prev) => {
      if (prev[0] === pid) return prev;
      const next = [pid, ...prev.filter((id) => id !== pid)].slice(0, 8);
      localStorage.setItem('zilqa_recent', JSON.stringify(next));
      syncState({ recent: next });
      return next;
    });
  }, [syncState]);

  const setCity = useCallback((c) => {
    setCityState(c);
    localStorage.setItem('zilqa_city', c);
    syncState({ city: c });
    setCityOpen(false);
    showToast(`Город доставки: ${c}`, 'info');
  }, [showToast, syncState]);

  const setLang = useCallback((l) => {
    setLangState(l);
    localStorage.setItem('zilqa_lang', l);
  }, []);

  const setThemeMode = useCallback((m, origin = null) => {
    if (m === themeModeRef.current) return;
    const prevIsDark = isDarkRef.current;
    const nextIsDark = m === 'dark' || (m === 'system' && systemDark);
    themeModeRef.current = m;
    isDarkRef.current = nextIsDark;
    localStorage.setItem('zilqa_theme', m);
    if (nextIsDark !== prevIsDark) {
      runThemeTransition(() => setThemeModeState(m), origin);
    } else {
      setThemeModeState(m);
    }
  }, [systemDark]);

  const setAccent = useCallback((a, origin = null) => {
    if (a === accentRef.current) return;
    accentRef.current = a;
    localStorage.setItem('zilqa_accent_v3', a);
    runThemeTransition(() => setAccentState(a), origin);
  }, []);

  const logout = useCallback(async () => {
    try { await apiRequest('/api/auth/logout', { method: 'POST' }); } catch {}
    localStorage.removeItem('zilqa_token');
    localStorage.removeItem('zilqa_cart');
    localStorage.removeItem('zilqa_wl');
    localStorage.removeItem('zilqa_cmp');
    localStorage.removeItem('zilqa_recent');
    setUser(null);
    setOrders([]);
    setCart([]);
    setWishlist([]);
    setCompareIds([]);
    setRecentIds([]);
    showToast('Вы вышли из аккаунта', 'info');
  }, [showToast]);

  const value = useMemo(() => ({
    products, setProducts, sellers, setSellers, promos, setPromos, loading,
    user, setUser, orders, setOrders, loadBootstrap, refreshOrders,
    cart, setCart, persistCart, addToCart, changeCartQty, removeFromCart, toggleCartItem, toggleSelectAllCart,
    wishlist, toggleWishlist, compareIds, toggleCompare, recentIds, pushRecent,
    city, setCity, lang, setLang, themeMode, setThemeMode, accent, setAccent, isDark,
    t, getCatLabel, showToast, toast, setToast,
    authOpen, setAuthOpen, cityOpen, setCityOpen, qrOrder, setQrOrder, logout,
  }), [
    products, sellers, promos, loading, user, orders, loadBootstrap, refreshOrders,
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
