import '@fontsource-variable/archivo/wdth.css';
import './estilo.css';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, Navigate, Route, Routes } from 'react-router';
import { Inicio } from './Inicio';
import { ApiError } from './lib/http';
import { Esqueleto, SemInternet } from './ui/estado';
import { Avisos } from './ui/toast';

// Pacotes separados: visitante no 4G não baixa o painel.
const Gestao = lazy(() => import('./gestao/App'));
const Cartao = lazy(() => import('./cartao/App'));

const cliente = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5_000,
      retry: (n, e) => e instanceof ApiError && e.passageiro && n < 2,
    },
    mutations: { retry: false },
  },
});

const raiz = document.getElementById('root');
if (!raiz) throw new Error('Falta #root');
// Rota depois do "#": o servidor só vê o index.html, então recarregar nunca dá 404.
createRoot(raiz).render(
  <StrictMode>
    <QueryClientProvider client={cliente}>
      <HashRouter>
        <SemInternet />
        <Suspense fallback={<Esqueleto />}>
          <Routes>
            <Route index element={<Inicio />} />
            <Route path="/gestao/*" element={<Gestao />} />
            <Route path="/cartao/*" element={<Cartao />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
        <Avisos />
      </HashRouter>
    </QueryClientProvider>
  </StrictMode>,
);
