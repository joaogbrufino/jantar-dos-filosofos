import { estadoVisivel, type EstadoMesa, type Resultado } from '../engine';

/**
 * Bonecos dos filósofos em SVG. A mesma ilustração aparece na mesa 3D (como rosto
 * que sempre olha para a câmera) e na interface (avatar). A expressão comunica o estado:
 * o aluno lê "esperando", "frustrado" ou "comendo" sem precisar da legenda.
 */
export type Expressao =
  | 'pensando'
  | 'tentando'
  | 'aguardando'
  | 'impasse'
  | 'falhou'
  | 'comendo'
  | 'mastigando'
  | 'devolvendo'
  | 'piscando';

export const EXPRESSOES: Expressao[] = [
  'pensando',
  'tentando',
  'aguardando',
  'impasse',
  'falhou',
  'comendo',
  'mastigando',
  'devolvendo',
  'piscando',
];

type Cabelo = 'louros' | 'cachos' | 'longo' | 'coque' | 'faixa';
type Barba = 'longa' | 'curta' | 'cheia' | 'cavanhaque' | 'nenhuma';

interface Visual {
  /** Nome de exibição; o identificador estável continua sendo Pi. */
  nome: string;
  pele: string;
  peleSombra: string;
  cabelo: string;
  estiloCabelo: Cabelo;
  barba: Barba;
}

/** Cada filósofo tem um visual próprio: reconhecível pela forma, não só pela cor. */
export const VISUAL: Visual[] = [
  { nome: 'Sócrates', pele: '#f2d3b1', peleSombra: '#d9ad86', cabelo: '#e4e4e4', estiloCabelo: 'louros', barba: 'longa' },
  { nome: 'Heráclito', pele: '#c68b59', peleSombra: '#a06a3e', cabelo: '#2a1c13', estiloCabelo: 'cachos', barba: 'curta' },
  { nome: 'Platão', pele: '#eab993', peleSombra: '#cc9670', cabelo: '#8e8e8e', estiloCabelo: 'longo', barba: 'cheia' },
  { nome: 'Hipátia', pele: '#8e5b3b', peleSombra: '#6e4329', cabelo: '#1d130e', estiloCabelo: 'coque', barba: 'nenhuma' },
  { nome: 'Pitágoras', pele: '#f4cba3', peleSombra: '#d8a67c', cabelo: '#6b4426', estiloCabelo: 'faixa', barba: 'cavanhaque' },
];

const CONTORNO = '#2a2320';

/* ---------------- partes ---------------- */

function cabeloAtras(v: Visual): string {
  switch (v.estiloCabelo) {
    case 'longo':
      return `<path d="M22 60 Q18 104 34 120 L94 120 Q110 104 106 60 Q104 24 64 22 Q24 24 22 60Z" fill="${v.cabelo}"/>`;
    case 'coque':
      return `<circle cx="64" cy="16" r="15" fill="${v.cabelo}"/>
        <path d="M24 62 Q20 100 30 112 L40 108 Q34 86 36 64Z M104 62 Q108 100 98 112 L88 108 Q94 86 92 64Z" fill="${v.cabelo}"/>`;
    default:
      return '';
  }
}

function cabeloFrente(v: Visual, cor: string): string {
  const c = v.cabelo;
  switch (v.estiloCabelo) {
    case 'louros': {
      // careca com tufos laterais e coroa de louros
      let folhas = '';
      for (let a = 196; a <= 344; a += 12) {
        const r = (a * Math.PI) / 180;
        const x = 64 + 41 * Math.cos(r);
        const y = 64 + 43 * Math.sin(r);
        const rot = a + 90 + (a % 24 === 4 ? 25 : -25);
        folhas += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="7" ry="3.2" transform="rotate(${rot} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${a % 24 === 4 ? '#6da34d' : '#4f8a36'}"/>`;
      }
      return `<ellipse cx="27" cy="62" rx="7" ry="12" fill="${c}"/><ellipse cx="101" cy="62" rx="7" ry="12" fill="${c}"/>${folhas}`;
    }
    case 'cachos': {
      let cachos = '';
      for (let a = 188; a <= 352; a += 15) {
        const r = (a * Math.PI) / 180;
        cachos += `<circle cx="${(64 + 39 * Math.cos(r)).toFixed(1)}" cy="${(62 + 40 * Math.sin(r)).toFixed(1)}" r="10" fill="${c}"/>`;
      }
      for (const x of [46, 64, 82]) cachos += `<circle cx="${x}" cy="30" r="10" fill="${c}"/>`;
      return cachos;
    }
    case 'longo':
      return `<path d="M24 64 Q24 20 64 20 Q104 20 104 64 Q98 40 78 36 Q64 44 50 36 Q30 40 24 64Z" fill="${c}"/>`;
    case 'coque':
      return `<path d="M24 62 Q24 22 64 22 Q104 22 104 62 Q100 42 84 37 Q64 46 44 37 Q28 42 24 62Z" fill="${c}"/>`;
    case 'faixa':
      return `<path d="M25 60 Q25 22 64 22 Q103 22 103 60 Q97 40 64 38 Q31 40 25 60Z" fill="${c}"/>
        <path d="M25 50 Q64 32 103 50 L103 58 Q64 40 25 58Z" fill="${cor}" stroke="${CONTORNO}" stroke-opacity=".25"/>`;
  }
}

function barba(v: Visual): string {
  const c = v.barba === 'longa' ? v.cabelo : v.cabelo;
  const bigode = `<path d="M49 87 Q57 81 64 85 Q71 81 79 87 Q71 90 64 88 Q57 90 49 87Z" fill="${c}"/>`;
  switch (v.barba) {
    case 'longa':
      return `<path d="M29 76 Q30 114 64 126 Q98 114 99 76 Q92 100 64 102 Q36 100 29 76Z" fill="${c}"/>${bigode}`;
    case 'cheia':
      return `<path d="M29 76 Q32 108 64 116 Q96 108 99 76 Q92 99 64 101 Q36 99 29 76Z" fill="${c}"/>${bigode}`;
    case 'curta':
      return `<path d="M30 78 Q34 104 64 109 Q94 104 98 78 Q90 98 64 100 Q38 98 30 78Z" fill="${c}"/>`;
    case 'cavanhaque':
      return `<path d="M55 99 Q64 115 73 99 Q64 103 55 99Z" fill="${c}"/>
        <path d="M51 87 Q64 82 77 87 Q64 89 51 87Z" fill="${c}"/>`;
    case 'nenhuma':
      return '';
  }
}

function sobrancelhas(e: Expressao, cor: string): string {
  const s = (d: string) => `<path d="${d}" stroke="${cor}" stroke-width="4" stroke-linecap="round" fill="none"/>`;
  switch (e) {
    case 'aguardando':
      return s('M40 53 Q47 50 55 47') + s('M73 47 Q81 50 88 53'); // pontas internas levantadas: preocupação
    case 'impasse':
      return s('M40 47 Q48 50 56 55') + s('M72 55 Q80 50 88 47'); // pontas internas abaixadas: frustração
    case 'falhou':
      return s('M40 50 Q48 51 55 54') + s('M73 54 Q80 51 88 50');
    case 'pensando':
      return s('M40 50 Q47 45 55 48') + s('M73 52 Q80 51 88 53');
    case 'tentando':
      return s('M40 48 Q47 44 55 47') + s('M73 47 Q81 44 88 48');
    default:
      return s('M40 51 Q47 47 55 50') + s('M73 50 Q81 47 88 51');
  }
}

function olhos(e: Expressao): string {
  const aberto = (cx: number, dx: number, dy: number, ry = 8) =>
    `<ellipse cx="${cx}" cy="66" rx="7" ry="${ry}" fill="#fff" stroke="${CONTORNO}" stroke-opacity=".35"/>
     <circle cx="${cx + dx}" cy="${66 + dy}" r="4.2" fill="#2b2118"/>
     <circle cx="${cx + dx + 1.5}" cy="${66 + dy - 1.6}" r="1.4" fill="#fff"/>`;
  const traco = (d: string) => `<path d="${d}" stroke="${CONTORNO}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
  switch (e) {
    case 'pensando':
      return aberto(48, 2, -3) + aberto(80, 2, -3);
    case 'tentando':
      return aberto(48, 3, 1, 9) + aberto(80, 3, 1, 9);
    case 'aguardando':
      return aberto(48, 0, 2) + aberto(80, 0, 2);
    case 'impasse':
      return (
        aberto(48, 0, 2) +
        aberto(80, 0, 2) +
        `<path d="M40 58 L56 62 L56 60 L40 57Z M72 62 L88 58 L88 57 L72 60Z" fill="${CONTORNO}"/>`
      );
    case 'falhou':
      return traco('M42 61 L53 66 L42 71') + traco('M86 61 L75 66 L86 71');
    case 'comendo':
    case 'mastigando':
      return traco('M41 69 Q48 60 55 69') + traco('M73 69 Q80 60 87 69');
    case 'piscando':
      return traco('M41 67 Q48 70 55 67') + traco('M73 67 Q80 70 87 67');
    case 'devolvendo':
      return aberto(48, 0, 0) + aberto(80, 0, 0);
  }
}

function boca(e: Expressao): string {
  const traco = (d: string) => `<path d="${d}" stroke="#6b2f24" stroke-width="3.5" stroke-linecap="round" fill="none"/>`;
  switch (e) {
    case 'pensando':
      return traco('M57 92 Q63 90 71 93');
    case 'tentando':
      return `<ellipse cx="64" cy="93" rx="4" ry="5" fill="#6b2f24"/>`;
    case 'aguardando':
      return traco('M54 94 Q59 90 64 94 Q69 98 74 94');
    case 'impasse':
      return `<rect x="52" y="88" width="24" height="9" rx="3" fill="#fff" stroke="#6b2f24" stroke-width="2.5"/>
        <path d="M58 88 V97 M64 88 V97 M70 88 V97" stroke="#6b2f24" stroke-width="1.5"/>`;
    case 'falhou':
      return traco('M54 97 Q64 87 74 97');
    case 'comendo':
      return `<ellipse cx="64" cy="94" rx="8" ry="7" fill="#6b2f24"/><ellipse cx="64" cy="98" rx="5" ry="3" fill="#d9625a"/>`;
    case 'mastigando':
      return traco('M55 92 Q64 98 73 92') + `<path d="M61 96 Q62 104 58 108" stroke="#f2c14e" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
    case 'devolvendo':
    case 'piscando':
      return traco('M54 91 Q64 100 74 91');
  }
}

function extras(e: Expressao): string {
  const gota = `<path d="M100 40 Q106 50 100 54 Q94 50 100 40Z" fill="#7cc4ff" stroke="#3b87c4" stroke-width="1.2"/>`;
  const bochechas = (o: number) =>
    `<ellipse cx="38" cy="82" rx="7" ry="4.5" fill="#ff7a7a" opacity="${o}"/><ellipse cx="90" cy="82" rx="7" ry="4.5" fill="#ff7a7a" opacity="${o}"/>`;
  switch (e) {
    case 'aguardando':
      return gota;
    case 'impasse':
      return gota + `<path d="M98 20 l4 6 l4 -6 M104 16 l3 5" stroke="#d33" stroke-width="2.5" stroke-linecap="round" fill="none"/>`;
    case 'comendo':
      return bochechas(0.45);
    case 'mastigando':
      return bochechas(0.6);
    case 'devolvendo':
    case 'piscando':
      return bochechas(0.25);
    default:
      return '';
  }
}

/* ---------------- montagem ---------------- */

export interface OpcoesBoneco {
  /** Inclui ombros com a túnica (avatar da interface). Na mesa 3D o corpo é tridimensional. */
  busto?: boolean;
  tamanho?: number;
}

export function svgBoneco(i: number, e: Expressao, cor: string, opcoes: OpcoesBoneco = {}): string {
  const v = VISUAL[i];
  const t = opcoes.tamanho ?? 256;
  const id = `p${i}${e}`;
  const ombros = opcoes.busto
    ? `<path d="M10 128 Q14 102 64 100 Q114 102 118 128Z" fill="${cor}"/>
       <path d="M44 102 Q64 116 84 102" stroke="#f3e6c4" stroke-width="5" fill="none"/>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="${t}" height="${t}">
  <defs>
    <radialGradient id="${id}" cx="40%" cy="35%" r="70%">
      <stop offset="0" stop-color="${v.pele}"/>
      <stop offset="0.75" stop-color="${v.pele}"/>
      <stop offset="1" stop-color="${v.peleSombra}"/>
    </radialGradient>
  </defs>
  ${cabeloAtras(v)}
  ${ombros}
  <ellipse cx="23" cy="70" rx="7" ry="10" fill="${v.peleSombra}"/>
  <ellipse cx="105" cy="70" rx="7" ry="10" fill="${v.peleSombra}"/>
  <ellipse cx="64" cy="66" rx="40" ry="44" fill="url(#${id})" stroke="${CONTORNO}" stroke-opacity=".3" stroke-width="2"/>
  <path d="M60 72 Q64 80 68 78" stroke="${v.peleSombra}" stroke-width="3" fill="none" stroke-linecap="round"/>
  ${cabeloFrente(v, cor)}
  ${sobrancelhas(e, v.barba === 'nenhuma' || v.estiloCabelo === 'coque' ? '#2a1c13' : v.cabelo === '#e4e4e4' ? '#b9b9b9' : v.cabelo)}
  ${olhos(e)}
  ${extras(e)}
  ${barba(v)}
  ${boca(e)}
</svg>`;
}

export function urlBoneco(i: number, e: Expressao, cor: string, opcoes?: OpcoesBoneco): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgBoneco(i, e, cor, opcoes))}`;
}

/** Expressão a partir do estado no motor. */
export function expressaoDe(mesa: EstadoMesa, i: number): Expressao {
  if (mesa.impasse?.includes(i)) return 'impasse';
  return estadoVisivel(mesa, i) as Expressao;
}

/** Expressão para um evento do histórico. */
export function expressaoDoResultado(r: Resultado): Expressao {
  switch (r) {
    case 'obteve':
      return 'tentando';
    case 'aguarda':
    case 'continua_aguardando':
      return 'aguardando';
    case 'falhou':
      return 'falhou';
    case 'comeu':
      return 'comendo';
    case 'devolveu':
      return 'devolvendo';
  }
}

/** Saciedade de 0 a 1: cai a cada passo sem comer e volta a 1 na refeição. Métrica visual, não diagnóstico. */
export const PASSOS_ATE_FOME = 24;
export function saciedade(mesa: EstadoMesa, i: number): number {
  const semComer = mesa.passo - mesa.filosofos[i].ultimaRefeicao;
  return Math.max(0, 1 - semComer / PASSOS_ATE_FOME);
}
