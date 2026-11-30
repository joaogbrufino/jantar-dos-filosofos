import { ArrowRight, BookOpen, ChevronDown, Eye, GraduationCap, ListOrdered, MousePointerClick, Play, Sparkles, Utensils } from 'lucide-react';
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

const PASSOS = [
  { Icone: ListOrdered, texto: 'Escolha uma simulação' },
  { Icone: MousePointerClick, texto: 'Avance passo a passo' },
  { Icone: Eye, texto: 'Observe mesa e código' },
];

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

export default function Galeria({ onAbrir, onLivre }: Props) {
  const abrirGlossario = useGlossario();
  const expressoes: Expressao[] = ['pensando', 'tentando', 'comendo', 'aguardando', 'devolvendo'];

  return (
    <div className="galeria inicio">
      {/* ---------- apresentação: uma frase, duas ações ---------- */}
      <section className="galeria__hero" aria-labelledby="titulo-inicio">
        <div className="galeria__intro">
          <p className="sobretitulo galeria__sobretitulo">
            <GraduationCap size={15} aria-hidden="true" /> UniRV · Desenvolvimento de Software para Concorrência
          </p>
          <h1 id="titulo-inicio">
            O Jantar dos Filósofos <span>passo a passo</span>
          </h1>
          <p className="galeria__lead">
            Veja como <strong>threads</strong> disputam <strong>recursos compartilhados</strong>, um passo de cada vez.
          </p>
          <div className="galeria__acoes">
            <a className="botao galeria__cta galeria__cta--principal" href="#simulacoes">
              <Play size={17} aria-hidden="true" /> Começar
            </a>
            <button type="button" className="botao galeria__cta galeria__cta--secundario" onClick={onLivre}>
              <Sparkles size={17} aria-hidden="true" /> Simulação livre
            </button>
          </div>
          <ol className="inicio__passos" aria-label="Como usar">
            {PASSOS.map(({ Icone, texto }, k) => (
              <li key={texto}>
                <span className="inicio__passo-icone" aria-hidden="true">
                  <Icone size={16} />
                </span>
                <span>
                  <small>{k + 1}</small> {texto}
                </span>
              </li>
            ))}
          </ol>
        </div>

        <figure className="galeria__visual">
          <div className="mini-mesa" aria-hidden="true">
            <div className="mini-mesa__centro">
              <span className="mini-mesa__pulso" />
              <Utensils size={30} />
              <small>5 garfos</small>
            </div>
            <ul className="mini-mesa__elenco">
              {expressoes.map((expressao, i) => (
                <li key={i}>
                  <span className="mini-mesa__avatar">
                    <Avatar filosofo={i} expressao={expressao} tamanho={58} />
                  </span>
                  <span>P{i}</span>
                </li>
              ))}
            </ul>
            <span className="mini-mesa__orbita" />
          </div>
          <figcaption className="galeria__visual-legenda">5 filósofos = 5 threads · 5 garfos = 5 locks</figcaption>
        </figure>
      </section>

      {/* ---------- simulações: título, conceito e duração ---------- */}
      <section className="inicio__secao" id="simulacoes" aria-labelledby="t-simulacoes">
        <h2 id="t-simulacoes" className="inicio__titulo">
          Simulações <span>em ordem sugerida</span>
        </h2>
        <ol className="inicio__simulacoes">
          {CENARIOS.map((c, k) => (
            <li key={c.id}>
              <button
                type="button"
                className="simulacao"
                onClick={() => onAbrir(c.id)}
                aria-label={`${k + 1}. ${c.titulo}. Conceito: ${CONCEITO[c.id]}. ${c.turnos.length} passos.`}
              >
                <span className="simulacao__numero" aria-hidden="true">
                  {k + 1}
                </span>
                <span className="simulacao__texto">
                  <strong>{c.titulo}</strong>
                  <span>
                    {CONCEITO[c.id]} · {c.turnos.length} passos
                  </span>
                </span>
                <ArrowRight className="simulacao__seta" size={18} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ol>
      </section>

      {/* ---------- conceitos: só os termos; a definição abre no glossário ---------- */}
      <section className="inicio__secao" aria-labelledby="t-conceitos">
        <h2 id="t-conceitos" className="inicio__titulo">
          Conceitos <span>toque para ver a definição</span>
        </h2>
        <ul className="inicio__conceitos">
          {TERMOS.map(([id, nome]) => (
            <li key={id}>
              <button type="button" className="conceito-chip" onClick={() => abrirGlossario(id)}>
                <BookOpen size={14} aria-hidden="true" /> {nome}
              </button>
            </li>
          ))}
        </ul>
      </section>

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
  );
}
