import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import * as api from '../api/visitante';
import { cpfValido, mascaraCpf, mascaraFone, soDigitos } from '../lib/format';
import { setSessao } from '../lib/session';
import { Senha, Texto } from '../ui/campos';
import { CampoInvalido, useEnvio } from '../ui/form';
import { avisar } from '../ui/toast';

const exigirCpf = (t: string) => {
  if (!cpfValido(t)) throw new CampoInvalido({ cpf: 'CPF inválido. Confira os 11 números.' });
  return soDigitos(t);
};
const Erro = ({ children }: { children: string }) =>
  children ? (
    <p className="erro-caixa" role="alert">
      {children}
    </p>
  ) : null;

export function Entrar() {
  const f = useEnvio(async (v) => {
    const r = await api.login(exigirCpf(v.t('cpf')), v.bruto('senha'));
    setSessao('visitante', { token: r.token, nome: r.usuario.nome });
  });
  return (
    <main className="entrar">
      <div className="toldo" aria-hidden="true" />
      <form onSubmit={f.onSubmit}>
        <h1>Seu cartão do evento</h1>
        <p>Recarregue por PIX e pague nas barracas pelo celular.</p>
        <Texto label="CPF" name="cpf" inputMode="numeric" autoComplete="username" required mascara={mascaraCpf} erro={f.campos.cpf} />
        <Senha label="Senha" name="senha" autoComplete="current-password" required erro={f.campos.senha} />
        <Erro>{f.campos.cpf ? '' : f.erro}</Erro>
        <button className="btn btn-forte btn-grande" disabled={f.enviando}>
          {f.enviando ? 'Entrando…' : 'Entrar'}
        </button>
        <div className="entrar-links">
          <Link to="/cartao/criar-conta">Criar conta</Link>
          <Link to="/cartao/recuperar-senha">Esqueci a senha</Link>
        </div>
      </form>
    </main>
  );
}

export function CriarConta() {
  const nav = useNavigate();
  const f = useEnvio(async (v) => {
    const r = await api.cadastrar({
      nome: v.t('nome'),
      cpf: exigirCpf(v.t('cpf')),
      fone: soDigitos(v.t('fone')),
      email: v.t('email'),
      senha: v.bruto('senha'),
    });
    await nav('/cartao', { replace: true });
    setSessao('visitante', { token: r.token, nome: r.usuario.nome });
  });
  const c = f.campos;
  return (
    <main className="entrar">
      <div className="toldo" aria-hidden="true" />
      <form onSubmit={f.onSubmit}>
        <h1>Criar conta</h1>
        <Texto label="Nome completo" name="nome" autoComplete="name" required maxLength={120} erro={c.nome} />
        <Texto label="CPF" name="cpf" inputMode="numeric" required mascara={mascaraCpf} erro={c.cpf} />
        <Texto label="Celular" name="fone" type="tel" autoComplete="tel-national" required minLength={14} mascara={mascaraFone} erro={c.fone} />
        <Texto label="E-mail" name="email" type="email" autoComplete="email" required erro={c.email} />
        <Senha label="Senha" name="senha" autoComplete="new-password" required minLength={6} dica="Pelo menos 6 caracteres." erro={c.senha} />
        <Erro>{f.erro}</Erro>
        <button className="btn btn-forte btn-grande" disabled={f.enviando}>
          {f.enviando ? 'Criando…' : 'Criar conta'}
        </button>
        <div className="entrar-links">
          <Link to="/cartao">Já tenho conta</Link>
        </div>
      </form>
    </main>
  );
}

export function RecuperarSenha() {
  const nav = useNavigate();
  const [ident, setIdent] = useState('');
  const pedir = useEnvio(async (v) => {
    const t = v.t('identificador');
    const id = t.includes('@') ? t : soDigitos(t);
    if (!t.includes('@') && !cpfValido(t)) throw new CampoInvalido({ identificador: 'Informe um CPF ou e-mail válido.' });
    await api.pedirCodigo(id);
    setIdent(id);
  });
  const trocar = useEnvio(async (v) => {
    await api.redefinirSenha({ identificador: ident, codigo: v.t('codigo'), senha: v.bruto('senha') });
    avisar('Senha trocada. Entre com a nova.');
    await nav('/cartao', { replace: true });
  });
  return (
    <main className="entrar">
      <div className="toldo" aria-hidden="true" />
      {!ident ? (
        <form key="pedir" onSubmit={pedir.onSubmit}>
          <h1>Recuperar senha</h1>
          <p>Enviamos um código para o contato do seu cadastro.</p>
          <Texto label="CPF ou e-mail" name="identificador" required erro={pedir.campos.identificador} />
          <Erro>{pedir.campos.identificador ? '' : pedir.erro}</Erro>
          <button className="btn btn-forte btn-grande" disabled={pedir.enviando}>
            {pedir.enviando ? 'Enviando…' : 'Enviar código'}
          </button>
          <div className="entrar-links">
            <Link to="/cartao">Voltar</Link>
          </div>
        </form>
      ) : (
        <form key="trocar" onSubmit={trocar.onSubmit}>
          <h1>Criar senha nova</h1>
          <p>Se o cadastro existir, o código chega em instantes.</p>
          <Texto label="Código recebido" name="codigo" inputMode="numeric" autoComplete="one-time-code" required autoFocus erro={trocar.campos.codigo} />
          <Senha label="Senha nova" name="senha" autoComplete="new-password" required minLength={6} dica="Pelo menos 6 caracteres." erro={trocar.campos.senha} />
          <Erro>{trocar.erro}</Erro>
          <button className="btn btn-forte btn-grande" disabled={trocar.enviando}>
            {trocar.enviando ? 'Trocando…' : 'Trocar senha'}
          </button>
          <div className="entrar-links">
            <button type="button" className="btn-texto" onClick={() => setIdent('')}>
              Não recebi o código
            </button>
          </div>
        </form>
      )}
    </main>
  );
}
