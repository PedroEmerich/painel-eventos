import { useQuery, useQueryClient } from '@tanstack/react-query';
import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Link, Navigate, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from 'react-router';
import * as api from '../api/gestao';
import { API_URL } from '../lib/config';
import { fmtData } from '../lib/format';
import { setSessao, useSessao } from '../lib/session';
import { Dados, Esqueleto, Vazio } from '../ui/estado';
import { Icone } from '../ui/icone';
import { datasDoEvento, GestaoContexto, TELAS } from './contexto';
import { Entrar } from './Entrar';
import { ZerarDados } from '../ui/ZerarDados';
import { Paleta } from './Paleta';
import Resumo from './Resumo';
import { EventoForm } from './EventoForm';

const Vendas = lazy(() => import('./Vendas'));
const Cartoes = lazy(() => import('./Cartoes'));
const Caixas = lazy(() => import('./Caixas'));
const Fechamento = lazy(() => import('./Fechamento'));
const Auditoria = lazy(() => import('./Auditoria'));
const Relatorios = lazy(() => import('./Relatorios'));
const Evento = lazy(() => import('./Evento'));
const Eventos = lazy(() => import('./Eventos'));
const Barraca = lazy(() => import('./Barraca'));
const Conferencia = lazy(() => import('./Conferencia'));
const Organizador = lazy(() => import('./Organizador'));

export default function App() {
  const sessao = useSessao('operador');
  const qc = useQueryClient();
  useEffect(() => {
    document.title = 'GateVendas, gestão do evento';
  }, []);
  // Saiu ou expirou: dado de um operador não fica para o próximo.
  useEffect(() => {
    if (!sessao) qc.clear();
  }, [sessao, qc]);
  if (!sessao) return <Entrar />;
  return (
    <Routes>
      <Route index element={<Inicio />} />
      <Route path=":eventId/*" element={<Painel nome={sessao.nome} />} />
    </Routes>
  );
}

const useEventos = () => useQuery({ queryKey: ['eventos'], queryFn: ({ signal }) => api.getEventos(signal) });

function Inicio() {
  const q = useEventos();
  const nav = useNavigate();
  return (
    <main className="solto">
      <Dados q={q}>
        {(evs) => {
          const p = evs[0];
          if (p) return <Navigate to={`${p.id}/resumo`} replace />;
          return (
            <>
              <h1>Cadastre o primeiro evento</h1>
              <EventoForm evento={null} salvo={(e) => nav(`/gestao/${e.id}/evento`)} />
            </>
          );
        }}
      </Dados>
    </main>
  );
}

function Painel({ nome }: { nome: string }) {
  const { eventId = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const { pathname, search } = useLocation();
  const nav = useNavigate();
  const [menu, setMenu] = useState(false);
  const [paleta, setPaleta] = useState(false);
  const eventos = useEventos();
  const dias = useQuery({ queryKey: ['ev', eventId, 'dias'], queryFn: ({ signal }) => api.getDias(eventId, signal) });
  const evento = eventos.data?.find((e) => e.id === eventId);
  const tela = pathname.split('/')[3] ?? 'resumo';
  const data = params.get('data') ?? '';
  const datas = useMemo(() => datasDoEvento(dias.data ?? []), [dias.data]);
  const valor = useMemo(() => (evento ? { evento, dias: dias.data ?? [], data } : null), [evento, dias.data, data]);

  useEffect(() => setMenu(false), [pathname]);
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && !document.querySelector('dialog[open]')) {
        e.preventDefault();
        setPaleta(true);
      }
    };
    addEventListener('keydown', f);
    return () => removeEventListener('keydown', f);
  }, []);

  // Evento e barraca ficam dentro de Eventos.
  const noMenu = tela === 'evento' ? 'eventos' : tela;
  const nomeTela = TELAS.flatMap((g) => [...g.itens]).find((i) => i.rota === noMenu)?.nome;
  // Estas telas não mudam com a data. Filtro parado ali só confunde.
  const usaData = !['fechamento', 'eventos', 'evento', 'conferencia', 'organizador'].includes(tela);
  const trocarData = (v: string) =>
    setParams(
      (p) => {
        if (v) p.set('data', v);
        else p.delete('data');
        p.delete('pagina');
        return p;
      },
      { replace: true },
    );
  const dataBusca = data ? `?data=${data}` : '';

  return (
    <div className="painel">
      <button type="button" className="pular" onClick={() => document.getElementById('conteudo')?.focus()}>
        Pular para o conteúdo
      </button>
      <header className="topo">
        <button type="button" className="btn-menu" aria-expanded={menu} aria-controls="menu" onClick={() => setMenu(!menu)}>
          <Icone nome="menu" /> Menu
        </button>
        <label className="topo-campo topo-evento">
          <span>Evento</span>
          <select value={eventId} onChange={(e) => nav(`/gestao/${e.target.value}/${tela}`)}>
            {!evento && <option value={eventId}>Escolha</option>}
            {eventos.data?.map((e) => (
              <option key={e.id} value={e.id}>
                {e.nome || 'Nenhum evento'}
              </option>
            ))}
          </select>
        </label>
        {usaData && (
          <label className="topo-campo">
            <span>Data</span>
            <select value={data} onChange={(e) => trocarData(e.target.value)}>
              <option value="">Evento inteiro</option>
              {data && !datas.includes(data) && <option value={data}>{fmtData(data)}</option>}
              {datas.map((d) => (
                <option key={d} value={d}>
                  {fmtData(d)}
                </option>
              ))}
            </select>
          </label>
        )}
        <button type="button" className="topo-busca" onClick={() => setPaleta(true)}>
          <Icone nome="busca" /> Buscar cartão ou tela <kbd>Ctrl K</kbd>
        </button>
      </header>

      {menu && <button type="button" className="cortina" aria-label="Fechar menu" onClick={() => setMenu(false)} />}
      <nav id="menu" className={menu ? 'lado aberto' : 'lado'} aria-label="Telas">
        <Link to="/" className="marca-nome">
          <img src="./favicon.svg" alt="" /> GateVendas
        </Link>
        {TELAS.map((g) => (
          <div key={g.grupo}>
            <h2>{g.grupo}</h2>
            {g.itens.map((i) => (
              <Link
                key={i.rota}
                to={`/gestao/${eventId}/${i.rota}${dataBusca}`}
                {...(i.rota === noMenu && { className: 'active', 'aria-current': 'page' })}
              >
                <Icone nome={i.rota} /> {i.nome}
              </Link>
            ))}
          </div>
        ))}
        <div className="lado-pe">
          {nome && <span>{nome}</span>}
          {API_URL ? (
            <button type="button" className="btn-texto" onClick={() => setSessao('operador', null)}>
              Sair
            </button>
          ) : (
            <ZerarDados />
          )}
        </div>
      </nav>

      <main id="conteudo" tabIndex={-1}>
        {valor ? (
          <GestaoContexto value={valor}>
            {paleta && <Paleta fechar={() => setPaleta(false)} busca={dataBusca} />}
            <Suspense fallback={<Esqueleto />}>
              <Routes key={eventId}>
                <Route index element={<Navigate to={`resumo${search}`} replace />} />
                <Route path="caixas" element={<Caixas />} />
                <Route path="vendas" element={<Vendas />} />
                <Route path="cartoes/:cardId?" element={<Cartoes />} />
                <Route path="resumo" element={<Resumo />} />
                <Route path="fechamento" element={<Fechamento />} />
                <Route path="auditoria" element={<Auditoria />} />
                <Route path="relatorios" element={<Relatorios />} />
                <Route path="evento" element={<Evento />} />
                <Route path="evento/barracas/:boothId" element={<Barraca />} />
                <Route path="eventos" element={<Eventos />} />
                <Route path="barracas" element={<Navigate to="../evento" replace />} />
                <Route path="conferencia" element={<Conferencia />} />
                <Route path="organizador" element={<Organizador />} />
                <Route path="*" element={<Vazio>Tela não encontrada. Use o menu.</Vazio>} />
              </Routes>
            </Suspense>
          </GestaoContexto>
        ) : (
          <Dados q={eventos}>
            {() => (
              <Vazio>
                Evento {eventId} não existe ou foi removido. <Link to="/gestao">Abrir outro evento</Link>
              </Vazio>
            )}
          </Dados>
        )}
      </main>
      <span className="so-leitor" aria-live="polite">
        {nomeTela}
      </span>
    </div>
  );
}
