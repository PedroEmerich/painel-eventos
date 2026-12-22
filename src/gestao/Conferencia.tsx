import { fmtBRL, fmtData } from '../lib/format';
import { Dados } from '../ui/estado';
import { Tabela } from '../ui/tabela';
import { useBarracas } from './consultas';
import { useGestao } from './contexto';
import { Papel } from './Relatorios';

/** Tudo o que foi cadastrado, para revisar antes de abrir o portão. */
export default function Conferencia() {
  const { evento, dias } = useGestao();
  const q = useBarracas();
  return (
    <>
      <div className="titulo nao-imprime">
        <h1>Conferência</h1>
        <button type="button" className="btn btn-forte" onClick={() => print()}>
          Imprimir ou salvar PDF
        </button>
      </div>
      <Papel
        titulo="Conferência do evento"
        periodo={`Carga até ${fmtBRL(evento.maxCarga)}, devolução até ${fmtBRL(evento.maxDevolucao)}, estorno em ${evento.tempoEstorno} min`}
      >
        <section>
          <h3>Dias</h3>
          <ul>
            {dias.map((d) => (
              <li key={d.id}>
                {fmtData(d.diaInicial)} às {d.horaInicial} até {fmtData(d.diaFinal)} às {d.horaFinal}
              </li>
            ))}
            {!dias.length && <li className="perigo">Nenhum dia cadastrado.</li>}
          </ul>
        </section>
        <Dados q={q}>
          {(bs) => (
            <>
              {!bs.length && <p className="perigo">Nenhuma barraca cadastrada.</p>}
              {bs.map((b) => (
                <section key={b.id}>
                  <h3>{b.nome}</h3>
                  <p>{[b.responsavel, b.documento].filter(Boolean).join(', ')}</p>
                  <Tabela
                    nome={`Produtos de ${b.nome}`}
                    linhas={b.products}
                    chave={(p) => p.productId}
                    vazio={<span className="perigo">Sem produtos: esta barraca não vende.</span>}
                    colunas={[
                      { titulo: 'Código', celula: (p) => p.cod },
                      { titulo: 'Produto', chefe: true, celula: (p) => p.descr },
                      { titulo: 'Preço', num: true, celula: (p) => fmtBRL(p.preco) },
                      { titulo: 'Repasse', num: true, celula: (p) => `${p.repasse}%` },
                      { titulo: 'À venda', celula: (p) => (p.ativo ? 'Sim' : 'Não') },
                    ]}
                  />
                  <p>
                    {b.users.length ? (
                      `Equipe: ${b.users.map((u) => u.nome + (u.admin ? ' (admin)' : '')).join(', ')}`
                    ) : (
                      <span className="perigo">Sem equipe vinculada.</span>
                    )}
                  </p>
                </section>
              ))}
            </>
          )}
        </Dados>
      </Papel>
    </>
  );
}
