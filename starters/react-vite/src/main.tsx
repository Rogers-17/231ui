import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@231ui/css/231ui.min.css';
import '@231ui/css/base.min.css';
// Registers <lr-phone-input>, <lr-county-select> and <lr-currency-input>.
import '@231ui/web';
import { App } from './App';
import './app.css';

const root = document.getElementById('root');
if (root) {
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
