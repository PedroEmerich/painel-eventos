/** Peças e diálogos do cadastro: evento, barraca, produto e vendedor. */
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import * as api from '../api/gestao';
import { GRUPOS, sn, type Barraca, type BarracaProduto, type Dia } from '../api/schemas';
import { cpfValido, lerDinheiro, mascaraCpf, mascaraDocumento, mascaraFone } from '../lib/format';
import { Dinheiro, Escolha, Marcar, Senha, Texto } from '../ui/campos';
import { Dados } from '../ui/estado';
import { CampoInvalido, Dialogo, type Leitor } from '../ui/form';
import { Icone } from '../ui/icone';
import { avisar } from '../ui/toast';
import { useGestao, useRecarregar } from './contexto';

type Erros = Record<string, string>;

export const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

export function Trilha({ itens, atual }: { itens: { nome: string; ir: string }[]; atual: string }) {
  return (
    <nav className="trilha" aria-label="Caminho">
      {itens.map((i) => (
        <Link key={i.ir} to={i.ir}>
          {i.nome}
        </Link>
      ))}
      <span aria-current="page">{atual}</span>
    </nav>
  );
}

/** Último cartão da grade: adiciona mais um. */
export function Novo({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <li>
      <button type="button" className="placa placa-nova" onClick={onClick}>
        <Icone nome="recarga" /> {children}
      </button>
    </li>
  );
}

/**
 * Cadastro novo tem dois passos no servidor: criar e incluir. Se o segundo
 * falhar, tentar de novo com os mesmos dados não cria outro igual.
 */
function useCriarUmaVez() {
  const feito = useRef({ corpo: '', id: '' });
  return async (corpo: Record<string, unknown>, criar: (c: Record<string, unknown>) => Promise<{ id: string }>) => {
    const c = JSON.stringify(corpo);
    if (feito.current.corpo !== c) feito.current = { corpo: c, id: (await criar(corpo)).id };
    return feito.current.id;
  };
}

function Origem({ novo, trocar, pronto, criar }: { novo: boolean; trocar: (n: boolean) => void; pronto: string; criar: string }) {
  return (
    <div className="abas" role="group" aria-label="De onde vem">
      <button type="button" aria-pressed={!novo} onClick={() => trocar(false)}>
        {pronto}
      </button>
      <button type="button" aria-pressed={novo} onClick={() => trocar(true)}>
        {criar}
      </button>
    </div>
  );
}

export function FormDia({ d, fechar }: { d: Dia | null; fechar: () => void }) {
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
        void recarregar();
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

export function MontarBarraca({ lista, fechar, feito }: { lista: Barraca[]; fechar: () => void; feito: (id: string) => void }) {
  const { evento } = useGestao();
  const qc = useQueryClient();
  const umaVez = useCriarUmaVez();
  const [novo, setNovo] = useState(false);
  const q = useQuery({ queryKey: ['vendedores'], queryFn: ({ signal }) => api.getVendedores(signal) });
  const usados = new Set(lista.map((b) => b.vendorId));
  return (
    <Dialogo
      titulo="Montar barraca"
      acao="Montar barraca"
      fechar={fechar}
      enviar={async (v) => {
        let vendorId = v.t('vendorId');
        if (novo) {
          vendorId = await umaVez(
            {
              nome: v.t('nome'), documento: v.t('documento'), responsavel: v.t('responsavel'), fone: v.t('fone'),
              email: v.t('email'), senha: v.bruto('senha'), ativo: sn(true),
            },
            api.criarVendedor,
          );
          void qc.invalidateQueries({ queryKey: ['vendedores'] });
        }
        if (!vendorId) throw new CampoInvalido({ vendorId: 'Escolha a barraca ou cadastre uma nova.' });
        const b = await api.criarBarraca(evento.id, vendorId);
        await qc.invalidateQueries({ queryKey: ['ev', evento.id, 'barracas'] });
        avisar('Barraca montada. Agora inclua os produtos.');
        feito(b.id);
      }}
    >
      {(c) => (
        <>
          <Origem novo={novo} trocar={setNovo} pronto="Já cadastrada" criar="Barraca nova" />
          {novo ? (
            <>
              <Texto label="Nome da barraca" name="nome" required maxLength={120} erro={c.nome} />
              <div className="linha">
                <Texto label="Responsável" name="responsavel" required maxLength={120} erro={c.responsavel} />
                <Texto label="CPF ou CNPJ" name="documento" required inputMode="numeric" mascara={mascaraDocumento} erro={c.documento} />
              </div>
              <div className="linha">
                <Texto label="Telefone" name="fone" type="tel" required mascara={mascaraFone} erro={c.fone} />
                <Texto label="E-mail (opcional)" name="email" type="email" erro={c.email} />
              </div>
              <Senha label="Senha de acesso" name="senha" autoComplete="new-password" required erro={c.senha} />
            </>
          ) : (
            <Dados q={q} linhas={1}>
              {(vs) => {
                const livres = vs.filter((v) => v.ativo && !usados.has(v.id));
                return livres.length ? (
                  <Escolha label="Barraca" name="vendorId" required defaultValue="" erro={c.vendorId}>
                    <option value="" disabled>Escolha a barraca</option>
                    {livres.map((v) => <option key={v.id} value={v.id}>{v.nome}</option>)}
                  </Escolha>
                ) : (
                  <p>Todas as cadastradas já estão neste evento. Use "Barraca nova".</p>
                );
              }}
            </Dados>
          )}
        </>
      )}
    </Dialogo>
  );
}

export function ProdutoBarraca({ b, p, fechar, feito }: { b: Barraca; p: BarracaProduto | null; fechar: () => void; feito: () => void }) {
  const { evento } = useGestao();
  const qc = useQueryClient();
  const umaVez = useCriarUmaVez();
  const [novo, setNovo] = useState(false);
  const q = useQuery({ queryKey: ['produtos'], queryFn: ({ signal }) => api.getProdutos(signal), enabled: !p });
  const usados = new Set(b.products.map((x) => x.productId));
  return (
    <Dialogo
      titulo={p ? `Alterar ${p.descr}` : 'Incluir produto'}
      acao="Salvar produto"
      fechar={fechar}
      enviar={async (v) => {
        const preco = lerDinheiro(v.t('preco'));
        if (preco <= 0) throw new CampoInvalido({ preco: 'Informe um preço maior que zero.' });
        let productId = p?.productId ?? v.t('productId');
        if (!p && novo) {
          productId = await umaVez(
            {
              cod: v.t('cod').toUpperCase(), descr: v.t('descr'), grupo: v.t('grupo'), kit: v.t('kit'),
              convite: sn(v.b('convite')), ativo: sn(true),
            },
            api.criarProduto,
          );
          void qc.invalidateQueries({ queryKey: ['produtos'] });
        }
        if (!productId) throw new CampoInvalido({ productId: 'Escolha um produto.' });
        await api.salvarProdutoBarraca(evento.id, b.id, productId, { preco, repasse: Number(v.t('repasse')), ativo: v.b('ativo') });
        feito();
      }}
    >
      {(c) => (
        <>
          {!p && <Origem novo={novo} trocar={setNovo} pronto="Já cadastrado" criar="Produto novo" />}
          {!p && !novo && (
            <Dados q={q} linhas={1}>
              {(ps) => (
                <Escolha label="Produto" name="productId" required defaultValue="" erro={c.productId}>
                  <option value="" disabled>Escolha o produto</option>
                  {ps.filter((x) => x.ativo && !usados.has(x.id)).map((x) => (
                    <option key={x.id} value={x.id}>{x.descr} ({x.cod})</option>
                  ))}
                </Escolha>
              )}
            </Dados>
          )}
          {!p && novo && (
            <>
              <Texto label="Nome do produto" name="descr" required maxLength={120} erro={c.descr} />
              <div className="linha">
                <Texto label="Código" name="cod" required maxLength={20} className="maiuscula" erro={c.cod} />
                <Escolha label="Grupo" name="grupo" erro={c.grupo}>
                  {GRUPOS.map((g) => <option key={g}>{g}</option>)}
                </Escolha>
                <Texto label="Kit (opcional)" name="kit" erro={c.kit} />
              </div>
              <Marcar label="É convite de acesso" name="convite" />
            </>
          )}
          <div className="linha">
            <Dinheiro label="Preço (R$)" name="preco" required valor={p?.preco} erro={c.preco} />
            <Texto label="Repasse à barraca (%)" name="repasse" type="number" min={0} max={100} step="0.01" required defaultValue={p?.repasse} erro={c.repasse} />
          </div>
          <Marcar label="À venda" name="ativo" defaultChecked={p?.ativo ?? true} />
        </>
      )}
    </Dialogo>
  );
}

function lerUsuario(v: Leitor, vendorId: string | null) {
  if (!cpfValido(v.t('cpf'))) throw new CampoInvalido({ cpf: 'CPF inválido. Confira os 11 números.' });
  return {
    cpf: v.t('cpf'), nome: v.t('nome'), senha: v.bruto('senha'), vendorId,
    codCaixa: v.t('codCaixa').toUpperCase(), tipo: v.t('tipo') || 'Caixa', tpven: v.t('tpven').toUpperCase() || 'T',
    admin: sn(v.b('adminGeral')), cortesia: sn(v.b('cortesia')), funcCortesia: sn(v.b('funcCortesia')), ativo: sn(true),
  };
}

function CamposPessoa({ c }: { c: Erros }) {
  return (
    <>
      <div className="linha">
        <Texto label="Nome completo" name="nome" required maxLength={120} erro={c.nome} />
        <Texto label="CPF" name="cpf" required inputMode="numeric" mascara={mascaraCpf} erro={c.cpf} />
      </div>
      <Senha label="Senha de acesso" name="senha" autoComplete="new-password" required erro={c.senha} />
    </>
  );
}

export function IncluirVendedor({ b, fechar, feito }: { b: Barraca; fechar: () => void; feito: () => void }) {
  const { evento } = useGestao();
  const qc = useQueryClient();
  const umaVez = useCriarUmaVez();
  const [novo, setNovo] = useState(false);
  const q = useQuery({ queryKey: ['usuarios'], queryFn: ({ signal }) => api.getUsuarios(signal) });
  const usados = new Set(b.users.map((u) => u.userId));
  return (
    <Dialogo
      titulo={`Incluir vendedor em ${b.nome}`}
      acao="Incluir vendedor"
      fechar={fechar}
      enviar={async (v) => {
        let userId = v.t('userId');
        if (novo) {
          userId = await umaVez(lerUsuario(v, b.vendorId), api.criarUsuario);
          void qc.invalidateQueries({ queryKey: ['usuarios'] });
        }
        if (!userId) throw new CampoInvalido({ userId: 'Escolha uma pessoa.' });
        await api.salvarUsuarioBarraca(evento.id, b.id, userId, v.b('admin'));
        feito();
      }}
    >
      {(c) => (
        <>
          <Origem novo={novo} trocar={setNovo} pronto="Já cadastrado" criar="Pessoa nova" />
          {novo ? (
            <CamposPessoa c={c} />
          ) : (
            <Dados q={q} linhas={1}>
              {(us) => (
                <Escolha label="Pessoa" name="userId" required defaultValue="" erro={c.userId}>
                  <option value="" disabled>Escolha a pessoa</option>
                  {us.filter((u) => u.ativo && !usados.has(u.id)).map((u) => (
                    <option key={u.id} value={u.id}>{u.nome}</option>
                  ))}
                </Escolha>
              )}
            </Dados>
          )}
          <Marcar label="Administra a barraca" name="admin" />
        </>
      )}
    </Dialogo>
  );
}

export function NovoOperador({ fechar }: { fechar: () => void }) {
  const qc = useQueryClient();
  return (
    <Dialogo
      titulo="Cadastrar operador"
      acao="Cadastrar operador"
      fechar={fechar}
      enviar={async (v) => {
        await api.criarUsuario(lerUsuario(v, null));
        await qc.invalidateQueries({ queryKey: ['usuarios'] });
        avisar('Operador cadastrado.');
      }}
    >
      {(c) => (
        <>
          <CamposPessoa c={c} />
          <div className="linha">
            <Texto label="Código do caixa" name="codCaixa" required maxLength={10} className="maiuscula" erro={c.codCaixa} />
            <Escolha label="Tipo" name="tipo">
              <option>Caixa</option>
              <option>Supervisor</option>
            </Escolha>
            <Texto label="TPVEN" name="tpven" maxLength={4} defaultValue="T" className="maiuscula" erro={c.tpven} />
          </div>
          <div>
            <Marcar label="Administrador geral" name="adminGeral" />
            <Marcar label="Pode dar cortesia" name="cortesia" />
            <Marcar label="Funcionário de cortesia" name="funcCortesia" />
          </div>
        </>
      )}
    </Dialogo>
  );
}
