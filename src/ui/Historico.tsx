import type { Evento } from '../engine';
import { descreverEvento } from '../content/textos';
import { COR_FILOSOFO } from './cores';

interface Props {
  eventos: Evento[];
  visualizando: number | null;
  onVisualizar: (passo: number | null) => void;
}

/** Histórico com fatos fixos; clicar em um passo reconstrói a mesa naquele instante. */
export default function Historico({ eventos, visualizando, onVisualizar }: Props) {
  if (eventos.length === 0) {
    return <p className="vazio">Nenhum passo ainda. Use “Avançar um passo”.</p>;
  }
  const atual = visualizando ?? eventos.length;
  return (
    <ol className="historico" aria-label="Histórico da rodada">
      {eventos.map((e) => (
        <li key={e.passo}>
          <button
            type="button"
            className={`historico__item ${e.passo === atual ? 'historico__item--atual' : ''} historico__item--${e.resultado}`}
            aria-current={e.passo === atual ? 'step' : undefined}
            onClick={() => onVisualizar(e.passo === eventos.length ? null : e.passo)}
          >
            <span className="historico__passo">Passo {e.passo}</span>
            <span className="historico__quem" style={{ background: COR_FILOSOFO[e.filosofo] }}>
              P{e.filosofo}
            </span>
            <code>{e.instrucao}</code>
            <span className="historico__texto">{descreverEvento(e)}</span>
            {e.impasse && <span className="selo selo--falhou">impasse</span>}
          </button>
        </li>
      ))}
    </ol>
  );
}
