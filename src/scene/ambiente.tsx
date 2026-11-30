import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';

export type Tema = 'taverna' | 'salao';

export const TEMAS: Record<Tema, { nome: string; fundo: string; neblina: [number, number] }> = {
  taverna: { nome: 'Taverna', fundo: '#1a120d', neblina: [11, 22] },
  salao: { nome: 'Salão clássico', fundo: '#141b26', neblina: [14, 26] },
};

/* ---------- textura procedural de tábuas de madeira ---------- */
let texturaTabuas: THREE.CanvasTexture | null = null;

function aleatorio(semente: number) {
  let s = semente;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function obterTexturaTabuas(): THREE.CanvasTexture {
  if (texturaTabuas) return texturaTabuas;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d')!;
  const r = aleatorio(7);
  const alturaTabua = 42;
  for (let y = 0; y < c.height; y += alturaTabua) {
    let x = -Math.floor(r() * 200);
    while (x < c.width) {
      const largura = 160 + Math.floor(r() * 180);
      const tom = 70 + Math.floor(r() * 30);
      g.fillStyle = `hsl(26 ${40 + r() * 12}% ${tom / 2.5}%)`;
      g.fillRect(x, y, largura, alturaTabua);
      // veios
      g.strokeStyle = 'rgba(30,15,5,0.18)';
      g.lineWidth = 1;
      for (let k = 0; k < 4; k++) {
        const yy = y + 6 + r() * (alturaTabua - 12);
        g.beginPath();
        g.moveTo(x, yy);
        g.bezierCurveTo(x + largura * 0.3, yy + (r() - 0.5) * 6, x + largura * 0.7, yy + (r() - 0.5) * 6, x + largura, yy);
        g.stroke();
      }
      // junta entre tábuas
      g.fillStyle = 'rgba(20,10,4,0.75)';
      g.fillRect(x + largura - 2, y, 2, alturaTabua);
      x += largura;
    }
    g.fillStyle = 'rgba(20,10,4,0.8)';
    g.fillRect(0, y + alturaTabua - 3, c.width, 3);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(4, 4);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  texturaTabuas = t;
  return t;
}

/* ---------- objetos de cenário ---------- */

const PERFIL_BARRIL = [
  [0.001, 0],
  [0.38, 0],
  [0.45, 0.2],
  [0.48, 0.45],
  [0.45, 0.7],
  [0.38, 0.9],
  [0.001, 0.9],
].map(([x, y]) => new THREE.Vector2(x, y));
const GEO_BARRIL = new THREE.LatheGeometry(PERFIL_BARRIL, 24);

function Barril({ posicao, deitado = false, giro = 0 }: { posicao: [number, number, number]; deitado?: boolean; giro?: number }) {
  return (
    <group position={posicao} rotation={deitado ? [0, giro, Math.PI / 2] : [0, giro, 0]}>
      <group position={deitado ? [0, -0.45, 0] : [0, 0, 0]}>
        <mesh geometry={GEO_BARRIL}>
          <meshStandardMaterial color="#7a4a26" roughness={0.8} />
        </mesh>
        {[0.12, 0.78].map((y) => (
          <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.425, 0.022, 6, 32]} />
            <meshStandardMaterial color="#3b3633" metalness={0.6} roughness={0.5} />
          </mesh>
        ))}
        <mesh position={[0, 0.901, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.38, 24]} />
          <meshStandardMaterial color="#8b5a31" roughness={0.85} />
        </mesh>
      </group>
    </group>
  );
}

function Caixote({ posicao, giro = 0, lado = 0.75 }: { posicao: [number, number, number]; giro?: number; lado?: number }) {
  return (
    <group position={posicao} rotation={[0, giro, 0]}>
      <mesh position={[0, lado / 2, 0]}>
        <boxGeometry args={[lado, lado, lado]} />
        <meshStandardMaterial color="#9a6a3c" roughness={0.85} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0, lado / 2, (s * lado) / 2 + s * 0.005]} rotation={[0, 0, Math.PI / 4]}>
          <boxGeometry args={[lado * 1.3, 0.07, 0.02]} />
          <meshStandardMaterial color="#6e4724" roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

/** Tocha com chama e luz tremulante (a luz é o que dá o clima de taverna). */
function Tocha({ posicao, fase = 0, animar }: { posicao: [number, number, number]; fase?: number; animar: boolean }) {
  const luz = useRef<THREE.PointLight>(null);
  const chama = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime + fase;
    const f = animar ? 1 + Math.sin(t * 9) * 0.08 + Math.sin(t * 23) * 0.06 : 1;
    if (luz.current) luz.current.intensity = 9 * f;
    if (chama.current) chama.current.scale.set(1, f * 1.1, 1);
  });
  return (
    <group position={posicao}>
      <mesh position={[0, 1.2, 0]}>
        <cylinderGeometry args={[0.05, 0.07, 2.4, 8]} />
        <meshStandardMaterial color="#2b211b" roughness={0.9} />
      </mesh>
      <mesh position={[0, 2.43, 0]}>
        <cylinderGeometry args={[0.12, 0.07, 0.14, 10]} />
        <meshStandardMaterial color="#3b3633" metalness={0.5} roughness={0.5} />
      </mesh>
      <mesh ref={chama} position={[0, 2.62, 0]}>
        <coneGeometry args={[0.1, 0.32, 10]} />
        <meshBasicMaterial color="#ffb347" toneMapped={false} />
      </mesh>
      <mesh position={[0, 2.58, 0]}>
        <sphereGeometry args={[0.07, 10, 8]} />
        <meshBasicMaterial color="#fff2b0" toneMapped={false} />
      </mesh>
      <pointLight ref={luz} position={[0, 2.7, 0]} color="#ff9a3c" distance={8} decay={1.6} />
    </group>
  );
}

/** Vela sobre a mesa. */
export function Vela({ posicao, animar }: { posicao: [number, number, number]; animar: boolean }) {
  const chama = useRef<THREE.Mesh>(null);
  const fase = useMemo(() => posicao[0] * 3 + posicao[2], [posicao]);
  useFrame(({ clock }) => {
    if (chama.current && animar) chama.current.scale.y = 1 + Math.sin(clock.elapsedTime * 11 + fase) * 0.15;
  });
  return (
    <group position={posicao}>
      <mesh position={[0, 0.03, 0]}>
        <cylinderGeometry args={[0.09, 0.1, 0.04, 14]} />
        <meshStandardMaterial color="#8c8279" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.16, 0]}>
        <cylinderGeometry args={[0.045, 0.045, 0.22, 12]} />
        <meshStandardMaterial color="#f3ead7" roughness={0.6} />
      </mesh>
      <mesh ref={chama} position={[0, 0.31, 0]}>
        <coneGeometry args={[0.03, 0.09, 8]} />
        <meshBasicMaterial color="#ffc861" toneMapped={false} />
      </mesh>
    </group>
  );
}

/** Caneca de madeira com alça. */
export function Caneca({ posicao, giro = 0 }: { posicao: [number, number, number]; giro?: number }) {
  return (
    <group position={posicao} rotation={[0, giro, 0]}>
      <mesh position={[0, 0.11, 0]}>
        <cylinderGeometry args={[0.08, 0.075, 0.22, 14]} />
        <meshStandardMaterial color="#8a5a32" roughness={0.75} />
      </mesh>
      <mesh position={[0.1, 0.11, 0]}>
        <torusGeometry args={[0.05, 0.014, 6, 14]} />
        <meshStandardMaterial color="#6b4426" roughness={0.75} />
      </mesh>
      <mesh position={[0, 0.215, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.07, 14]} />
        <meshStandardMaterial color="#e8c46a" roughness={0.4} />
      </mesh>
    </group>
  );
}

/* ---------- ambientes completos ---------- */

export function AmbienteTaverna({ animar }: { animar: boolean }) {
  const tabuas = obterTexturaTabuas();
  return (
    <group>
      <hemisphereLight args={['#ffe2bd', '#3a2516', 1.05]} />
      <directionalLight position={[3, 10, 5]} intensity={1.35} color="#ffe8c8" />
      <directionalLight position={[-5, 6, 6]} intensity={0.35} color="#ffd2a1" />
      <pointLight position={[0, 3.4, 0]} intensity={9} distance={8} color="#ffc27a" />
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[22, 22]} />
        <meshStandardMaterial map={tabuas} roughness={0.85} />
      </mesh>
      <Barril posicao={[-4.6, 0, -3.4]} />
      <Barril posicao={[-5.3, 0, -2.5]} giro={0.6} />
      <Barril posicao={[-4.9, 0.45, -4.4]} deitado giro={0.3} />
      <Caixote posicao={[4.8, 0, -3.0]} giro={0.5} />
      <Caixote posicao={[5.4, 0, -2.0]} giro={-0.2} lado={0.6} />
      <Tocha posicao={[-3.6, 0, -5.0]} animar={animar} />
      <Tocha posicao={[3.9, 0, -4.8]} fase={1.7} animar={animar} />
    </group>
  );
}

export function AmbienteSalao() {
  return (
    <group>
      <hemisphereLight args={['#fff3e0', '#2a3242', 0.75]} />
      <directionalLight position={[4, 10, 6]} intensity={1.35} color="#fff1dc" />
      <directionalLight position={[-6, 5, -5]} intensity={0.45} color="#9cc3ff" />
      <pointLight position={[0, 3.2, 0]} intensity={6} distance={7} color="#ffd9a0" />
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[11, 64]} />
        <meshStandardMaterial color="#1b2330" roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
        <circleGeometry args={[5.4, 72]} />
        <meshStandardMaterial color="#3a2f4a" roughness={0.95} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.007, 0]}>
        <ringGeometry args={[4.9, 5.1, 72]} />
        <meshStandardMaterial color="#c9a45c" roughness={0.8} />
      </mesh>
    </group>
  );
}
