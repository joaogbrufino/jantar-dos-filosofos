import { ChevronDown, Eye, Flag, Lightbulb } from 'lucide-react';
import { useState } from 'react';
import type { Cenario } from '../content/cenarios';

/**
 * Imagem do narrador: o instrutor (public/narrador.webp), recortado em meio corpo e
 * "saindo" do círculo. Se a imagem faltar, cai para o narrador simples em SVG.
 * Para trocar o personagem, substitua public/narrador.webp (corpo inteiro, fundo transparente).
 */
const NARRADOR = [
  { src: '/narrador.webp', modo: 'recorte' },
  { src: '/narrador.svg', modo: 'simples' },
];

function Narrador({ falando }: { falando: boolean }) {
  const [k, setK] = useState(0);
  const atual = NARRADOR[k];
  return (
    <span className={`narrador narrador--${atual.modo} ${falando ? 'narrador--falando' : ''}`}>
      <span className="narrador__recorte">
        <img src={atual.src} alt="Instrutor" onError={() => setK((v) => Math.min(v + 1, NARRADOR.length - 1))} />
      </span>
    </span>
  );
}

/**
 * Narração no formato de instruções: o narrador "fala" num balão a nota do passo atual.
 * "O que observar" fica recolhível para não competir com a cena.
 */
export default function CartaoCenario({ cenario, passo }: { cenario: Cenario; passo: number }) {
  const total = cenario.turnos.length;
  const terminou = passo >= total;
  const marcos = Object.keys(cenario.notas)
    .map(Number)
    .sort((a, b) => a - b);
  const vistos = marcos.filter((p) => p <= passo);
  const notaAtual = vistos.length ? vistos[vistos.length - 1] : null;
  const agora = notaAtual !== null && notaAtual === passo;

  const fala = terminou
    ? cenario.conclusao
    : notaAtual === null
      ? 'Olá! Pressione Reproduzir ou avance um passo de cada vez. Eu explico cada momento importante.'
      : cenario.notas[notaAtual];

  return (
    <section className="cartao narracao" aria-labelledby="titulo-narracao">
      <header className="narracao__aba">
        <h2 id="titulo-narracao">Narração</h2>
        <span className="narracao__progresso" aria-hidden="true">
          <span style={{ width: `${(Math.min(passo, total) / total) * 100}%` }} />
        </span>
      </header>

      <div className={`fala ${terminou ? 'fala--conclusao' : ''}`}>
        <div className="fala__autor">
          <Narrador key={`${terminou}-${notaAtual}`} falando={agora || terminou} />
          <span className="fala__dica" title={`Nota ${vistos.length} de ${marcos.length}`}>
            {terminou ? <Flag size={13} aria-hidden="true" /> : <Lightbulb size={13} aria-hidden="true" />}
            {terminou ? '' : vistos.length}
          </span>
        </div>
        {/* key: o balão "salta" quando chega uma nota nova */}
        <div key={`${terminou}-${notaAtual}`} className={`fala__balao ${agora || terminou ? 'fala__balao--nova' : ''}`} aria-live="polite">
          {terminou ? (
            <p>
              <strong>Conclusão.</strong> {fala}
            </p>
          ) : (
            <p>
              {notaAtual !== null && <span className="narracao__passo">Passo {notaAtual}</span>}
              {fala}
            </p>
          )}
        </div>
      </div>

      <details className="narracao__observar" open={passo === 0}>
        <summary>
          <Eye size={15} aria-hidden="true" /> O que observar
          <span className="narracao__contagem">{cenario.observar.length}</span>
          <ChevronDown size={15} aria-hidden="true" className="narracao__seta" />
        </summary>
        <ol>
          {cenario.observar.map((o) => (
            <li key={o}>{o}</li>
          ))}
        </ol>
      </details>
    </section>
  );
}
