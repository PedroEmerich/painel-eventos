import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import * as api from '../api/gestao';
import { GRUPOS, sn, type Barraca, type BarracaProduto } from '../api/schemas';
import { cpfValido, fmtBRL, lerDinheiro, mascaraCpf, mascaraDocumento, mascaraFone } from '../lib/format';
import { Dinheiro, Escolha, Marcar, Senha, Texto } from '../ui/campos';
import { Dados, Vazio } from '../ui/estado';
import { CampoInvalido, Dialogo } from '../ui/form';
import { Tabela } from '../ui/tabela';
import { avisar } from '../ui/toast';
import { useBarracas } from './consultas';
import { useGestao, useRecarregar } from './contexto';

type Aberto =
  | { d: 'barraca' | 'vendedor' | 'excluir' | 'produto-novo' | 'usuario-novo' | 'vincular' }
  | { d: 'produto'; p: BarracaProduto | null }
  | { d: 'tirar-produto'; p: BarracaProduto }
  | { d: 'tirar-usuario'; id: string; nome: string };

export default function Barracas() {
  const { evento } = useGestao();
  const recarregar = useRecarregar();
  const q = useBarracas();
  const [sel, setSel] = useState('');
  const [ab, setAb] = useState<Aberto | null>(null);
  const fechar = () => setAb(null);
  const pronto = (t: string) => {
    recarregar();
    avisar(t);
  };

  return (
    <>
      <div className="titulo">
        <h1>Barracas</h1>
        <div className="botoes">
          <button type="button" className="btn" onClick={() => setAb({ d: 'vendedor' })}>
            Cadastrar vendedor
          </button>
          <button type="button" className="btn btn-forte" onClick={() => setAb({ d: 'barraca' })}>
            Montar barraca
          </button>
        </div>
      </div>
      <Dados q={q}>
        {(lista) => {
          const b = lista.find((x) => x.id === sel) ?? lista[0];
          return (
            <>
              {b ? (
                <>
                  <div className="abas" role="group" aria-label="Barraca">
                    {lista.map((x) => (
                      <button key={x.id} type="button" aria-pressed={x.id === b.id} onClick={() => setSel(x.id)}>
                        {x.nome}
                      </button>
                    ))}
                  </div>
                  <section>
                    <div className="titulo">
                      <h2>Produtos e preços</h2>
                      <div className="botoes">
                        <button type="button" className="btn" onClick={() => setAb({ d: 'produto-novo' })}>
                          Cadastrar produto
                        </button>
                        <button type="button" className="btn" onClick={() => setAb({ d: 'produto', p: null })}>
                          Incluir na barraca
                        </button>
                      </div>
                    </div>
                    <Tabela
                      nome={`Produtos de ${b.nome}`}
                      linhas={b.products}
                      chave={(p) => p.productId}
                      classe={(p) => (p.ativo ? undefined : 'inativa')}
                      vazio="Barraca sem produtos. Inclua o primeiro para começar a vender."
                      colunas={[
                        { titulo: 'Produto', chefe: true, celula: (p) => p.descr },
                        { titulo: 'Código', celula: (p) => p.cod },
                        { titulo: 'Preço', num: true, celula: (p) => <b>{fmtBRL(p.preco)}</b> },
                        { titulo: 'Repasse', num: true, celula: (p) => `${p.repasse}%` },
                        { titulo: 'À venda', celula: (p) => (p.ativo ? 'Sim' : 'Não') },
                        {
                          titulo: 'Ações',
                          celula: (p) => (
                            <span className="acoes">
                              <button type="button" className="btn-texto" onClick={() => setAb({ d: 'produto', p })}>
                                Alterar
                              </button>
                              <button type="button" className="btn-texto perigo" onClick={() => setAb({ d: 'tirar-produto', p })}>
                                Tirar
                              </button>
                            </span>
                          ),
                        },
                      ]}
                    />
                  </section>
                  <section>
                    <div className="titulo">
                      <h2>Equipe</h2>
                      <div className="botoes">
                        <button type="button" className="btn" onClick={() => setAb({ d: 'usuario-novo' })}>
                          Cadastrar usuário
                        </button>
                        <button type="button" className="btn" onClick={() => setAb({ d: 'vincular' })}>
                          Vincular à barraca
                        </button>
                      </div>
                    </div>
                    <Tabela
                      nome={`Equipe de ${b.nome}`}
                      linhas={b.users}
                      chave={(u) => u.userId}
                      vazio="Ninguém vinculado."
                      colunas={[
                        { titulo: 'Nome', chefe: true, celula: (u) => u.nome },
                        { titulo: 'Caixa', celula: (u) => u.codCaixa },
                        { titulo: 'Administra', celula: (u) => (u.admin ? 'Sim' : 'Não') },
                        {
                          titulo: 'Ações',
                          celula: (u) => (
                            <button type="button" className="btn-texto perigo" onClick={() => setAb({ d: 'tirar-usuario', id: u.userId, nome: u.nome })}>
                              Desvincular
                            </button>
                          ),
                        },
                      ]}
                    />
                  </section>
                  <button type="button" className="btn btn-perigo-leve" onClick={() => setAb({ d: 'excluir' })}>
                    Remover barraca do evento
                  </button>
                </>
              ) : (
                <Vazio>Nenhuma barraca. Cadastre um vendedor e monte a primeira.</Vazio>
              )}

              {ab?.d === 'barraca' && <MontarBarraca lista={lista} fechar={fechar} feito={(id) => { setSel(id); pronto('Barraca montada.'); }} />}
              {ab?.d === 'vendedor' && <NovoVendedor fechar={fechar} />}
              {ab?.d === 'produto-novo' && <NovoProduto fechar={fechar} />}
              {ab?.d === 'usuario-novo' && <NovoUsuario fechar={fechar} />}
              {b && ab?.d === 'produto' && <ProdutoBarraca b={b} p={ab.p} fechar={fechar} feito={() => pronto('Produto salvo na barraca.')} />}
              {b && ab?.d === 'vincular' && <Vincular b={b} fechar={fechar} feito={() => pronto('Usuário vinculado.')} />}
              {b && ab?.d === 'tirar-produto' && (
                <Dialogo titulo="Tirar produto" acao="Tirar produto" perigo fechar={fechar} enviar={async () => {
                  await api.excluirProdutoBarraca(evento.id, b.id, ab.p.productId);
                  pronto('Produto tirado da barraca.');
                }}>
                  <p><b>{ab.p.descr}</b> sai de {b.nome}. Para só pausar a venda, use Alterar.</p>
                </Dialogo>
              )}
              {b && ab?.d === 'tirar-usuario' && (
                <Dialogo titulo="Desvincular usuário" acao="Desvincular" perigo fechar={fechar} enviar={async () => {
                  await api.excluirUsuarioBarraca(evento.id, b.id, ab.id);
                  pronto('Usuário desvinculado.');
                }}>
                  <p><b>{ab.nome}</b> deixa de operar em {b.nome}. O cadastro continua.</p>
                </Dialogo>
              )}
              {b && ab?.d === 'excluir' && (
                <Dialogo titulo="Remover barraca" acao="Remover barraca" perigo fechar={fechar} enviar={async () => {
                  await api.excluirBarraca(evento.id, b.id);
                  setSel('');
                  pronto('Barraca removida.');
                }}>
                  <p><b>{b.nome}</b> sai deste evento com preços e equipe. O vendedor continua cadastrado.</p>
                </Dialogo>
              )}
            </>
          );
        }}
      </Dados>
    </>
  );
}

function MontarBarraca({ lista, fechar, feito }: { lista: Barraca[]; fechar: () => void; feito: (id: string) => void }) {
  const { evento } = useGestao();
  const q = useQuery({ queryKey: ['vendedores'], queryFn: ({ signal }) => api.getVendedores(signal) });
  const usados = new Set(lista.map((b) => b.vendorId));
  return (
    <Dialogo titulo="Montar barraca" acao="Montar barraca" fechar={fechar} enviar={async (v) => {
      if (!v.t('vendorId')) throw new CampoInvalido({ vendorId: 'Sem vendedor.' });
      feito((await api.criarBarraca(evento.id, v.t('vendorId'))).id);
    }}>
      <Dados q={q} linhas={1}>
        {(vs) => {
          const livres = vs.filter((v) => v.ativo && !usados.has(v.id));
          return livres.length ? (
            <Escolha label="Vendedor" name="vendorId" required>
              {livres.map((v) => (
                <option key={v.id} value={v.id}>{v.nome}</option>
              ))}
            </Escolha>
          ) : (
            <p>Todo vendedor ativo já tem barraca neste evento. Volte e cadastre outro.</p>
          );
        }}
      </Dados>
    </Dialogo>
  );
}

function ProdutoBarraca({ b, p, fechar, feito }: { b: Barraca; p: BarracaProduto | null; fechar: () => void; feito: () => void }) {
  const { evento } = useGestao();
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
        const productId = p?.productId ?? v.t('productId');
        if (!productId) throw new CampoInvalido({ productId: 'Escolha um produto.' });
        await api.salvarProdutoBarraca(evento.id, b.id, productId, { preco, repasse: Number(v.t('repasse')), ativo: v.b('ativo') });
        feito();
      }}
    >
      {(erros) => (
        <>
          {!p && (
            <Dados q={q} linhas={1}>
              {(ps) => (
                <Escolha label="Produto" name="productId" required defaultValue="" erro={erros.productId}>
                  <option value="" disabled>Escolha o produto</option>
                  {ps.filter((x) => x.ativo && !usados.has(x.id)).map((x) => (
                    <option key={x.id} value={x.id}>{x.cod}, {x.descr}</option>
                  ))}
                </Escolha>
              )}
            </Dados>
          )}
          <div className="linha">
            <Dinheiro label="Preço (R$)" name="preco" required valor={p?.preco} erro={erros.preco} />
            <Texto label="Repasse ao vendedor (%)" name="repasse" type="number" min={0} max={100} step="0.01" required defaultValue={p?.repasse} erro={erros.repasse} />
          </div>
          <Marcar label="À venda" name="ativo" defaultChecked={p?.ativo ?? true} />
        </>
      )}
    </Dialogo>
  );
}

function Vincular({ b, fechar, feito }: { b: Barraca; fechar: () => void; feito: () => void }) {
  const { evento } = useGestao();
  const q = useQuery({ queryKey: ['usuarios'], queryFn: ({ signal }) => api.getUsuarios(signal) });
  const usados = new Set(b.users.map((u) => u.userId));
  return (
    <Dialogo
      titulo={`Vincular a ${b.nome}`}
      acao="Vincular"
      fechar={fechar}
      enviar={async (v) => {
        if (!v.t('userId')) throw new CampoInvalido({ userId: 'Escolha um usuário.' });
        await api.salvarUsuarioBarraca(evento.id, b.id, v.t('userId'), v.b('admin'));
        feito();
      }}
    >
      {(erros) => (
        <>
          <Dados q={q} linhas={1}>
            {(us) => (
              <Escolha label="Usuário" name="userId" required defaultValue="" erro={erros.userId}>
                <option value="" disabled>Escolha o usuário</option>
                {us.filter((u) => u.ativo && !usados.has(u.id)).map((u) => (
                  <option key={u.id} value={u.id}>{u.nome}</option>
                ))}
              </Escolha>
            )}
          </Dados>
          <Marcar label="Administra a barraca" name="admin" />
        </>
      )}
    </Dialogo>
  );
}

function NovoVendedor({ fechar }: { fechar: () => void }) {
  const qc = useQueryClient();
  return (
    <Dialogo
      titulo="Cadastrar vendedor"
      acao="Cadastrar vendedor"
      fechar={fechar}
      enviar={async (v) => {
        await api.criarVendedor({
          nome: v.t('nome'), documento: v.t('documento'), responsavel: v.t('responsavel'), fone: v.t('fone'),
          email: v.t('email'), senha: v.bruto('senha'), ativo: sn(true),
        });
        void qc.invalidateQueries({ queryKey: ['vendedores'] });
        avisar('Vendedor cadastrado. Agora monte a barraca.');
      }}
    >
      {(c) => (
        <>
          <Texto label="Nome da barraca" name="nome" required maxLength={120} erro={c.nome} />
          <div className="linha">
            <Texto label="CPF ou CNPJ" name="documento" required inputMode="numeric" mascara={mascaraDocumento} erro={c.documento} />
            <Texto label="Responsável" name="responsavel" required maxLength={120} erro={c.responsavel} />
          </div>
          <div className="linha">
            <Texto label="Telefone" name="fone" type="tel" required mascara={mascaraFone} erro={c.fone} />
            <Texto label="E-mail (opcional)" name="email" type="email" erro={c.email} />
          </div>
          <Senha label="Senha de acesso" name="senha" autoComplete="new-password" required erro={c.senha} />
        </>
      )}
    </Dialogo>
  );
}

function NovoProduto({ fechar }: { fechar: () => void }) {
  const qc = useQueryClient();
  return (
    <Dialogo
      titulo="Cadastrar produto"
      acao="Cadastrar produto"
      fechar={fechar}
      enviar={async (v) => {
        await api.criarProduto({
          cod: v.t('cod').toUpperCase(), descr: v.t('descr'), grupo: v.t('grupo'), kit: v.t('kit'),
          convite: sn(v.b('convite')), ativo: sn(true),
        });
        void qc.invalidateQueries({ queryKey: ['produtos'] });
        avisar('Produto cadastrado. Agora inclua na barraca.');
      }}
    >
      {(c) => (
        <>
          <div className="linha">
            <Texto label="Código" name="cod" required maxLength={20} className="maiuscula" erro={c.cod} />
            <Texto label="Descrição" name="descr" required maxLength={120} erro={c.descr} />
          </div>
          <div className="linha">
            <Escolha label="Grupo" name="grupo" erro={c.grupo}>
              {GRUPOS.map((g) => <option key={g}>{g}</option>)}
            </Escolha>
            <Texto label="Código do kit (opcional)" name="kit" erro={c.kit} />
          </div>
          <Marcar label="É convite de acesso" name="convite" />
        </>
      )}
    </Dialogo>
  );
}

function NovoUsuario({ fechar }: { fechar: () => void }) {
  const qc = useQueryClient();
  const vendedores = useQuery({ queryKey: ['vendedores'], queryFn: ({ signal }) => api.getVendedores(signal) });
  return (
    <Dialogo
      titulo="Cadastrar usuário"
      acao="Cadastrar usuário"
      fechar={fechar}
      enviar={async (v) => {
        if (!cpfValido(v.t('cpf'))) throw new CampoInvalido({ cpf: 'CPF inválido. Confira os 11 números.' });
        await api.criarUsuario({
          cpf: v.t('cpf'), nome: v.t('nome'), senha: v.bruto('senha'), vendorId: v.t('vendorId') || null,
          codCaixa: v.t('codCaixa').toUpperCase(), tipo: v.t('tipo'), tpven: v.t('tpven').toUpperCase(),
          admin: sn(v.b('admin')), cortesia: sn(v.b('cortesia')), funcCortesia: sn(v.b('funcCortesia')), ativo: sn(true),
        });
        void qc.invalidateQueries({ queryKey: ['usuarios'] });
        avisar('Usuário cadastrado.');
      }}
    >
      {(c) => (
        <>
          <div className="linha">
            <Texto label="Nome completo" name="nome" required maxLength={120} erro={c.nome} />
            <Texto label="CPF" name="cpf" required inputMode="numeric" mascara={mascaraCpf} erro={c.cpf} />
          </div>
          <Senha label="Senha de acesso" name="senha" autoComplete="new-password" required erro={c.senha} />
          <Escolha label="Vendedor (opcional)" name="vendorId" erro={c.vendorId}>
            <option value="">Nenhum</option>
            {vendedores.data?.map((v) => <option key={v.id} value={v.id}>{v.nome}</option>)}
          </Escolha>
          <Marcar label="Administrador geral" name="admin" />
          <fieldset>
            <legend>Caixa</legend>
            <div className="linha">
              <Texto label="Código do caixa" name="codCaixa" maxLength={10} className="maiuscula" dica="Vazio se não opera caixa." erro={c.codCaixa} />
              <Escolha label="Tipo" name="tipo">
                <option>Caixa</option>
                <option>Supervisor</option>
              </Escolha>
              <Texto label="TPVEN" name="tpven" maxLength={4} defaultValue="T" className="maiuscula" erro={c.tpven} />
            </div>
            <Marcar label="Pode dar cortesia" name="cortesia" />
            <Marcar label="Funcionário de cortesia" name="funcCortesia" />
          </fieldset>
        </>
      )}
    </Dialogo>
  );
}
