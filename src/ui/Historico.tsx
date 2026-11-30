import { CircleCheck, CircleX, Hourglass, Undo2, UtensilsCrossed, type LucideIcon } from 'lucide-react';
import type { Evento, Resultado } from '../engine';
import { descreverEvento } from '../content/textos';
import { COR_FILOSOFO } from './cores';
import Avatar from './Avatar';
import { expressaoDoResultado } from '../content/bonecos';

const ICONE: Record<Resultado, LucideIcon> = {
  obteve: CircleCheck,
  aguarda: Hourglass,
  continua_aguardando: Hourglass,
  falhou: CircleX,
  devolveu: Undo2,
  comeu: UtensilsCrossed,
};

interface Props {
  eventos: Evento[];
  visualizando: number | null;
  onVisualizar: (passo: number | null) => void;
}

/** Histórico com fatos fixos; clicar em um passo mostra a mesa naquele instante. */
export default function Historico({ eventos, visualizando, onVisualizar }: Props) {
  if (eventos.length === 0) {
    return <p className="vazio">Nenhum passo ainda. Use Reproduzir ou Passo.</p>;
  }
  const atual = visualizando ?? eventos.length;
  return (
    <ol className="historico" aria-label="Histórico da rodada">
      {eventos.map((e) => {
        const Icone = ICONE[e.resultado];
        return (
          <li key={e.passo}>
            <button
              type="button"
              className={`historico__item ${e.passo === atual ? 'historico__item--atual' : ''}`}
              aria-current={e.passo === atual ? 'step' : undefined}
              onClick={() => onVisualizar(e.passo === eventos.length ? null : e.passo)}
            >
              <span className="historico__passo">{e.passo}</span>
              <Icone size={16} aria-hidden="true" className={`historico__icone historico__icone--${e.resultado}`} />
              <Avatar filosofo={e.filosofo} expressao={expressaoDoResultado(e.resultado)} tamanho={26} />
              <span className="historico__quem" style={{ '--cor': COR_FILOSOFO[e.filosofo] } as React.CSSProperties}>
                P{e.filosofo}
              </span>
              <code className="historico__id">{e.instrucao}</code>
              <span className="historico__texto">{descreverEvento(e)}</span>
              {e.impasse && <span className="etiqueta etiqueta--erro">impasse</span>}
            </button>
          </li>
        );
      })}
    </ol>
  );
}
