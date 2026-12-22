import { useQuery, useQueryClient } from '@tanstack/react-query';
import { lazy, Suspense, useEffect } from 'react';
import { Link, Navigate, NavLink, Route, Routes, useParams } from 'react-router';
import * as api from '../api/visitante';
import type { EventoVisitante } from '../api/schemas';
import { API_URL } from '../lib/config';
import { fmtBRL } from '../lib/format';
import { setSessao, useSessao } from '../lib/session';
import { Dados, Esqueleto, Vazio } from '../ui/estado';
import { Icone } from '../ui/icone';
import { CriarConta, Entrar, RecuperarSenha } from './Conta';
import { Cardapio, Extrato, Inicio } from './telas';

const Recarga = lazy(() => import('./Recarga'));
const Pagar = lazy(() => import('./Pagar'));

export default function App() {
  const sessao = useSessao('visitante');
  const qc = useQueryClient();
  useEffect(() => {
    document.title = 'Cartão do evento';
  }, []);
  useEffect(() => {
    if (!sessao) qc.clear();
  }, [sessao, qc]);
  return (
    <div className="visita">
      {sessao ? (
        <Routes>
          <Route index element={<Eventos nome={sessao.nome} />} />
          <Route path="e/:eventId/*" element={<Evento />} />
          <Route path="*" element={<Navigate to="/cartao" replace />} />
        </Routes>
      ) : (
        <Routes>
          <Route path="criar-conta" element={<CriarConta />} />
          <Route path="recuperar-senha" element={<RecuperarSenha />} />
          {/* Qualquer outro endereço pede login e, ao entrar, continua nele. */}
          <Route path="*" element={<Entrar />} />
        </Routes>
      )}
    </div>
  );
}

const SITUACAO: Record<EventoVisitante['situacao'], string> = {
  EM_ANDAMENTO: 'Acontecendo agora',
  PRE_RECARGA: 'Recarga antecipada aberta',
  ENCERRADO: 'Encerrado',
};

function Eventos({ nome }: { nome: string }) {
  const q = useQuery({ queryKey: ['v', 'eventos'], queryFn: ({ signal }) => api.getEventos(signal) });
  return (
    <main className="visita-corpo">
      <div className="titulo">
        <h1>Em qual evento você está?</h1>
      </div>
      <p className="nota">Cada evento tem saldo próprio.</p>
      <Dados q={q}>
        {(evs) =>
          evs.length ? (
            <ul className="lista lista-eventos">
              {evs.map((e) => (
                <li key={e.id}>
                  <Link to={`/cartao/e/${encodeURIComponent(e.id)}`}>
                    <span>
                      <b>{e.nome || 'Nenhum evento ainda'}</b>
                      <small>{[e.periodo, e.local].filter(Boolean).join(', ')}</small>
                      <small className={e.situacao === 'EM_ANDAMENTO' ? 'entra' : undefined}>{SITUACAO[e.situacao]}</small>
                    </span>
                    <b className="num">{fmtBRL(e.saldo)}</b>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <Vazio>Nenhum evento aberto agora.</Vazio>
          )
        }
      </Dados>
      {API_URL ? (
        <p className="sair">
          {nome}{' '}
          <button type="button" className="btn-texto" onClick={() => setSessao('visitante', null)}>
            Sair
          </button>
        </p>
      ) : (
        <p className="desligado">
          <i className="ponto ponto-erro" /> Servidor não conectado
        </p>
      )}
    </main>
  );
}

function Evento() {
  const { eventId = '' } = useParams();
  const base = `/cartao/e/${encodeURIComponent(eventId)}`;
  return (
    <>
      <main className="visita-corpo com-rodape">
        <Suspense fallback={<Esqueleto />}>
          <Routes>
            <Route index element={<Inicio />} />
            <Route path="pagar" element={<Pagar />} />
            <Route path="recarga" element={<Recarga />} />
            <Route path="cardapio" element={<Cardapio />} />
            <Route path="extrato" element={<Extrato />} />
            <Route path="*" element={<Navigate to={base} replace />} />
          </Routes>
        </Suspense>
      </main>
      <nav className="rodape" aria-label="Cartão">
        <NavLink end to={base}>
          <Icone nome="cartoes" /> Cartão
        </NavLink>
        <NavLink to={`${base}/recarga`}>
          <Icone nome="recarga" /> Recarga
        </NavLink>
        <NavLink to={`${base}/pagar`} className="rodape-pagar">
          <Icone nome="pagar" /> Pagar
        </NavLink>
        <NavLink to={`${base}/cardapio`}>
          <Icone nome="cardapio" /> Cardápio
        </NavLink>
        <NavLink to={`${base}/extrato`}>
          <Icone nome="extrato" /> Extrato
        </NavLink>
      </nav>
    </>
  );
}
