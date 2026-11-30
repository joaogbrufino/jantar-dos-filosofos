import { useEffect, useState } from 'react';
import type { Estrategia } from '../engine';
import { MISSOES, type Missao } from '../content/missoes';
import { CHAVE_PROGRESSO, gravar, ler, type Progresso } from '../state/armazenamento';
import { temWebGL } from '../scene/webgl';
import { ProvedorGlossario, useGlossario } from './Glossario';
import Laboratorio, { type ModoLab } from './Laboratorio';
import Trilha from './Trilha';

type Tela = { tipo: 'trilha' } | { tipo: 'lab'; modo: ModoLab; chave: number };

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
  const [tela, setTela] = useState<Tela>({ tipo: 'trilha' });
  const [progresso, setProgresso] = useState<Progresso>(() => ler(CHAVE_PROGRESSO, { concluidas: [], etapas: {} }));
  const [pausada, setPausada] = useState<Missao | null>(null);
  const [webgl] = useState(temWebGL);
  const reduzirMovimento = usePrefereMovimentoReduzido();
  const abrirGlossario = useGlossario();

  useEffect(() => {
    gravar(CHAVE_PROGRESSO, progresso);
  }, [progresso]);
  useEffect(() => {
    // em navegadores recentes scrollTo devolve uma Promise: não pode ser o retorno do efeito
    void window.scrollTo({ top: 0 });
  }, [tela]);

  const irPara = (modo: ModoLab) => setTela({ tipo: 'lab', modo, chave: Date.now() });

  const abrirMissao = (id: string, etapa?: number) => {
    const missao = MISSOES.find((m) => m.id === id)!;
    const salva = progresso.etapas[id] ?? 0;
    const concluida = progresso.concluidas.includes(id);
    const inicio = etapa ?? (concluida || salva >= missao.etapas.length ? 0 : salva);
    setPausada(null);
    irPara({ tipo: 'missao', missao, etapaInicial: inicio });
  };

  const explorar = (estrategia: Estrategia = 'ingenua') => irPara({ tipo: 'exploracao', estrategia });

  const salvarEtapa = (id: string, etapa: number) => {
    const missao = MISSOES.find((m) => m.id === id)!;
    setProgresso((p) => ({
      concluidas: etapa >= missao.etapas.length && !p.concluidas.includes(id) ? [...p.concluidas, id] : p.concluidas,
      etapas: { ...p.etapas, [id]: etapa },
    }));
  };

  const naTrilha = tela.tipo === 'trilha';
  const explorando = tela.tipo === 'lab' && tela.modo.tipo === 'exploracao';

  return (
    <>
      <a className="pular" href="#conteudo">
        Pular para o conteúdo
      </a>
      <header className="topo">
        <button type="button" className="marca" onClick={() => setTela({ tipo: 'trilha' })}>
          <span className="marca__icone" aria-hidden="true">
            🍝
          </span>
          Mesa dos Filósofos
        </button>
        <nav aria-label="Principal" className="topo__nav">
          <button type="button" className={`topo__link ${naTrilha ? 'topo__link--ativo' : ''}`} aria-current={naTrilha ? 'page' : undefined} onClick={() => setTela({ tipo: 'trilha' })}>
            Trilha
          </button>
          <button type="button" className={`topo__link ${explorando ? 'topo__link--ativo' : ''}`} aria-current={explorando ? 'page' : undefined} onClick={() => explorar()}>
            Explorar a mesa
          </button>
          <button type="button" className="topo__link" onClick={() => abrirGlossario()}>
            Glossário
          </button>
        </nav>
      </header>

      <main id="conteudo">
        {tela.tipo === 'trilha' ? (
          <Trilha progresso={progresso} onAbrirMissao={(id) => abrirMissao(id)} onExplorar={() => explorar()} />
        ) : (
          <Laboratorio
            key={tela.chave}
            modo={tela.modo}
            missaoPausada={pausada}
            webgl={webgl}
            reduzirMovimento={reduzirMovimento}
            onSalvarEtapa={salvarEtapa}
            onTrocarEstrategiaNaMissao={(missao, estrategia) => {
              setPausada(missao);
              explorar(estrategia);
            }}
            onRetomar={() => pausada && abrirMissao(pausada.id, progresso.etapas[pausada.id] ?? 0)}
            onAbrirMissao={(id) => abrirMissao(id)}
            onExplorar={(e) => explorar(e)}
            onTrilha={() => setTela({ tipo: 'trilha' })}
          />
        )}
      </main>

      <footer className="rodape">
        Simulação didática: o código Java é exibido, não executado. A ordem dos turnos é escolhida pela missão ou pelo escalonador
        didático e não representa o escalonador da JVM.
      </footer>
    </>
  );
}
