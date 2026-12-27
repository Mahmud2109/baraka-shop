import { Button, Dialog, DialogContent, DialogTitle, Grid, IconButton, Stack, Typography } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import { CITIES_PVZ } from '../../i18n/translations';
import { useStore } from '../../context/StoreContext';

export default function CityModal() {
  const { cityOpen, setCityOpen, city, setCity } = useStore();
  return (
    <Dialog open={cityOpen} onClose={() => setCityOpen(false)} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: '18px', p: 0.5 } }}>
      <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 700, pb: 1.5 }}>
        <Stack direction="row" spacing={1} alignItems="center">
          <LocationOnOutlinedIcon color="primary" />
          <span>Город доставки</span>
        </Stack>
        <IconButton size="small" onClick={() => setCityOpen(false)} aria-label="close" sx={{ bgcolor: 'action.hover' }}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>
      <DialogContent>
        <Grid container spacing={1.1} sx={{ pb: 1 }}>
          {Object.keys(CITIES_PVZ).map((c) => {
            const active = c === city;
            return (
              <Grid item xs={12} sm={6} key={c}>
                <Button
                  fullWidth
                  variant={active ? 'contained' : 'outlined'}
                  onClick={() => setCity(c)}
                  sx={{
                    justifyContent: 'space-between',
                    py: 1.15,
                    px: 1.6,
                    borderRadius: '10px',
                    borderColor: active ? 'primary.main' : 'divider',
                  }}
                >
                  <span>{c}</span>
                  <Typography variant="caption" sx={{ opacity: active ? 0.9 : 0.65, fontWeight: 600 }}>
                    {CITIES_PVZ[c].length} ПВЗ
                  </Typography>
                </Button>
              </Grid>
            );
          })}
        </Grid>
      </DialogContent>
    </Dialog>
  );
}
