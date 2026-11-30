import { ArrowLeft, ArrowRight, Check, Compass, X } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

/** Um passo do tour: destaca o elemento `alvo` (seletor CSS) e explica para que ele serve. */
export interface PassoTour {
  alvo: string;
  titulo: string;
  texto: string;
}

const CHAVE_VISTO = 'jdf.tour.v1';
const FOLGA = 8; // espaço entre o elemento e o recorte do destaque
const LARGURA_BALAO = 340;

type Retangulo = { top: number; left: number; width: number; height: number };

function lerVisto() {
  try {
    return localStorage.getItem(CHAVE_VISTO) === '1';
  } catch {
    return false;
  }
}
function marcarVisto() {
  try {
    localStorage.setItem(CHAVE_VISTO, '1');
  } catch {
    /* sem armazenamento: o botão só continua destacado */
  }
}

/**
 * Botão "Conhecer a plataforma" + tour guiado seção por seção.
 * Cada passo escurece a tela, recorta a seção explicada e mostra um balão ao lado.
 * Teclado: → / Enter avança, ← volta, Esc fecha.
 */
export default function Tour({ passos, reduzirMovimento }: { passos: PassoTour[]; reduzirMovimento: boolean }) {
  const [aberto, setAberto] = useState(false);
  const [indice, setIndice] = useState(0);
  const [visto, setVisto] = useState(lerVisto);
  const botaoRef = useRef<HTMLButtonElement>(null);

  // só os passos cujo alvo existe na tela atual (ex.: a narração só aparece nas simulações prontas)
  const [disponiveis, setDisponiveis] = useState<PassoTour[]>([]);

  const abrir = () => {
    setDisponiveis(passos.filter((p) => document.querySelector(p.alvo)));
    setIndice(0);
    setAberto(true);
  };
  const fechar = useCallback(() => {
    setAberto(false);
    setVisto(true);
    marcarVisto();
    botaoRef.current?.focus();
  }, []);

  return (
    <>
      <button
        ref={botaoRef}
        type="button"
        className={`topo__link tour-botao ${visto ? '' : 'tour-botao--novo'}`}
        onClick={abrir}
        aria-haspopup="dialog"
      >
        <Compass size={16} aria-hidden="true" /> Conhecer a plataforma
      </button>
      {aberto && disponiveis.length > 0 && (
        <Guia
          passos={disponiveis}
          indice={indice}
          onIr={setIndice}
          onFechar={fechar}
          reduzirMovimento={reduzirMovimento}
        />
      )}
    </>
  );
}

function Guia({
  passos,
  indice,
  onIr,
  onFechar,
  reduzirMovimento,
}: {
  passos: PassoTour[];
  indice: number;
  onIr: (i: number) => void;
  onFechar: () => void;
  reduzirMovimento: boolean;
}) {
  const passo = passos[indice];
  const ultimo = indice === passos.length - 1;
  const [rect, setRect] = useState<Retangulo | null>(null);
  const balaoRef = useRef<HTMLDivElement>(null);
  const [tamBalao, setTamBalao] = useState({ w: LARGURA_BALAO, h: 180 });

  // leva a seção para a tela e acompanha rolagem/redimensionamento enquanto o passo está aberto
  useLayoutEffect(() => {
    const el = document.querySelector<HTMLElement>(passo.alvo);
    if (!el) return;
    const alto = el.getBoundingClientRect().height > window.innerHeight * 0.7;
    el.scrollIntoView({ block: alto ? 'start' : 'center', behavior: reduzirMovimento ? 'auto' : 'smooth' });
    const medir = () => {
      // recorta pela parte visível: janela e contêineres com rolagem (ex.: a lateral fixa)
      const b = el.getBoundingClientRect();
      // o topo fixo cobre a página: fora dele, o destaque começa abaixo dele
      const topoFixo = el.closest('.topo') ? 0 : (document.querySelector('.topo')?.getBoundingClientRect().bottom ?? 0);
      let top = Math.max(b.top, topoFixo + FOLGA);
      let left = Math.max(b.left, 0);
      let bottom = Math.min(b.bottom, window.innerHeight);
      let right = Math.min(b.right, window.innerWidth);
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
        const cs = getComputedStyle(p);
        if (/(auto|scroll|hidden)/.test(cs.overflowY + cs.overflowX)) {
          const c = p.getBoundingClientRect();
          top = Math.max(top, c.top);
          left = Math.max(left, c.left);
          bottom = Math.min(bottom, c.bottom);
          right = Math.min(right, c.right);
        }
      }
      const r = { top, left, width: Math.max(right - left, 0), height: Math.max(bottom - top, 0) };
      setRect((ant) =>
        ant && ant.top === r.top && ant.left === r.left && ant.width === r.width && ant.height === r.height
          ? ant
          : { top: r.top, left: r.left, width: r.width, height: r.height },
      );
    };
    medir();
    // rolagem (inclusive da lateral fixa), redimensionamento e mudanças de layout reposicionam o destaque;
    // o intervalo cobre a rolagem suave e janelas em segundo plano, onde requestAnimationFrame para
    window.addEventListener('scroll', medir, { capture: true, passive: true });
    window.addEventListener('resize', medir);
    const intervalo = window.setInterval(medir, 100);
    return () => {
      window.removeEventListener('scroll', medir, { capture: true });
      window.removeEventListener('resize', medir);
      window.clearInterval(intervalo);
    };
  }, [passo.alvo, reduzirMovimento]);

  // foco no balão a cada passo, para leitores de tela anunciarem o conteúdo
  useEffect(() => {
    balaoRef.current?.focus({ preventScroll: true });
    const b = balaoRef.current?.getBoundingClientRect();
    if (b) setTamBalao({ w: b.width, h: b.height });
  }, [indice]);

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onFechar();
      else if (e.key === 'ArrowRight' || (e.key === 'Enter' && document.activeElement === balaoRef.current)) {
        e.preventDefault();
        if (ultimo) onFechar();
        else onIr(indice + 1);
      } else if (e.key === 'ArrowLeft' && indice > 0) {
        e.preventDefault();
        onIr(indice - 1);
      } else if (e.key === 'Tab') {
        // mantém o foco dentro do balão
        const foc = balaoRef.current?.querySelectorAll<HTMLElement>('button');
        if (!foc?.length) return;
        const primeiro = foc[0];
        const final = foc[foc.length - 1];
        if (e.shiftKey && document.activeElement === primeiro) {
          e.preventDefault();
          final.focus();
        } else if (!e.shiftKey && document.activeElement === final) {
          e.preventDefault();
          primeiro.focus();
        }
      }
    };
    window.addEventListener('keydown', tecla, true);
    return () => window.removeEventListener('keydown', tecla, true);
  }, [indice, ultimo, onIr, onFechar]);

  // posição do balão: abaixo, acima, à direita ou à esquerda — onde houver espaço
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const margem = 12;
  let pos = { top: vh / 2 - tamBalao.h / 2, left: vw / 2 - tamBalao.w / 2 };
  let lado: 'baixo' | 'cima' | 'direita' | 'esquerda' | 'centro' = 'centro';
  if (rect) {
    const r = { top: rect.top - FOLGA, left: rect.left - FOLGA, bottom: rect.top + rect.height + FOLGA, right: rect.left + rect.width + FOLGA };
    const centroX = Math.min(Math.max(rect.left + rect.width / 2 - tamBalao.w / 2, margem), vw - tamBalao.w - margem);
    const centroY = Math.min(Math.max(rect.top + rect.height / 2 - tamBalao.h / 2, margem), vh - tamBalao.h - margem);
    if (vh - r.bottom >= tamBalao.h + margem * 2) {
      lado = 'baixo';
      pos = { top: r.bottom + margem, left: centroX };
    } else if (r.top >= tamBalao.h + margem * 2) {
      lado = 'cima';
      pos = { top: r.top - tamBalao.h - margem, left: centroX };
    } else if (vw - r.right >= tamBalao.w + margem * 2) {
      lado = 'direita';
      pos = { top: centroY, left: r.right + margem };
    } else if (r.left >= tamBalao.w + margem * 2) {
      lado = 'esquerda';
      pos = { top: centroY, left: r.left - tamBalao.w - margem };
    } else {
      // seção maior que a tela: balão no canto inferior, por cima do destaque
      pos = { top: vh - tamBalao.h - margem, left: centroX };
    }
  }

  return (
    <div className="tour" role="presentation">
      {/* clique fora não fecha: evita perder o tour por engano; há botão e Esc para sair */}
      <div className="tour__bloqueio" />
      {rect && (
        <div
          className="tour__destaque"
          aria-hidden="true"
          style={{ top: rect.top - FOLGA, left: rect.left - FOLGA, width: rect.width + FOLGA * 2, height: rect.height + FOLGA * 2 }}
        />
      )}
      <div
        ref={balaoRef}
        key={indice}
        className={`tour__balao tour__balao--${lado}`}
        style={{
          // sempre dentro da janela, mesmo durante a rolagem até a seção
          top: Math.min(Math.max(pos.top, margem), vh - tamBalao.h - margem),
          left: Math.min(Math.max(pos.left, margem), vw - tamBalao.w - margem),
          width: Math.min(LARGURA_BALAO, vw - margem * 2),
        }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-titulo"
        aria-describedby="tour-texto"
        tabIndex={-1}
      >
        <div className="tour__topo">
          <span className="tour__contagem">
            {indice + 1} de {passos.length}
          </span>
          <button type="button" className="tour__fechar" onClick={onFechar} aria-label="Fechar apresentação">
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <h2 id="tour-titulo" className="tour__titulo">
          {passo.titulo}
        </h2>
        <p id="tour-texto" className="tour__texto">
          {passo.texto}
        </p>
        <div className="tour__pontos" aria-hidden="true">
          {passos.map((_, k) => (
            <span key={k} className={k === indice ? 'ativo' : k < indice ? 'feito' : ''} />
          ))}
        </div>
        <div className="tour__acoes">
          {indice > 0 ? (
            <button type="button" className="botao botao--secundario botao--pequeno" onClick={() => onIr(indice - 1)}>
              <ArrowLeft size={15} aria-hidden="true" /> Anterior
            </button>
          ) : (
            <button type="button" className="tour__pular" onClick={onFechar}>
              Pular
            </button>
          )}
          <button type="button" className="botao botao--primario botao--pequeno tour__proximo" onClick={() => (ultimo ? onFechar() : onIr(indice + 1))}>
            {ultimo ? (
              <>
                <Check size={15} aria-hidden="true" /> Concluir
              </>
            ) : (
              <>
                Próximo <ArrowRight size={15} aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------- roteiros de cada tela ---------- */
export const TOUR_INICIO: PassoTour[] = [
  {
    alvo: '.galeria__intro',
    titulo: 'Bem-vindo à Mesa dos Filósofos',
    texto: 'Aqui você vê, passo a passo, como threads disputam recursos compartilhados. Vamos conhecer cada parte da plataforma.',
  },
  {
    alvo: '.galeria__visual',
    titulo: 'O problema em uma imagem',
    texto: 'Cinco filósofos (as threads) dividem cinco garfos (os locks). Para comer, cada um precisa dos dois garfos ao seu lado.',
  },
  {
    alvo: '#simulacoes',
    titulo: 'Simulações prontas',
    texto: 'Cada simulação mostra um conceito: deadlock, escalonamento, espera circular, tryLock e livelock. Siga a ordem sugerida.',
  },
  {
    alvo: '.inicio__conceitos',
    titulo: 'Conceitos',
    texto: 'Toque em um termo para abrir a definição no glossário, sem sair da página.',
  },
  {
    alvo: '.topo__nav',
    titulo: 'Navegação',
    texto: 'Volte às simulações, abra a simulação livre para testar suas próprias ordens de execução ou consulte o glossário.',
  },
  {
    alvo: '.tema-cor',
    titulo: 'Claro ou escuro',
    texto: 'Escolha o tema de cores, ou deixe seguir o do seu sistema.',
  },
];

export const TOUR_LAB: PassoTour[] = [
  {
    alvo: '.lab__cabecalho',
    titulo: 'Simulação e estratégia',
    texto: 'Onde você está e qual estratégia os filósofos usam. Em “Explorar livremente” você muda a ordem dos turnos.',
  },
  {
    alvo: '.palco__cena',
    titulo: 'A mesa',
    texto: 'Cada filósofo é uma thread e cada garfo é um lock. As poses, os cartões e as linhas tracejadas mostram quem segura e quem quer cada garfo. Clique em um filósofo para inspecioná-lo.',
  },
  {
    alvo: '.palco__barra',
    titulo: 'Quem você está acompanhando',
    texto: 'Mostra a thread inspecionada e a última que agiu. Com “Seguir quem age”, o código acompanha automaticamente quem executou.',
  },
  {
    alvo: '.evento',
    titulo: 'O que acabou de acontecer',
    texto: 'Uma frase curta descreve o último passo. Quando há impasse, a cadeia de espera aparece aqui.',
  },
  {
    alvo: '.player',
    titulo: 'Controles de execução',
    texto: 'Reproduza, avance um passo por vez ou volte. A linha do tempo leva a qualquer passo. Atalhos: Espaço, ← e →.',
  },
  {
    alvo: '.narracao',
    titulo: 'Narração do instrutor',
    texto: 'O instrutor explica cada passo. Os momentos-chave ficam destacados, e no final aparece a conclusão.',
  },
  {
    alvo: '.indicadores',
    titulo: 'Indicadores',
    texto: 'Refeições, passos sem refeição e tentativas falhas: ajudam a perceber deadlock, livelock e starvation.',
  },
  {
    alvo: '.painel-codigo',
    titulo: 'Código em execução',
    texto: 'Como um depurador: estado de cada thread, a linha que vai executar, valores ao lado da linha e as variáveis. Alterne entre Blocos e Java.',
  },
  {
    alvo: '.lab__detalhes',
    titulo: 'Detalhes da rodada',
    texto: 'O histórico de todos os passos, a mesa em texto e a comparação entre estratégias.',
  },
];
