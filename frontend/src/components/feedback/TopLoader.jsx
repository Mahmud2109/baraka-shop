import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Box } from '@mui/material';
import { useStore } from '../../context/StoreContext';

export function TopLoader() {
  const { pathname, search } = useLocation();
  const { loading } = useStore();
  const [progress, setProgress] = useState(0);
  const [active, setActive] = useState(false);

  useEffect(() => {
    setActive(true);
    setProgress(28);
    const t1 = setTimeout(() => setProgress(72), 120);
    const t2 = setTimeout(() => setProgress(100), 280);
    const t3 = setTimeout(() => {
      setActive(false);
      setProgress(0);
    }, 520);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [pathname, search]);

  const show = active || loading;

  return (
    <Box
      aria-hidden="true"
      sx={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        height: 3,
        zIndex: 1900,
        pointerEvents: 'none',
        opacity: show ? 1 : 0,
        transition: 'opacity 0.25s ease',
      }}
    >
      <Box
        sx={{
          height: '100%',
          width: loading && !active ? '65%' : `${progress}%`,
          background: (theme) =>
            `linear-gradient(90deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
          boxShadow: (theme) => `0 0 10px ${theme.palette.primary.main}`,
          transition: 'width 0.26s cubic-bezier(.4,0,.2,1)',
        }}
      />
    </Box>
  );
}
