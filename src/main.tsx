import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { ThemeProvider } from './state/ThemeContext';
import { ParamsProvider } from './state/ParamsContext';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <ParamsProvider>
        <App />
      </ParamsProvider>
    </ThemeProvider>
  </StrictMode>,
);
