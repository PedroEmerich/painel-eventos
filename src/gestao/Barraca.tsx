import { useState } from 'react';
import { NavLink, useNavigate, useParams } from 'react-router';
import * as api from '../api/gestao';
import type { Barraca, BarracaProduto } from '../api/schemas';
import { fmtBRL } from '../lib/format';
import { ApiError } from '../lib/http';
import { Dados, Vazio } from '../ui/estado';
import { Dialogo } from '../ui/form';
import { avisar } from '../ui/toast';
import { IncluirVendedor, Novo, ProdutoBarraca, Trilha } from './cadastros';
import { useBarracas } from './consultas';
import { useGestao, useRecarregar } from './contexto';

type Aberto =
  | { d: 'excluir' | 'vendedor' }
  | { d: 'produto'; p: BarracaProduto | null }
  | { d: 'tirar-produto'; p: BarracaProduto }
  | { d: 'tirar-vendedor'; id: string; nome: string };

export default function BarracaTela() {
  const { evento } = useGestao();
  const { boothId } = useParams();
  const q = useBarracas();
  const base = `/gestao/${evento.id}`;
  return (
    <Dados q={q}>
      {(lista) => {
        const b = lista.find((x) => x.id === boothId);
        return (
          <>
            <Trilha
              itens={[
                { nome: 'Eventos', ir: `${base}/eventos` },
                { nome: evento.nome, ir: `${base}/evento` },
              ]}
              atual={b?.nome ?? 'Barraca'}
            />
            {b ? <Detalhe key={b.id} b={b} lista={lista} base={base} /> : <Vazio>Esta barraca não está no evento. Volte e escolha outra.</Vazio>}
          </>
        );
      }}
    </Dados>
  );
}

function Detalhe({ b, lista, base }: { b: Barraca; lista: Barraca[]; base: string }) {
  const { evento } = useGestao();
  const recarregar = useRecarregar();
  const nav = useNavigate();
  const [ab, setAb] = useState<Aberto | null>(null);
  const fechar = () => setAb(null);
  const pronto = (t: string) => {
    recarregar();
    avisar(t);
  };
  return (
    <div className="barraca-tela">
      <div className="titulo">
        <div>
          <h1>{b.nome}</h1>
          <p className="fraco">{[b.responsavel, b.documento].filter(Boolean).join(', ')}</p>
        </div>
        <button type="button" className="btn btn-perigo-leve" onClick={() => setAb({ d: 'excluir' })}>
          Remover do evento
        </button>
      </div>
      {lista.length > 1 && (
        <nav className="abas" aria-label="Outras barracas">
          {lista.map((x) => (
            <NavLink key={x.id} to={`${base}/evento/barracas/${encodeURIComponent(x.id)}`}>
              {x.nome}
            </NavLink>
          ))}
        </nav>
      )}

      <div className="parte">
        <h2>Produtos</h2>
        <ul className="placas placas-produto">
          {b.products.map((p) => (
            <li key={p.productId} className={p.ativo ? 'placa placa-produto' : 'placa placa-produto pausado'}>
              <h3>{p.descr}</h3>
              <small>{p.cod}</small>
              <p className="preco">{fmtBRL(p.preco)}</p>
              <p className="fraco">{p.repasse}% para a barraca</p>
              <div className="placa-pe">
                <AVenda b={b} p={p} />
                <span className="acoes">
                  <button type="button" className="btn-texto" aria-label={`Alterar ${p.descr}`} onClick={() => setAb({ d: 'produto', p })}>
                    Alterar
                  </button>
                  <button type="button" className="btn-texto perigo" aria-label={`Tirar ${p.descr}`} onClick={() => setAb({ d: 'tirar-produto', p })}>
                    Tirar
                  </button>
                </span>
              </div>
            </li>
          ))}
          <Novo onClick={() => setAb({ d: 'produto', p: null })}>Incluir produto</Novo>
        </ul>
      </div>

      <div className="parte">
        <h2>Vendedores</h2>
        <ul className="placas placas-pessoa">
          {b.users.map((u) => (
            <li key={u.userId} className="placa placa-pessoa">
              <b>{u.nome}</b>
              <small>{[u.admin ? 'Administra a barraca' : 'Vende', u.codCaixa].filter(Boolean).join(', ')}</small>
              <button type="button" className="btn-texto perigo" aria-label={`Tirar ${u.nome}`} onClick={() => setAb({ d: 'tirar-vendedor', id: u.userId, nome: u.nome })}>
                Tirar
              </button>
            </li>
          ))}
          <Novo onClick={() => setAb({ d: 'vendedor' })}>Incluir vendedor</Novo>
        </ul>
      </div>

      {ab?.d === 'produto' && <ProdutoBarraca b={b} p={ab.p} fechar={fechar} feito={() => pronto('Produto salvo na barraca.')} />}
      {ab?.d === 'vendedor' && <IncluirVendedor b={b} fechar={fechar} feito={() => pronto('Vendedor incluído.')} />}
      {ab?.d === 'tirar-produto' && (
        <Dialogo titulo="Tirar produto" acao="Tirar produto" perigo fechar={fechar} enviar={async () => {
          await api.excluirProdutoBarraca(evento.id, b.id, ab.p.productId);
          pronto('Produto tirado da barraca.');
        }}>
          <p><b>{ab.p.descr}</b> sai de {b.nome}. Para só pausar a venda, desligue "À venda".</p>
        </Dialogo>
      )}
      {ab?.d === 'tirar-vendedor' && (
        <Dialogo titulo="Tirar vendedor" acao="Tirar vendedor" perigo fechar={fechar} enviar={async () => {
          await api.excluirUsuarioBarraca(evento.id, b.id, ab.id);
          pronto('Vendedor tirado da barraca.');
        }}>
          <p><b>{ab.nome}</b> deixa de vender em {b.nome}. O cadastro continua.</p>
        </Dialogo>
      )}
      {ab?.d === 'excluir' && (
        <Dialogo titulo="Remover barraca" acao="Remover barraca" perigo fechar={fechar} enviar={async () => {
          await api.excluirBarraca(evento.id, b.id);
          pronto('Barraca removida.');
          void nav(`${base}/evento`);
        }}>
          <p><b>{b.nome}</b> sai deste evento com preços e vendedores. O cadastro da barraca continua.</p>
        </Dialogo>
      )}
    </div>
  );
}

/** Liga e desliga na hora, sem abrir formulário. */
function AVenda({ b, p }: { b: Barraca; p: BarracaProduto }) {
  const { evento } = useGestao();
  const recarregar = useRecarregar();
  const [alvo, setAlvo] = useState<boolean | null>(null);
  const ligado = alvo ?? p.ativo;
  return (
    <label className="chave">
      <input
        type="checkbox"
        role="switch"
        aria-label={`${p.descr} à venda`}
        checked={ligado}
        disabled={alvo !== null}
        onChange={async () => {
          setAlvo(!p.ativo);
          try {
            await api.salvarProdutoBarraca(evento.id, b.id, p.productId, { preco: p.preco, repasse: p.repasse, ativo: !p.ativo });
            await recarregar();
          } catch (e) {
            avisar(e instanceof ApiError ? e.message : 'Não foi possível mudar.', true);
          } finally {
            setAlvo(null);
          }
        }}
      />
      {ligado ? 'À venda' : 'Pausado'}
    </label>
  );
}
