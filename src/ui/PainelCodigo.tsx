import { Coffee, Puzzle } from 'lucide-react';
import { useMemo } from 'react';
import {
  estadoVisivel,
  garfosDe,
  NUM_FILOSOFOS,
  PROGRAMAS,
  type EstadoMesa,
  type Evento,
} from '../engine';
import { blocosDe, JAVA_PROGRAMA_COMPLETO, JAVA_RUN } from '../content/codigo';
import { ladoDoGarfo } from '../content/textos';
import Blocos, { Selo, type Marca } from './Blocos';
import Avatar from './Avatar';
import { expressaoDe } from '../content/bonecos';
import { COR_FILOSOFO } from './cores';

export type Aba = 'blocos' | 'java';

interface Props {
  mesa: EstadoMesa;
  inspecionado: number;
  ultimoEvento: Evento | null;
  aba: Aba;
  onAba: (a: Aba) => void;
  onInspecionar: (i: number) => void;
}

/** Marcas do filósofo inspecionado: próxima instrução e, se ele agiu por último, a que executou. */
export function marcasDe(mesa: EstadoMesa, i: number, ultimo: Evento | null): Record<string, Marca> {
  const marcas: Record<string, Marca> = {};
  const proxima = PROGRAMAS[mesa.estrategia][mesa.filosofos[i].pc].id;
  const visivel = estadoVisivel(mesa, i);
  if (visivel === 'pensando') marcas.pensar = 'estado';
  marcas[proxima] = visivel === 'aguardando' ? 'aguardando' : 'proxima';
  if (ultimo && ultimo.filosofo === i && ultimo.instrucao !== proxima) {
    marcas[ultimo.instrucao] = ultimo.resultado === 'falhou' ? 'falhou' : 'executou';
  }
  return marcas;
}

export default function PainelCodigo({ mesa, inspecionado, ultimoEvento, aba, onAba, onInspecionar }: Props) {
  const i = inspecionado;
  const { primeiro, segundo } = garfosDe(mesa.estrategia, i);
  const rotulo = (g: number) => `G${g} (${ladoDoGarfo(i, g)})`;
  const marcas = useMemo(() => marcasDe(mesa, i, ultimoEvento), [mesa, i, ultimoEvento]);
  const blocos = blocosDe(mesa.estrategia, { primeiro: rotulo(primeiro), segundo: rotulo(segundo) });

  return (
    <section className="cartao painel-codigo" aria-labelledby="titulo-codigo">
      <header className="painel-codigo__topo">
        <h2 id="titulo-codigo" className="cartao__titulo">
          <Avatar filosofo={i} expressao={expressaoDe(mesa, i)} tamanho={36} />
          Código de <span style={{ color: COR_FILOSOFO[i] }}>P{i}</span>
        </h2>
        <div className="chips" role="group" aria-label="Inspecionar filósofo">
          {Array.from({ length: NUM_FILOSOFOS }, (_, k) => (
            <button
              key={k}
              type="button"
              className={`chip ${k === i ? 'chip--ativo' : ''}`}
              style={{ '--cor': COR_FILOSOFO[k] } as React.CSSProperties}
              aria-pressed={k === i}
              onClick={() => onInspecionar(k)}
            >
              P{k}
            </button>
          ))}
        </div>
      </header>

      <p className="painel-codigo__garfos">
        1º garfo: <strong>{rotulo(primeiro)}</strong> · {donoTexto(mesa, primeiro, i)}
        <br />
        2º garfo: <strong>{rotulo(segundo)}</strong> · {donoTexto(mesa, segundo, i)}
      </p>

      <div className="abas" role="tablist" aria-label="Visualização do código">
        {(['blocos', 'java'] as const).map((a) => (
          <button
            key={a}
            type="button"
            role="tab"
            id={`aba-${a}`}
            aria-selected={aba === a}
            aria-controls="painel-aba-codigo"
            className={`aba ${aba === a ? 'aba--ativa' : ''}`}
            onClick={() => onAba(a)}
          >
            {a === 'blocos' ? <Puzzle size={16} aria-hidden="true" /> : <Coffee size={16} aria-hidden="true" />}
            {a === 'blocos' ? 'Blocos' : 'Java'}
          </button>
        ))}
      </div>

      <div id="painel-aba-codigo" role="tabpanel" aria-labelledby={`aba-${aba}`} className="painel-codigo__corpo">
        {aba === 'blocos' ? (
          <Blocos raiz={blocos} marcas={marcas} filosofo={i} />
        ) : (
          <Java estrategia={mesa.estrategia} filosofo={i} marcas={marcas} primeiro={primeiro} segundo={segundo} />
        )}
      </div>
      <Legenda />
    </section>
  );
}

function donoTexto(mesa: EstadoMesa, g: number, i: number) {
  const dono = mesa.donos[g];
  if (dono === null) return 'livre';
  if (dono === i) return `com P${i} (ele mesmo)`;
  return `com P${dono}`;
}

function Java({
  estrategia,
  filosofo,
  marcas,
  primeiro,
  segundo,
}: {
  estrategia: EstadoMesa['estrategia'];
  filosofo: number;
  marcas: Record<string, Marca>;
  primeiro: number;
  segundo: number;
}) {
  const linhas = JAVA_RUN[estrategia];
  const cabecalho =
    estrategia === 'parimpar'
      ? `// P${filosofo}: primeiro = G${primeiro}, segundo = G${segundo}`
      : `// P${filosofo}: esquerdo = G${primeiro}, direito = G${segundo}`;
  return (
    <div>
      <pre className="java" aria-label="Código Java da rotina">
        <code>
          <span className="java__linha java__linha--comentario">{cabecalho}</span>
          {linhas.map((l, k) => {
            const marca = l.id ? marcas[l.id] : undefined;
            return (
              <span
                key={k}
                className={`java__linha ${marca ? `java__linha--marcada java__linha--${marca}` : ''} ${
                  l.texto.trim().startsWith('//') ? 'java__linha--comentario' : ''
                }`}
                aria-current={marca ? 'step' : undefined}
              >
                <span className="java__num" aria-hidden="true">
                  {k + 1}
                </span>
                {l.texto || ' '}
                {l.id && l.id !== 'pensar' && <span className="java__id">{l.id}</span>}
                <Selo marca={marca} />
              </span>
            );
          })}
        </code>
      </pre>
      <details className="java-completo">
        <summary>Ver programa completo</summary>
        <pre className="java">
          <code>{JAVA_PROGRAMA_COMPLETO}</code>
        </pre>
      </details>
    </div>
  );
}

function Legenda() {
  return (
    <p className="legenda">
      <Selo marca="proxima" /> próxima instrução · <Selo marca="executou" /> acabou de executar ·{' '}
      <Selo marca="aguardando" /> bloqueado · <Selo marca="falhou" /> tentativa falhou
    </p>
  );
}
