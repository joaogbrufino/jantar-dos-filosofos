import { estadoVisivel, garfosEmPosse, instrucaoAtual, NUM_FILOSOFOS, type EstadoMesa } from '../engine';
import { ROTULO_ESTADO } from '../content/textos';
import { COR_FILOSOFO } from './cores';
import { ICONE_ESTADO } from './icones';
import Avatar from './Avatar';
import { expressaoDe } from '../content/bonecos';

interface Props {
  mesa: EstadoMesa;
  inspecionado: number;
  onFilosofo: (i: number) => void;
}

/** Equivalente textual da mesa: acessível por teclado e substituto da cena sem WebGL. */
export default function MesaTexto({ mesa, inspecionado, onFilosofo }: Props) {
  return (
    <div className="mesa-texto">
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
            const estado = estadoVisivel(mesa, i);
            const Icone = ICONE_ESTADO[estado];
            const g = mesa.filosofos[i].aguardando;
            const aguardando = g !== null && mesa.donos[g] !== null && mesa.donos[g] !== i ? `G${g} (com P${mesa.donos[g]})` : '—';
            const posse = garfosEmPosse(mesa, i);
            return (
              <tr key={i} className={i === inspecionado ? 'linha--foco' : ''}>
                <th scope="row" className="mesa-texto__quem">
                  <Avatar filosofo={i} expressao={expressaoDe(mesa, i)} tamanho={32} />
                  <button
                    type="button"
                    className="chip"
                    style={{ '--cor': COR_FILOSOFO[i] } as React.CSSProperties}
                    aria-pressed={i === inspecionado}
                    onClick={() => onFilosofo(i)}
                  >
                    P{i}
                  </button>
                </th>
                <td>
                  <span className={`estado estado--${estado}`}>
                    <Icone size={15} aria-hidden="true" /> {ROTULO_ESTADO[estado].texto}
                  </span>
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
      <ul className="garfos-texto" aria-label="Garfos">
        {mesa.donos.map((dono, g) => (
          <li key={g} className="garfo-texto">
            <strong>G{g}</strong> {dono === null ? 'livre' : `com P${dono}`}
          </li>
        ))}
      </ul>
    </div>
  );
}
