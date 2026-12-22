import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as api from '../api/gestao';
import type { Organizador } from '../api/schemas';
import { mascaraCep, mascaraCnpj, mascaraFone } from '../lib/format';
import { Logo, Texto } from '../ui/campos';
import { Dados } from '../ui/estado';
import { useEnvio } from '../ui/form';
import { avisar } from '../ui/toast';

export default function OrganizadorTela() {
  const q = useQuery({
    queryKey: ['organizador'],
    queryFn: ({ signal }) => api.getOrganizador(signal),
  });
  return (
    <>
      <h1>Organizador</h1>
      <p className="nota">Estes dados saem no topo dos relatórios.</p>
      <Dados q={q}>{(o) => <Form o={o} />}</Dados>
    </>
  );
}

function Form({ o }: { o: Organizador }) {
  const qc = useQueryClient();
  const { onSubmit, enviando, erro, campos: c } = useEnvio(async (v) => {
    const r = await api.salvarOrganizador({
      cnpj: v.t('cnpj'),
      nome: v.t('nome'),
      contato: v.t('contato'),
      fone: v.t('fone'),
      email: v.t('email'),
      cep: v.t('cep'),
      end: v.t('end'),
      bairro: v.t('bairro'),
      cidade: v.t('cidade'),
      uf: v.t('uf').toUpperCase(),
      logo: v.t('logo'),
    });
    qc.setQueryData(['organizador'], r);
    avisar('Organizador salvo.');
  });
  return (
    <form className="ficha" onSubmit={onSubmit}>
      <div className="linha">
        <Texto label="Nome ou razão social" name="nome" required defaultValue={o.nome} erro={c.nome} />
        <Texto label="CNPJ" name="cnpj" required inputMode="numeric" mascara={mascaraCnpj} defaultValue={o.cnpj} erro={c.cnpj} />
      </div>
      <div className="linha">
        <Texto label="Contato" name="contato" required defaultValue={o.contato} erro={c.contato} />
        <Texto label="Telefone" name="fone" type="tel" required mascara={mascaraFone} defaultValue={o.fone} erro={c.fone} />
        <Texto label="E-mail" name="email" type="email" required defaultValue={o.email} erro={c.email} />
      </div>
      <div className="linha">
        <Texto label="CEP" name="cep" inputMode="numeric" mascara={mascaraCep} defaultValue={o.cep} erro={c.cep} />
        <Texto label="Endereço" name="end" defaultValue={o.end} erro={c.end} />
      </div>
      <div className="linha">
        <Texto label="Bairro" name="bairro" defaultValue={o.bairro} erro={c.bairro} />
        <Texto label="Cidade" name="cidade" defaultValue={o.cidade} erro={c.cidade} />
        <Texto label="UF" name="uf" maxLength={2} className="maiuscula" defaultValue={o.uf} erro={c.uf} />
      </div>
      <Logo valor={o.logo} />
      {erro && (
        <p className="erro-caixa" role="alert">
          {erro}
        </p>
      )}
      <div className="botoes">
        <button className="btn btn-forte" disabled={enviando}>
          {enviando ? 'Salvando…' : 'Salvar organizador'}
        </button>
      </div>
    </form>
  );
}
