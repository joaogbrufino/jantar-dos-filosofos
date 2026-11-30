import { BookOpen, LayoutGrid, Sparkles, Utensils } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Estrategia } from '../engine';
import { CENARIOS } from '../content/cenarios';
import { temWebGL } from '../scene/webgl';
import Galeria from './Galeria';
import { ProvedorGlossario, useGlossario } from './Glossario';
import Laboratorio, { type ModoLab } from './Laboratorio';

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
    <ProvedorGlossario>
      <Aplicacao />
    </ProvedorGlossario>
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
        <button type="button" className="marca" onClick={inicio}>
          <span className="marca__icone" aria-hidden="true">
            <Utensils size={18} />
          </span>
          Mesa dos Filósofos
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

      <footer className="rodape">
        Simulação didática: o código Java é exibido, não executado. A ordem dos turnos vem da simulação ou do escalonador didático e
        não representa o escalonador da JVM.
      </footer>
    </>
  );
}
