import { useState } from 'react';
import { Alert, Box, Button, Dialog, DialogContent, DialogTitle, IconButton, Tab, Tabs, TextField } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { apiRequest } from '../api/client';
import { useStore } from '../context/StoreContext';

export default function AuthModal() {
  const { authOpen, setAuthOpen, setUser, loadBootstrap, showToast } = useStore();
  const [tab, setTab] = useState(0);
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [surname, setSurname] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');

  const submitSignIn = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await apiRequest('/api/auth/login', { method: 'POST', body: JSON.stringify({ login, password }) });
      localStorage.setItem('baraka_token', res.token);
      setUser(res.user);
      setAuthOpen(false);
      await loadBootstrap();
      showToast(`Добро пожаловать, ${res.user.name}`);
    } catch (err) {
      setError(err.message);
    }
  };

  const submitSignUp = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await apiRequest('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, surname, phone, email, password }),
      });
      localStorage.setItem('baraka_token', res.token);
      setUser(res.user);
      setAuthOpen(false);
      await loadBootstrap();
      showToast('Аккаунт создан!');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <Dialog open={authOpen} onClose={() => setAuthOpen(false)} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
      <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 700 }}>
        Baraka Shop
        <IconButton size="small" onClick={() => setAuthOpen(false)}><CloseIcon /></IconButton>
      </DialogTitle>
      <DialogContent>
        <Tabs value={tab} onChange={(_, v) => { setTab(v); setError(''); }} variant="fullWidth" sx={{ mb: 2 }}>
          <Tab label="Войти" />
          <Tab label="Регистрация" />
        </Tabs>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

        {tab === 0 ? (
          <Box component="form" onSubmit={submitSignIn} sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            <TextField label="Телефон или Email" value={login} onChange={(e) => setLogin(e.target.value)} fullWidth size="small" required />
            <TextField label="Пароль" type="password" value={password} onChange={(e) => setPassword(e.target.value)} fullWidth size="small" required />
            <Button type="submit" variant="contained" size="large" sx={{ mt: 1 }}>Войти</Button>
          </Box>
        ) : (
          <Box component="form" onSubmit={submitSignUp} sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.2 }}>
              <TextField label="Имя" value={name} onChange={(e) => setName(e.target.value)} size="small" required />
              <TextField label="Фамилия" value={surname} onChange={(e) => setSurname(e.target.value)} size="small" required />
            </Box>
            <TextField label="Телефон (+998901234567)" value={phone} onChange={(e) => setPhone(e.target.value)} size="small" required />
            <TextField label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} size="small" required />
            <TextField label="Пароль (мин. 8 симв. и цифра)" type="password" value={password} onChange={(e) => setPassword(e.target.value)} size="small" required />
            <Button type="submit" variant="contained" size="large" sx={{ mt: 1 }}>Создать аккаунт</Button>
          </Box>
        )}
      </DialogContent>
    </Dialog>
  );
}
