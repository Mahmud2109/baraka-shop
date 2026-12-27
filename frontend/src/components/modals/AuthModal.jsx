import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  InputAdornment,
  Tab,
  Tabs,
  TextField,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import { apiRequest } from '../../api/client';
import { useStore } from '../../context/StoreContext';
import ZilqaLogo from '../layout/Logo';

export default function AuthModal() {
  const { authOpen, setAuthOpen, setUser, loadBootstrap, showToast } = useStore();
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

  const handleClose = () => {
    setError('');
    setSubmitting(false);
    setAuthOpen(false);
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
    <Dialog open={authOpen} onClose={handleClose} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: '14px' } }}>
      <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 700 }}>
        <ZilqaLogo size={32} />
        <IconButton size="small" onClick={handleClose} aria-label="close"><CloseIcon /></IconButton>
      </DialogTitle>
      <DialogContent>
        <Tabs value={tab} onChange={(_, v) => { setTab(v); setError(''); }} variant="fullWidth" sx={{ mb: 2 }}>
          <Tab label="Войти" />
          <Tab label="Регистрация" />
        </Tabs>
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
      </DialogContent>
    </Dialog>
  );
}
