import { Button, Dialog, DialogContent, DialogTitle, Grid, IconButton, Typography } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { CITIES_PVZ } from '../../i18n/translations';
import { useStore } from '../../context/StoreContext';

export default function CityModal() {
  const { cityOpen, setCityOpen, city, setCity } = useStore();
  return (
    <Dialog open={cityOpen} onClose={() => setCityOpen(false)} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: '14px' } }}>
      <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 700 }}>
        Выберите город доставки
        <IconButton size="small" onClick={() => setCityOpen(false)} aria-label="close"><CloseIcon /></IconButton>
      </DialogTitle>
      <DialogContent>
        <Grid container spacing={1} sx={{ pb: 1 }}>
          {Object.keys(CITIES_PVZ).map((c) => (
            <Grid item xs={12} sm={6} key={c}>
              <Button
                fullWidth
                variant={c === city ? 'contained' : 'outlined'}
                onClick={() => setCity(c)}
                sx={{ justifyContent: 'space-between', py: 1.1 }}
              >
                <span>{c}</span>
                <Typography variant="caption" sx={{ opacity: 0.75 }}>{CITIES_PVZ[c].length} ПВЗ</Typography>
              </Button>
            </Grid>
          ))}
        </Grid>
      </DialogContent>
    </Dialog>
  );
}
