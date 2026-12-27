import { useState } from 'react';
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  Typography,
} from '@mui/material';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import { apiRequest } from '../../api/client';
import { fmtPrice } from '../../i18n/translations';

const PROVIDERS = [
  { id: 'payme', name: 'Payme', color: '#00CCCC' },
  { id: 'click', name: 'Click', color: '#007BFF' },
  { id: 'uzum', name: 'Uzum Bank', color: '#7000FF' },
];

export default function PaymentModal({ order, onClose, onPaid }) {
  const [provider, setProvider] = useState('payme');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!order) return null;

  const handlePay = async () => {
    setBusy(true);
    setError('');
    try {
      const res = await apiRequest(`/api/orders/${encodeURIComponent(order.id)}/pay`, {
        method: 'POST',
        body: JSON.stringify({ provider }),
      });
      onPaid(res.order, provider);
    } catch (err) {
      setError(err.message || 'Ошибка оплаты');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={Boolean(order)} onClose={busy ? undefined : onClose} maxWidth="xs" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pb: 1 }}>
        <Typography variant="h6" fontWeight={700}>
          Оплата заказа #{order.id}
        </Typography>
        <IconButton onClick={onClose} disabled={busy} aria-label="Close">
          <CloseRoundedIcon fontSize="small" />
        </IconButton>
      </DialogTitle>

      <DialogContent>
        <Stack spacing={2}>
          <Box sx={{ p: 2, borderRadius: '12px', bgcolor: 'action.hover', textAlign: 'center' }}>
            <Chip size="small" label="Тестовый Sandbox-режим" color="info" sx={{ mb: 1 }} />
            <Typography variant="h5" fontWeight={800}>
              {fmtPrice(order.total)}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Реальные деньги не списываются
            </Typography>
          </Box>

          <Stack spacing={1}>
            {PROVIDERS.map((p) => (
              <Button
                key={p.id}
                variant={provider === p.id ? 'contained' : 'outlined'}
                onClick={() => setProvider(p.id)}
                sx={{
                  justifyContent: 'space-between',
                  py: 1.25,
                  borderRadius: '10px',
                  fontWeight: 700,
                }}
              >
                <span>{p.name}</span>
                <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: p.color }} />
              </Button>
            ))}
          </Stack>

          {error && (
            <Typography variant="caption" color="error">
              {error}
            </Typography>
          )}

          <Button
            variant="contained"
            size="large"
            fullWidth
            disabled={busy}
            startIcon={busy ? null : <ShieldOutlinedIcon />}
            onClick={handlePay}
            sx={{ borderRadius: '10px', py: 1.25 }}
          >
            {busy ? <CircularProgress size={22} color="inherit" /> : `Оплатить через ${PROVIDERS.find((p) => p.id === provider)?.name}`}
          </Button>
          <Button size="small" color="inherit" onClick={onClose} disabled={busy}>
            Оплатить позже
          </Button>
        </Stack>
      </DialogContent>
    </Dialog>
  );
}
