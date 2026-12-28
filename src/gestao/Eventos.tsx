import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import * as api from '../api/gestao';
import type { Evento } from '../api/schemas';
import { Dados } from '../ui/estado';
import { Novo, plural } from './cadastros';
import { periodo, situacaoDoEvento } from './contexto';
import { DialogoEvento } from './EventoForm';

export default function Eventos() {
  const q = useQuery({ queryKey: ['eventos'], queryFn: ({ signal }) => api.getEventos(signal) });
  const nav = useNavigate();
  const [novo, setNovo] = useState(false);
  return (
    <>
      <div className="titulo">
        <h1>Eventos</h1>
      </div>
      <Dados q={q}>
        {(evs) => (
          <ul className="placas placas-evento">
            {evs.map((e) => (
              <CartaoEvento key={e.id} e={e} />
            ))}
            <Novo onClick={() => setNovo(true)}>Novo evento</Novo>
          </ul>
        )}
      </Dados>
      {novo && <DialogoEvento evento={null} fechar={() => setNovo(false)} salvo={(e) => void nav(`/gestao/${e.id}/evento`)} />}
    </>
  );
}

function CartaoEvento({ e }: { e: Evento }) {
  const dias = useQuery({ queryKey: ['ev', e.id, 'dias'], queryFn: ({ signal }) => api.getDias(e.id, signal) });
  const barracas = useQuery({ queryKey: ['ev', e.id, 'barracas'], queryFn: ({ signal }) => api.getBarracas(e.id, signal) });
  const s = dias.data && situacaoDoEvento(dias.data);
  return (
    <li>
      <Link to={`/gestao/${e.id}/evento`} className={s?.agora ? 'placa placa-evento placa-forte' : 'placa placa-evento'}>
        <span className="placa-situacao">{s?.texto ?? (dias.isError ? 'Dias não carregaram' : '')}</span>
        <h2>{e.nome}</h2>
        <p>{dias.data && periodo(dias.data)}</p>
        <p className="placa-pe">
          <span>{dias.data && plural(dias.data.length, 'dia', 'dias')}</span>
          <span>{barracas.data && plural(barracas.data.length, 'barraca', 'barracas')}</span>
          <span>{e.codigo}</span>
        </p>
      </Link>
    </li>
  );
}
