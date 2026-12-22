import '@fontsource-variable/archivo/wdth.css';
import './estilo.css';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { API_URL } from './lib/config';
import { ApiError } from './lib/http';
import { Esqueleto, SemInternet } from './ui/estado';
import { Avisos } from './ui/toast';

// Pacotes separados: visitante no 4G não baixa o painel.
const Gestao = lazy(() => import('./gestao/App'));
const Cartao = lazy(() => import('./cartao/App'));

// Some do pacote quando VITE_DEMO não é 1.
const Faixa = import.meta.env.VITE_DEMO === '1' ? lazy(() => import('./demo/Faixa').then((m) => ({ default: m.Faixa }))) : null;
const Escolha = import.meta.env.VITE_DEMO === '1' ? lazy(() => import('./demo/Faixa').then((m) => ({ default: m.Escolha }))) : null;

const cliente = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5_000,
      retry: (n, e) => e instanceof ApiError && e.passageiro && n < 2,
    },
    mutations: { retry: false },
  },
});

function SemApi() {
  return (
    <main className="sem-api">
      <h1>API não configurada</h1>
      <p>
        Defina <code>VITE_API_URL</code> no arquivo <code>.env</code> e gere o site de novo. O contrato esperado está em{' '}
        <code>docs/API.md</code>.
      </p>
    </main>
  );
}

const raiz = document.getElementById('root');
if (!raiz) throw new Error('Falta #root');
createRoot(raiz).render(
  <StrictMode>
    {API_URL ? (
      <QueryClientProvider client={cliente}>
        <BrowserRouter basename={import.meta.env.BASE_URL}>
          {Faixa && (
            <Suspense fallback={<div className="faixa-demo" />}>
              <Faixa />
            </Suspense>
          )}
          <SemInternet />
          <Suspense fallback={<Esqueleto />}>
            <Routes>
              {Escolha && <Route index element={<Escolha />} />}
              <Route path="/gestao/*" element={<Gestao />} />
              <Route path="/cartao/*" element={<Cartao />} />
              <Route path="*" element={<Navigate to="/cartao" replace />} />
            </Routes>
          </Suspense>
          <Avisos />
        </BrowserRouter>
      </QueryClientProvider>
    ) : (
      <SemApi />
    )}
  </StrictMode>,
);
