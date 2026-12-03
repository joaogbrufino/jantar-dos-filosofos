import { ArrowRight, BookOpen, ChevronDown, GraduationCap, Play, Sparkles, Utensils } from 'lucide-react';
import type { CSSProperties } from 'react';
import type { Expressao } from '../content/bonecos';
import { CENARIOS } from '../content/cenarios';
import Avatar from './Avatar';
import { useGlossario } from './Glossario';

interface Props {
  onAbrir: (id: string) => void;
  onLivre: () => void;
}

/** Uma ideia por simulação: é o que o aluno leva de cada etapa. */
const CONCEITO: Record<string, string> = {
  impasse: 'Deadlock',
  'sem-impasse': 'Escalonamento',
  parimpar: 'Espera circular',
  trylock: 'Posse e espera',
  livelock: 'Livelock',
};

const PASSOS = ['Escolha uma simulação', 'Avance passo a passo', 'Observe mesa e código'];

const TERMOS: [string, string][] = [
  ['thread', 'Thread'],
  ['lock', 'Lock'],
  ['exclusao', 'Exclusão mútua'],
  ['coffman', 'Condições de Coffman'],
  ['deadlock', 'Deadlock'],
  ['livelock', 'Livelock'],
  ['starvation', 'Starvation'],
];

const REFERENCIAS = [
  'DIJKSTRA, E. W. Hierarchical ordering of sequential processes. Acta Informatica, v. 1, n. 2, p. 115–138, 1971.',
  'COFFMAN, E. G.; ELPHICK, M. J.; SHOSHANI, A. System deadlocks. ACM Computing Surveys, v. 3, n. 2, p. 67–78, 1971.',
  'SILBERSCHATZ, A.; GALVIN, P. B.; GAGNE, G. Operating System Concepts. 10. ed. Hoboken: Wiley, 2018.',
];

/** Os pratos do cardápio são numerados como cursos de um banquete. */
const ROMANOS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

const EXPRESSOES: Expressao[] = ['pensando', 'tentando', 'comendo', 'aguardando', 'devolvendo'];

export default function Galeria({ onAbrir, onLivre }: Props) {
  const abrirGlossario = useGlossario();

  return (
    <div className="inicio">
      {/* ---------- abertura: título, uma frase, duas ações e a mesa ---------- */}
      <section className="abertura" aria-labelledby="titulo-inicio">
        <div className="abertura__texto galeria__intro">
          <p className="rubrica">Dijkstra, 1965 · um clássico da concorrência</p>
          <h1 id="titulo-inicio">
            O Jantar dos Filósofos, <em>passo a passo</em>
          </h1>
          <p className="abertura__lead">
            Veja como <strong>threads</strong> disputam <strong>recursos compartilhados</strong>, um passo de cada vez.
          </p>
          <div className="abertura__acoes">
            <a className="botao botao--primario botao--grande" href="#simulacoes">
              <Play size={17} aria-hidden="true" /> Começar
            </a>
            <button type="button" className="botao botao--secundario botao--grande" onClick={onLivre}>
              <Sparkles size={17} aria-hidden="true" /> Simulação livre
            </button>
          </div>
          <ol className="abertura__passos" aria-label="Como usar">
            {PASSOS.map((texto, k) => (
              <li key={texto}>
                <span className="abertura__passo-numero" aria-hidden="true">
                  {k + 1}
                </span>
                {texto}
              </li>
            ))}
          </ol>
          <p className="abertura__disciplina">
            <GraduationCap size={16} aria-hidden="true" /> UniRV, Desenvolvimento de Software para Concorrência
          </p>
        </div>

        {/* a mesa: cada filósofo entre dois garfos; Pi usa Gi (esquerda) e G(i+1) (direita) */}
        <figure className="mesa-redonda galeria__visual">
          <div className="mesa-redonda__tampo" aria-hidden="true">
            <span className="mesa-redonda__centro">
              <Utensils size={26} />
              <small>5 garfos</small>
            </span>
            <ul className="mesa-redonda__lugares">
              {EXPRESSOES.map((expressao, i) => (
                <li key={i} style={{ '--i': i } as CSSProperties}>
                  <span className="mesa-redonda__avatar">
                    <Avatar filosofo={i} expressao={expressao} tamanho={56} />
                  </span>
                  <span className="mesa-redonda__nome">P{i}</span>
                </li>
              ))}
            </ul>
            <ul className="mesa-redonda__garfos">
              {EXPRESSOES.map((_, g) => (
                <li key={g} style={{ '--i': g } as CSSProperties}>
                  G{g}
                </li>
              ))}
            </ul>
          </div>
          <figcaption className="mesa-redonda__legenda">
            <span>5 filósofos = 5 threads</span>
            <span>5 garfos = 5 locks</span>
          </figcaption>
        </figure>
      </section>

      {/* ---------- simulações: um índice, na ordem sugerida ---------- */}
      <section className="inicio__secao" id="simulacoes" aria-labelledby="t-simulacoes">
        <div className="inicio__cabecalho">
          <p className="rubrica">O cardápio</p>
          <h2 id="t-simulacoes">Simulações</h2>
          <p>Cinco pratos, em ordem sugerida</p>
        </div>
        <ol className="indice">
          {CENARIOS.map((c, k) => (
            <li key={c.id}>
              <button
                type="button"
                className="indice__item"
                onClick={() => onAbrir(c.id)}
                aria-label={`${k + 1}. ${c.titulo}. Conceito: ${CONCEITO[c.id]}. ${c.turnos.length} passos.`}
              >
                <span className="indice__numero" aria-hidden="true">
                  {ROMANOS[k] ?? k + 1}
                </span>
                <span className="indice__prato">
                  <strong className="indice__titulo">{c.titulo}</strong>
                  <span className="indice__conceito">{CONCEITO[c.id]}</span>
                </span>
                <span className="indice__pontilhado" aria-hidden="true" />
                <span className="indice__passos">{c.turnos.length} passos</span>
                <ArrowRight className="indice__seta" size={18} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ol>
      </section>

      {/* ---------- conceitos: só os termos; a definição abre no glossário ---------- */}
      <section className="inicio__secao inicio__secao--dupla" aria-labelledby="t-conceitos">
        <div className="inicio__cabecalho">
          <p className="rubrica">Os ingredientes</p>
          <h2 id="t-conceitos">Conceitos</h2>
          <p>Toque para ver a definição</p>
        </div>
        <div>
          <ul className="termos inicio__conceitos">
            {TERMOS.map(([id, nome]) => (
              <li key={id}>
                <button type="button" className="termos__botao" onClick={() => abrirGlossario(id)}>
                  <BookOpen size={15} aria-hidden="true" /> {nome}
                </button>
              </li>
            ))}
          </ul>

          {/* ---------- referências recolhidas: disponíveis sem ocupar a tela ---------- */}
          <details className="inicio__referencias">
            <summary>
              Referências <ChevronDown size={16} aria-hidden="true" />
            </summary>
            <ol>
              {REFERENCIAS.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ol>
          </details>
        </div>
      </section>
    </div>
  );
}
