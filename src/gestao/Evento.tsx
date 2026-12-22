import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import * as api from '../api/gestao';
import type { Dia } from '../api/schemas';
import { fmtData } from '../lib/format';
import { Texto } from '../ui/campos';
import { Dados } from '../ui/estado';
import { CampoInvalido, Dialogo } from '../ui/form';
import { Tabela } from '../ui/tabela';
import { avisar } from '../ui/toast';
import { useGestao, useRecarregar } from './contexto';
import { EventoForm } from './EventoForm';

export default function EventoTela() {
  const { evento } = useGestao();
  const recarregar = useRecarregar();
  const nav = useNavigate();
  const [novo, setNovo] = useState(false);
  const [dia, setDia] = useState<Dia | 'novo' | null>(null);
  const [excluir, setExcluir] = useState<Dia | null>(null);
  const dias = useQuery({ queryKey: ['ev', evento.id, 'dias'], queryFn: ({ signal }) => api.getDias(evento.id, signal) });

  if (novo)
    return (
      <>
        <div className="titulo">
          <h1>Novo evento</h1>
          <button type="button" className="btn" onClick={() => setNovo(false)}>
            Voltar
          </button>
        </div>
        <EventoForm
          evento={null}
          salvo={(e) => {
            setNovo(false);
            void nav(`/gestao/${e.id}/evento`);
          }}
        />
      </>
    );

  return (
    <>
      <div className="titulo">
        <h1>Evento e datas</h1>
        <button type="button" className="btn" onClick={() => setNovo(true)}>
          Novo evento
        </button>
      </div>
      <EventoForm evento={evento} />
      <section>
        <div className="titulo">
          <h2>Dias e horários</h2>
          <button type="button" className="btn" onClick={() => setDia('novo')}>
            Adicionar dia
          </button>
        </div>
        <Dados q={dias} linhas={3}>
          {(lista) => (
            <Tabela
              nome="Dias do evento"
              linhas={lista}
              chave={(d) => d.id}
              vazio="Nenhum dia cadastrado. Sem dias, o filtro de data fica vazio."
              colunas={[
                { titulo: 'Abre', chefe: true, celula: (d) => `${fmtData(d.diaInicial)} às ${d.horaInicial}` },
                { titulo: 'Fecha', celula: (d) => `${fmtData(d.diaFinal)} às ${d.horaFinal}` },
                {
                  titulo: 'Ações',
                  celula: (d) => (
                    <span className="acoes">
                      <button type="button" className="btn-texto" onClick={() => setDia(d)}>
                        Alterar
                      </button>
                      <button type="button" className="btn-texto perigo" onClick={() => setExcluir(d)}>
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
      {dia && <FormDia d={dia === 'novo' ? null : dia} fechar={() => setDia(null)} />}
      {excluir && (
        <Dialogo
          titulo="Excluir dia"
          acao="Excluir dia"
          perigo
          fechar={() => setExcluir(null)}
          enviar={async () => {
            await api.excluirDia(evento.id, excluir.id);
            recarregar();
            avisar('Dia excluído.');
          }}
        >
          <p>
            Remover <b>{fmtData(excluir.diaInicial)}</b> do evento?
          </p>
        </Dialogo>
      )}
    </>
  );
}

function FormDia({ d, fechar }: { d: Dia | null; fechar: () => void }) {
  const { evento } = useGestao();
  const recarregar = useRecarregar();
  return (
    <Dialogo
      titulo={d ? 'Alterar dia' : 'Adicionar dia'}
      acao="Salvar dia"
      fechar={fechar}
      enviar={async (v) => {
        const b = { diaInicial: v.t('diaInicial'), horaInicial: v.t('horaInicial'), diaFinal: v.t('diaFinal'), horaFinal: v.t('horaFinal') };
        if (b.diaFinal + b.horaFinal <= b.diaInicial + b.horaInicial) {
          throw new CampoInvalido({ diaFinal: 'O fim precisa ser depois do início. Passou da meia-noite? Use o dia seguinte.' });
        }
        await api.salvarDia(evento.id, d?.id ?? null, b);
        recarregar();
        avisar('Dia salvo.');
      }}
    >
      {(erros) => (
        <>
          <div className="linha">
            <Texto label="Abre no dia" name="diaInicial" type="date" required defaultValue={d?.diaInicial} erro={erros.diaInicial} />
            <Texto label="Às" name="horaInicial" type="time" required defaultValue={d?.horaInicial} erro={erros.horaInicial} />
          </div>
          <div className="linha">
            <Texto label="Fecha no dia" name="diaFinal" type="date" required defaultValue={d?.diaFinal} erro={erros.diaFinal} />
            <Texto label="Às" name="horaFinal" type="time" required defaultValue={d?.horaFinal} erro={erros.horaFinal} />
          </div>
        </>
      )}
    </Dialogo>
  );
}
