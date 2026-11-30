import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { EXPRESSOES, urlBoneco, type Expressao } from '../content/bonecos';
import { COR_FILOSOFO } from '../ui/cores';

/* ---------- Rostos: SVG → textura, com cache (carregados uma vez) ---------- */
const carregador = new THREE.TextureLoader();
const cacheRostos = new Map<string, THREE.Texture>();

export function texturaRosto(i: number, e: Expressao): THREE.Texture {
  const chave = `${i}-${e}`;
  let t = cacheRostos.get(chave);
  if (!t) {
    t = carregador.load(urlBoneco(i, e, COR_FILOSOFO[i], { tamanho: 256 }));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    cacheRostos.set(chave, t);
  }
  return t;
}

/** Pré-carrega todas as expressões para trocar de rosto sem piscar. */
export function precarregarRostos() {
  for (let i = 0; i < COR_FILOSOFO.length; i++) for (const e of EXPRESSOES) texturaRosto(i, e);
}

/* ---------- Garfo: silhueta SVG extrudada em 3D ---------- */
const SVG_GARFO = `<svg xmlns="http://www.w3.org/2000/svg"><path d="
  M48 -4 Q53 0 48 4 L2 3 L-12 8 L-50 8 L-50 5.2 L-24 5.2 L-24 3.6 L-50 3.6 L-50 0.8 L-24 0.8
  L-24 -0.8 L-50 -0.8 L-50 -3.6 L-24 -3.6 L-24 -5.2 L-50 -5.2 L-50 -8 L-12 -8 L2 -3 Z"/></svg>`;

let geometriaGarfo: THREE.BufferGeometry | null = null;

/** Garfo com 4 dentes, eixo longo em x, dentes apontando para -x, deitado no plano xz. */
export function obterGeometriaGarfo(): THREE.BufferGeometry {
  if (geometriaGarfo) return geometriaGarfo;
  const dados = new SVGLoader().parse(SVG_GARFO);
  const formas = dados.paths.flatMap((p) => p.toShapes());
  const g = new THREE.ExtrudeGeometry(formas, {
    depth: 2.4,
    bevelEnabled: true,
    bevelThickness: 0.7,
    bevelSize: 0.5,
    bevelSegments: 2,
    curveSegments: 6,
  });
  g.center();
  g.scale(0.0125, 0.0125, 0.0125);
  g.rotateX(-Math.PI / 2);
  g.computeVertexNormals();
  geometriaGarfo = g;
  return g;
}

/* ---------- Perfis de revolução (torno) ---------- */
const perfil = (pts: [number, number][]) => pts.map(([x, y]) => new THREE.Vector2(x, y));

/** Túnica de um filósofo sentado: barra larga no chão, cintura, ombros e gola. */
export const GEO_TUNICA = new THREE.LatheGeometry(
  perfil([
    [0.001, 0.05],
    [0.52, 0.05],
    [0.5, 0.25],
    [0.44, 0.6],
    [0.34, 0.95],
    [0.38, 1.18],
    [0.42, 1.32],
    [0.36, 1.44],
    [0.17, 1.54],
    [0.001, 1.56],
  ]),
  32,
);

export const GEO_PRATO = new THREE.LatheGeometry(
  perfil([
    [0.001, 0],
    [0.3, 0],
    [0.34, 0.015],
    [0.44, 0.055],
    [0.47, 0.07],
    [0.45, 0.072],
    [0.33, 0.03],
    [0.001, 0.028],
  ]),
  40,
);

export const GEO_TIGELA = new THREE.LatheGeometry(
  perfil([
    [0.001, 0],
    [0.26, 0],
    [0.46, 0.12],
    [0.58, 0.3],
    [0.55, 0.31],
    [0.43, 0.15],
    [0.001, 0.08],
  ]),
  48,
);
