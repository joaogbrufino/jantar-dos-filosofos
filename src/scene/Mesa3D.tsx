import { OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { direito, esquerdo, estadoVisivel, NUM_FILOSOFOS, type EstadoMesa } from '../engine';
import { ROTULO_ESTADO } from '../content/textos';
import { COR_FILOSOFO, COR_GARFO_LIVRE } from '../ui/cores';

/*
 * Geometria (spec 4.1): numeração anti-horária vista de cima, P0 mais perto da câmera.
 * Pi fica no ângulo -90° + 72°·i; Gi fica entre P(i-1) e Pi, à esquerda de Pi.
 *
 * A cena só desenha o estado recebido do motor. Nenhuma animação decide posse.
 */
const TOPO = 1.0;
const grau = (g: number) => (g * Math.PI) / 180;
const anguloFilosofo = (i: number) => -90 + 72 * i;
const anguloGarfo = (g: number) => anguloFilosofo(g) - 36;
const pos = (anguloGraus: number, raio: number, y: number): [number, number, number] => [
  raio * Math.cos(grau(anguloGraus)),
  y,
  -raio * Math.sin(grau(anguloGraus)),
];

const ALVO = new THREE.Vector3(0, 0.6, 0.3);
const DIRECAO_CAMERA = new THREE.Vector3(0, 0.82, 0.57).normalize();

/** Âncoras dos rótulos: 0–4 filósofos, 5–9 garfos (atualizadas a cada quadro). */
type Ancoras = MutableRefObject<THREE.Vector3[]>;
const ANCORA_GARFO = (g: number) => NUM_FILOSOFOS + g;

interface Props {
  mesa: EstadoMesa;
  inspecionado: number;
  ultimoAtor: number | null;
  reduzirMovimento: boolean;
  /** Elemento destacado como pista depois de duas respostas erradas. */
  pista: { tipo: 'garfo' | 'filosofo'; id: number } | null;
  onFilosofo: (i: number) => void;
  onGarfo: (g: number) => void;
}

export default function Mesa3D(props: Props) {
  const [chaveCamera, setChaveCamera] = useState(0);
  const ancoras = useRef<THREE.Vector3[]>(
    Array.from({ length: NUM_FILOSOFOS * 2 }, (_, k) =>
      k < NUM_FILOSOFOS ? new THREE.Vector3(...pos(anguloFilosofo(k), 3.55, 2.35)) : new THREE.Vector3(),
    ),
  );
  const rotulos = useRef<(HTMLButtonElement | null)[]>([]);

  return (
    <div className="mesa3d">
      <Canvas camera={{ position: [0, 9, 7], fov: 40 }} dpr={[1, 2]} aria-hidden="true">
        <color attach="background" args={['#1c2431']} />
        <ambientLight intensity={0.75} />
        <directionalLight position={[4, 9, 6]} intensity={1.2} />
        <directionalLight position={[-5, 4, -4]} intensity={0.35} />
        <Cena {...props} ancoras={ancoras} />
        <AjusteCamera chave={chaveCamera} />
        <ProjetorDeRotulos ancoras={ancoras} rotulos={rotulos} />
        <OrbitControls
          key={chaveCamera}
          target={ALVO}
          enablePan={false}
          enableZoom={false} // a roda do mouse rola a página, não a câmera
          minPolarAngle={0.15}
          maxPolarAngle={1.15}
        />
      </Canvas>
      <Rotulos {...props} rotulos={rotulos} />
      <button type="button" className="botao-fantasma mesa3d__recentralizar" onClick={() => setChaveCamera((k) => k + 1)}>
        ⟲ Recentralizar câmera
      </button>
    </div>
  );
}

/** Câmera elevada e estável que enquadra a mesa inteira em qualquer proporção de tela. */
function AjusteCamera({ chave }: { chave: number }) {
  const { camera, size } = useThree();
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const vfov = grau(cam.fov);
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * (size.width / size.height));
    const distancia = Math.max(4.3 / Math.tan(vfov / 2), 4.7 / Math.tan(hfov / 2));
    cam.position.copy(DIRECAO_CAMERA).multiplyScalar(distancia).add(ALVO);
    cam.lookAt(ALVO);
    cam.updateProjectionMatrix();
  }, [camera, size.width, size.height, chave]);
  return null;
}

/** Projeta as âncoras 3D na tela e move os rótulos HTML (camada sobre o canvas). */
function ProjetorDeRotulos({ ancoras, rotulos }: { ancoras: Ancoras; rotulos: MutableRefObject<(HTMLButtonElement | null)[]> }) {
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, size }) => {
    ancoras.current.forEach((a, k) => {
      const el = rotulos.current[k];
      if (!el) return;
      v.copy(a).project(camera);
      const x = ((v.x + 1) / 2) * size.width;
      const y = ((1 - v.y) / 2) * size.height;
      el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
      el.style.visibility = v.z < 1 ? 'visible' : 'hidden';
    });
  });
  return null;
}

function Rotulos({
  mesa,
  inspecionado,
  ultimoAtor,
  pista,
  onFilosofo,
  onGarfo,
  rotulos,
}: Props & { rotulos: MutableRefObject<(HTMLButtonElement | null)[]> }) {
  const lados: Record<number, 'E' | 'D'> = { [esquerdo(inspecionado)]: 'E', [direito(inspecionado)]: 'D' };
  return (
    <div className="mesa3d__rotulos">
      {Array.from({ length: NUM_FILOSOFOS }, (_, i) => {
        const r = ROTULO_ESTADO[estadoVisivel(mesa, i)];
        const classes = [
          'rotulo3d',
          i === inspecionado && 'rotulo3d--foco',
          mesa.impasse?.includes(i) && 'rotulo3d--impasse',
          pista?.tipo === 'filosofo' && pista.id === i && 'rotulo3d--pista',
        ]
          .filter(Boolean)
          .join(' ');
        return (
          <button
            key={`p${i}`}
            ref={(el) => {
              rotulos.current[i] = el;
            }}
            type="button"
            tabIndex={-1}
            className={classes}
            style={{ borderColor: COR_FILOSOFO[i] }}
            onClick={() => onFilosofo(i)}
          >
            <span className="rotulo3d__id" style={{ background: COR_FILOSOFO[i] }}>
              P{i}
            </span>
            <span aria-hidden="true">{r.icone}</span> {r.texto}
            {ultimoAtor === i && <span className="rotulo3d__ultimo">agiu</span>}
          </button>
        );
      })}
      {mesa.donos.map((_, g) => (
        <button
          key={`g${g}`}
          ref={(el) => {
            rotulos.current[ANCORA_GARFO(g)] = el;
          }}
          type="button"
          tabIndex={-1}
          className={`rotulo-garfo ${lados[g] ? 'rotulo-garfo--foco' : ''} ${
            pista?.tipo === 'garfo' && pista.id === g ? 'rotulo-garfo--pista' : ''
          }`}
          onClick={() => onGarfo(g)}
        >
          G{g}
          {lados[g] && <span className="rotulo-garfo__lado">{lados[g]}</span>}
        </button>
      ))}
    </div>
  );
}

function Cena({ mesa, inspecionado, reduzirMovimento, pista, onFilosofo, onGarfo, ancoras }: Props & { ancoras: Ancoras }) {
  const garfosInspecionados = [esquerdo(inspecionado), direito(inspecionado)];
  return (
    <group>
      {/* mesa */}
      <mesh position={[0, TOPO - 0.09, 0]}>
        <cylinderGeometry args={[2.9, 2.9, 0.18, 64]} />
        <meshStandardMaterial color="#9c6b43" roughness={0.7} />
      </mesh>
      <mesh position={[0, TOPO / 2 - 0.1, 0]}>
        <cylinderGeometry args={[0.35, 0.5, TOPO - 0.2, 24]} />
        <meshStandardMaterial color="#6e4a2e" />
      </mesh>
      <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[6, 64]} />
        <meshStandardMaterial color="#26303f" />
      </mesh>

      {Array.from({ length: NUM_FILOSOFOS }, (_, i) => (
        <Filosofo key={i} i={i} mesa={mesa} inspecionado={inspecionado === i} onClick={() => onFilosofo(i)} />
      ))}

      {mesa.donos.map((dono, g) => (
        <Garfo
          key={g}
          g={g}
          dono={dono}
          destaque={garfosInspecionados.includes(g)}
          pista={pista?.tipo === 'garfo' && pista.id === g}
          reduzirMovimento={reduzirMovimento}
          ancora={ancoras.current[ANCORA_GARFO(g)]}
          onClick={() => onGarfo(g)}
        />
      ))}

      <SetasDeEspera mesa={mesa} />
    </group>
  );
}

function cursor(valor: string) {
  document.body.style.cursor = valor;
}

function Filosofo({
  i,
  mesa,
  inspecionado,
  onClick,
}: {
  i: number;
  mesa: EstadoMesa;
  inspecionado: boolean;
  onClick: () => void;
}) {
  const comendo = estadoVisivel(mesa, i) === 'comendo';
  return (
    <group
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      onPointerOver={() => cursor('pointer')}
      onPointerOut={() => cursor('auto')}
    >
      <group position={pos(anguloFilosofo(i), 3.55, 0)}>
        <mesh position={[0, 0.75, 0]}>
          <capsuleGeometry args={[0.38, 0.7, 8, 16]} />
          <meshStandardMaterial color={COR_FILOSOFO[i]} roughness={0.55} />
        </mesh>
        <mesh position={[0, 1.6, 0]}>
          <sphereGeometry args={[0.32, 24, 16]} />
          <meshStandardMaterial color="#f1d3b3" roughness={0.6} />
        </mesh>
        {inspecionado && (
          <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.6, 0.78, 48]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
        )}
      </group>
      {/* prato */}
      <mesh position={pos(anguloFilosofo(i), 2.2, TOPO + 0.02)}>
        <cylinderGeometry args={[0.45, 0.4, 0.04, 32]} />
        <meshStandardMaterial color="#f3f1ec" />
      </mesh>
      {comendo && (
        <mesh position={pos(anguloFilosofo(i), 2.2, TOPO + 0.1)}>
          <sphereGeometry args={[0.26, 16, 12]} />
          <meshStandardMaterial color="#f0c05a" roughness={0.9} />
        </mesh>
      )}
    </group>
  );
}

function alvoDoGarfo(g: number, dono: number | null) {
  if (dono === null) {
    const a = anguloGarfo(g);
    return { posicao: new THREE.Vector3(...pos(a, 2.0, TOPO + 0.03)), rotY: grau(a), inclinacao: 0 };
  }
  const lado = g === esquerdo(dono) ? -20 : 20;
  const a = anguloFilosofo(dono) + lado;
  return { posicao: new THREE.Vector3(...pos(a, 2.85, TOPO + 0.45)), rotY: grau(a), inclinacao: 0.5 };
}

function Garfo({
  g,
  dono,
  destaque,
  pista,
  reduzirMovimento,
  ancora,
  onClick,
}: {
  g: number;
  dono: number | null;
  destaque: boolean;
  pista: boolean;
  reduzirMovimento: boolean;
  ancora: THREE.Vector3;
  onClick: () => void;
}) {
  const ref = useRef<THREE.Group>(null);
  const alvo = useMemo(() => alvoDoGarfo(g, dono), [g, dono]);
  const cor = dono === null ? COR_GARFO_LIVRE : COR_FILOSOFO[dono];

  useFrame((_, delta) => {
    const grupo = ref.current;
    if (!grupo) return;
    const k = reduzirMovimento ? 1 : Math.min(1, delta * 7);
    grupo.position.lerp(alvo.posicao, k);
    const d = alvo.rotY - grupo.rotation.y;
    grupo.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * k; // menor caminho angular
    grupo.rotation.z += (alvo.inclinacao - grupo.rotation.z) * k;
    ancora.copy(grupo.position).add(OFFSET_ROTULO_GARFO);
  });

  const material = (
    <meshStandardMaterial
      color={cor}
      metalness={dono === null ? 0.6 : 0.2}
      roughness={0.35}
      emissive={pista ? '#ffd23f' : destaque ? '#ffffff' : '#000000'}
      emissiveIntensity={pista ? 0.8 : destaque ? 0.25 : 0}
    />
  );

  return (
    <group
      ref={ref}
      position={alvo.posicao}
      rotation={[0, alvo.rotY, alvo.inclinacao]}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      onPointerOver={() => cursor('pointer')}
      onPointerOut={() => cursor('auto')}
    >
      {/* cabo ao longo de x; dentes apontam para o centro da mesa (-x) */}
      <mesh position={[0.1, 0, 0]}>
        <boxGeometry args={[0.75, 0.05, 0.09]} />
        {material}
      </mesh>
      <mesh position={[-0.36, 0, 0]}>
        <boxGeometry args={[0.16, 0.05, 0.2]} />
        {material}
      </mesh>
      {[-0.07, 0, 0.07].map((z) => (
        <mesh key={z} position={[-0.55, 0, z]}>
          <boxGeometry args={[0.24, 0.04, 0.03]} />
          {material}
        </mesh>
      ))}
      {/* área de clique maior que o garfo */}
      <mesh visible={false}>
        <boxGeometry args={[1.2, 0.4, 0.5]} />
      </mesh>
    </group>
  );
}

const OFFSET_ROTULO_GARFO = new THREE.Vector3(0, 0.38, 0);

function SetasDeEspera({ mesa }: { mesa: EstadoMesa }) {
  const setas = mesa.filosofos.flatMap((f, i) => {
    if (f.aguardando === null) return [];
    const dono = mesa.donos[f.aguardando];
    if (dono === null || dono === i) return [];
    const de = new THREE.Vector3(...pos(anguloFilosofo(i), 3.0, 2.2));
    const ate = new THREE.Vector3(...pos(anguloFilosofo(dono), 3.0, 2.2));
    const direcao = ate.clone().sub(de);
    const comprimento = direcao.length() - 0.45;
    return [{ chave: `${i}-${dono}`, de, direcao: direcao.normalize(), comprimento }];
  });
  const cor = mesa.impasse ? '#ff5a5a' : '#f2a541';
  return (
    <>
      {setas.map((s) => (
        <arrowHelper key={`${s.chave}-${cor}`} args={[s.direcao, s.de, s.comprimento, cor, 0.4, 0.25]} />
      ))}
    </>
  );
}
