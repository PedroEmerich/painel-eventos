import { Link } from 'react-router';
import { Icone } from './ui/icone';

export function Inicio() {
  return (
    <main className="portal">
      <h1>GateVendas</h1>
      <div className="portal-opcoes">
        <Link to="/gestao" className="portal-gestao">
          <Icone nome="resumo" />
          <b>Gestão do evento</b>
          <span>Caixas, vendas, cartões e fechamento.</span>
        </Link>
        <Link to="/cartao">
          <Icone nome="cartoes" />
          <b>Meu cartão</b>
          <span>Saldo, recarga por PIX e pagamento nas barracas.</span>
        </Link>
      </div>
    </main>
  );
}
