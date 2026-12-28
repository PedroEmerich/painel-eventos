import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import * as api from '../api/gestao';
import type { Dia } from '../api/schemas';
import { agora, fmtBRL, fmtData, fmtDiaMes } from '../lib/format';
import { Dados } from '../ui/estado';
import { Dialogo } from '../ui/form';
import { avisar } from '../ui/toast';
import { FormDia, MontarBarraca, Novo, NovoOperador, plural, Trilha } from './cadastros';
import { useBarracas } from './consultas';
import { situacaoDoEvento, useGestao, useRecarregar } from './contexto';
import { DialogoEvento } from './EventoForm';

type Aberto = { d: 'evento' | 'barraca' | 'operador' } | { d: 'dia'; dia: Dia | null } | { d: 'excluir'; dia: Dia };

const partes = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', month: 'short', timeZone: 'UTC' });
function lerDia(iso: string) {
  const p = partes.formatToParts(new Date(`${iso}T00:00:00Z`));
  const de = (t: string) => p.find((x) => x.type === t)?.value.replace('.', '') ?? '';
  return { semana: de('weekday'), mes: de('month'), numero: Number(iso.slice(8, 10)) };
}

export default function EventoTela() {
  const { evento } = useGestao();
  const recarregar = useRecarregar();
  const nav = useNavigate();
  const [ab, setAb] = useState<Aberto | null>(null);
  const fechar = () => setAb(null);
  const dias = useQuery({ queryKey: ['ev', evento.id, 'dias'], queryFn: ({ signal }) => api.getDias(evento.id, signal) });
  const barracas = useBarracas();
  const usuarios = useQuery({ queryKey: ['usuarios'], queryFn: ({ signal }) => api.getUsuarios(signal) });
  const s = dias.data && situacaoDoEvento(dias.data);
  const hoje = agora().data;

  const semProduto = barracas.data?.filter((b) => !b.products.length).length ?? 0;
  const falta = [
    dias.data?.length === 0 && 'programar os dias',
    barracas.data?.length === 0 && 'montar as barracas',
    semProduto > 0 && `incluir produtos em ${plural(semProduto, 'barraca', 'barracas')}`,
  ].filter(Boolean);

  return (
    <>
      <Trilha itens={[{ nome: 'Eventos', ir: `/gestao/${evento.id}/eventos` }]} atual={evento.nome} />
      <div className="titulo">
        <h1>
          {evento.nome} {s && <span className={s.agora ? 'selo' : 'selo selo-neutro'}>{s.texto}</span>}
        </h1>
        <button type="button" className="btn" onClick={() => setAb({ d: 'evento' })}>
          Alterar evento
        </button>
      </div>
      <p className="regras">
        <span>Código <b>{evento.codigo}</b></span>
        <span>Carga até <b>{fmtBRL(evento.maxCarga)}</b></span>
        <span>Devolução até <b>{fmtBRL(evento.maxDevolucao)}</b></span>
        <span>Estorno em até <b>{evento.tempoEstorno} min</b></span>
      </p>
      {falta.length > 0 && <p className="alerta">Falta {falta.join(' e ')}.</p>}

      <div className="parte">
        <h2>Dias programados</h2>
        <Dados q={dias} linhas={3}>
          {(lista) => (
            <ul className="placas placas-dia">
              {lista.map((d) => {
                const { semana, mes, numero } = lerDia(d.diaInicial);
                return (
                  <li key={d.id} className="placa placa-dia">
                    <p className="dia-data">
                      <b>{numero}</b>
                      <span>
                        {mes}
                        <small>{d.diaInicial === hoje ? 'hoje' : semana}</small>
                      </span>
                    </p>
                    <p>
                      {d.horaInicial} às {d.horaFinal}
                      {d.diaFinal !== d.diaInicial && ` de ${fmtDiaMes(d.diaFinal)}`}
                    </p>
                    <span className="acoes">
                      <button type="button" className="btn-texto" aria-label={`Alterar dia ${fmtDiaMes(d.diaInicial)}`} onClick={() => setAb({ d: 'dia', dia: d })}>
                        Alterar
                      </button>
                      <button type="button" className="btn-texto perigo" aria-label={`Excluir dia ${fmtDiaMes(d.diaInicial)}`} onClick={() => setAb({ d: 'excluir', dia: d })}>
                        Excluir
                      </button>
                    </span>
                  </li>
                );
              })}
              <Novo onClick={() => setAb({ d: 'dia', dia: null })}>Adicionar dia</Novo>
            </ul>
          )}
        </Dados>
      </div>

      <div className="parte">
        <h2>Barracas</h2>
        <Dados q={barracas}>
          {(lista) => (
            <ul className="placas placas-barraca">
              {lista.map((b) => (
                <li key={b.id}>
                  <Link to={`barracas/${encodeURIComponent(b.id)}`} className="placa placa-barraca">
                    <h3>{b.nome}</h3>
                    <p>{b.responsavel}</p>
                    <p className="placa-pe">
                      {b.products.length ? <span>{plural(b.products.length, 'produto', 'produtos')}</span> : <span className="perigo">Sem produtos</span>}
                      {b.users.length ? <span>{plural(b.users.length, 'vendedor', 'vendedores')}</span> : <span className="perigo">Sem vendedor</span>}
                    </p>
                  </Link>
                </li>
              ))}
              <Novo onClick={() => setAb({ d: 'barraca' })}>Montar barraca</Novo>
            </ul>
          )}
        </Dados>
      </div>

      <div className="parte">
        <h2>Operadores de caixa</h2>
        <p className="nota">Valem para todos os eventos.</p>
        <Dados q={usuarios} linhas={2}>
          {(us) => (
            <ul className="placas placas-pessoa">
              {us
                .filter((u) => u.codCaixa && u.ativo)
                .map((u) => (
                  <li key={u.id} className="placa placa-pessoa">
                    <b>{u.nome}</b>
                    <small>
                      {u.codCaixa}, {u.tipo.toLowerCase()}
                    </small>
                  </li>
                ))}
              <Novo onClick={() => setAb({ d: 'operador' })}>Cadastrar operador</Novo>
            </ul>
          )}
        </Dados>
      </div>

      {ab?.d === 'evento' && <DialogoEvento evento={evento} fechar={fechar} />}
      {ab?.d === 'dia' && <FormDia d={ab.dia} fechar={fechar} />}
      {ab?.d === 'operador' && <NovoOperador fechar={fechar} />}
      {ab?.d === 'barraca' && (
        <MontarBarraca lista={barracas.data ?? []} fechar={fechar} feito={(id) => void nav(`barracas/${encodeURIComponent(id)}`)} />
      )}
      {ab?.d === 'excluir' && (
        <Dialogo
          titulo="Excluir dia"
          acao="Excluir dia"
          perigo
          fechar={fechar}
          enviar={async () => {
            await api.excluirDia(evento.id, ab.dia.id);
            recarregar();
            avisar('Dia excluído.');
          }}
        >
          <p>
            Remover <b>{fmtData(ab.dia.diaInicial)}</b> do evento?
          </p>
        </Dialogo>
      )}
    </>
  );
}
