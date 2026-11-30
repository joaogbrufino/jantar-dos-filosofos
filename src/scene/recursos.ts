import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';

/*
 * Peças do diorama de brinquedo. Tudo é geometria procedural: nenhum arquivo externo,
 * nenhuma imagem aplicada em plano. As medidas estão em unidades da cena (mesa com raio 2,9).
 */
const perfil = (pts: [number, number][]) => pts.map(([x, y]) => new THREE.Vector2(x, y));

/* ---------- Garfo: silhueta SVG extrudada (cabo + 4 dentes) ---------- */
const SVG_GARFO = `<svg xmlns="http://www.w3.org/2000/svg"><path d="
  M48 -4 Q53 0 48 4 L2 3 L-12 8 L-50 8 L-50 5.2 L-24 5.2 L-24 3.6 L-50 3.6 L-50 0.8 L-24 0.8
  L-24 -0.8 L-50 -0.8 L-50 -3.6 L-24 -3.6 L-24 -5.2 L-50 -5.2 L-50 -8 L-12 -8 L2 -3 Z"/></svg>`;

let geometriaGarfo: THREE.BufferGeometry | null = null;

/** Garfo deitado no plano xz: eixo longo em x, dentes apontando para -x. */
export function obterGeometriaGarfo(): THREE.BufferGeometry {
  if (geometriaGarfo) return geometriaGarfo;
  const dados = new SVGLoader().parse(SVG_GARFO);
  const formas = dados.paths.flatMap((p) => p.toShapes());
  const g = new THREE.ExtrudeGeometry(formas, {
    depth: 3,
    bevelEnabled: true,
    bevelThickness: 1.2,
    bevelSize: 0.9,
    bevelSegments: 3,
    curveSegments: 8,
  });
  g.center();
  g.scale(0.0068, 0.0068, 0.0068);
  g.rotateX(-Math.PI / 2);
  g.computeVertexNormals();
  geometriaGarfo = g;
  return g;
}

/* ---------- Tronco trapezoidal com bordas arredondadas ---------- */
function criarTronco(): THREE.BufferGeometry {
  const forma = new THREE.Shape();
  forma.moveTo(-0.26, 0);
  forma.lineTo(0.26, 0);
  forma.lineTo(0.2, 0.56);
  forma.lineTo(-0.2, 0.56);
  forma.closePath();
  const g = new THREE.ExtrudeGeometry(forma, {
    depth: 0.2,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.035,
    bevelSegments: 4,
  });
  g.translate(0, 0.035, -0.1);
  g.computeVertexNormals();
  return g;
}
export const GEO_TRONCO = criarTronco();

/** Cabeça: cilindro com topo e base arredondados (raio 0,2; altura 0,36). */
export const GEO_CABECA = new THREE.LatheGeometry(
  perfil([
    [0.001, -0.18],
    [0.15, -0.18],
    [0.185, -0.17],
    [0.2, -0.14],
    [0.2, 0.14],
    [0.185, 0.17],
    [0.15, 0.18],
    [0.001, 0.18],
  ]),
  40,
);

/** Tampo da mesa: disco espesso com borda arredondada. */
export const GEO_TAMPO = new THREE.LatheGeometry(
  perfil([
    [0.001, -0.22],
    [2.78, -0.22],
    [2.86, -0.19],
    [2.9, -0.13],
    [2.9, -0.06],
    [2.86, -0.015],
    [2.8, 0],
    [0.001, 0],
  ]),
  96,
);

export const GEO_PRATO = new THREE.LatheGeometry(
  perfil([
    [0.001, 0],
    [0.3, 0],
    [0.34, 0.012],
    [0.44, 0.04],
    [0.47, 0.05],
    [0.45, 0.052],
    [0.33, 0.024],
    [0.001, 0.022],
  ]),
  48,
);

export const GEO_TIGELA = new THREE.LatheGeometry(
  perfil([
    [0.001, 0],
    [0.22, 0],
    [0.38, 0.1],
    [0.48, 0.25],
    [0.45, 0.26],
    [0.36, 0.13],
    [0.001, 0.07],
  ]),
  48,
);

export const GEO_BARRIL = new THREE.LatheGeometry(
  perfil([
    [0.001, 0],
    [0.36, 0],
    [0.42, 0.18],
    [0.44, 0.4],
    [0.42, 0.62],
    [0.36, 0.8],
    [0.001, 0.8],
  ]),
  32,
);
