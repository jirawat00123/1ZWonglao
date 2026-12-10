import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { registerPwa } from './services/pwa/register-pwa';
import './styles/global.css';

registerPwa();

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('ไม่พบพื้นที่แสดงผลหลักของแอป (#root)');
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);