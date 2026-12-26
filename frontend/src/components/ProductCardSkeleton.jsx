import { Box, Card, Skeleton } from '@mui/material';

export function ProductCardSkeleton() {
  return (
    <Card
      sx={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        borderRadius: '14px',
        overflow: 'hidden',
        border: 'none',
        bgcolor: 'background.paper',
      }}
    >
      <Skeleton
        variant="rectangular"
        animation="wave"
        sx={{ aspectRatio: '1 / 1.02', width: '100%', height: 'auto' }}
      />
      <Box sx={{ p: 1.75, display: 'flex', flexDirection: 'column', gap: 0.75, flex: 1 }}>
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
          <Skeleton variant="text" animation="wave" width="52%" height={24} />
          <Skeleton variant="text" animation="wave" width="30%" height={18} />
        </Box>
        <Skeleton variant="text" animation="wave" width="90%" height={20} />
        <Skeleton variant="text" animation="wave" width="76%" height={16} />
        <Box sx={{ mt: 'auto', pt: 0.75, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Skeleton variant="text" animation="wave" width={72} height={20} />
          <Skeleton variant="rounded" animation="wave" width={38} height={38} sx={{ borderRadius: '10px' }} />
        </Box>
      </Box>
    </Card>
  );
}
