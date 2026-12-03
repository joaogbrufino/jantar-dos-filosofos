import { BookOpen, LayoutGrid, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Estrategia } from '../engine';
import { CENARIOS } from '../content/cenarios';
import { temWebGL } from '../scene/webgl';
import Galeria from './Galeria';
import { ProvedorGlossario, useGlossario } from './Glossario';
import Laboratorio, { type ModoLab } from './Laboratorio';
import { ProvedorTemaCor } from './TemaCor';
import Tour, { TOUR_INICIO, TOUR_LAB } from './Tour';

/** Emblema da marca: a mesa vista de cima, cinco lugares (vinho) e cinco garfos (bronze) entre eles. */
function Emblema() {
  const lugares = [0, 1, 2, 3, 4].map((i) => {
    const a = ((i * 72 - 90) * Math.PI) / 180;
    return { x: 20 + 14 * Math.cos(a), y: 20 + 14 * Math.sin(a) };
  });
  const garfos = [0, 1, 2, 3, 4].map((i) => {
    const a = ((i * 72 - 54) * Math.PI) / 180;
    return { x1: 20 + 6.5 * Math.cos(a), y1: 20 + 6.5 * Math.sin(a), x2: 20 + 10.5 * Math.cos(a), y2: 20 + 10.5 * Math.sin(a) };
  });
  return (
    <svg className="marca__emblema" viewBox="0 0 40 40" width={40} height={40} aria-hidden="true">
      <circle className="marca__toalha" cx="20" cy="20" r="11.5" />
      {garfos.map((g, i) => (
        <line key={i} className="marca__garfo" {...g} />
      ))}
      {lugares.map((l, i) => (
        <circle key={i} className="marca__lugar" cx={l.x} cy={l.y} r="3.6" />
      ))}
    </svg>
  );
}

type Tela = { tipo: 'inicio' } | { tipo: 'lab'; modo: ModoLab; chave: number };

function usePrefereMovimentoReduzido() {
  const [reduzir, setReduzir] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return;
    const ouvir = () => setReduzir(mq.matches);
    mq.addEventListener('change', ouvir);
    return () => mq.removeEventListener('change', ouvir);
  }, []);
  return reduzir;
}

export default function App() {
  return (
    <ProvedorTemaCor>
      <ProvedorGlossario>
        <Aplicacao />
      </ProvedorGlossario>
    </ProvedorTemaCor>
  );
}

function Aplicacao() {
  const [tela, setTela] = useState<Tela>({ tipo: 'inicio' });
  const [webgl] = useState(temWebGL);
  const reduzirMovimento = usePrefereMovimentoReduzido();
  const abrirGlossario = useGlossario();

  useEffect(() => {
    // em navegadores recentes scrollTo devolve uma Promise: não pode ser o retorno do efeito
    void window.scrollTo({ top: 0 });
  }, [tela]);

  const abrirCenario = (id: string) => {
    const cenario = CENARIOS.find((c) => c.id === id)!;
    setTela({ tipo: 'lab', modo: { tipo: 'cenario', cenario }, chave: Date.now() });
  };
  const abrirLivre = (estrategia: Estrategia = 'ingenua') =>
    setTela({ tipo: 'lab', modo: { tipo: 'livre', estrategia }, chave: Date.now() });
  const inicio = () => setTela({ tipo: 'inicio' });

  const naGaleria = tela.tipo === 'inicio' || tela.modo.tipo === 'cenario';
  const naLivre = tela.tipo === 'lab' && tela.modo.tipo === 'livre';

  return (
    <>
      <a className="pular" href="#conteudo">
        Pular para o conteúdo
      </a>
      <header className="topo">
        <button type="button" className="marca" onClick={inicio} aria-label="Mesa dos Filósofos: ir para o início">
          <Emblema />
          <span className="marca__nome">
            Mesa dos Filósofos
            <small>Concorrência passo a passo</small>
          </span>
        </button>
        <nav aria-label="Principal" className="topo__nav">
          <button
            type="button"
            className={`topo__link ${naGaleria ? 'topo__link--ativo' : ''}`}
            aria-current={naGaleria ? 'page' : undefined}
            onClick={inicio}
          >
            <LayoutGrid size={16} aria-hidden="true" /> Simulações
          </button>
          <button
            type="button"
            className={`topo__link ${naLivre ? 'topo__link--ativo' : ''}`}
            aria-current={naLivre ? 'page' : undefined}
            onClick={() => abrirLivre()}
          >
            <Sparkles size={16} aria-hidden="true" /> Simulação livre
          </button>
          <button type="button" className="topo__link" onClick={() => abrirGlossario()}>
            <BookOpen size={16} aria-hidden="true" /> Glossário
          </button>
        </nav>
        <div className="topo__direita">
          <Tour passos={tela.tipo === 'inicio' ? TOUR_INICIO : TOUR_LAB} reduzirMovimento={reduzirMovimento} />
        </div>
      </header>

      <main id="conteudo">
        {tela.tipo === 'inicio' ? (
          <Galeria onAbrir={abrirCenario} onLivre={() => abrirLivre()} />
        ) : (
          <Laboratorio
            key={tela.chave}
            modo={tela.modo}
            webgl={webgl}
            reduzirMovimento={reduzirMovimento}
            onInicio={inicio}
            onLivre={abrirLivre}
          />
        )}
      </main>

      {/* o rodapé institucional fica só na página inicial: no laboratório, a mesa ocupa a tela */}
      {tela.tipo === 'inicio' && (
        <footer className="rodape-inst">
          <img
            className="rodape-inst__logo logo--branca"
            src="/marca/unirv-vertical-preto.webp"
            alt="Universidade de Rio Verde (UniRV)"
            width={91}
            height={96}
            loading="lazy"
          />
          <div>
            <p>
              <strong>Universidade de Rio Verde (UniRV)</strong>
            </p>
            <p>Projeto acadêmico da disciplina Desenvolvimento de Software para Concorrência.</p>
          </div>
        </footer>
      )}
    </>
  );
}
