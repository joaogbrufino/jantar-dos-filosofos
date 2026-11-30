import { useMemo } from 'react';
import { urlBoneco, type Expressao } from '../content/bonecos';
import { COR_FILOSOFO } from './cores';

interface Props {
  filosofo: number;
  expressao?: Expressao;
  tamanho?: number;
  /** Texto alternativo; vazio quando o nome já aparece ao lado (decorativo). */
  alt?: string;
}

/** Avatar do filósofo: a mesma ilustração SVG usada na mesa 3D, com a expressão do estado. */
export default function Avatar({ filosofo, expressao = 'devolvendo', tamanho = 32, alt = '' }: Props) {
  const src = useMemo(
    () => urlBoneco(filosofo, expressao, COR_FILOSOFO[filosofo], { busto: true, tamanho: 96 }),
    [filosofo, expressao],
  );
  return (
    <img
      className="avatar"
      src={src}
      width={tamanho}
      height={tamanho}
      alt={alt}
      style={{ '--cor': COR_FILOSOFO[filosofo] } as React.CSSProperties}
      draggable={false}
    />
  );
}
