import { ChevronRight, Coffee, History, OctagonX, Scale, Table2, Info, X } from 'lucide-react';
import { lazy, Suspense, useEffect, useState } from 'react';
import {
  estaBloqueado,
  NOMES_ESTRATEGIA,
  NUM_FILOSOFOS,
  novaSemente,
  proximoAleatorio,
  proximoCircular,
  type Estrategia,
  type ModoEscalonador,
} from '../engine';
import type { Cenario } from '../content/cenarios';
import { descreverEvento, dicaAtual } from '../content/textos';
import { CHAVE_INTRO, gravar, ler } from '../state/armazenamento';
import { useSimulacao } from '../state/useSimulacao';
import { expressaoDe } from '../content/bonecos';
import Avatar from './Avatar';
import CartaoCenario from './CartaoCenario';
import Comparacao from './Comparacao';
import Controles from './Controles';
import { COR_FILOSOFO } from './cores';
import { Termo } from './Glossario';
import Historico from './Historico';
import MesaTexto from './MesaTexto';
import PainelCodigo, { type Aba } from './PainelCodigo';

const Mesa3D = lazy(() => import('../scene/Mesa3D'));

type Tema = 'taverna' | 'salao';
const CHAVE_TEMA = 'jdf.tema.v1';

export type ModoLab = { tipo: 'cenario'; cenario: Cenario } | { tipo: 'livre'; estrategia: Estrategia };

interface Props {
  modo: ModoLab;
  webgl: boolean;
  reduzirMovimento: boolean;
  onInicio: () => void;
  onLivre: (estrategia: Estrategia) => void;
}

const ESTRATEGIAS: Estrategia[] = ['ingenua', 'parimpar', 'trylock'];
type AbaDetalhe = 'historico' | 'texto' | 'comparar';

export default function Laboratorio({ modo, webgl, reduzirMovimento, onInicio, onLivre }: Props) {
  const cenario = modo.tipo === 'cenario' ? modo.cenario : null;
  const sim = useSimulacao(cenario ? cenario.estrategia : (modo as { estrategia: Estrategia }).estrategia);
  const { rodada, mesaExibida, ultimoEvento, inspecionar, darPasso: darPassoSim, reiniciar: reiniciarSim } = sim;

  const [rodando, setRodando] = useState(false);
  const [velocidade, setVelocidade] = useState(1000);
  const [aba, setAba] = useState<Aba>('blocos');
  const [abaDetalhe, setAbaDetalhe] = useState<AbaDetalhe>(webgl ? 'historico' : 'texto');
  const [modoEsc, setModoEsc] = useState<ModoEscalonador>('circular');
  const [semente, setSemente] = useState(novaSemente);
  const [seguir, setSeguir] = useState(true);
  const [introVista, setIntroVista] = useState(() => ler(CHAVE_INTRO, false));
  const [tema, setTema] = useState<Tema>(() => ler<Tema>(CHAVE_TEMA, 'taverna'));

  const passoAtual = rodada.mesa.passo;
  const visualizando = rodada.visualizando !== null;
  const duracao = reduzirMovimento ? 0 : Math.min(0.8, (velocidade * 0.7) / 1000);

  /* ---------- quem age no próximo passo ---------- */
  let proximo: number | null = null;
  if (!visualizando) {
    if (cenario) proximo = passoAtual < cenario.turnos.length ? cenario.turnos[passoAtual] : null;
    else
      proximo =
        modoEsc === 'circular'
          ? proximoCircular(rodada.mesa, rodada.eventos.at(-1)?.filosofo ?? null)
          : proximoAleatorio(rodada.mesa, semente);
  }

  let aviso: string | null = null;
  if (visualizando) aviso = 'Você está vendo um passo anterior. Volte ao passo atual para continuar.';
  else if (cenario && proximo === null) aviso = 'Fim da simulação. Volte a qualquer passo pela linha do tempo ou reinicie.';
  else if (!cenario && rodada.mesa.impasse)
    aviso = 'Impasse: nenhum filósofo consegue avançar. Reinicie, ou use “Dar a vez” para ver que ele continua aguardando.';

  const darPasso = (p: number) => {
    if (seguir) inspecionar(p);
    darPassoSim(p, rodada.geracao);
  };

  /** Simulação pronta: ir para qualquer passo reconstrói a mesa de forma determinística. */
  const irPara = (n: number) => {
    if (!cenario) return;
    setRodando(false);
    reiniciarSim(cenario.estrategia, cenario.turnos.slice(0, n));
  };

  const reiniciar = () => {
    setRodando(false);
    reiniciarSim(rodada.estrategia, []);
  };

  /* ---------- reprodução automática: mesma operação do botão de passo ---------- */
  useEffect(() => {
    if (!rodando) return;
    if (proximo === null || (!cenario && rodada.mesa.impasse)) {
      setRodando(false);
      return;
    }
    const geracao = rodada.geracao;
    const alvo = proximo;
    const t = window.setTimeout(() => {
      if (seguir) inspecionar(alvo);
      darPassoSim(alvo, geracao);
    }, velocidade);
    return () => window.clearTimeout(t); // reiniciar/trocar/sair cancela o passo pendente
  }, [rodando, proximo, cenario, rodada.mesa, rodada.geracao, velocidade, seguir, inspecionar, darPassoSim]);

  const podeAvancar = proximo !== null && !(!cenario && rodada.mesa.impasse);

  /* ---------- atalhos de teclado ---------- */
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      const alvo = e.target as HTMLElement;
      if (alvo.closest('button, input, select, textarea, a, summary, [role="dialog"]')) return;
      if (e.key === ' ') {
        e.preventDefault();
        if (podeAvancar || rodando) setRodando((r) => !r);
      } else if (e.key === 'ArrowRight' && podeAvancar && !rodando && proximo !== null) {
        darPasso(proximo);
      } else if (e.key === 'ArrowLeft' && cenario && passoAtual > 0 && !rodando) {
        irPara(passoAtual - 1);
      } else if (e.key.toLowerCase() === 'r') {
        reiniciar();
      }
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  });

  const escolherEstrategia = (e: Estrategia) => {
    if (e === rodada.estrategia) return;
    setRodando(false);
    reiniciarSim(e, []);
  };

  const clicarFilosofo = (i: number) => {
    inspecionar(i);
    setSeguir(false);
  };

  const cadeia = mesaExibida.impasse;
  const seguirCadeia = () => {
    if (!cadeia) return;
    const pos = cadeia.indexOf(rodada.inspecionado);
    clicarFilosofo(cadeia[(pos + 1) % cadeia.length]);
  };

  const ultimoAtor = ultimoEvento?.filosofo ?? null;
  const dica = ultimoEvento ? dicaAtual(ultimoEvento, mesaExibida) : null;
  const aguardaInspecionado = mesaExibida.filosofos[rodada.inspecionado].aguardando;

  return (
    <div className="lab">
      {/* ---------- cabeçalho ---------- */}
      <header className="lab__cabecalho">
        <nav aria-label="Você está em" className="trilha-nav">
          <button type="button" className="link" onClick={onInicio}>
            Simulações
          </button>
          <ChevronRight size={14} aria-hidden="true" />
          <span aria-current="page">{cenario ? cenario.titulo : 'Simulação livre'}</span>
        </nav>
        <div className="lab__titulo-linha">
          <div>
            <h1>{cenario ? cenario.titulo : 'Simulação livre'}</h1>
            <p className="lab__resumo">
              {cenario ? cenario.resumo : 'Escolha a estratégia e quem age em cada passo. Tente provocar ou evitar um impasse.'}
            </p>
          </div>
          <div className="lab__estrategia">
            {cenario ? (
              <>
                <span className="etiqueta etiqueta--neutra">Estratégia: {NOMES_ESTRATEGIA[cenario.estrategia].curto}</span>
                <button type="button" className="link" onClick={() => onLivre(cenario.estrategia)}>
                  Abrir na simulação livre
                </button>
              </>
            ) : (
              <div className="segmentado segmentado--largo" role="radiogroup" aria-label="Estratégia">
                {ESTRATEGIAS.map((e) => (
                  <button
                    key={e}
                    type="button"
                    role="radio"
                    aria-checked={rodada.estrategia === e}
                    className={`segmentado__opcao ${rodada.estrategia === e ? 'segmentado__opcao--ativa' : ''}`}
                    onClick={() => escolherEstrategia(e)}
                  >
                    {NOMES_ESTRATEGIA[e].curto}
                  </button>
                ))}
              </div>
            )}
            <p className="lab__estrategia-nome">{NOMES_ESTRATEGIA[rodada.estrategia].completo}</p>
            <p className="selo-simulacao">
              <Coffee size={14} aria-hidden="true" />
              <Termo id="simulacao">Simulação passo a passo de um exemplo em Java</Termo>
            </p>
          </div>
        </div>
      </header>

      {!introVista && (
        <section className="aviso aviso--info intro" aria-label="Regra da mesa">
          <Info size={18} aria-hidden="true" className="intro__icone" />
          <p>
            <strong>Regra da mesa:</strong> cinco filósofos (P0–P4) e cinco garfos (G0–G4), um entre cada par de vizinhos. Para
            comer, cada filósofo precisa dos <strong>dois garfos ao seu lado</strong>. Para Pi, o esquerdo é Gi e o direito é
            G(i+1).
          </p>
          <button
            type="button"
            className="botao botao--icone botao--fantasma-claro"
            aria-label="Fechar aviso"
            onClick={() => {
              setIntroVista(true);
              gravar(CHAVE_INTRO, true);
            }}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </section>
      )}

      <div className="lab__grade">
        {/* ---------- coluna da mesa ---------- */}
        <div className="lab__coluna">
          <section className="cartao cartao--mesa" aria-label="Mesa">
            {visualizando && (
              <div className="aviso aviso--alerta aviso--linha">
                <History size={16} aria-hidden="true" />
                Vendo o passo {rodada.visualizando} de {rodada.mesa.passo}.
                <button type="button" className="link" onClick={() => sim.visualizar(null)}>
                  Voltar ao passo atual
                </button>
              </div>
            )}
            <div className="foco">
              <span>
                Inspecionando
                <Avatar filosofo={rodada.inspecionado} expressao={expressaoDe(mesaExibida, rodada.inspecionado)} tamanho={30} />
                <strong className="foco__chip" style={{ background: COR_FILOSOFO[rodada.inspecionado] }}>
                  P{rodada.inspecionado}
                </strong>
              </span>
              <span>
                Último a agir
                {ultimoAtor === null ? (
                  <span className="foco__vazio">—</span>
                ) : (
                  <>
                  <Avatar filosofo={ultimoAtor} expressao={expressaoDe(mesaExibida, ultimoAtor)} tamanho={30} />
                  <button
                    type="button"
                    className="foco__chip foco__chip--botao"
                    style={{ background: COR_FILOSOFO[ultimoAtor] }}
                    onClick={() => clicarFilosofo(ultimoAtor)}
                    title="Inspecionar quem agiu por último"
                  >
                    P{ultimoAtor}
                  </button>
                  </>
                )}
              </span>
              <label className="interruptor">
                <input type="checkbox" checked={seguir} onChange={(e) => setSeguir(e.target.checked)} />
                <span className="interruptor__trilho" aria-hidden="true" />
                Seguir quem age
              </label>
              <label className="foco__tema">
                Tema
                <select
                  value={tema}
                  onChange={(e) => {
                    const t = e.target.value as Tema;
                    setTema(t);
                    gravar(CHAVE_TEMA, t);
                  }}
                >
                  <option value="taverna">Taverna</option>
                  <option value="salao">Salão clássico</option>
                </select>
              </label>
            </div>
            {webgl ? (
              <Suspense fallback={<div className="mesa3d mesa3d--carregando">Preparando a mesa…</div>}>
                <Mesa3D
                  mesa={mesaExibida}
                  inspecionado={rodada.inspecionado}
                  ultimoEvento={ultimoEvento}
                  duracao={duracao}
                  tema={tema}
                  onFilosofo={clicarFilosofo}
                  onGarfo={() => {}}
                />
              </Suspense>
            ) : (
              <div className="aviso aviso--info">
                A mesa 3D precisa de WebGL, indisponível neste navegador. A mesa em texto abaixo mostra as mesmas informações.
                <MesaTexto mesa={mesaExibida} inspecionado={rodada.inspecionado} onFilosofo={clicarFilosofo} />
              </div>
            )}
            <ul className="legenda-mesa" aria-label="Legenda da mesa">
              <li>
                <span className="legenda-mesa__anel" style={{ '--c': '#3b82f6' } as React.CSSProperties} />
                <span className="legenda-mesa__anel" style={{ '--c': '#f5a524' } as React.CSSProperties} />
                <span className="legenda-mesa__anel" style={{ '--c': '#22c55e' } as React.CSSProperties} />
                <strong>anel</strong> = estado (livre, esperando, comendo)
              </li>
              <li>
                <span className="legenda-mesa__garfo" /> <strong>garfo colorido</strong> = em posse de quem tem essa cor
              </li>
              <li>
                <span className="legenda-mesa__tracejado" /> <strong>tracejado</strong> = quer esse garfo
              </li>
              <li>
                <span className="legenda-mesa__balao">!</span> <strong>balão</strong> = bloqueado esperando
              </li>
              <li>
                <span className="legenda-mesa__barra" /> <strong>barra</strong> = saciedade
              </li>
            </ul>
          </section>

          <Controles
            proximoAtor={proximo}
            podeAvancar={podeAvancar}
            podeVoltar={passoAtual > 0}
            rodando={rodando}
            velocidade={velocidade}
            aviso={aviso}
            onAvancar={() => proximo !== null && darPasso(proximo)}
            onVoltar={cenario ? () => irPara(passoAtual - 1) : undefined}
            onAlternar={() => setRodando((r) => !r)}
            onReiniciar={reiniciar}
            onVelocidade={setVelocidade}
            linhaDoTempo={
              cenario
                ? {
                    total: cenario.turnos.length,
                    eventos: rodada.eventos,
                    marcos: Object.keys(cenario.notas).map(Number),
                    onIrPara: irPara,
                  }
                : undefined
            }
            livre={
              cenario
                ? undefined
                : {
                    modo: modoEsc,
                    semente,
                    podeDarVez: !visualizando,
                    filosofos: Array.from({ length: NUM_FILOSOFOS }, (_, k) => ({
                      expressao: expressaoDe(mesaExibida, k),
                      bloqueado: estaBloqueado(mesaExibida, k),
                    })),
                    onModo: setModoEsc,
                    onNovaSemente: () => setSemente(novaSemente()),
                    onDarVez: (k: number) => darPasso(k),
                  }
            }
          />

          <section className="cartao ultima-acao" aria-label="Última ação">
            <h2 className="cartao__subtitulo">Última ação</h2>
            <div aria-live="polite">
              {ultimoEvento ? (
                <p className="ultima-acao__frase">
                  <span className="etiqueta etiqueta--neutra">Passo {ultimoEvento.passo}</span> {descreverEvento(ultimoEvento)}
                  {dica && <span className="ultima-acao__dica"> {dica}</span>}
                </p>
              ) : (
                <p className="ultima-acao__frase">Mesa pronta. Todos estão pensando e os cinco garfos estão livres.</p>
              )}
            </div>
            {cadeia && (
              <div className="impasse" role="alert">
                <OctagonX size={18} aria-hidden="true" />
                <div>
                  <strong>Impasse: espera circular</strong>
                  <p className="impasse__cadeia">
                    {cadeia.map((p) => `P${p}`).join(' → ')} → P{cadeia[0]}
                  </p>
                  <p>
                    P{rodada.inspecionado} aguarda G{aguardaInspecionado ?? '?'}
                    {aguardaInspecionado !== null && `, que está com P${mesaExibida.donos[aguardaInspecionado]}`}.{' '}
                    <button type="button" className="link" onClick={seguirCadeia}>
                      Seguir a cadeia
                    </button>
                  </p>
                </div>
              </div>
            )}
            <dl className="metricas">
              <div>
                <dt>Refeições</dt>
                <dd>{mesaExibida.refeicoesTotais}</dd>
              </div>
              <div>
                <dt>Passos sem refeição</dt>
                <dd>{mesaExibida.passosDesdeRefeicao}</dd>
              </div>
              <div>
                <dt>Tentativas falhas</dt>
                <dd>{mesaExibida.falhasDesdeRefeicao}</dd>
              </div>
            </dl>
          </section>
        </div>

        {/* ---------- coluna da narração e do código ---------- */}
        <div className="lab__coluna">
          {cenario && <CartaoCenario cenario={cenario} passo={passoAtual} />}
          <PainelCodigo
            mesa={mesaExibida}
            inspecionado={rodada.inspecionado}
            ultimoEvento={ultimoEvento}
            aba={aba}
            onAba={setAba}
            onInspecionar={clicarFilosofo}
          />
        </div>
      </div>

      {/* ---------- histórico, mesa em texto e comparação ---------- */}
      <section className="cartao lab__detalhes" aria-label="Detalhes da rodada">
        <div className="abas" role="tablist" aria-label="Detalhes">
          {(
            [
              ['historico', 'Histórico', History],
              ['texto', 'Mesa em texto', Table2],
              ['comparar', 'Comparar estratégias', Scale],
            ] as const
          ).map(([id, rotulo, Icone]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={abaDetalhe === id}
              className={`aba ${abaDetalhe === id ? 'aba--ativa' : ''}`}
              onClick={() => setAbaDetalhe(id)}
            >
              <Icone size={16} aria-hidden="true" /> {rotulo}
            </button>
          ))}
        </div>
        <div role="tabpanel" className="lab__detalhes-corpo">
          {abaDetalhe === 'historico' && (
            <Historico
              eventos={rodada.eventos}
              visualizando={rodada.visualizando}
              onVisualizar={(p) => (cenario ? irPara(p ?? rodada.eventos.length) : sim.visualizar(p))}
            />
          )}
          {abaDetalhe === 'texto' && (
            <MesaTexto mesa={mesaExibida} inspecionado={rodada.inspecionado} onFilosofo={clicarFilosofo} />
          )}
          {abaDetalhe === 'comparar' && (
            <Comparacao estrategia={rodada.estrategia} turnos={rodada.turnos} eventos={rodada.eventos} />
          )}
        </div>
      </section>
    </div>
  );
}
