import { useQueryClient } from '@tanstack/react-query';
import { salvarEvento } from '../api/gestao';
import type { Evento } from '../api/schemas';
import { lerDinheiro } from '../lib/format';
import { Dinheiro, Logo, Texto } from '../ui/campos';
import { Dialogo, useEnvio, type Leitor } from '../ui/form';
import { avisar } from '../ui/toast';

interface Props {
  evento: Evento | null;
  salvo?: (e: Evento) => void;
}

function useSalvarEvento({ evento, salvo }: Props) {
  const qc = useQueryClient();
  return async (v: Leitor) => {
    const r = await salvarEvento(evento?.id ?? null, {
      codigo: v.t('codigo').toUpperCase(),
      nome: v.t('nome'),
      maxCarga: lerDinheiro(v.t('maxCarga')),
      maxDevolucao: lerDinheiro(v.t('maxDevolucao')),
      tempoEstorno: Number(v.t('tempoEstorno')),
      logo: v.t('logo'),
    });
    await qc.invalidateQueries({ queryKey: ['eventos'] });
    avisar('Evento salvo.');
    salvo?.(r);
  };
}

function Campos({ evento, erros }: { evento: Evento | null; erros: Record<string, string> }) {
  return (
    <>
      <Texto label="Nome" name="nome" required maxLength={120} defaultValue={evento?.nome} erro={erros.nome} />
      <div className="linha">
        <Texto label="Código" name="codigo" required maxLength={20} className="maiuscula" defaultValue={evento?.codigo} erro={erros.codigo} />
        <Texto label="Prazo de estorno (min)" name="tempoEstorno" type="number" min={0} max={1440} required defaultValue={evento?.tempoEstorno} erro={erros.tempoEstorno} />
      </div>
      <div className="linha">
        <Dinheiro label="Carga máxima (R$)" name="maxCarga" required valor={evento?.maxCarga} erro={erros.maxCarga} />
        <Dinheiro label="Devolução máxima (R$)" name="maxDevolucao" required valor={evento?.maxDevolucao} erro={erros.maxDevolucao} />
      </div>
      <Logo valor={evento?.logo ?? ''} />
    </>
  );
}

export function DialogoEvento({ fechar, ...p }: Props & { fechar: () => void }) {
  const salvar = useSalvarEvento(p);
  return (
    <Dialogo titulo={p.evento ? 'Alterar evento' : 'Novo evento'} acao={p.evento ? 'Salvar evento' : 'Criar evento'} fechar={fechar} enviar={salvar}>
      {(erros) => <Campos evento={p.evento} erros={erros} />}
    </Dialogo>
  );
}

/** Página inteira: só no primeiro evento, quando ainda não há painel. */
export function EventoForm(p: Props) {
  const { onSubmit, enviando, erro, campos } = useEnvio(useSalvarEvento(p));
  return (
    <form className="ficha" onSubmit={onSubmit}>
      <Campos evento={p.evento} erros={campos} />
      {erro && (
        <p className="erro-caixa" role="alert">
          {erro}
        </p>
      )}
      <div className="botoes">
        <button className="btn btn-forte" disabled={enviando}>
          {enviando ? 'Salvando…' : 'Salvar evento'}
        </button>
      </div>
    </form>
  );
}
