import { ArrowRight, CircleCheck, Lock, Play, RefreshCw, Sparkles, type LucideIcon } from 'lucide-react';
import { NOMES_ESTRATEGIA } from '../engine';
import type { Expressao } from '../content/bonecos';
import { CENARIOS, type Cenario } from '../content/cenarios';
import Avatar from './Avatar';

interface Props {
  onAbrir: (id: string) => void;
  onLivre: () => void;
}

const DESFECHO: Record<Cenario['desfecho'], { rotulo: string; icone: LucideIcon; classe: string }> = {
  impasse: { rotulo: 'Termina em impasse', icone: Lock, classe: 'etiqueta--erro' },
  refeicao: { rotulo: 'Alguém come', icone: CircleCheck, classe: 'etiqueta--ok' },
  livelock: { rotulo: 'Livelock', icone: RefreshCw, classe: 'etiqueta--alerta' },
};

export default function Galeria({ onAbrir, onLivre }: Props) {
  return (
    <div className="galeria">
      <section className="galeria__intro">
        <ul className="elenco" aria-label="Os cinco filósofos">
          {(['pensando', 'tentando', 'comendo', 'aguardando', 'devolvendo'] as Expressao[]).map((e, i) => (
            <li key={i}>
              <Avatar filosofo={i} expressao={e} tamanho={64} />
              <span>P{i}</span>
            </li>
          ))}
        </ul>
        <p className="sobretitulo">Concorrência na prática</p>
        <h1>O Jantar dos Filósofos, passo a passo</h1>
        <p className="galeria__lead">
          Cinco filósofos são cinco <strong>threads</strong>. Cinco garfos são cinco <strong>locks</strong>. Escolha uma
          simulação pronta e acompanhe, a cada passo, quem agiu, qual instrução executou e por que o garfo mudou de mão.
        </p>
      </section>

      <h2 className="galeria__titulo">Simulações prontas</h2>
      <ul className="galeria__lista">
        {CENARIOS.map((c, k) => {
          const d = DESFECHO[c.desfecho];
          const Icone = d.icone;
          return (
            <li key={c.id}>
              <button type="button" className="cartao cartao-cenario-item" onClick={() => onAbrir(c.id)}>
                <span className="cartao-cenario-item__topo">
                  <span className="etiqueta">{String(k + 1).padStart(2, '0')}</span>
                  <span className="etiqueta etiqueta--neutra">{NOMES_ESTRATEGIA[c.estrategia].curto}</span>
                  <span className={`etiqueta ${d.classe}`}>
                    <Icone size={13} aria-hidden="true" /> {d.rotulo}
                  </span>
                </span>
                <span className="cartao-cenario-item__titulo">{c.titulo}</span>
                <span className="cartao-cenario-item__resumo">{c.resumo}</span>
                <span className="cartao-cenario-item__rodape">
                  <span>{c.turnos.length} passos</span>
                  <span className="cartao-cenario-item__acao">
                    <Play size={15} aria-hidden="true" /> Assistir
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <section className="cartao livre">
        <span className="livre__icone" aria-hidden="true">
          <Sparkles size={22} />
        </span>
        <div>
          <h2>Simulação livre</h2>
          <p>Escolha a estratégia e quem age em cada passo, ou deixe o escalonador decidir em ordem circular ou aleatória.</p>
        </div>
        <button type="button" className="botao botao--secundario" onClick={onLivre}>
          Abrir <ArrowRight size={16} aria-hidden="true" />
        </button>
      </section>
    </div>
  );
}
