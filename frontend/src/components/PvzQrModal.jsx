import { Box, Dialog, DialogContent, DialogTitle, IconButton, Typography } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { useStore } from '../context/StoreContext';
import { fmtPrice } from '../i18n/translations';

export default function PvzQrModal() {
  const { qrOrder, setQrOrder } = useStore();
  if (!qrOrder) return null;

  const code = qrOrder.pickupCode || '482-910';
  const seed = code.replace(/\D/g, '') || '482910';
  const cells = [];
  for (let r = 0; r < 9; r += 1) {
    for (let c = 0; c < 9; c += 1) {
      const corner = (r < 3 && c < 3) || (r < 3 && c > 5) || (r > 5 && c < 3);
      const bit = corner
        ? (r === 1 && c === 1) || (r === 1 && c === 7) || (r === 7 && c === 1) || r === 0 || r === 2 || r === 6 || r === 8 || c === 0 || c === 2 || c === 6 || c === 8
        : ((seed.charCodeAt((r * 9 + c) % seed.length) + r * 3 + c * 7) % 2 === 0);
      if (bit) cells.push(<rect key={`${r}-${c}`} x={c * 14 + 10} y={r * 14 + 10} width="12" height="12" rx="2.5" fill="#121316" />);
    }
  }

  return (
    <Dialog open={Boolean(qrOrder)} onClose={() => setQrOrder(null)} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
      <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 700 }}>
        Получение в ПВЗ
        <IconButton size="small" onClick={() => setQrOrder(null)}><CloseIcon /></IconButton>
      </DialogTitle>
      <DialogContent sx={{ textAlign: 'center', pb: 3 }}>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {qrOrder.pickupPoint || 'Пункт выдачи заказов'}
        </Typography>
        <Box sx={{ display: 'inline-block', bgcolor: '#fff', p: 1.5, borderRadius: 2.5, boxShadow: '0 4px 16px rgba(18,19,22,0.08)' }}>
          <svg width="146" height="146" viewBox="0 0 146 146">{cells}</svg>
        </Box>
        <Typography variant="h4" color="primary" sx={{ fontWeight: 700, letterSpacing: '3px', mt: 1.5 }}>
          {code}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          Заказ {qrOrder.id} · {fmtPrice(qrOrder.total)}
        </Typography>
      </DialogContent>
    </Dialog>
  );
}
