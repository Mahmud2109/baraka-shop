import {
  Box,
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  Grid,
  IconButton,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import AccessTimeOutlinedIcon from '@mui/icons-material/AccessTimeOutlined';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import { CITIES_PVZ } from '../../i18n/translations';

const PVZ_COORDS = {
  'Ташкент — Юнусабад (ул. А. Темура, 108)': [41.3645, 69.2869],
  'Ташкент — Чиланзар (ТЦ Интегро)': [41.2756, 69.2036],
  'Ташкент — Мирабад (ул. Ойбек, 24)': [41.2947, 69.2775],
  'Самарканд — Центр (ул. Мирзо Улугбека, 15)': [39.6542, 66.9597],
  'Самарканд — Сиаб (ул. Рудаки, 42)': [39.6716, 66.9765],
  'Бухара — Центр (ул. И. Каримова, 8)': [39.7747, 64.4286],
  'Бухара — 5-й мкр. (ТЦ Бухара)': [39.7582, 64.4239],
  'Наманган — Центр (ул. А. Навои, 31)': [40.9983, 71.6726],
  'Фергана — Центр (ул. Мустакиллик, 19)': [40.3864, 71.7864],
  'Андижан — Центр (пр. Бабура, 44)': [40.7821, 72.3442],
  'Ургенч — Центр (ул. Ал-Хорезми, 12)': [41.55, 60.6333],
};

function mapEmbedUrl(lat, lon) {
  const d = 0.025;
  const bbox = `${lon - d},${lat - d},${lon + d},${lat + d}`;
  return `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${lat},${lon}`;
}

export default function PvzMapModal({ open, onClose, city, selectedPvz, onSelect }) {
  const options = CITIES_PVZ[city] || [];
  const active = options.includes(selectedPvz) ? selectedPvz : options[0] || '';
  const [lat, lon] = PVZ_COORDS[active] || [41.3111, 69.2797];

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pb: 1 }}>
        <Stack direction="row" spacing={1} alignItems="center">
          <LocationOnOutlinedIcon color="primary" />
          <Typography variant="h6" fontWeight={700}>
            Пункты выдачи на карте ({city})
          </Typography>
        </Stack>
        <IconButton onClick={onClose} aria-label="Close">
          <CloseRoundedIcon fontSize="small" />
        </IconButton>
      </DialogTitle>

      <DialogContent>
        <Grid container spacing={2.5}>
          <Grid item xs={12} md={5}>
            <Stack spacing={1.2}>
              {options.map((loc) => {
                const isActive = loc === active;
                return (
                  <Paper
                    key={loc}
                    onClick={() => onSelect(loc)}
                    sx={{
                      p: 1.75,
                      borderRadius: '12px',
                      cursor: 'pointer',
                      bgcolor: isActive ? 'primary.light' : 'action.hover',
                      outline: isActive ? '2px solid' : 'none',
                      outlineColor: 'primary.main',
                    }}
                  >
                    <Stack direction="row" justifyContent="space-between" spacing={1}>
                      <Typography variant="body2" fontWeight={700} color={isActive ? 'primary.main' : 'text.primary'}>
                        {loc}
                      </Typography>
                      {isActive && <CheckCircleRoundedIcon fontSize="small" color="primary" />}
                    </Stack>
                    <Stack direction="row" spacing={0.5} alignItems="center" mt={0.5}>
                      <AccessTimeOutlinedIcon sx={{ fontSize: 14, color: 'text.secondary' }} />
                      <Typography variant="caption" color="text.secondary">
                        Ежедневно 09:00 – 21:00 · Бесплатно за 1 день
                      </Typography>
                    </Stack>
                  </Paper>
                );
              })}

              <Button variant="contained" size="large" onClick={onClose} sx={{ mt: 1, borderRadius: '10px' }}>
                Выбрать этот пункт
              </Button>
            </Stack>
          </Grid>

          <Grid item xs={12} md={7}>
            <Box
              sx={{
                borderRadius: '14px',
                overflow: 'hidden',
                height: { xs: 280, md: 340 },
                bgcolor: 'action.hover',
              }}
            >
              <iframe
                title={`Карта ПВЗ ${city}`}
                src={mapEmbedUrl(lat, lon)}
                width="100%"
                height="100%"
                referrerPolicy="no-referrer-when-downgrade"
                style={{ border: 0, display: 'block', background: '#E2E8F0' }}
                loading="lazy"
              />
            </Box>
            <Stack direction="row" spacing={1.5} justifyContent="flex-end" mt={1}>
              <Button
                size="small"
                href={`https://yandex.uz/maps/?pt=${lon},${lat}&z=15&l=map`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Яндекс.Карты ↗
              </Button>
              <Button
                size="small"
                href={`https://www.google.com/maps/search/?api=1&query=${lat},${lon}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Google Карты ↗
              </Button>
            </Stack>
          </Grid>
        </Grid>
      </DialogContent>
    </Dialog>
  );
}
