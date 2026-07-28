import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import '@fontsource-variable/bricolage-grotesque/wght.css';
import '@fontsource/sometype-mono/latin-400.css';
import '@fontsource/sometype-mono/latin-500.css';
import './styles/global.css';

import { App } from './App';

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root');

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
