import { Environment, Lightformer, RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { GEO_BARRIL } from './recursos';

/*
 * Cenário do diorama: placa de base com pinos de encaixe, piso liso sob a mesa e
 * objetos montados com peças. Os pinos ficam na borda e nos objetos, nunca entre os pratos.
 */
export type Tema = 'taverna' | 'salao';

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
  taverna: {
    nome: 'Taverna',
    fundo: '#efe4d3',
    neblina: [20, 38],
    placa: '#9c7a52',
    piso: '#d8c09a',
    madeira: '#8a4f2a',
    madeiraEscura: '#5e3519',
  },
  salao: {
    nome: 'Salão clássico',
    fundo: '#e3e9f0',
    neblina: [20, 38],
    placa: '#7f93ab',
    piso: '#d9dee6',
    madeira: '#9a6a43',
    madeiraEscura: '#6b4528',
  },
};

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

function PlacaBase({ p }: { p: Paleta }) {
  const pinos = useMemo(() => {
    const out: [number, number, number][] = [];
    const passo = 0.42;
    const meio = LADO_PLACA / 2 - 0.3;
    for (let x = -meio; x <= meio; x += passo)
      for (let z = -meio; z <= meio; z += passo) if (Math.hypot(x, z) > RAIO_LIVRE + 0.25) out.push([x, 0, z]);
    return out;
  }, []);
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

/* ---------- objetos montados ---------- */
function Barril({ posicao, giro = 0 }: { posicao: [number, number, number]; giro?: number }) {
  const pinos = useMemo(
    () =>
      [0, 1, 2, 3].map((k) => [Math.cos(k * 1.5708 + 0.785) * 0.17, 0.8, Math.sin(k * 1.5708 + 0.785) * 0.17] as [number, number, number]),
    [],
  );
  return (
    <group position={posicao} rotation={[0, giro, 0]}>
      <mesh geometry={GEO_BARRIL} castShadow receiveShadow>
        <Plastico cor="#8b5a2b" />
      </mesh>
      {[0.12, 0.68].map((y) => (
        <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.415, 0.03, 8, 32]} />
          <Plastico cor="#4a4440" />
        </mesh>
      ))}
      <Pinos posicoes={pinos} cor="#8b5a2b" />
    </group>
  );
}

function Caixote({ posicao, giro = 0, lado = 0.7 }: { posicao: [number, number, number]; giro?: number; lado?: number }) {
  const n = lado > 0.6 ? 2 : 1;
  const pinos = useMemo(() => grade(0, lado, 0, n, n, lado / 2.2), [lado, n]);
  return (
    <group position={posicao} rotation={[0, giro, 0]}>
      <RoundedBox args={[lado, lado, lado]} radius={0.04} smoothness={3} position={[0, lado / 2, 0]} castShadow receiveShadow>
        <Plastico cor="#b07a43" />
      </RoundedBox>
      <Pinos posicoes={pinos} cor="#b07a43" />
    </group>
  );
}

/** Tocha montada: haste de peças, suporte e chama de plástico translúcido. */
function Tocha({ posicao, fase = 0, animar }: { posicao: [number, number, number]; fase?: number; animar: boolean }) {
  const chama = useRef<THREE.Mesh>(null);
  const luz = useRef<THREE.PointLight>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime + fase;
    const f = animar ? 1 + Math.sin(t * 9) * 0.06 + Math.sin(t * 23) * 0.04 : 1;
    if (chama.current) chama.current.scale.set(1, f, 1);
    if (luz.current) luz.current.intensity = 3 * f;
  });
  return (
    <group position={posicao}>
      {[0, 1, 2, 3].map((k) => (
        <RoundedBox key={k} args={[0.16, 0.5, 0.16]} radius={0.02} smoothness={2} position={[0, 0.25 + k * 0.5, 0]} castShadow>
          <Plastico cor={k % 2 ? '#5b4a3e' : '#6b584a'} />
        </RoundedBox>
      ))}
      <mesh position={[0, 2.06, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.1, 0.12, 16]} />
        <Plastico cor="#3e3a37" />
      </mesh>
      <mesh ref={chama} position={[0, 2.3, 0]}>
        <coneGeometry args={[0.12, 0.36, 12]} />
        <meshStandardMaterial color="#ff9d2e" emissive="#ff7a00" emissiveIntensity={1.4} transparent opacity={0.85} roughness={0.2} />
      </mesh>
      <pointLight ref={luz} position={[0, 2.4, 0]} color="#ffa24a" distance={6} decay={1.5} />
    </group>
  );
}

/** Coluna montada com peças cilíndricas e capitel com pinos. */
function Coluna({ posicao }: { posicao: [number, number, number] }) {
  const pinos = useMemo(() => grade(0, 2.36, 0, 2, 2, 0.24), []);
  return (
    <group position={posicao}>
      <RoundedBox args={[0.7, 0.16, 0.7]} radius={0.03} smoothness={2} position={[0, 0.08, 0]} castShadow receiveShadow>
        <Plastico cor="#eef0f3" />
      </RoundedBox>
      {[0, 1, 2, 3].map((k) => (
        <mesh key={k} position={[0, 0.41 + k * 0.48, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.24, 0.24, 0.46, 24]} />
          <Plastico cor={k % 2 ? '#e4e7ec' : '#f3f4f7'} />
        </mesh>
      ))}
      <RoundedBox args={[0.7, 0.16, 0.7]} radius={0.03} smoothness={2} position={[0, 2.28, 0]} castShadow receiveShadow>
        <Plastico cor="#eef0f3" />
      </RoundedBox>
      <Pinos posicoes={pinos} cor="#eef0f3" />
    </group>
  );
}

function Planta({ posicao }: { posicao: [number, number, number] }) {
  return (
    <group position={posicao}>
      <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.32, 0.25, 0.5, 20]} />
        <Plastico cor="#b5643c" />
      </mesh>
      {[0, 1, 2, 3, 4].map((k) => (
        <mesh key={k} position={[Math.cos(k * 1.256) * 0.12, 0.75 + (k % 2) * 0.12, Math.sin(k * 1.256) * 0.12]} rotation={[0.3 * Math.sin(k), k, 0.3 * Math.cos(k)]} castShadow>
          <coneGeometry args={[0.16, 0.6, 6]} />
          <Plastico cor={k % 2 ? '#3f8f4a' : '#4fa65a'} />
        </mesh>
      ))}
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

export function AmbienteTaverna({ animar }: { animar: boolean }) {
  const p = TEMAS.taverna;
  return (
    <group>
      <Iluminacao quente />
      <PlacaBase p={p} />
      <Barril posicao={[-5.2, 0, -3.6]} />
      <Barril posicao={[-5.9, 0, -2.6]} giro={0.6} />
      <Barril posicao={[-4.4, 0, -4.6]} giro={0.2} />
      <Caixote posicao={[5.3, 0, -3.4]} giro={0.5} />
      <Caixote posicao={[6.0, 0, -2.4]} giro={-0.2} lado={0.5} />
      <Tocha posicao={[-3.2, 0, -5.8]} animar={animar} />
      <Tocha posicao={[3.4, 0, -5.8]} fase={1.7} animar={animar} />
    </group>
  );
}

export function AmbienteSalao() {
  const p = TEMAS.salao;
  return (
    <group>
      <Iluminacao quente={false} />
      <PlacaBase p={p} />
      <Coluna posicao={[-4.8, 0, -4.8]} />
      <Coluna posicao={[4.8, 0, -4.8]} />
      <Planta posicao={[-5.8, 0, -2.6]} />
      <Planta posicao={[5.8, 0, -2.6]} />
    </group>
  );
}
