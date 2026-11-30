import type { ModoEscalonador } from '../engine';

interface Props {
  proximoAtor: number | null;
  podeAvancar: boolean;
  motivoBloqueio: string | null;
  rodando: boolean;
  velocidade: number;
  onAvancar: () => void;
  onAlternar: () => void;
  onReiniciar: () => void;
  onVelocidade: (ms: number) => void;
  /** Só na exploração livre. */
  exploracao?: {
    modo: ModoEscalonador;
    semente: number;
    inspecionado: number;
    podeDarVez: boolean;
    onModo: (m: ModoEscalonador) => void;
    onNovaSemente: () => void;
    onDarVez: () => void;
  };
}

const VELOCIDADES = [
  { ms: 1400, rotulo: 'Devagar' },
  { ms: 800, rotulo: 'Normal' },
  { ms: 350, rotulo: 'Rápido' },
];

export default function Controles(p: Props) {
  return (
    <section className="cartao controles" aria-label="Controles de execução">
      <div className="controles__principais">
        <button
          type="button"
          className="botao"
          onClick={p.onAvancar}
          disabled={!p.podeAvancar || p.rodando}
          aria-describedby={p.motivoBloqueio ? 'motivo-bloqueio' : undefined}
        >
          ⏭ Avançar um passo{p.proximoAtor !== null && p.podeAvancar ? ` · P${p.proximoAtor}` : ''}
        </button>
        <button type="button" className="botao botao--secundario" onClick={p.onAlternar} disabled={!p.podeAvancar && !p.rodando}>
          {p.rodando ? '⏸ Pausar' : '▶ Executar'}
        </button>
        <button type="button" className="botao botao--secundario" onClick={p.onReiniciar}>
          ⟲ Reiniciar
        </button>
        <label className="controles__velocidade">
          Velocidade{' '}
          <select value={p.velocidade} onChange={(e) => p.onVelocidade(Number(e.target.value))}>
            {VELOCIDADES.map((v) => (
              <option key={v.ms} value={v.ms}>
                {v.rotulo}
              </option>
            ))}
          </select>
        </label>
      </div>
      {p.motivoBloqueio && (
        <p id="motivo-bloqueio" className="controles__motivo">
          {p.motivoBloqueio}
        </p>
      )}
      {p.exploracao && (
        <div className="controles__exploracao">
          <fieldset>
            <legend>Quem age no próximo passo</legend>
            <label>
              <input
                type="radio"
                name="escalonador"
                checked={p.exploracao.modo === 'circular'}
                onChange={() => p.exploracao!.onModo('circular')}
              />{' '}
              Ordem circular
            </label>
            <label>
              <input
                type="radio"
                name="escalonador"
                checked={p.exploracao.modo === 'aleatorio'}
                onChange={() => p.exploracao!.onModo('aleatorio')}
              />{' '}
              Aleatório com semente <code>{p.exploracao.semente}</code>
            </label>
            {p.exploracao.modo === 'aleatorio' && (
              <button type="button" className="link" onClick={p.exploracao.onNovaSemente}>
                nova semente
              </button>
            )}
          </fieldset>
          <button
            type="button"
            className="botao botao--secundario"
            onClick={p.exploracao.onDarVez}
            disabled={p.rodando || !p.exploracao.podeDarVez}
          >
            👉 Dar a vez a P{p.exploracao.inspecionado}
          </button>
        </div>
      )}
    </section>
  );
}
