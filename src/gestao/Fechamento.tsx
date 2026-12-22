import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import * as api from '../api/gestao';
import type { Caixa, Sangria } from '../api/schemas';
import { agora, fmtBRL, fmtData, fmtHora, fmtSinal, lerDinheiro } from '../lib/format';
import { Dinheiro, Escolha, Texto } from '../ui/campos';
import { Barra } from '../ui/barra';
import { Dados } from '../ui/estado';
import { CampoInvalido, Dialogo, useIdempotencia } from '../ui/form';
import { Tabela } from '../ui/tabela';
import { avisar } from '../ui/toast';
import { useCaixas } from './consultas';
import { useGestao, useRecarregar } from './contexto';
import { EscolhaCaixa } from './movimento';

const centavos = (v: number) => Math.round(v * 100);
export const diferenca = (c: Caixa) => (c.fechamento ? (centavos(c.fechamento.informedAmount) - centavos(c.saldo)) / 100 : null);

function Diferenca({ c }: { c: Caixa }) {
  const d = diferenca(c);
  if (d === null) return <span className="fraco">Não contado</span>;
  if (d === 0) return <span className="entra">Bateu</span>;
  return <b className={d < 0 ? 'perigo' : undefined}>{`${d < 0 ? 'Falta' : 'Sobra'} ${fmtBRL(Math.abs(d))}`}</b>;
}

/** Fechamento vale para o evento inteiro, então aqui a data não filtra. */
export default function Fechamento() {
  const { evento } = useGestao();
  const recarregar = useRecarregar();
  const [params, setParams] = useSearchParams();
  const caixas = useCaixas('');
  const sangrias = useQuery({
    queryKey: ['ev', evento.id, 'sangrias'],
    queryFn: ({ signal }) => api.getSangrias(evento.id, '', signal),
  });
  const [conferir, setConferir] = useState<Caixa | null>(null);
  const [sangria, setSangria] = useState<Sangria | null>(null);
  const [excluir, setExcluir] = useState<Sangria | null>(null);
  const nova = params.get('nova') === 'sangria';
  const setNova = (v: boolean) =>
    setParams(
      (p) => {
        if (v) p.set('nova', 'sangria');
        else p.delete('nova');
        return p;
      },
      { replace: true },
    );

  return (
    <>
      <h1>Fechar caixas</h1>
      <Dados q={caixas}>
        {({ totais: t, caixas: lista }) => {
          const fechados = lista.filter((c) => c.fechamento?.status === 'FECHADO').length;
          return (
            <>
              <section className="andamento">
                <h2>
                  {fechados} de {lista.length} fechados
                </h2>
                <Barra valor={fechados} max={lista.length} />
                <p className="nota">Valores do evento inteiro. Diferença zero quer dizer que o caixa bateu.</p>
              </section>
              <Tabela
                nome="Conferência dos caixas"
                linhas={lista}
                chave={(c) => c.userId}
                vazio="Nenhum caixa com movimento."
                colunas={[
                  { titulo: 'Caixa', chefe: true, total: 'Total', celula: (c) => <><b>{c.codCaixa}</b> {c.nome}</> },
                  { titulo: 'PIX', num: true, larga: true, total: fmtBRL(t.pix), celula: (c) => fmtBRL(c.pix) },
                  { titulo: 'Débito', num: true, larga: true, total: fmtBRL(t.debito), celula: (c) => fmtBRL(c.debito) },
                  { titulo: 'Crédito', num: true, larga: true, total: fmtBRL(t.credito), celula: (c) => fmtBRL(c.credito) },
                  { titulo: 'Dinheiro', num: true, larga: true, total: fmtBRL(t.dinheiro), celula: (c) => fmtBRL(c.dinheiro) },
                  { titulo: 'Sangrias', num: true, total: fmtBRL(t.sangrias), celula: (c) => fmtBRL(c.sangrias) },
                  { titulo: 'Sistema', num: true, total: <b>{fmtBRL(t.saldo)}</b>, celula: (c) => <b>{fmtBRL(c.saldo)}</b> },
                  { titulo: 'Contado', num: true, total: '', celula: (c) => (c.fechamento ? fmtBRL(c.fechamento.informedAmount) : '') },
                  { titulo: 'Diferença', num: true, total: '', celula: (c) => <Diferenca c={c} /> },
                  {
                    titulo: 'Situação',
                    total: '',
                    celula: (c) => (
                      <button type="button" className={c.fechamento?.status === 'FECHADO' ? 'btn' : 'btn btn-forte'} onClick={() => setConferir(c)}>
                        {c.fechamento?.status === 'FECHADO' ? 'Fechado, rever' : 'Conferir'}
                      </button>
                    ),
                  },
                ]}
              />
            </>
          );
        }}
      </Dados>
      <section>
        <div className="titulo">
          <h2>Sangrias</h2>
          <button type="button" className="btn" onClick={() => setNova(true)}>
            Lançar sangria
          </button>
        </div>
        <Dados q={sangrias}>
          {(lista) => (
            <Tabela
              nome="Sangrias"
              linhas={lista}
              chave={(s) => s.id}
              vazio="Nenhuma sangria lançada."
              colunas={[
                { titulo: 'Quando', celula: (s) => `${fmtData(s.date)} ${fmtHora(s.time)}` },
                { titulo: 'Caixa', chefe: true, celula: (s) => <b>{s.codCaixa}</b> },
                { titulo: 'Motivo', celula: (s) => s.reason },
                { titulo: 'Valor', num: true, celula: (s) => <b>{fmtBRL(s.amount)}</b> },
                {
                  titulo: 'Ações',
                  celula: (s) => (
                    <span className="acoes">
                      <button type="button" className="btn-texto" onClick={() => setSangria(s)}>
                        Alterar
                      </button>
                      <button type="button" className="btn-texto perigo" onClick={() => setExcluir(s)}>
                        Excluir
                      </button>
                    </span>
                  ),
                },
              ]}
            />
          )}
        </Dados>
      </section>
      {conferir && <Conferir c={conferir} fechar={() => setConferir(null)} />}
      {nova && <FormSangria s={null} fechar={() => setNova(false)} />}
      {sangria && <FormSangria s={sangria} fechar={() => setSangria(null)} />}
      {excluir && (
        <Dialogo
          titulo="Excluir sangria"
          acao="Excluir sangria"
          perigo
          fechar={() => setExcluir(null)}
          enviar={async () => {
            await api.excluirSangria(evento.id, excluir.id);
            recarregar();
            avisar('Sangria excluída.');
          }}
        >
          <p>
            <b>{fmtBRL(excluir.amount)}</b> do caixa <b>{excluir.codCaixa}</b> voltam para o saldo do sistema.
          </p>
        </Dialogo>
      )}
    </>
  );
}

function Conferir({ c, fechar }: { c: Caixa; fechar: () => void }) {
  const { evento } = useGestao();
  const recarregar = useRecarregar();
  const idem = useIdempotencia();
  const [contado, setContado] = useState<number | null>(c.fechamento?.informedAmount ?? null);
  const dif = contado === null ? null : (centavos(contado) - centavos(c.saldo)) / 100;
  return (
    <Dialogo
      titulo={`Conferir ${c.codCaixa}`}
      acao="Salvar conferência"
      fechar={fechar}
      enviar={async (v) => {
        // Zero é contagem válida, vazio não. "required" cobre o vazio.
        const body = {
          informedAmount: lerDinheiro(v.t('informedAmount')),
          status: v.t('status') === 'ABERTO' ? ('ABERTO' as const) : ('FECHADO' as const),
          note: v.t('note'),
        };
        if (dif !== 0 && body.status === 'FECHADO' && !body.note) {
          throw new CampoInvalido({ note: 'Explique a diferença para fechar.' });
        }
        await api.salvarFechamento(evento.id, c.userId, body, idem.chave([c.userId, body]));
        recarregar();
        avisar(body.status === 'FECHADO' ? `Caixa ${c.codCaixa} fechado.` : `Conferência de ${c.codCaixa} salva.`);
      }}
    >
      {(erros) => (
        <>
          <p>
            {c.nome}. O sistema espera <b>{fmtBRL(c.saldo)}</b>.
          </p>
          <Dinheiro
            label="Valor contado (R$)"
            name="informedAmount"
            required
            valor={c.fechamento?.informedAmount}
            onChange={(e) => setContado(e.target.value ? lerDinheiro(e.target.value) : null)}
            erro={erros.informedAmount}
            dica={dif === null ? 'Dinheiro mais comprovantes.' : dif === 0 ? 'Bateu com o sistema.' : `Diferença de ${fmtSinal(dif)}.`}
          />
          <Escolha label="Situação" name="status" defaultValue={c.fechamento?.status ?? 'FECHADO'}>
            <option value="FECHADO">Fechado</option>
            <option value="ABERTO">Aberto, ainda operando</option>
          </Escolha>
          <Texto label="Observação" name="note" maxLength={300} defaultValue={c.fechamento?.note ?? ''} erro={erros.note} />
        </>
      )}
    </Dialogo>
  );
}

function FormSangria({ s, fechar }: { s: Sangria | null; fechar: () => void }) {
  const { evento } = useGestao();
  const recarregar = useRecarregar();
  const idem = useIdempotencia();
  const [hoje] = useState(agora);
  return (
    <Dialogo
      titulo={s ? 'Alterar sangria' : 'Lançar sangria'}
      acao={s ? 'Salvar sangria' : 'Lançar sangria'}
      fechar={fechar}
      enviar={async (v) => {
        const body = {
          caixaUserId: v.t('caixaUserId'),
          date: v.t('date'),
          time: v.t('time'),
          amount: lerDinheiro(v.t('amount')),
          reason: v.t('reason'),
        };
        if (body.amount <= 0) throw new CampoInvalido({ amount: 'Informe um valor maior que zero.' });
        await api.salvarSangria(evento.id, s?.id ?? null, body, idem.chave([s?.id, body]));
        recarregar();
        avisar(s ? 'Sangria alterada.' : `Sangria de ${fmtBRL(body.amount)} lançada.`);
      }}
    >
      {(erros) => (
        <>
          <EscolhaCaixa valor={s?.caixaUserId} erro={erros.caixaUserId} />
          <Dinheiro label="Valor (R$)" name="amount" required valor={s?.amount} erro={erros.amount} />
          <Texto label="Motivo ou destino" name="reason" required maxLength={200} defaultValue={s?.reason} erro={erros.reason} />
          <div className="linha">
            <Texto label="Data" name="date" type="date" required defaultValue={s?.date ?? hoje.data} erro={erros.date} />
            <Texto label="Hora" name="time" type="time" required defaultValue={s?.time ?? hoje.hora} erro={erros.time} />
          </div>
        </>
      )}
    </Dialogo>
  );
}
