import { login } from '../api/gestao';
import { cpfValido, mascaraCpf, soDigitos } from '../lib/format';
import { setSessao } from '../lib/session';
import { Senha, Texto } from '../ui/campos';
import { CampoInvalido, useEnvio } from '../ui/form';

export function Entrar() {
  const { onSubmit, enviando, erro, campos } = useEnvio(async (v) => {
    if (!cpfValido(v.t('cpf'))) throw new CampoInvalido({ cpf: 'CPF inválido. Confira os 11 números.' });
    const r = await login(soDigitos(v.t('cpf')), v.bruto('senha'));
    setSessao('operador', { token: r.token, nome: r.usuario.nome });
  });
  return (
    <main className="entrar">
      <div className="toldo" aria-hidden="true" />
      <form onSubmit={onSubmit}>
        <h1>GateVendas</h1>
        <p>Gestão do evento. Entre com o CPF do seu cadastro.</p>
        <Texto label="CPF" name="cpf" inputMode="numeric" autoComplete="username" required autoFocus mascara={mascaraCpf} erro={campos.cpf} />
        <Senha label="Senha" name="senha" autoComplete="current-password" required erro={campos.senha} />
        {erro && !campos.cpf && (
          <p className="erro-caixa" role="alert">
            {erro}
          </p>
        )}
        <button className="btn btn-forte" disabled={enviando}>
          {enviando ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
    </main>
  );
}
