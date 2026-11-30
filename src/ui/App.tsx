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
        <button type="button" className="marca" onClick={inicio} aria-label="Mesa dos Filósofos, UniRV: ir para o início">
          <img
            className="marca__logo logo--branca"
            src="/marca/unirv-horizontal-preto.webp"
            alt=""
            width={59}
            height={30}
          />
          <span className="marca__divisor" aria-hidden="true" />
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
            <strong>Universidade de Rio Verde (UniRV)</strong> · Projeto acadêmico da disciplina Desenvolvimento de Software para
            Concorrência.
          </p>
        </div>
      </footer>
    </>
  );
}
