import { Environment, Lightformer, RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { GEO_TAMPO } from './recursos';

/*
 * Cenário do diorama: placa de base com pinos de encaixe, piso liso sob a mesa e
 * objetos montados com peças. Os pinos ficam na borda e nos objetos, nunca entre os pratos.
 */
export type Tema = 'salao';

interface Paleta {
  nome: string;
  fundo: string;
  neblina: [number, number];
  placa: string;
  piso: string;
  madeira: string;
  madeiraEscura: string;
}

export const TEMAS: Record<Tema, Paleta> = {
  salao: {
    nome: 'Simpósio',
    fundo: '#6e4f38', // o "limbo" fora do diorama: sépia escuro, coberto pela vinheta da interface
    neblina: [24, 46],
    placa: '#5c3220', // moldura de madeira escura
    piso: '#e4d5bb',
    madeira: '#8a5534',
    madeiraEscura: '#5c3220',
  },
};

/* cores do simpósio, as mesmas da interface (tokens.css): vinho, terracota, bronze e oliva */
const VINHO = '#6e1a2c';
const TERRACOTA = '#a4573a';
const BRONZE = '#c09a4e';
const BRONZE_ESCURO = '#a87c3a';
const OLIVA = '#6f8a3f';
const OLIVA_CLARA = '#86a04e';

/** Material de plástico acetinado usado em todas as peças. */
export function Plastico({ cor, rugosidade = 0.36, ...resto }: { cor: string; rugosidade?: number } & Record<string, unknown>) {
  return <meshStandardMaterial color={cor} roughness={rugosidade} metalness={0} envMapIntensity={0.9} {...resto} />;
}

/* ---------- pinos de encaixe (instanciados) ---------- */
const GEO_PINO = new THREE.CylinderGeometry(0.07, 0.07, 0.05, 16);

export function Pinos({ posicoes, cor }: { posicoes: [number, number, number][]; cor: string }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    posicoes.forEach((p, k) => ref.current?.setMatrixAt(k, m.makeTranslation(p[0], p[1] + 0.025, p[2])));
    if (ref.current) ref.current.instanceMatrix.needsUpdate = true;
  }, [posicoes]);
  return (
    <instancedMesh ref={ref} args={[GEO_PINO, undefined, posicoes.length]} castShadow receiveShadow>
      <Plastico cor={cor} />
    </instancedMesh>
  );
}

/** Grade de pinos sobre um retângulo (centro, largura, profundidade, espaçamento). */
function grade(cx: number, y: number, cz: number, nx: number, nz: number, passo = 0.24): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (let a = 0; a < nx; a++)
    for (let b = 0; b < nz; b++) out.push([cx + (a - (nx - 1) / 2) * passo, y, cz + (b - (nz - 1) / 2) * passo]);
  return out;
}

/* ---------- placa de base ---------- */
const LADO_PLACA = 15;
const RAIO_LIVRE = 4.7;

/** `soBorda`: pinos apenas na moldura externa (quando o piso é coberto por ladrilhos). */
function PlacaBase({ p, soBorda }: { p: Paleta; soBorda?: number }) {
  const pinos = useMemo(() => {
    const out: [number, number, number][] = [];
    const passo = 0.42;
    const meio = LADO_PLACA / 2 - 0.3;
    for (let x = -meio; x <= meio; x += passo)
      for (let z = -meio; z <= meio; z += passo) if (soBorda ? Math.max(Math.abs(x), Math.abs(z)) > soBorda : Math.hypot(x, z) > RAIO_LIVRE + 0.25) out.push([x, 0, z]);
    return out;
  }, [soBorda]);
  return (
    <group>
      <RoundedBox args={[LADO_PLACA, 0.16, LADO_PLACA]} radius={0.06} smoothness={3} position={[0, -0.08, 0]} receiveShadow>
        <Plastico cor={p.placa} rugosidade={0.5} />
      </RoundedBox>
      {/* piso liso (placa sem pinos) sob a mesa e as cadeiras */}
      <mesh position={[0, 0.005, 0]} receiveShadow>
        <cylinderGeometry args={[RAIO_LIVRE, RAIO_LIVRE, 0.02, 96]} />
        <Plastico cor={p.piso} rugosidade={0.45} />
      </mesh>
      <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <ringGeometry args={[RAIO_LIVRE - 0.12, RAIO_LIVRE, 96]} />
        <Plastico cor={p.madeiraEscura} />
      </mesh>
      <Pinos posicoes={pinos} cor={p.placa} />
    </group>
  );
}

/* ---------- iluminação ---------- */

/** Luz suave e clara: mapa de ambiente gerado na própria cena (sem baixar arquivos). */
function Iluminacao({ quente }: { quente: boolean }) {
  return (
    <>
      <Environment resolution={128} frames={1}>
        <Lightformer intensity={2.2} position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[12, 12, 1]} color="#ffffff" />
        <Lightformer intensity={1.2} position={[6, 3, 4]} rotation-y={-Math.PI / 2} scale={[8, 4, 1]} color={quente ? '#ffe2bf' : '#ffffff'} />
        <Lightformer intensity={0.8} position={[-6, 3, -2]} rotation-y={Math.PI / 2} scale={[8, 4, 1]} color={quente ? '#ffd7a8' : '#dbe8ff'} />
      </Environment>
      <hemisphereLight args={[quente ? '#fff4e6' : '#f4f8ff', quente ? '#b9a07e' : '#a9b3c2', 0.75]} />
      <directionalLight
        castShadow
        position={[4.5, 10, 6]}
        intensity={1.5}
        color={quente ? '#fff1dc' : '#ffffff'}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={7}
        shadow-camera-bottom={-7}
        shadow-camera-near={1}
        shadow-camera-far={30}
        shadow-bias={-0.0004}
        shadow-normalBias={0.025}
        shadow-radius={6}
      />
      <directionalLight position={[-6, 6, -5]} intensity={0.45} color={quente ? '#ffd8b0' : '#cfe0ff'} />
    </>
  );
}

/* ---------- ambientes ---------- */

/* =========================================================
   Salão clássico: piso de mármore, tapete, parede com janelas e lareira,
   estante, relógio, busto, globo, colunas e vasos — tudo montado com peças
   ========================================================= */
const TOPO_MESA = 1.0;

/** Ladrilhos instanciados em xadrez (cor por instância). */
function PisoXadrez({ lado, tamanho = 0.75, claro, escuro }: { lado: number; tamanho?: number; claro: string; escuro: string }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const n = Math.floor(lado / tamanho);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const c1 = new THREE.Color(claro);
    const c2 = new THREE.Color(escuro);
    let k = 0;
    for (let a = 0; a < n; a++)
      for (let b = 0; b < n; b++) {
        const x = (a - (n - 1) / 2) * tamanho;
        const z = (b - (n - 1) / 2) * tamanho;
        ref.current?.setMatrixAt(k, m.makeTranslation(x, 0.012, z));
        ref.current?.setColorAt(k, (a + b) % 2 ? c2 : c1);
        k++;
      }
    if (ref.current) {
      ref.current.instanceMatrix.needsUpdate = true;
      if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
    }
  }, [n, tamanho, claro, escuro]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, n * n]} receiveShadow>
      <boxGeometry args={[tamanho - 0.025, 0.024, tamanho - 0.025]} />
      <meshStandardMaterial color="#ffffff" roughness={0.22} metalness={0} envMapIntensity={1} />
    </instancedMesh>
  );
}

/*
 * Meandro grego em anel: a mesma tira da interface (16 × 12 unidades por módulo),
 * dobrada em círculo e montada com barrinhas instanciadas.
 */
const MODULO_MEANDRO: [number, number, number, number][] = [
  [0, 11.25, 16, 11.25],
  [3, 11.25, 3, 0.75],
  [3, 0.75, 13, 0.75],
  [13, 0.75, 13, 8],
  [13, 8, 7, 8],
  [7, 8, 7, 4.5],
  [7, 4.5, 10, 4.5],
];
const GEO_BARRA = new THREE.BoxGeometry(1, 1, 1);

function MeandroCircular({ raio, y, cor, passo = 0.4 }: { raio: number; y: number; cor: string; passo?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const n = Math.round((2 * Math.PI * raio) / passo);
  const s = (2 * Math.PI * raio) / (16 * n); // escala: unidades do módulo → metros
  const total = n * MODULO_MEANDRO.length;
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const eixo = new THREE.Vector3(0, 1, 0);
    const largura = 1.6 * s;
    let k = 0;
    for (let t = 0; t < n; t++)
      for (const [x1, y1, x2, y2] of MODULO_MEANDRO) {
        const horizontal = y1 === y2;
        const theta = ((t * 16 + (x1 + x2) / 2) * s) / raio;
        const r = raio + (6 - (y1 + y2) / 2) * s;
        const comp = (horizontal ? Math.abs(x2 - x1) : Math.abs(y2 - y1)) * s + largura;
        q.setFromAxisAngle(eixo, -theta - Math.PI / 2);
        m.compose(
          new THREE.Vector3(Math.cos(theta) * r, y, Math.sin(theta) * r),
          q,
          horizontal ? new THREE.Vector3(comp, 0.008, largura) : new THREE.Vector3(largura, 0.008, comp),
        );
        ref.current?.setMatrixAt(k++, m);
      }
    if (ref.current) ref.current.instanceMatrix.needsUpdate = true;
  }, [n, s, raio, y]);
  return (
    <instancedMesh ref={ref} args={[GEO_BARRA, undefined, total]} receiveShadow>
      <Plastico cor={cor} rugosidade={0.45} />
    </instancedMesh>
  );
}

/** Tapete redondo vinho com friso de bronze e meandro grego. */
function Tapete() {
  return (
    <group>
      <mesh position={[0, 0.03, 0]} receiveShadow>
        <cylinderGeometry args={[4.6, 4.6, 0.03, 96]} />
        <Plastico cor={VINHO} rugosidade={0.85} />
      </mesh>
      {[4.42, 3.9, 1.6].map((r, k) => (
        <mesh key={r} position={[0, 0.047, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <ringGeometry args={[r - (k === 0 ? 0.1 : 0.05), r, 96]} />
          <Plastico cor={BRONZE} rugosidade={0.5} />
        </mesh>
      ))}
      <MeandroCircular raio={4.16} y={0.05} cor={BRONZE} />
    </group>
  );
}

function Janela({ x }: { x: number }) {
  return (
    <group position={[x, 0, 0]}>
      {/* caixilho */}
      <RoundedBox args={[1.5, 1.7, 0.12]} radius={0.03} smoothness={2} position={[0, 1.55, 0.22]}>
        <Plastico cor="#f7f2e8" />
      </RoundedBox>
      <mesh position={[0, 1.5, 0.29]}>
        <boxGeometry args={[1.22, 1.4, 0.02]} />
        <meshStandardMaterial color="#bfe0ff" emissive="#9fcdff" emissiveIntensity={0.35} roughness={0.08} metalness={0.1} />
      </mesh>
      {/* arco superior */}
      <mesh position={[0, 2.2, 0.29]}>
        <circleGeometry args={[0.61, 32, 0, Math.PI]} />
        <meshStandardMaterial color="#bfe0ff" emissive="#9fcdff" emissiveIntensity={0.35} roughness={0.08} />
      </mesh>
      <mesh position={[0, 2.2, 0.27]}>
        <torusGeometry args={[0.66, 0.06, 8, 32, Math.PI]} />
        <Plastico cor="#f7f2e8" />
      </mesh>
      {/* travessas */}
      <mesh position={[0, 1.55, 0.31]}>
        <boxGeometry args={[0.05, 1.55, 0.03]} />
        <Plastico cor="#f7f2e8" />
      </mesh>
      <mesh position={[0, 1.65, 0.31]}>
        <boxGeometry args={[1.22, 0.05, 0.03]} />
        <Plastico cor="#f7f2e8" />
      </mesh>
      {/* cortinas */}
      {[-1, 1].map((s) => (
        <RoundedBox key={s} args={[0.28, 2.2, 0.1]} radius={0.04} smoothness={2} position={[s * 0.88, 1.5, 0.34]}>
          <Plastico cor={VINHO} rugosidade={0.7} />
        </RoundedBox>
      ))}
      <RoundedBox args={[2.1, 0.14, 0.14]} radius={0.03} smoothness={2} position={[0, 2.72, 0.36]}>
        <Plastico cor={BRONZE_ESCURO} />
      </RoundedBox>
    </group>
  );
}

function Lareira({ animar }: { animar: boolean }) {
  const chamas = useRef<THREE.Group>(null);
  const luz = useRef<THREE.PointLight>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    chamas.current?.children.forEach((c, k) => {
      const f = animar ? 1 + Math.sin(t * (8 + k) + k) * 0.12 : 1;
      c.scale.set(1, f, 1);
    });
    if (luz.current) luz.current.intensity = animar ? 5 + Math.sin(t * 11) * 0.6 : 5;
  });
  return (
    <group position={[0, 0, 0.35]}>
      {/* corpo de pedra */}
      <RoundedBox args={[2.0, 1.35, 0.5]} radius={0.04} smoothness={2} position={[0, 0.68, 0]}>
        <Plastico cor="#d9cfc0" />
      </RoundedBox>
      <mesh position={[0, 0.5, 0.2]}>
        <boxGeometry args={[1.1, 0.8, 0.2]} />
        <meshStandardMaterial color="#1d1512" roughness={0.9} />
      </mesh>
      {/* lenha e fogo */}
      {[-0.2, 0.2].map((x) => (
        <mesh key={x} position={[x, 0.17, 0.25]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.06, 0.06, 0.5, 10]} />
          <Plastico cor="#5a3a22" />
        </mesh>
      ))}
      <group ref={chamas} position={[0, 0.32, 0.27]}>
        {[-0.18, 0, 0.18].map((x, k) => (
          <mesh key={x} position={[x, k === 1 ? 0.06 : 0, 0]} userData={{ semSombra: true }}>
            <coneGeometry args={[0.11, k === 1 ? 0.45 : 0.32, 10]} />
            <meshStandardMaterial color="#ffb347" emissive="#ff6a00" emissiveIntensity={1.6} transparent opacity={0.9} />
          </mesh>
        ))}
      </group>
      <pointLight ref={luz} position={[0, 0.5, 0.8]} color="#ff9a3c" distance={5} decay={1.6} />
      {/* consolo com castiçais */}
      <RoundedBox args={[2.3, 0.12, 0.62]} radius={0.03} smoothness={2} position={[0, 1.41, 0.04]}>
        <Plastico cor="#8a5a34" />
      </RoundedBox>
      {[-0.85, 0.85].map((x) => (
        <group key={x} position={[x, 1.47, 0.05]}>
          <mesh position={[0, 0.12, 0]}>
            <cylinderGeometry args={[0.04, 0.08, 0.24, 12]} />
            <Plastico cor={BRONZE} rugosidade={0.25} />
          </mesh>
          <mesh position={[0, 0.32, 0]}>
            <cylinderGeometry args={[0.035, 0.035, 0.18, 10]} />
            <Plastico cor="#f5efe0" />
          </mesh>
          <mesh position={[0, 0.45, 0]} userData={{ semSombra: true }}>
            <coneGeometry args={[0.03, 0.08, 8]} />
            <meshBasicMaterial color="#ffc861" toneMapped={false} />
          </mesh>
        </group>
      ))}
      {/* quadro: paisagem montada com placas */}
      <group position={[0, 2.25, -0.05]}>
        <RoundedBox args={[1.5, 0.95, 0.08]} radius={0.03} smoothness={2}>
          <Plastico cor={BRONZE_ESCURO} rugosidade={0.3} />
        </RoundedBox>
        <mesh position={[0, 0.12, 0.05]}>
          <planeGeometry args={[1.3, 0.5]} />
          <Plastico cor="#8fc1e8" />
        </mesh>
        <mesh position={[0, -0.2, 0.05]}>
          <planeGeometry args={[1.3, 0.3]} />
          <Plastico cor="#5c9b4d" />
        </mesh>
        <mesh position={[0.32, 0.2, 0.055]}>
          <circleGeometry args={[0.09, 20]} />
          <Plastico cor="#ffd34d" />
        </mesh>
      </group>
    </group>
  );
}

/** Parede do fundo: lambri, rodameio dourado, janelas em arco e lareira. */
function ParedeFundo({ animar }: { animar: boolean }) {
  const pinos = useMemo(() => {
    const out: [number, number, number][] = [];
    for (let x = -6.8; x <= 6.8; x += 0.42) out.push([x, 3.0, 0.0]);
    return out;
  }, []);
  return (
    <group position={[0, 0, -7.0]}>
      <RoundedBox args={[14.4, 3.0, 0.32]} radius={0.04} smoothness={2} position={[0, 1.5, 0]}>
        <Plastico cor="#efe5d3" />
      </RoundedBox>
      <RoundedBox args={[14.4, 0.95, 0.36]} radius={0.03} smoothness={2} position={[0, 0.48, 0.03]}>
        <Plastico cor={TERRACOTA} />
      </RoundedBox>
      <RoundedBox args={[14.4, 0.08, 0.42]} radius={0.02} smoothness={2} position={[0, 0.98, 0.04]}>
        <Plastico cor={BRONZE_ESCURO} />
      </RoundedBox>
      <RoundedBox args={[14.4, 0.14, 0.44]} radius={0.03} smoothness={2} position={[0, 2.95, 0.04]}>
        <Plastico cor={TERRACOTA} />
      </RoundedBox>
      <Pinos posicoes={pinos} cor={BRONZE} />
      <Janela x={-2.75} />
      <Janela x={2.75} />
      <Lareira animar={animar} />
    </group>
  );
}

function Estante({ posicao }: { posicao: [number, number, number] }) {
  const livros = useMemo(() => {
    const cores = [VINHO, TERRACOTA, BRONZE_ESCURO, OLIVA, '#5c3220', '#d9c3a0', '#8a3b2a'];
    const out: { x: number; y: number; h: number; w: number; cor: string }[] = [];
    [0.55, 1.15, 1.75].forEach((y, prat) => {
      let x = -0.8;
      let k = prat * 3;
      while (x < 0.75) {
        const w = 0.09 + ((k * 7) % 5) * 0.015;
        const h = 0.36 + ((k * 3) % 4) * 0.04;
        out.push({ x: x + w / 2, y: y + h / 2, h, w, cor: cores[k % cores.length] });
        x += w + 0.01;
        k++;
      }
    });
    return out;
  }, []);
  return (
    <group position={posicao}>
      <RoundedBox args={[1.9, 2.3, 0.5]} radius={0.03} smoothness={2} position={[0, 1.15, -0.05]}>
        <Plastico cor="#6b3f22" />
      </RoundedBox>
      <mesh position={[0, 1.15, 0.18]}>
        <boxGeometry args={[1.72, 2.05, 0.06]} />
        <Plastico cor="#3d2414" />
      </mesh>
      {[0.5, 1.1, 1.7].map((y) => (
        <RoundedBox key={y} args={[1.75, 0.05, 0.42]} radius={0.01} smoothness={2} position={[0, y, 0.02]}>
          <Plastico cor="#8a5a34" />
        </RoundedBox>
      ))}
      {livros.map((l, k) => (
        <RoundedBox key={k} args={[l.w, l.h, 0.3]} radius={0.012} smoothness={2} position={[l.x, l.y, 0.06]}>
          <Plastico cor={l.cor} />
        </RoundedBox>
      ))}
      <Pinos posicoes={grade(0, 2.3, -0.05, 6, 1, 0.3)} cor="#6b3f22" />
    </group>
  );
}

function Relogio({ posicao, animar }: { posicao: [number, number, number]; animar: boolean }) {
  const pendulo = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (pendulo.current) pendulo.current.rotation.z = animar ? Math.sin(clock.elapsedTime * 2.4) * 0.25 : 0;
  });
  return (
    <group position={posicao}>
      <RoundedBox args={[0.7, 0.2, 0.5]} radius={0.03} smoothness={2} position={[0, 0.1, 0]}>
        <Plastico cor="#5a2f19" />
      </RoundedBox>
      <RoundedBox args={[0.55, 1.5, 0.4]} radius={0.03} smoothness={2} position={[0, 0.95, 0]}>
        <Plastico cor="#7a4024" />
      </RoundedBox>
      <mesh position={[0, 0.95, 0.205]}>
        <boxGeometry args={[0.34, 1.05, 0.02]} />
        <meshStandardMaterial color="#d8e6f2" transparent opacity={0.35} roughness={0.05} />
      </mesh>
      <group ref={pendulo} position={[0, 1.4, 0.15]}>
        <mesh position={[0, -0.38, 0]}>
          <boxGeometry args={[0.02, 0.76, 0.02]} />
          <Plastico cor={BRONZE} rugosidade={0.25} />
        </mesh>
        <mesh position={[0, -0.78, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.08, 0.08, 0.03, 20]} />
          <Plastico cor={BRONZE} rugosidade={0.25} />
        </mesh>
      </group>
      <RoundedBox args={[0.7, 0.75, 0.48]} radius={0.04} smoothness={2} position={[0, 2.05, 0]}>
        <Plastico cor="#5a2f19" />
      </RoundedBox>
      <mesh position={[0, 2.05, 0.245]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.24, 0.24, 0.02, 32]} />
        <Plastico cor="#f8f2e6" />
      </mesh>
      {[0, 1].map((k) => (
        <mesh key={k} position={[0, 2.05, 0.26]} rotation={[0, 0, k ? -0.9 : 0.4]}>
          <boxGeometry args={[0.02, k ? 0.18 : 0.13, 0.01]} />
          <Plastico cor="#1c1a19" />
        </mesh>
      ))}
      <Pinos posicoes={grade(0, 2.43, 0, 2, 1, 0.26)} cor="#5a2f19" />
    </group>
  );
}

function Busto({ posicao }: { posicao: [number, number, number] }) {
  return (
    <group position={posicao}>
      <RoundedBox args={[0.6, 0.12, 0.6]} radius={0.03} smoothness={2} position={[0, 0.06, 0]}>
        <Plastico cor="#d9d4cb" />
      </RoundedBox>
      <mesh position={[0, 0.62, 0]}>
        <cylinderGeometry args={[0.2, 0.24, 1.0, 20]} />
        <Plastico cor="#ece8e1" />
      </mesh>
      <RoundedBox args={[0.56, 0.1, 0.56]} radius={0.03} smoothness={2} position={[0, 1.15, 0]}>
        <Plastico cor="#d9d4cb" />
      </RoundedBox>
      {/* busto de mármore: ombros, pescoço, cabeça com barba */}
      <mesh position={[0, 1.34, 0]} scale={[1, 0.6, 0.65]}>
        <sphereGeometry args={[0.3, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <Plastico cor="#f4f1ec" rugosidade={0.3} />
      </mesh>
      <mesh position={[0, 1.47, 0]}>
        <cylinderGeometry args={[0.07, 0.08, 0.14, 14]} />
        <Plastico cor="#f4f1ec" rugosidade={0.3} />
      </mesh>
      <mesh position={[0, 1.65, 0]}>
        <sphereGeometry args={[0.16, 22, 16]} />
        <Plastico cor="#f4f1ec" rugosidade={0.3} />
      </mesh>
      <mesh position={[0, 1.55, 0.1]} scale={[1, 1.3, 0.7]}>
        <sphereGeometry args={[0.09, 14, 10]} />
        <Plastico cor="#e8e3da" rugosidade={0.3} />
      </mesh>
    </group>
  );
}

function Globo({ posicao, animar }: { posicao: [number, number, number]; animar: boolean }) {
  const esfera = useRef<THREE.Group>(null);
  useFrame((_, d) => {
    if (esfera.current && animar) esfera.current.rotation.y += d * 0.3;
  });
  return (
    <group position={posicao}>
      {[-1, 1].map((s) =>
        [-1, 1].map((t) => (
          <mesh key={`${s}${t}`} position={[s * 0.18, 0.35, t * 0.18]} rotation={[t * 0.2, 0, -s * 0.2]}>
            <cylinderGeometry args={[0.03, 0.03, 0.72, 8]} />
            <Plastico cor="#6b3f22" />
          </mesh>
        )),
      )}
      <mesh position={[0, 0.72, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.32, 0.03, 8, 32]} />
        <Plastico cor="#8a5a34" />
      </mesh>
      <group ref={esfera} position={[0, 0.95, 0]} rotation={[0, 0, 0.4]}>
        <mesh>
          <sphereGeometry args={[0.3, 28, 20]} />
          <Plastico cor="#4d7f96" rugosidade={0.3} />
        </mesh>
        {[
          [0.2, 0.1, 0.15],
          [-0.18, -0.05, 0.18],
          [0.05, 0.18, -0.22],
        ].map((p, k) => (
          <mesh key={k} position={p as [number, number, number]} scale={[1.2, 0.8, 0.5]}>
            <sphereGeometry args={[0.11, 12, 10]} />
            <Plastico cor={OLIVA_CLARA} />
          </mesh>
        ))}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.34, 0.018, 6, 32, Math.PI]} />
          <Plastico cor={BRONZE} rugosidade={0.25} />
        </mesh>
      </group>
    </group>
  );
}

/** Coluna clássica: base, fuste em anéis e capitel com pinos. */
function ColunaClassica({ posicao }: { posicao: [number, number, number] }) {
  const pinos = useMemo(() => grade(0, 2.86, 0, 2, 2, 0.26), []);
  return (
    <group position={posicao}>
      <RoundedBox args={[0.78, 0.18, 0.78]} radius={0.03} smoothness={2} position={[0, 0.09, 0]}>
        <Plastico cor="#ece7df" />
      </RoundedBox>
      <mesh position={[0, 0.24, 0]}>
        <cylinderGeometry args={[0.32, 0.34, 0.12, 28]} />
        <Plastico cor="#f4f1ec" />
      </mesh>
      {[0, 1, 2, 3, 4].map((k) => (
        <mesh key={k} position={[0, 0.54 + k * 0.42, 0]}>
          <cylinderGeometry args={[0.25, 0.26, 0.4, 16]} />
          <Plastico cor={k % 2 ? '#ebe6de' : '#f6f3ee'} />
        </mesh>
      ))}
      <mesh position={[0, 2.62, 0]}>
        <cylinderGeometry args={[0.34, 0.27, 0.16, 28]} />
        <Plastico cor="#f4f1ec" />
      </mesh>
      <RoundedBox args={[0.8, 0.14, 0.8]} radius={0.03} smoothness={2} position={[0, 2.77, 0]}>
        <Plastico cor="#ece7df" />
      </RoundedBox>
      <Pinos posicoes={pinos} cor="#ece7df" />
    </group>
  );
}

/** Oliveira em vaso de terracota (copas em bolas de folhagem). */
function Topiaria({ posicao }: { posicao: [number, number, number] }) {
  return (
    <group position={posicao}>
      <mesh position={[0, 0.28, 0]}>
        <cylinderGeometry args={[0.3, 0.22, 0.56, 20]} />
        <Plastico cor={TERRACOTA} rugosidade={0.6} />
      </mesh>
      <mesh position={[0, 0.58, 0]}>
        <torusGeometry args={[0.3, 0.035, 8, 24]} />
        <Plastico cor={BRONZE_ESCURO} />
      </mesh>
      <mesh position={[0, 0.85, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 0.5, 8]} />
        <Plastico cor="#6b3f22" />
      </mesh>
      <mesh position={[0, 1.2, 0]}>
        <sphereGeometry args={[0.36, 20, 16]} />
        <Plastico cor={OLIVA} rugosidade={0.6} />
      </mesh>
      <mesh position={[0, 1.62, 0]}>
        <sphereGeometry args={[0.22, 18, 14]} />
        <Plastico cor={OLIVA_CLARA} rugosidade={0.6} />
      </mesh>
    </group>
  );
}

export function AmbienteSalao({ animar = true }: { animar?: boolean }) {
  const p = TEMAS.salao;
  return (
    <group>
      <Iluminacao quente />
      <PlacaBase p={p} soBorda={6.8} />
      <PisoXadrez lado={13.5} claro="#efe2c8" escuro="#b8704a" />
      <Tapete />
      <ParedeFundo animar={animar} />
      <Estante posicao={[-5.15, 0, -6.45]} />
      <Relogio posicao={[5.15, 0, -6.5]} animar={animar} />
      <ColunaClassica posicao={[-6.55, 0, -6.35]} />
      <ColunaClassica posicao={[6.55, 0, -6.35]} />
      <Busto posicao={[-6.1, 0, -3.4]} />
      <Globo posicao={[6.1, 0, -3.5]} animar={animar} />
      <Topiaria posicao={[-6.3, 0, 0.9]} />
      <Topiaria posicao={[6.3, 0, 0.9]} />
      <Topiaria posicao={[-6.3, 0, 5.4]} />
      <Topiaria posicao={[6.3, 0, 5.4]} />
    </group>
  );
}

/* ---------- mesa do salão ---------- */

/** Mesa de mogno com toalha de linho, barrado de bronze e candelabro com cachos de uva. */
export function MesaSalao({ animar }: { animar: boolean }) {
  const bicos = useRef<THREE.InstancedMesh>(null);
  const chamas = useRef<THREE.Group>(null);
  const N_BICOS = 64;
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    for (let k = 0; k < N_BICOS; k++) {
      const a = (k / N_BICOS) * Math.PI * 2;
      bicos.current?.setMatrixAt(k, m.makeTranslation(Math.cos(a) * 3.02, TOPO_MESA - 0.46, Math.sin(a) * 3.02));
    }
    if (bicos.current) bicos.current.instanceMatrix.needsUpdate = true;
  }, []);
  useFrame(({ clock }) => {
    chamas.current?.children.forEach((c, k) => {
      c.scale.y = animar ? 1 + Math.sin(clock.elapsedTime * 10 + k * 1.7) * 0.15 : 1;
    });
  });
  const velas = useMemo(
    () => [[0, 0], ...Array.from({ length: 4 }, (_, k) => [Math.cos(k * 1.5708 + 0.785) * 0.3, Math.sin(k * 1.5708 + 0.785) * 0.3])],
    [],
  );
  return (
    <group>
      {/* pés em garra e coluna torneada */}
      {[0, 1, 2, 3].map((k) => {
        const a = k * 1.5708 + 0.785;
        return (
          <RoundedBox key={k} args={[0.9, 0.16, 0.24]} radius={0.06} smoothness={3} position={[Math.cos(a) * 0.55, 0.08, Math.sin(a) * 0.55]} rotation={[0, -a, 0]}>
            <Plastico cor="#4a1d12" />
          </RoundedBox>
        );
      })}
      {[0.3, 0.55, 0.78].map((y, k) => (
        <mesh key={y} position={[0, y, 0]}>
          <cylinderGeometry args={[k === 1 ? 0.24 : 0.32, k === 1 ? 0.32 : 0.24, 0.26, 28]} />
          <Plastico cor={k === 1 ? BRONZE_ESCURO : '#5a2318'} />
        </mesh>
      ))}
      {/* tampo de mogno */}
      <mesh geometry={GEO_TAMPO} position={[0, TOPO_MESA, 0]}>
        <Plastico cor="#5a2318" rugosidade={0.3} />
      </mesh>
      {/* toalha: disco, caimento, renda e barrado dourado */}
      <mesh position={[0, TOPO_MESA + 0.006, 0]}>
        <cylinderGeometry args={[2.98, 2.98, 0.012, 96]} />
        <Plastico cor="#fbf8f1" rugosidade={0.7} />
      </mesh>
      <mesh position={[0, TOPO_MESA - 0.21, 0]}>
        <cylinderGeometry args={[2.985, 3.03, 0.44, 96, 1, true]} />
        <Plastico cor="#fbf8f1" rugosidade={0.75} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, TOPO_MESA - 0.4, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[3.03, 0.03, 8, 120]} />
        <Plastico cor={BRONZE} rugosidade={0.3} />
      </mesh>
      <instancedMesh ref={bicos} args={[undefined, undefined, N_BICOS]}>
        <sphereGeometry args={[0.07, 10, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
        <Plastico cor="#fbf8f1" rugosidade={0.75} />
      </instancedMesh>
      {/* faixa decorativa da toalha, perto da borda (longe dos garfos) */}
      <mesh position={[0, TOPO_MESA + 0.014, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.78, 2.84, 96]} />
        <Plastico cor="#b8704a" rugosidade={0.4} />
      </mesh>

      {/* centro: candelabro de bronze com cinco velas e coroa de uvas e folhas de oliveira */}
      <group position={[0, TOPO_MESA + 0.012, 0]}>
        <mesh position={[0, 0.03, 0]}>
          <cylinderGeometry args={[0.32, 0.38, 0.06, 32]} />
          <Plastico cor={BRONZE} rugosidade={0.22} />
        </mesh>
        <mesh position={[0, 0.25, 0]}>
          <cylinderGeometry args={[0.05, 0.09, 0.42, 16]} />
          <Plastico cor={BRONZE} rugosidade={0.22} />
        </mesh>
        <mesh position={[0, 0.46, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.3, 0.025, 8, 32]} />
          <Plastico cor={BRONZE} rugosidade={0.22} />
        </mesh>
        <group ref={chamas}>
          {velas.map(([x, z], k) => (
            <group key={k} position={[x, k === 0 ? 0.52 : 0.47, z]}>
              <mesh position={[0, 0.12, 0]}>
                <cylinderGeometry args={[0.035, 0.035, 0.24, 12]} />
                <Plastico cor="#fbf6ea" />
              </mesh>
              <mesh position={[0, 0.29, 0]} userData={{ semSombra: true }}>
                <coneGeometry args={[0.028, 0.09, 8]} />
                <meshBasicMaterial color="#ffc861" toneMapped={false} />
              </mesh>
            </group>
          ))}
        </group>
        <pointLight position={[0, 0.9, 0]} intensity={2.2} distance={4} decay={1.6} color="#ffd59a" />
        {Array.from({ length: 12 }, (_, k) => {
          const a = (k / 12) * Math.PI * 2;
          return (
            <group key={k} position={[Math.cos(a) * 0.55, 0.06, Math.sin(a) * 0.55]}>
              <mesh>
                <sphereGeometry args={[k % 2 ? 0.075 : 0.065, 12, 10]} />
                <Plastico cor={k % 3 === 0 ? '#8a4a6e' : '#4f1f3f'} rugosidade={0.35} />
              </mesh>
              <mesh position={[0.06, -0.03, 0]} rotation={[0, a, 0.4]} scale={[1, 0.3, 0.6]}>
                <sphereGeometry args={[0.07, 10, 8]} />
                <Plastico cor={OLIVA} />
              </mesh>
            </group>
          );
        })}
      </group>
    </group>
  );
}
