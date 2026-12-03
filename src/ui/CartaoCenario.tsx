import { ChevronDown, Eye, Flag, Lightbulb } from 'lucide-react';
import { useState } from 'react';
import type { Cenario } from '../content/cenarios';
import { falaDoPasso } from '../content/narracao';
import type { EstadoMesa, Evento } from '../engine';

/**
 * Imagem do narrador: a simposiarca, anfitriã do banquete (public/narrador.webp), recortado em meio corpo e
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
        <img src={atual.src} alt="Simposiarca, a anfitriã do banquete" onError={() => setK((v) => Math.min(v + 1, NARRADOR.length - 1))} />
      </span>
    </span>
  );
}

/**
 * Narração no formato de instruções: o narrador "fala" num balão a nota do passo atual.
 * "O que observar" fica recolhível para não competir com a cena.
 */
export default function CartaoCenario({ cenario, mesa, evento }: { cenario: Cenario; mesa: EstadoMesa; evento: Evento | null }) {
  const total = cenario.turnos.length;
  const passo = mesa.passo;
  const fala = falaDoPasso(cenario, mesa, evento);
  const terminou = fala.conclusao !== null;
  const marcos = Object.keys(cenario.notas).map(Number);
  const vistos = marcos.filter((p) => p <= passo).length;
  const destaque = fala.chave || terminou;

  return (
    <section className="cartao narracao" aria-labelledby="titulo-narracao">
      <header className="narracao__aba">
        <h2 id="titulo-narracao">Narração</h2>
        <span className="narracao__progresso" aria-hidden="true">
          <span style={{ transform: `scaleX(${Math.min(passo, total) / total})` }} />
        </span>
      </header>

      <div className={`fala ${terminou ? 'fala--conclusao' : ''}`}>
        <div className="fala__autor">
          {/* key: o instrutor reage a cada passo; pula mais forte nos momentos-chave */}
          <Narrador key={passo} falando={destaque} />
          <span className="fala__dica" title={`Momentos-chave vistos: ${vistos} de ${marcos.length}`}>
            {terminou ? <Flag size={13} aria-hidden="true" /> : <Lightbulb size={13} aria-hidden="true" />}
            {terminou ? '' : vistos}
          </span>
        </div>
        {/* key: o balão troca junto com o passo exibido */}
        <div
          key={passo}
          className={`fala__balao ${destaque ? 'fala__balao--nova' : ''} ${fala.chave ? 'fala__balao--chave' : ''}`}
          aria-live="polite"
        >
          <p>
            {fala.passo > 0 && (
              <span className="narracao__passo">
                Passo {fala.passo}
                {fala.chave && ' · momento-chave'}
              </span>
            )}
            {fala.texto}
          </p>
          {terminou && (
            <p className="fala__conclusao">
              <strong>Conclusão.</strong> {fala.conclusao}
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
