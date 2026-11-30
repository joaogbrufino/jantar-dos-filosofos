import { lazy, Suspense, useEffect, useState } from 'react';
import {
  NOMES_ESTRATEGIA,
  novaSemente,
  proximoAleatorio,
  proximoCircular,
  type Estrategia,
  type ModoEscalonador,
} from '../engine';
import { MISSOES, turnosAntesDaEtapa, type Missao } from '../content/missoes';
import { descreverEvento, dicaAtual } from '../content/textos';
import { CHAVE_INTRO, gravar, ler } from '../state/armazenamento';
import { useSimulacao } from '../state/useSimulacao';
import CartaoMissao, { type EstadoApontar } from './CartaoMissao';
import Comparacao from './Comparacao';
import Controles from './Controles';
import { COR_FILOSOFO } from './cores';
import { Termo } from './Glossario';
import Historico from './Historico';
import MesaTexto from './MesaTexto';
import PainelCodigo, { type Aba } from './PainelCodigo';

const Mesa3D = lazy(() => import('../scene/Mesa3D'));

export type ModoLab =
  | { tipo: 'missao'; missao: Missao; etapaInicial: number }
  | { tipo: 'exploracao'; estrategia: Estrategia };

interface Props {
  modo: ModoLab;
  missaoPausada: Missao | null;
  webgl: boolean;
  reduzirMovimento: boolean;
  onSalvarEtapa: (missaoId: string, etapa: number) => void;
  onTrocarEstrategiaNaMissao: (missao: Missao, estrategia: Estrategia) => void;
  onRetomar: () => void;
  onAbrirMissao: (id: string) => void;
  onExplorar: (estrategia: Estrategia) => void;
  onTrilha: () => void;
}

const ESTRATEGIAS: Estrategia[] = ['ingenua', 'parimpar', 'trylock'];
const APONTAR_VAZIO: EstadoApontar = { tentativas: 0, acertou: false, mensagem: null };

export default function Laboratorio(props: Props) {
  const { modo } = props;
  const missao = modo.tipo === 'missao' ? modo.missao : null;
  const estrategiaInicial = missao ? missao.estrategia : (modo as { estrategia: Estrategia }).estrategia;
  const etapaInicial = modo.tipo === 'missao' ? modo.etapaInicial : 0;

  const sim = useSimulacao(estrategiaInicial, missao ? turnosAntesDaEtapa(missao, etapaInicial) : []);
  const { rodada, mesaExibida, ultimoEvento, inspecionar, darPasso: darPassoSim } = sim;

  const [indice, setIndice] = useState(etapaInicial);
  const [apontar, setApontar] = useState<EstadoApontar>(APONTAR_VAZIO);
  const [rodando, setRodando] = useState(false);
  const [velocidade, setVelocidade] = useState(800);
  const [aba, setAba] = useState<Aba>('blocos');
  const [abaInferior, setAbaInferior] = useState<'historico' | 'texto' | 'comparar'>(props.webgl ? 'historico' : 'texto');
  const [modoEsc, setModoEsc] = useState<ModoEscalonador>('circular');
  const [semente, setSemente] = useState(novaSemente);
  const [seguir, setSeguir] = useState(missao !== null);
  const [trocaPendente, setTrocaPendente] = useState<Estrategia | null>(null);
  const [introVista, setIntroVista] = useState(() => ler(CHAVE_INTRO, false));

  const etapa = missao?.etapas[indice];
  const missaoConcluida = missao !== null && indice >= missao.etapas.length;
  const feitos =
    missao && etapa?.tipo === 'executar' ? rodada.turnos.length - turnosAntesDaEtapa(missao, indice).length : 0;
  const ultimoAtor = ultimoEvento?.filosofo ?? null;
  const visualizando = rodada.visualizando !== null;

  /* ---------- quem age no próximo passo ---------- */
  let proximo: number | null = null;
  if (!visualizando) {
    if (missao) {
      if (etapa?.tipo === 'executar' && feitos < etapa.turnos.length) proximo = etapa.turnos[feitos];
    } else {
      proximo =
        modoEsc === 'circular'
          ? proximoCircular(rodada.mesa, rodada.eventos.at(-1)?.filosofo ?? null)
          : proximoAleatorio(rodada.mesa, semente);
    }
  }

  let motivoBloqueio: string | null = null;
  if (visualizando) motivoBloqueio = 'Você está vendo um passo anterior. Volte ao passo atual para continuar.';
  else if (missaoConcluida) motivoBloqueio = 'Missão concluída. Escolha o próximo passo no cartão ao lado.';
  else if (missao && etapa?.tipo !== 'executar') motivoBloqueio = 'Responda à etapa da missão para continuar.';
  else if (missao && proximo === null) motivoBloqueio = 'Etapa concluída: clique em Continuar no cartão da missão.';
  else if (!missao && rodada.mesa.impasse)
    motivoBloqueio = 'Impasse: nenhum filósofo consegue avançar. Reinicie a mesa ou use “Dar a vez” para ver que ele continua aguardando.';

  const darPasso = (p: number) => {
    if (seguir) sim.inspecionar(p);
    sim.darPasso(p, rodada.geracao);
  };

  /* ---------- execução automática: usa a mesma operação do botão de passo ---------- */
  useEffect(() => {
    if (!rodando) return;
    if (proximo === null || rodada.mesa.impasse) {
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
  }, [rodando, proximo, rodada.mesa, rodada.geracao, velocidade, seguir, inspecionar, darPassoSim]);

  const reiniciar = () => {
    setRodando(false);
    sim.reiniciar(rodada.estrategia, missao ? turnosAntesDaEtapa(missao, indice) : []);
  };

  /* ---------- missão ---------- */
  const continuar = () => {
    if (!missao) return;
    const novo = indice + 1;
    setIndice(novo);
    setApontar(APONTAR_VAZIO);
    setRodando(false);
    props.onSalvarEtapa(missao.id, novo);
  };

  const responderApontar = (tipo: 'garfo' | 'filosofo', id: number): boolean => {
    if (etapa?.tipo !== 'apontar' || apontar.acertou) return false;
    if (etapa.alvo.tipo !== tipo) {
      setApontar({ ...apontar, mensagem: `Esta pergunta pede um ${etapa.alvo.tipo === 'garfo' ? 'garfo' : 'filósofo'}.` });
      return true;
    }
    const tentativas = apontar.tentativas + 1;
    if (id === etapa.alvo.id) {
      setApontar({ tentativas, acertou: true, mensagem: etapa.acerto });
    } else {
      const nome = (tipo === 'garfo' ? 'G' : 'P') + id;
      setApontar({
        tentativas,
        acertou: false,
        mensagem: `${nome} não é a resposta. ${etapa.dica}${tentativas >= 2 ? ' O elemento certo agora brilha em amarelo na mesa.' : ''}`,
      });
    }
    return true;
  };

  const pista =
    etapa?.tipo === 'apontar' && !apontar.acertou && apontar.tentativas >= 2 ? etapa.alvo : null;

  const clicarFilosofo = (i: number) => {
    responderApontar('filosofo', i);
    sim.inspecionar(i);
    setSeguir(false);
  };
  const clicarGarfo = (g: number) => {
    responderApontar('garfo', g);
  };

  /* ---------- estratégia ---------- */
  const escolherEstrategia = (e: Estrategia) => {
    if (e === rodada.estrategia) return;
    setRodando(false);
    if (missao && !missaoConcluida) setTrocaPendente(e);
    else if (missao) props.onExplorar(e);
    else sim.reiniciar(e);
  };

  /* ---------- impasse: seguir a cadeia ---------- */
  const cadeia = mesaExibida.impasse;
  const seguirCadeia = () => {
    if (!cadeia) return;
    const pos = cadeia.indexOf(rodada.inspecionado);
    sim.inspecionar(cadeia[(pos + 1) % cadeia.length]);
    setSeguir(false);
  };

  const proximaMissao = missao ? MISSOES.find((m) => m.numero === missao.numero + 1) : undefined;
  const dica = ultimoEvento ? dicaAtual(ultimoEvento, mesaExibida) : null;

  return (
    <div className="lab">
      {/* ---------- barra de contexto ---------- */}
      <section className="lab__barra cartao" aria-label="Contexto">
        <div className="lab__contexto">
          {missao ? (
            <>
              <p className="sobretitulo">
                Missão {missao.numero} de {MISSOES.length}
              </p>
              <h1>{missao.titulo}</h1>
              <p className="lab__objetivo">🎯 {missao.objetivo}</p>
            </>
          ) : (
            <>
              <p className="sobretitulo">Laboratório</p>
              <h1>Exploração livre</h1>
              <p className="lab__objetivo">Escolha a estratégia e quem age em cada passo. Tente provocar (ou evitar) um impasse.</p>
              {props.missaoPausada && (
                <button type="button" className="botao botao--secundario" onClick={props.onRetomar}>
                  ↩ Retomar missão {props.missaoPausada.numero}: {props.missaoPausada.titulo}
                </button>
              )}
            </>
          )}
        </div>
        <div className="lab__estrategia">
          <div className="seletor" role="radiogroup" aria-label="Estratégia">
            {ESTRATEGIAS.map((e) => (
              <button
                key={e}
                type="button"
                role="radio"
                aria-checked={rodada.estrategia === e}
                className={`seletor__opcao ${rodada.estrategia === e ? 'seletor__opcao--ativa' : ''}`}
                onClick={() => escolherEstrategia(e)}
              >
                {NOMES_ESTRATEGIA[e].curto}
              </button>
            ))}
          </div>
          <p className="lab__estrategia-nome">{NOMES_ESTRATEGIA[rodada.estrategia].completo}</p>
          <p className="selo-simulacao">
            ☕ <Termo id="simulacao">Simulação passo a passo de um exemplo em Java</Termo>
          </p>
        </div>
      </section>

      {!introVista && (
        <section className="cartao intro" aria-label="Regra da mesa">
          <p>
            <strong>Regra da mesa:</strong> há cinco filósofos (P0–P4) e cinco garfos (G0–G4), um entre cada par de vizinhos. Cada
            filósofo precisa dos <strong>dois garfos ao seu lado</strong> para comer e devolve os dois depois. Para Pi, o garfo
            esquerdo é Gi e o direito é G(i+1).
          </p>
          <button
            type="button"
            className="botao botao--secundario"
            onClick={() => {
              setIntroVista(true);
              gravar(CHAVE_INTRO, true);
            }}
          >
            Entendi
          </button>
        </section>
      )}

      <div className="lab__grade">
        {/* ---------- coluna da mesa ---------- */}
        <div className="lab__coluna lab__coluna--mesa">
          <section className="cartao cartao--mesa" aria-label="Mesa">
            {visualizando && (
              <div className="aviso aviso--historico">
                Vendo o passo {rodada.visualizando} de {rodada.mesa.passo}.
                <button type="button" className="link" onClick={() => sim.visualizar(null)}>
                  Voltar ao passo atual
                </button>
              </div>
            )}
            <div className="foco">
              <span>
                Inspecionando:{' '}
                <strong className="foco__chip" style={{ background: COR_FILOSOFO[rodada.inspecionado] }}>
                  P{rodada.inspecionado}
                </strong>
              </span>
              <span>
                Último a agir:{' '}
                {ultimoAtor === null ? (
                  '—'
                ) : (
                  <button
                    type="button"
                    className="foco__chip foco__chip--botao"
                    style={{ background: COR_FILOSOFO[ultimoAtor] }}
                    onClick={() => clicarFilosofo(ultimoAtor)}
                    title="Inspecionar quem agiu por último"
                  >
                    P{ultimoAtor}
                  </button>
                )}
              </span>
              <label className="foco__seguir">
                <input type="checkbox" checked={seguir} onChange={(e) => setSeguir(e.target.checked)} /> Seguir quem age
              </label>
            </div>
            {props.webgl ? (
              <Suspense fallback={<div className="mesa3d mesa3d--carregando">Preparando a mesa…</div>}>
                <Mesa3D
                  mesa={mesaExibida}
                  inspecionado={rodada.inspecionado}
                  ultimoAtor={ultimoAtor}
                  reduzirMovimento={props.reduzirMovimento}
                  pista={pista}
                  onFilosofo={clicarFilosofo}
                  onGarfo={clicarGarfo}
                />
              </Suspense>
            ) : (
              <div className="aviso aviso--info">
                A mesa 3D precisa de WebGL, que não está disponível neste navegador. Use a mesa em texto abaixo: ela mostra as
                mesmas informações e responde às perguntas.
                <MesaTexto
                  mesa={mesaExibida}
                  inspecionado={rodada.inspecionado}
                  respondendo={etapa?.tipo === 'apontar' && !apontar.acertou ? etapa.alvo.tipo : null}
                  onFilosofo={clicarFilosofo}
                  onGarfo={clicarGarfo}
                />
              </div>
            )}
          </section>

          <Controles
            proximoAtor={proximo}
            podeAvancar={proximo !== null && !(!missao && rodada.mesa.impasse)}
            motivoBloqueio={motivoBloqueio}
            rodando={rodando}
            velocidade={velocidade}
            onAvancar={() => proximo !== null && darPasso(proximo)}
            onAlternar={() => setRodando((r) => !r)}
            onReiniciar={reiniciar}
            onVelocidade={setVelocidade}
            exploracao={
              missao
                ? undefined
                : {
                    modo: modoEsc,
                    semente,
                    inspecionado: rodada.inspecionado,
                    podeDarVez: !visualizando,
                    onModo: setModoEsc,
                    onNovaSemente: () => setSemente(novaSemente()),
                    onDarVez: () => darPasso(rodada.inspecionado),
                  }
            }
          />

          <section className="cartao ultima-acao" aria-label="Última ação">
            <h2 className="visualmente-oculto">Última ação</h2>
            <div aria-live="polite">
              {ultimoEvento ? (
                <p className="ultima-acao__frase">
                  <strong>Passo {ultimoEvento.passo}</strong> · {descreverEvento(ultimoEvento)}
                  {dica && <span className="ultima-acao__dica"> {dica}</span>}
                </p>
              ) : (
                <p className="ultima-acao__frase">Mesa pronta. Todos estão pensando e os cinco garfos estão livres.</p>
              )}
            </div>
            {cadeia && (
              <div className="impasse" role="alert">
                <strong>⛔ Impasse</strong> — espera circular:{' '}
                {cadeia.map((p) => `P${p}`).join(' → ')} → P{cadeia[0]}
                <p>
                  P{rodada.inspecionado} aguarda G{mesaExibida.filosofos[rodada.inspecionado].aguardando ?? '?'}
                  {mesaExibida.filosofos[rodada.inspecionado].aguardando !== null &&
                    `, que está com P${mesaExibida.donos[mesaExibida.filosofos[rodada.inspecionado].aguardando!]}`}
                  .{' '}
                  <button type="button" className="link" onClick={seguirCadeia}>
                    Seguir a cadeia →
                  </button>
                </p>
              </div>
            )}
            <p className="contador">
              Refeições: <strong>{mesaExibida.refeicoesTotais}</strong> · Passos desde a última refeição:{' '}
              <strong>{mesaExibida.passosDesdeRefeicao}</strong> · Tentativas falhas desde a última refeição:{' '}
              <strong>{mesaExibida.falhasDesdeRefeicao}</strong>
            </p>
          </section>
        </div>

        {/* ---------- coluna da missão e do código ---------- */}
        <div className="lab__coluna lab__coluna--codigo">
          {missao && !missaoConcluida && (
            <CartaoMissao
              missao={missao}
              indice={indice}
              feitos={feitos}
              apontar={apontar}
              proximoAtor={proximo}
              onContinuar={continuar}
              onReiniciarMesa={() => {
                sim.reiniciar(missao.estrategia, []);
                continuar();
              }}
              onExecutarRestante={() => setRodando(true)}
            />
          )}
          {missao && missaoConcluida && (
            <section className="cartao cartao-missao cartao-missao--fim" aria-labelledby="titulo-fim">
              <h2 id="titulo-fim">🎉 Missão {missao.numero} concluída!</h2>
              <p>Você pode revisitar esta missão quando quiser pela trilha.</p>
              <div className="acoes">
                {proximaMissao && (
                  <button type="button" className="botao" onClick={() => props.onAbrirMissao(proximaMissao.id)}>
                    Próxima: {proximaMissao.titulo} →
                  </button>
                )}
                <button type="button" className="botao botao--secundario" onClick={() => props.onExplorar(missao.estrategia)}>
                  Explorar a estratégia {NOMES_ESTRATEGIA[missao.estrategia].curto}
                </button>
                <button type="button" className="botao botao--secundario" onClick={props.onTrilha}>
                  Voltar à trilha
                </button>
              </div>
            </section>
          )}
          <PainelCodigo
            mesa={mesaExibida}
            inspecionado={rodada.inspecionado}
            ultimoEvento={ultimoEvento}
            aba={aba}
            onAba={setAba}
            onInspecionar={(i) => {
              sim.inspecionar(i);
              setSeguir(false);
            }}
          />
        </div>
      </div>

      {/* ---------- histórico, mesa em texto e comparação ---------- */}
      <section className="cartao lab__inferior" aria-label="Detalhes da rodada">
        <div className="abas" role="tablist" aria-label="Detalhes">
          {(
            [
              ['historico', '📜 Histórico'],
              ['texto', '📋 Mesa em texto'],
              ['comparar', '⚖️ Comparar com a mesma sequência'],
            ] as const
          ).map(([id, rotulo]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={abaInferior === id}
              className={`aba ${abaInferior === id ? 'aba--ativa' : ''}`}
              onClick={() => setAbaInferior(id)}
            >
              {rotulo}
            </button>
          ))}
        </div>
        <div role="tabpanel" className="lab__inferior-corpo">
          {abaInferior === 'historico' && (
            <Historico eventos={rodada.eventos} visualizando={rodada.visualizando} onVisualizar={sim.visualizar} />
          )}
          {abaInferior === 'texto' && (
            <MesaTexto
              mesa={mesaExibida}
              inspecionado={rodada.inspecionado}
              respondendo={etapa?.tipo === 'apontar' && !apontar.acertou ? etapa.alvo.tipo : null}
              onFilosofo={clicarFilosofo}
              onGarfo={clicarGarfo}
            />
          )}
          {abaInferior === 'comparar' && (
            <Comparacao estrategia={rodada.estrategia} turnos={rodada.turnos} eventos={rodada.eventos} />
          )}
        </div>
      </section>

      {trocaPendente && missao && (
        <div className="gaveta-fundo" role="presentation">
          <div className="dialogo cartao" role="dialog" aria-modal="true" aria-labelledby="titulo-troca">
            <h2 id="titulo-troca">Trocar para {NOMES_ESTRATEGIA[trocaPendente].curto}?</h2>
            <p>
              A missão {missao.numero} usa a estratégia {NOMES_ESTRATEGIA[missao.estrategia].curto}. Trocar agora pausa a missão e
              abre a exploração livre com a mesa reiniciada em {NOMES_ESTRATEGIA[trocaPendente].curto}. Você pode retomar a missão
              depois pelo botão “Retomar missão”.
            </p>
            <div className="acoes">
              <button type="button" className="botao botao--secundario" onClick={() => setTrocaPendente(null)} autoFocus>
                Continuar na missão
              </button>
              <button type="button" className="botao" onClick={() => props.onTrocarEstrategiaNaMissao(missao, trocaPendente)}>
                Pausar e explorar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
