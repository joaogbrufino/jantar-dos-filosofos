import { Eye, Flag, MessageSquareText } from 'lucide-react';
import type { Cenario } from '../content/cenarios';

/** Narração da simulação pronta: o que observar, a nota do passo atual e a conclusão. */
export default function CartaoCenario({ cenario, passo }: { cenario: Cenario; passo: number }) {
  const terminou = passo >= cenario.turnos.length;
  const passosComNota = Object.keys(cenario.notas)
    .map(Number)
    .filter((p) => p <= passo);
  const notaAtual = passosComNota.length ? passosComNota[passosComNota.length - 1] : null;

  return (
    <section className="cartao narracao" aria-labelledby="titulo-narracao">
      <h2 id="titulo-narracao" className="cartao__titulo">
        <Eye size={18} aria-hidden="true" /> O que observar
      </h2>
      <ul className="narracao__lista">
        {cenario.observar.map((o) => (
          <li key={o}>{o}</li>
        ))}
      </ul>

      <div className={`narracao__nota ${notaAtual === passo ? 'narracao__nota--agora' : ''}`} aria-live="polite">
        <MessageSquareText size={16} aria-hidden="true" />
        {notaAtual === null ? (
          <p>Pressione Reproduzir ou avance passo a passo. As notas aparecem nos momentos-chave.</p>
        ) : (
          <p>
            <strong>Passo {notaAtual}.</strong> {cenario.notas[notaAtual]}
          </p>
        )}
      </div>

      {terminou && (
        <div className="narracao__conclusao" role="status">
          <Flag size={16} aria-hidden="true" />
          <p>
            <strong>Conclusão.</strong> {cenario.conclusao}
          </p>
        </div>
      )}
    </section>
  );
}
