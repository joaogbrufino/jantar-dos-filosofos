import { estadoVisivel, garfosEmPosse, instrucaoAtual, NUM_FILOSOFOS, type EstadoMesa } from '../engine';
import { ROTULO_ESTADO } from '../content/textos';
import { COR_FILOSOFO } from './cores';

interface Props {
  mesa: EstadoMesa;
  inspecionado: number;
  /** Quando há uma pergunta de "apontar" ativa, os botões respondem a ela. */
  respondendo: 'garfo' | 'filosofo' | null;
  onFilosofo: (i: number) => void;
  onGarfo: (g: number) => void;
}

/** Equivalente textual da mesa: responde às perguntas e substitui a cena sem WebGL. */
export default function MesaTexto({ mesa, inspecionado, respondendo, onFilosofo, onGarfo }: Props) {
  return (
    <div className="mesa-texto">
      {respondendo && (
        <p className="aviso aviso--info">
          Pergunta ativa: clique em um {respondendo === 'garfo' ? 'garfo' : 'filósofo'} abaixo para responder.
        </p>
      )}
      <table>
        <caption className="visualmente-oculto">Estado de cada filósofo</caption>
        <thead>
          <tr>
            <th scope="col">Filósofo</th>
            <th scope="col">Estado</th>
            <th scope="col">Garfos em posse</th>
            <th scope="col">Aguardando</th>
            <th scope="col">Próxima instrução</th>
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: NUM_FILOSOFOS }, (_, i) => {
            const v = ROTULO_ESTADO[estadoVisivel(mesa, i)];
            const g = mesa.filosofos[i].aguardando;
            const aguardando = g !== null && mesa.donos[g] !== null && mesa.donos[g] !== i ? `G${g} (com P${mesa.donos[g]})` : '—';
            const posse = garfosEmPosse(mesa, i);
            return (
              <tr key={i} className={i === inspecionado ? 'linha--foco' : ''}>
                <th scope="row">
                  <button
                    type="button"
                    className="chip chip--pequeno"
                    style={{ '--cor': COR_FILOSOFO[i] } as React.CSSProperties}
                    aria-pressed={i === inspecionado}
                    onClick={() => onFilosofo(i)}
                  >
                    P{i}
                  </button>
                </th>
                <td>
                  <span aria-hidden="true">{v.icone}</span> {v.texto}
                </td>
                <td>{posse.length ? posse.map((x) => `G${x}`).join(', ') : '—'}</td>
                <td>{aguardando}</td>
                <td>
                  <code>{instrucaoAtual(mesa, i).id}</code>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="garfos-texto" role="group" aria-label="Garfos">
        {mesa.donos.map((dono, g) => (
          <button key={g} type="button" className="garfo-texto" onClick={() => onGarfo(g)}>
            <strong>G{g}</strong> {dono === null ? 'livre' : `com P${dono}`}
          </button>
        ))}
      </div>
    </div>
  );
}
