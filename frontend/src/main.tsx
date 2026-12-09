import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { iniciarTema } from './estado/tema';
import './index.css';
// Pantallas sin migrar: estilos viejos hasta la Fase 5 del rediseño v2.
import './estilos.css';

iniciarTema();

// Sin reintentos ni cola sin conexión: el error se muestra de inmediato.
const consultas = new QueryClient({
  defaultOptions: { queries: { retry: false, networkMode: 'always' }, mutations: { networkMode: 'always' } },
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={consultas}>
      <App />
    </QueryClientProvider>
  </React.StrictMode>,
);
