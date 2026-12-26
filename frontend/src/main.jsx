import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './theme/themeTransition.css';
import App from './App';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
