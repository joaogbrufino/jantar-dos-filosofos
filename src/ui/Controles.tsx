import { Gauge, Hourglass, Pause, Play, RotateCcw, Shuffle, SkipBack, SkipForward, Repeat } from 'lucide-react';
import type { Expressao } from '../content/bonecos';
import Avatar from './Avatar';
import type { Evento, ModoEscalonador } from '../engine';
import { COR_RESULTADO } from './cores';

export const VELOCIDADES = [
  { ms: 1600, rotulo: '0,5×' },
  { ms: 1000, rotulo: '1×' },
  { ms: 500, rotulo: '2×' },
];

interface Props {
  proximoAtor: number | null;
  podeAvancar: boolean;
  podeVoltar: boolean;
  rodando: boolean;
  velocidade: number;
  aviso: string | null;
  onAvancar: () => void;
  onVoltar?: () => void;
  onAlternar: () => void;
  onReiniciar: () => void;
  onVelocidade: (ms: number) => void;
  /** Dentro do cartão da mesa: sem moldura própria, colado à cena. */
  embutido?: boolean;
  /** Linha do tempo da simulação pronta. */
  linhaDoTempo?: { total: number; eventos: Evento[]; marcos: number[]; onIrPara: (passo: number) => void };
  /** Só na simulação livre. */
  livre?: {
    modo: ModoEscalonador;
    semente: number;
    podeDarVez: boolean;
    filosofos: { expressao: Expressao; bloqueado: boolean }[];
    onModo: (m: ModoEscalonador) => void;
    onNovaSemente: () => void;
    onDarVez: (i: number) => void;
  };
}

export default function Controles(p: Props) {
  const passo = p.linhaDoTempo?.eventos.length ?? 0;
  return (
    <section className={p.embutido ? 'player player--embutido' : 'cartao player'} aria-label="Controles de execução">
      {p.linhaDoTempo && (
        <div className="linha-tempo">
          <div className="linha-tempo__cabecalho">
            <span>
              Passo <strong>{passo}</strong> de {p.linhaDoTempo.total}
            </span>
            <button type="button" className="link" onClick={() => p.linhaDoTempo!.onIrPara(0)} disabled={passo === 0}>
              Voltar ao início
            </button>
          </div>
          <ol className="linha-tempo__trilha" aria-label="Linha do tempo">
            {Array.from({ length: p.linhaDoTempo.total }, (_, k) => {
              const n = k + 1;
              const ev = p.linhaDoTempo!.eventos[k];
              return (
                <li key={n}>
                  <button
                    type="button"
                    className={`linha-tempo__passo ${n === passo ? 'linha-tempo__passo--atual' : ''} ${
                      p.linhaDoTempo!.marcos.includes(n) ? 'linha-tempo__passo--marco' : ''
                    }`}
                    style={ev ? { background: COR_RESULTADO[ev.resultado] } : undefined}
                    aria-label={`Ir para o passo ${n}`}
                    aria-current={n === passo ? 'step' : undefined}
                    title={`Passo ${n}`}
                    onClick={() => p.linhaDoTempo!.onIrPara(n)}
                  />
                </li>
              );
            })}
          </ol>
        </div>
      )}

      <div className="player__botoes">
        {p.onVoltar && (
          <button
            type="button"
            className="botao botao--icone"
            onClick={p.onVoltar}
            disabled={!p.podeVoltar || p.rodando}
            aria-label="Voltar um passo"
            title="Voltar um passo (←)"
          >
            <SkipBack size={18} aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          className="botao botao--primario botao--play"
          onClick={p.onAlternar}
          disabled={!p.podeAvancar && !p.rodando}
          title="Reproduzir ou pausar (Espaço)"
        >
          {p.rodando ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
          {p.rodando ? 'Pausar' : 'Reproduzir'}
        </button>
        <button
          type="button"
          className="botao botao--secundario"
          onClick={p.onAvancar}
          disabled={!p.podeAvancar || p.rodando}
          title="Avançar um passo (→)"
        >
          <SkipForward size={18} aria-hidden="true" />
          Passo{p.proximoAtor !== null && p.podeAvancar ? ` · P${p.proximoAtor}` : ''}
        </button>
        <button type="button" className="botao botao--icone" onClick={p.onReiniciar} aria-label="Reiniciar" title="Reiniciar (R)">
          <RotateCcw size={18} aria-hidden="true" />
        </button>

        <div className="segmentado" role="radiogroup" aria-label="Velocidade">
          <Gauge size={16} aria-hidden="true" className="segmentado__icone" />
          {VELOCIDADES.map((v) => (
            <button
              key={v.ms}
              type="button"
              role="radio"
              aria-checked={p.velocidade === v.ms}
              className={`segmentado__opcao ${p.velocidade === v.ms ? 'segmentado__opcao--ativa' : ''}`}
              onClick={() => p.onVelocidade(v.ms)}
            >
              {v.rotulo}
            </button>
          ))}
        </div>
      </div>

      {p.livre && (
        <div className="player__livre">
          <div className="segmentado" role="radiogroup" aria-label="Quem age no próximo passo">
            <button
              type="button"
              role="radio"
              aria-checked={p.livre.modo === 'circular'}
              className={`segmentado__opcao ${p.livre.modo === 'circular' ? 'segmentado__opcao--ativa' : ''}`}
              onClick={() => p.livre!.onModo('circular')}
            >
              <Repeat size={14} aria-hidden="true" /> Ordem circular
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={p.livre.modo === 'aleatorio'}
              className={`segmentado__opcao ${p.livre.modo === 'aleatorio' ? 'segmentado__opcao--ativa' : ''}`}
              onClick={() => p.livre!.onModo('aleatorio')}
            >
              <Shuffle size={14} aria-hidden="true" /> Aleatório
            </button>
          </div>
          {p.livre.modo === 'aleatorio' && (
            <span className="player__semente">
              Semente <code>{p.livre.semente}</code>
              <button type="button" className="link" onClick={p.livre.onNovaSemente}>
                trocar
              </button>
            </span>
          )}
        </div>
      )}
      {p.livre && (
        <div className="vez" role="group" aria-label="Dar a vez a um filósofo">
          <span className="vez__rotulo">Dar a vez:</span>
          {p.livre.filosofos.map((f, i) => (
            <button
              key={i}
              type="button"
              className={`vez__chip ${f.bloqueado ? 'vez__chip--bloqueado' : ''}`}
              onClick={() => p.livre!.onDarVez(i)}
              disabled={p.rodando || !p.livre!.podeDarVez}
              title={f.bloqueado ? `P${i} está bloqueado: o turno só registra que continua aguardando` : `Executar o próximo passo de P${i}`}
            >
              <Avatar filosofo={i} expressao={f.expressao} tamanho={28} />P{i}
              {f.bloqueado && <Hourglass size={13} aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}

      {p.aviso && <p className="player__aviso">{p.aviso}</p>}
      <ul className="player__atalhos" aria-hidden="true">
        <li>
          <kbd>Espaço</kbd> reproduzir
        </li>
        <li>
          <kbd>→</kbd> passo
        </li>
        {p.onVoltar && (
          <li>
            <kbd>←</kbd> voltar
          </li>
        )}
        <li>
          <kbd>R</kbd> reiniciar
        </li>
      </ul>
    </section>
  );
}
