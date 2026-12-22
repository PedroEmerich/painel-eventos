import { useQueryClient } from '@tanstack/react-query';
import { Link, NavLink } from 'react-router';
import { recomecar } from './api';

export function Faixa() {
  const qc = useQueryClient();
  return (
    <div className="faixa-demo">
      <Link to="/">Demonstração</Link>
      <span className="faixa-aviso">dados fictícios</span>
      <NavLink to="/gestao">Gestão</NavLink>
      <NavLink to="/cartao">Visitante</NavLink>
      <button
        type="button"
        onClick={() => {
          recomecar();
          void qc.invalidateQueries();
        }}
      >
        Zerar dados
      </button>
    </div>
  );
}

export function Escolha() {
  return (
    <main className="solto">
      <h1>O que você quer ver?</h1>
      <p>Tudo aqui é inventado. Pode clicar, lançar e cancelar à vontade: nada sai do seu navegador.</p>
      <ul className="lista lista-eventos">
        <li>
          <Link to="/gestao">
            <span>
              <b>Gestão do evento</b>
              <small>Para o organizador, no computador. Caixas, vendas, cartões, fechamento, cadastros.</small>
            </span>
          </Link>
        </li>
        <li>
          <Link to="/cartao">
            <span>
              <b>Cartão do visitante</b>
              <small>Para o público, no celular. Saldo, recarga PIX, QR para pagar, cardápio. O PIX de teste cai em 8 segundos.</small>
            </span>
          </Link>
        </li>
      </ul>
    </main>
  );
}
