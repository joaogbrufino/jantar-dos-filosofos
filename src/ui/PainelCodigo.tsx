import { Bug, Check, Hourglass, OctagonAlert, Pause, Play, X } from 'lucide-react';
import { useMemo } from 'react';
import {
  estadoVisivel,
  garfoDaInstrucao,
  garfosDe,
  garfosEmPosse,
  NUM_FILOSOFOS,
  PROGRAMAS,
  type EstadoMesa,
  type Evento,
} from '../engine';
import { blocosDe, JAVA_PROGRAMA_COMPLETO, JAVA_RUN } from '../content/codigo';
import { ladoDoGarfo } from '../content/textos';
import Blocos, { Selo, type Marca } from './Blocos';
import Avatar from './Avatar';
import { IconeJava, IconeScratch } from './icones';
import { expressaoDe, VISUAL } from '../content/bonecos';
import { COR_FILOSOFO } from './cores';

export type Aba = 'blocos' | 'java';

interface Props {
  mesa: EstadoMesa;
  inspecionado: number;
  ultimoEvento: Evento | null;
  aba: Aba;
  rodando: boolean;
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

/* ---------- estado de cada thread, no vocabulário do depurador Java ---------- */
type EstadoThread = 'RUNNABLE' | 'WAITING' | 'DEADLOCK';

function estadoThread(mesa: EstadoMesa, i: number): EstadoThread {
  if (mesa.impasse?.includes(i)) return 'DEADLOCK';
  return estadoVisivel(mesa, i) === 'aguardando' ? 'WAITING' : 'RUNNABLE';
}

const ROTULO_THREAD: Record<EstadoThread, string> = {
  RUNNABLE: 'executável',
  WAITING: 'esperando lock',
  DEADLOCK: 'em impasse',
};

/** Valor ao lado da linha (como os "inline values" das IDEs). */
function dicaDaLinha(mesa: EstadoMesa, i: number, id: string, marca: Marca | undefined, ultimo: Evento | null): string | null {
  if (!marca || id === 'pensar') return marca === 'estado' ? 'pensando…' : null;
  if (marca === 'executou' || marca === 'falhou') {
    if (!ultimo || ultimo.instrucao !== id) return null;
    const g = ultimo.garfo;
    switch (ultimo.resultado) {
      case 'obteve':
        return `✓ pegou G${g}`;
      case 'comeu':
        return `✓ comeu (${ultimo.refeicoes}ª refeição)`;
      case 'devolveu':
        return `✓ soltou G${g}`;
      case 'falhou':
        return `✗ G${g} está com P${ultimo.donoDoGarfo} → continue`;
      default:
        return null;
    }
  }
  const instr = PROGRAMAS[mesa.estrategia].find((x) => x.id === id);
  if (!instr?.garfo) return instr?.acao === 'comer' ? 'segura os 2 garfos' : null;
  const g = garfoDaInstrucao(mesa.estrategia, i, instr.garfo);
  const dono = mesa.donos[g];
  if (marca === 'aguardando') return `⏸ G${g} está com P${dono}`;
  if (instr.acao === 'unlock') return `G${g} = com P${i}`;
  return dono === null ? `G${g} = livre` : `G${g} = com P${dono}`;
}

export default function PainelCodigo({ mesa, inspecionado, ultimoEvento, aba, rodando, onAba, onInspecionar }: Props) {
  const i = inspecionado;
  const { primeiro, segundo } = garfosDe(mesa.estrategia, i);
  const rotulo = (g: number) => `G${g} (${ladoDoGarfo(i, g)})`;
  const marcas = useMemo(() => marcasDe(mesa, i, ultimoEvento), [mesa, i, ultimoEvento]);
  const blocos = blocosDe(mesa.estrategia, { primeiro: rotulo(primeiro), segundo: rotulo(segundo) });

  const impasse = mesa.impasse !== null;
  const sessao = impasse ? 'impasse' : rodando ? 'executando' : mesa.passo === 0 ? 'pronto' : 'pausado';
  const estadoP = estadoThread(mesa, i);
  const pc = PROGRAMAS[mesa.estrategia][mesa.filosofos[i].pc].id;
  const agiuAgora = ultimoEvento?.filosofo === i;

  return (
    <section
      className={`cartao painel-codigo painel-codigo--${sessao}`}
      aria-labelledby="titulo-codigo"
    >
      {/* ---------- barra do depurador: estado da execução ---------- */}
      <header className="depurador">
        <span className="depurador__lampada" aria-hidden="true" />
        <h2 id="titulo-codigo" className="depurador__titulo">
          <Bug size={15} aria-hidden="true" />
          {sessao === 'executando' && 'Executando'}
          {sessao === 'pausado' && 'Pausado'}
          {sessao === 'pronto' && 'Pronto para executar'}
          {sessao === 'impasse' && 'Impasse detectado'}
        </h2>
        <span className="depurador__icone" aria-hidden="true">
          {sessao === 'executando' ? <Play size={13} /> : sessao === 'impasse' ? <OctagonAlert size={13} /> : <Pause size={13} />}
        </span>
        <span className="depurador__passo">passo {mesa.passo}</span>
      </header>

      {/* ---------- threads: seleciona qual código acompanhar ---------- */}
      <div className="threads" role="group" aria-label="Threads (escolha qual inspecionar)">
        {Array.from({ length: NUM_FILOSOFOS }, (_, k) => {
          const est = estadoThread(mesa, k);
          const ativa = ultimoEvento?.filosofo === k;
          return (
            <button
              key={k}
              type="button"
              className={`thread thread--${est.toLowerCase()} ${k === i ? 'thread--selecionada' : ''} ${ativa ? 'thread--ativa' : ''}`}
              style={{ '--cor': COR_FILOSOFO[k] } as React.CSSProperties}
              aria-pressed={k === i}
              title={`P${k} ${VISUAL[k].nome}: ${ROTULO_THREAD[est]}`}
              onClick={() => onInspecionar(k)}
            >
              <span className="thread__nome">
                <span className="thread__ponto" aria-hidden="true" />P{k}
              </span>
              <span className="thread__estado">{est}</span>
            </button>
          );
        })}
      </div>

      {/* ---------- quem está sendo inspecionado ---------- */}
      <div className="inspecao">
        <Avatar filosofo={i} expressao={expressaoDe(mesa, i)} tamanho={34} />
        <div className="inspecao__texto">
          <strong>
            Thread <span className="cor-filosofo" style={{ '--cor': COR_FILOSOFO[i] } as React.CSSProperties}>P{i}</span> · {VISUAL[i].nome}
          </strong>
          <span className={`inspecao__estado inspecao__estado--${estadoP.toLowerCase()}`}>
            {estadoP} · {ROTULO_THREAD[estadoP]}
          </span>
        </div>
        {agiuAgora && <span className="inspecao__agiu">agiu agora</span>}
      </div>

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
            {a === 'blocos' ? <IconeScratch tamanho={18} /> : <IconeJava tamanho={18} />}
            {a === 'blocos' ? 'Blocos' : 'Java'}
          </button>
        ))}
      </div>

      <div id="painel-aba-codigo" role="tabpanel" aria-labelledby={`aba-${aba}`} className="painel-codigo__corpo">
        {aba === 'blocos' ? (
          <Blocos raiz={blocos} marcas={marcas} filosofo={i} />
        ) : (
          <Java mesa={mesa} filosofo={i} marcas={marcas} ultimo={ultimoEvento} primeiro={primeiro} segundo={segundo} />
        )}
      </div>

      {/* ---------- variáveis: o que a thread enxerga agora ---------- */}
      <div className="variaveis" aria-label="Variáveis da thread inspecionada">
        <p className="variaveis__titulo">Variáveis</p>
        <dl>
          <Variavel nome={mesa.estrategia === 'parimpar' ? 'primeiro' : 'esquerdo'} g={primeiro} mesa={mesa} i={i} />
          <Variavel nome={mesa.estrategia === 'parimpar' ? 'segundo' : 'direito'} g={segundo} mesa={mesa} i={i} />
          <div className="variaveis__linha">
            <dt>pc</dt>
            <dd className="variaveis__valor--id">{pc}</dd>
          </div>
          <div className="variaveis__linha">
            <dt>refeicoes</dt>
            <dd>{mesa.filosofos[i].refeicoes}</dd>
          </div>
          <div className="variaveis__linha">
            <dt>locks</dt>
            <dd>{garfosEmPosse(mesa, i).map((g) => `G${g}`).join(', ') || '—'}</dd>
          </div>
        </dl>
      </div>

      <Legenda />
    </section>
  );
}

function Variavel({ nome, g, mesa, i }: { nome: string; g: number; mesa: EstadoMesa; i: number }) {
  const dono = mesa.donos[g];
  const estado = dono === null ? 'livre' : dono === i ? 'meu' : 'ocupado';
  return (
    <div className="variaveis__linha">
      <dt>{nome}</dt>
      <dd>
        G{g}{' '}
        <span className={`variaveis__lock variaveis__lock--${estado}`}>
          {dono === null ? 'livre' : dono === i ? `travado por mim` : `travado por P${dono}`}
        </span>
      </dd>
    </div>
  );
}

const ICONE_GUTTER: Partial<Record<Marca, React.ReactNode>> = {
  proxima: <Play size={11} fill="currentColor" />,
  aguardando: <Hourglass size={11} />,
  executou: <Check size={12} strokeWidth={3} />,
  falhou: <X size={12} strokeWidth={3} />,
};

function Java({
  mesa,
  filosofo,
  marcas,
  ultimo,
  primeiro,
  segundo,
}: {
  mesa: EstadoMesa;
  filosofo: number;
  marcas: Record<string, Marca>;
  ultimo: Evento | null;
  primeiro: number;
  segundo: number;
}) {
  const estrategia = mesa.estrategia;
  const linhas = JAVA_RUN[estrategia];
  const cabecalho =
    estrategia === 'parimpar'
      ? `// P${filosofo}: primeiro = G${primeiro}, segundo = G${segundo}`
      : `// P${filosofo}: esquerdo = G${primeiro}, direito = G${segundo}`;
  return (
    <div>
      <pre className="java java--depurador" aria-label="Código Java da rotina">
        <code>
          <span className="java__linha java__linha--comentario">
            <span className="java__gutter" aria-hidden="true" />
            <span className="java__num" aria-hidden="true" />
            {cabecalho}
          </span>
          {linhas.map((l, k) => {
            const marca = l.id ? marcas[l.id] : undefined;
            const dica = l.id ? dicaDaLinha(mesa, filosofo, l.id, marca, ultimo) : null;
            return (
              <span
                key={`${k}-${marca ?? ''}-${mesa.passo}`}
                className={`java__linha ${marca ? `java__linha--marcada java__linha--${marca}` : ''} ${
                  l.texto.trim().startsWith('//') ? 'java__linha--comentario' : ''
                }`}
                aria-current={marca ? 'step' : undefined}
              >
                <span className="java__gutter" aria-hidden="true">
                  {marca && ICONE_GUTTER[marca]}
                </span>
                <span className="java__num" aria-hidden="true">
                  {k + 1}
                </span>
                {l.texto || ' '}
                {dica && <span className="java__dica">{dica}</span>}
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
    <ul className="legenda">
      <li>
        <Selo marca="proxima" /> próxima instrução
      </li>
      <li>
        <Selo marca="executou" /> acabou de executar
      </li>
      <li>
        <Selo marca="aguardando" /> bloqueado
      </li>
      <li>
        <Selo marca="falhou" /> tentativa falhou
      </li>
    </ul>
  );
}
