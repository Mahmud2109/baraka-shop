import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  InputAdornment,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import CloseIcon from '@mui/icons-material/Close';
import TelegramIcon from '@mui/icons-material/Telegram';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import { apiRequest } from '../../api/client';
import { useStore } from '../../context/StoreContext';
import ZilqaLogo from '../layout/Logo';

function GoogleGIcon() {
  return (
    <Box component="svg" viewBox="0 0 24 24" sx={{ width: 19, height: 19, flexShrink: 0 }}>
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </Box>
  );
}

function loadGsiScript() {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts?.id) {
      resolve(window.google);
      return;
    }
    const existing = document.querySelector('script[data-birklik-gsi="1"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(window.google));
      existing.addEventListener('error', reject);
      return;
    }
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.defer = true;
    s.dataset.birklikGsi = '1';
    s.onload = () => resolve(window.google);
    s.onerror = reject;
    document.head.appendChild(s);
  });
}

export default function AuthModal() {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const { authOpen, setAuthOpen, setUser, loadBootstrap, showToast, lang } = useStore();
  const [tab, setTab] = useState(0);
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [surname, setSurname] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [tgPending, setTgPending] = useState(null);
  const [tgLoading, setTgLoading] = useState(false);
  const [googleClientId, setGoogleClientId] = useState(import.meta.env.VITE_GOOGLE_CLIENT_ID || '');
  const [googleReady, setGoogleReady] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const pollRef = useRef(null);
  const googleBtnRef = useRef(null);

  const stopTgPoll = () => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
    setTgPending(null);
    setTgLoading(false);
  };

  useEffect(() => () => stopTgPoll(), []);

  useEffect(() => {
    if (!authOpen) stopTgPoll();
  }, [authOpen]);

  // Fetch public Google OAuth Client ID when modal opens
  useEffect(() => {
    if (!authOpen) return undefined;
    let active = true;
    apiRequest('/api/auth/google/config')
      .then((res) => {
        if (!active) return;
        if (res.enabled && res.clientId) {
          setGoogleClientId(res.clientId);
        } else {
          setGoogleClientId(import.meta.env.VITE_GOOGLE_CLIENT_ID || '');
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, [authOpen]);

  const handleGoogleCredential = useCallback(async (response) => {
    const credential = response?.credential;
    if (!credential) return;
    setError('');
    setGoogleLoading(true);
    try {
      const res = await apiRequest('/api/auth/google', {
        method: 'POST',
        body: JSON.stringify({ credential }),
      });
      localStorage.setItem('zilqa_token', res.token);
      setUser(res.user);
      setAuthOpen(false);
      await loadBootstrap();
      showToast(
        lang === 'UZ'
          ? `Xush kelibsiz, ${res.user.name}!`
          : lang === 'EN'
            ? `Welcome, ${res.user.name}!`
            : `Добро пожаловать, ${res.user.name}!`
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setGoogleLoading(false);
    }
  }, [lang, loadBootstrap, setAuthOpen, setUser, showToast]);

  // Render official Google Identity Services button when Client ID is configured
  useEffect(() => {
    if (!authOpen || !googleClientId) {
      setGoogleReady(false);
      return undefined;
    }
    let cancelled = false;
    loadGsiScript()
      .then((g) => {
        if (cancelled || !g?.accounts?.id || !googleBtnRef.current) return;
        g.accounts.id.initialize({
          client_id: googleClientId,
          callback: handleGoogleCredential,
          auto_select: false,
          ux_mode: 'popup',
        });
        googleBtnRef.current.innerHTML = '';
        const btnWidth = Math.min(360, Math.max(240, googleBtnRef.current.offsetWidth || 320));
        g.accounts.id.renderButton(googleBtnRef.current, {
          type: 'standard',
          theme: isDark ? 'filled_black' : 'outline',
          size: 'large',
          shape: 'rectangular',
          text: 'continue_with',
          locale: lang === 'UZ' ? 'uz' : lang === 'EN' ? 'en' : 'ru',
          width: btnWidth,
        });
        setGoogleReady(true);
      })
      .catch(() => {
        if (!cancelled) setGoogleReady(false);
      });
    return () => { cancelled = true; };
  }, [authOpen, googleClientId, handleGoogleCredential, isDark, lang]);

  const handleClose = () => {
    stopTgPoll();
    setError('');
    setSubmitting(false);
    setAuthOpen(false);
  };

  const handleGoogleFallbackClick = () => {
    setError(
      lang === 'UZ'
        ? 'Google orqali kirish hali sozlanmagan (GOOGLE_CLIENT_ID kerak).'
        : lang === 'EN'
          ? 'Google Sign-In is not configured yet (GOOGLE_CLIENT_ID required).'
          : 'Вход через Google пока не настроен на сервере (нужен GOOGLE_CLIENT_ID).'
    );
  };

  const handleTelegramStart = async () => {
    setError('');
    setTgLoading(true);
    try {
      const res = await apiRequest('/api/auth/telegram/start', {
        method: 'POST',
        body: JSON.stringify({ mode: 'login' }),
      });
      setTgPending({ code: res.code, deepLink: res.deepLink });
      window.open(res.deepLink, '_blank', 'noopener,noreferrer');

      pollRef.current = setInterval(async () => {
        try {
          const st = await apiRequest(`/api/auth/telegram/status/${encodeURIComponent(res.code)}`);
          if (st.status === 'verified' && st.token) {
            stopTgPoll();
            localStorage.setItem('zilqa_token', st.token);
            setUser(st.user);
            setAuthOpen(false);
            await loadBootstrap();
            showToast(
              lang === 'UZ'
                ? `Xush kelibsiz, ${st.user.name}!`
                : lang === 'EN'
                  ? `Welcome, ${st.user.name}!`
                  : `Добро пожаловать, ${st.user.name}!`
            );
          } else if (st.status === 'expired' || st.status === 'not_found') {
            stopTgPoll();
            setError(
              lang === 'UZ'
                ? 'Telegram havolasi muddati tugadi. Qayta urinib ko‘ring.'
                : 'Срок действия ссылки Telegram истёк. Попробуйте снова.'
            );
          }
        } catch {
          // keep polling briefly
        }
      }, 2000);
    } catch (err) {
      setTgLoading(false);
      setError(err.message);
    }
  };

  const submitSignIn = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setSubmitting(true);
    try {
      const res = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ login: login.trim(), password }),
      });
      localStorage.setItem('zilqa_token', res.token);
      setUser(res.user);
      setPassword('');
      setAuthOpen(false);
      await loadBootstrap();
      showToast(`Добро пожаловать, ${res.user.name}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const submitSignUp = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setSubmitting(true);
    try {
      const normalizedPhone = phone.replace(/[\s\-()]+/g, '');
      const res = await apiRequest('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          surname: surname.trim(),
          phone: normalizedPhone,
          email: email.trim(),
          password,
        }),
      });
      localStorage.setItem('zilqa_token', res.token);
      setUser(res.user);
      setPassword('');
      setAuthOpen(false);
      await loadBootstrap();
      showToast('Аккаунт создан!');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const passAdornment = (
    <InputAdornment position="end">
      <IconButton size="small" edge="end" onClick={() => setShowPass((v) => !v)} aria-label="toggle password visibility">
        {showPass ? <VisibilityOffOutlinedIcon fontSize="small" /> : <VisibilityOutlinedIcon fontSize="small" />}
      </IconButton>
    </InputAdornment>
  );

  return (
    <Dialog open={authOpen} onClose={handleClose} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: '18px', p: 0.5 } }}>
      <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 700, pb: 1 }}>
        <ZilqaLogo size={34} />
        <IconButton size="small" onClick={handleClose} aria-label="close" sx={{ bgcolor: 'action.hover' }}><CloseIcon fontSize="small" /></IconButton>
      </DialogTitle>
      <DialogContent>
        <Box
          sx={{
            p: 0.5,
            mb: 2.25,
            borderRadius: '10px',
            bgcolor: (t) => (t.palette.mode === 'dark' ? '#0F172A' : '#F1F5F9'),
          }}
        >
          <Tabs
            value={tab}
            onChange={(_, v) => { setTab(v); setError(''); }}
            variant="fullWidth"
            TabIndicatorProps={{ sx: { display: 'none' } }}
            sx={{ minHeight: 38 }}
          >
            {['Войти', 'Регистрация'].map((label, idx) => (
              <Tab
                key={label}
                label={label}
                sx={{
                  minHeight: 36,
                  borderRadius: '8px',
                  fontSize: 13.5,
                  fontWeight: 600,
                  bgcolor: tab === idx ? 'background.paper' : 'transparent',
                  color: tab === idx ? 'primary.main' : 'text.secondary',
                  boxShadow: (t) => (tab === idx ? `0 2px 8px ${alpha(t.palette.common.black, t.palette.mode === 'dark' ? 0.3 : 0.08)}` : 'none'),
                }}
              />
            ))}
          </Tabs>
        </Box>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

        {tab === 0 ? (
          <Box component="form" onSubmit={submitSignIn} sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            <TextField label="Телефон или Email" value={login} onChange={(e) => setLogin(e.target.value)} fullWidth size="small" autoComplete="username" required />
            <TextField
              label="Пароль"
              type={showPass ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              fullWidth
              size="small"
              autoComplete="current-password"
              InputProps={{ endAdornment: passAdornment }}
              required
            />
            <Button type="submit" variant="contained" size="large" disabled={submitting} sx={{ mt: 1 }}>
              {submitting ? <CircularProgress size={22} color="inherit" /> : 'Войти'}
            </Button>
          </Box>
        ) : (
          <Box component="form" onSubmit={submitSignUp} sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.2 }}>
              <TextField label="Имя" value={name} onChange={(e) => setName(e.target.value)} size="small" required />
              <TextField label="Фамилия" value={surname} onChange={(e) => setSurname(e.target.value)} size="small" required />
            </Box>
            <TextField label="Телефон" placeholder="+998901234567" value={phone} onChange={(e) => setPhone(e.target.value)} size="small" required />
            <TextField label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} size="small" required />
            <TextField
              label="Пароль (мин. 8 симв. и цифра)"
              type={showPass ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              size="small"
              autoComplete="new-password"
              InputProps={{ endAdornment: passAdornment }}
              required
            />
            <Button type="submit" variant="contained" size="large" disabled={submitting} sx={{ mt: 1 }}>
              {submitting ? <CircularProgress size={22} color="inherit" /> : 'Создать аккаунт'}
            </Button>
          </Box>
        )}

        <Divider sx={{ my: 2.25 }}>
          <Typography variant="caption" color="text.secondary">
            {lang === 'UZ' ? 'yoki' : lang === 'EN' ? 'or' : 'или'}
          </Typography>
        </Divider>

        <Stack spacing={1.15}>
          {/* Google Sign-In */}
          {googleClientId ? (
            <Box sx={{ position: 'relative', display: 'flex', justifyContent: 'center', minHeight: 42 }}>
              <Box ref={googleBtnRef} sx={{ width: '100%', display: 'flex', justifyContent: 'center' }} />
              {googleLoading && (
                <Box sx={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: 'rgba(15,23,42,0.45)', borderRadius: '8px' }}>
                  <CircularProgress size={22} color="inherit" />
                </Box>
              )}
              {!googleReady && !googleLoading && (
                <Button fullWidth size="large" variant="outlined" disabled startIcon={<GoogleGIcon />} sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 600 }}>
                  {lang === 'UZ' ? 'Google yuklanmoqda…' : lang === 'EN' ? 'Loading Google…' : 'Загрузка Google…'}
                </Button>
              )}
            </Box>
          ) : (
            <Button
              fullWidth
              size="large"
              variant="outlined"
              startIcon={<GoogleGIcon />}
              onClick={handleGoogleFallbackClick}
              sx={{
                borderRadius: '10px',
                borderColor: isDark ? 'rgba(255,255,255,0.2)' : 'rgba(15,23,42,0.18)',
                color: 'text.primary',
                bgcolor: isDark ? 'rgba(255,255,255,0.04)' : '#FFFFFF',
                textTransform: 'none',
                fontWeight: 600,
                '&:hover': {
                  bgcolor: isDark ? 'rgba(255,255,255,0.08)' : '#F8FAFC',
                  borderColor: isDark ? 'rgba(255,255,255,0.34)' : 'rgba(15,23,42,0.3)',
                },
              }}
            >
              {lang === 'UZ'
                ? 'Google orqali kirish'
                : lang === 'EN'
                  ? 'Continue with Google'
                  : 'Войти через Google'}
            </Button>
          )}

          {/* Telegram Sign-In */}
          {tgPending ? (
            <Stack spacing={1.25} alignItems="center" sx={{ p: 1.75, borderRadius: '12px', bgcolor: 'action.hover', textAlign: 'center' }}>
              <CircularProgress size={24} sx={{ color: '#229ED9' }} />
              <Typography variant="body2" fontWeight={600}>
                {lang === 'UZ'
                  ? 'Telegram’da «Start» tugmasini bosing'
                  : lang === 'EN'
                    ? 'Tap “Start” inside Telegram'
                    : 'Нажмите «Start» в открывшемся Telegram'}
              </Typography>
              <Stack direction="row" spacing={1}>
                <Button
                  size="small"
                  variant="contained"
                  href={tgPending.deepLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  sx={{ bgcolor: '#229ED9', '&:hover': { bgcolor: '#1B8AC0' }, borderRadius: '8px' }}
                >
                  {lang === 'UZ' ? 'Botni ochish' : lang === 'EN' ? 'Open bot' : 'Открыть бот'}
                </Button>
                <Button size="small" color="inherit" onClick={stopTgPoll}>
                  {lang === 'UZ' ? 'Bekor qilish' : lang === 'EN' ? 'Cancel' : 'Отмена'}
                </Button>
              </Stack>
            </Stack>
          ) : (
            <Button
              fullWidth
              size="large"
              variant="contained"
              disabled={tgLoading}
              startIcon={tgLoading ? <CircularProgress size={18} color="inherit" /> : <TelegramIcon />}
              onClick={handleTelegramStart}
              sx={{
                borderRadius: '10px',
                bgcolor: '#229ED9',
                color: '#FFFFFF',
                textTransform: 'none',
                fontWeight: 600,
                '&:hover': { bgcolor: '#1B8AC0' },
              }}
            >
              {lang === 'UZ'
                ? 'Telegram orqali kirish'
                : lang === 'EN'
                  ? 'Continue with Telegram'
                  : 'Войти через Telegram'}
            </Button>
          )}
        </Stack>
      </DialogContent>
    </Dialog>
  );
}
