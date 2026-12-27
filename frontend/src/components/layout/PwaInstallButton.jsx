import { useEffect, useState } from 'react';
import { Button } from '@mui/material';
import InstallMobileRoundedIcon from '@mui/icons-material/InstallMobileRounded';
import { useStore } from '../../context/StoreContext';

export function PwaInstallButton() {
  const { lang } = useStore();
  const [deferred, setDeferred] = useState(null);

  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setDeferred(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  if (!deferred) return null;

  const handleInstall = async () => {
    deferred.prompt();
    try {
      await deferred.userChoice;
    } catch {
      // ignore
    }
    setDeferred(null);
  };

  return (
    <Button
      size="small"
      color="primary"
      startIcon={<InstallMobileRoundedIcon fontSize="small" />}
      onClick={handleInstall}
      sx={{ fontSize: 12, py: 0.25 }}
    >
      {lang === 'UZ' ? 'Ilova' : lang === 'EN' ? 'Install app' : 'Приложение'}
    </Button>
  );
}
