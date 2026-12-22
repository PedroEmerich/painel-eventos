import { useQueryClient } from '@tanstack/react-query';
import { salvarEvento } from '../api/gestao';
import type { Evento } from '../api/schemas';
import { lerDinheiro } from '../lib/format';
import { Dinheiro, Logo, Texto } from '../ui/campos';
import { useEnvio } from '../ui/form';
import { avisar } from '../ui/toast';

export function EventoForm({ evento, salvo }: { evento: Evento | null; salvo?: (e: Evento) => void }) {
  const qc = useQueryClient();
  const { onSubmit, enviando, erro, campos } = useEnvio(async (v) => {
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
  });
  return (
    <form className="ficha" onSubmit={onSubmit}>
      <div className="linha">
        <Texto label="Código" name="codigo" required maxLength={20} className="maiuscula" defaultValue={evento?.codigo} erro={campos.codigo} />
        <Texto label="Nome" name="nome" required maxLength={120} defaultValue={evento?.nome} erro={campos.nome} />
      </div>
      <div className="linha">
        <Dinheiro label="Carga máxima (R$)" name="maxCarga" required valor={evento?.maxCarga} erro={campos.maxCarga} />
        <Dinheiro label="Devolução máxima (R$)" name="maxDevolucao" required valor={evento?.maxDevolucao} erro={campos.maxDevolucao} />
        <Texto label="Prazo de estorno (min)" name="tempoEstorno" type="number" min={0} max={1440} required defaultValue={evento?.tempoEstorno} erro={campos.tempoEstorno} />
      </div>
      <Logo valor={evento?.logo ?? ''} />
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
