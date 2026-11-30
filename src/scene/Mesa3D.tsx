import { Billboard, ContactShadows, Line, OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { RotateCcw, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import * as THREE from 'three';
import {
  direito,
  esquerdo,
  estaBloqueado,
  estadoVisivel,
  NUM_FILOSOFOS,
  type EstadoMesa,
  type EstadoVisivel,
  type Evento,
  type Resultado,
} from '../engine';
import { expressaoDe, saciedade, VISUAL, type Expressao } from '../content/bonecos';
import { ROTULO_ESTADO } from '../content/textos';
import { COR_FILOSOFO, COR_RESULTADO } from '../ui/cores';
import { ICONE_ESTADO } from '../ui/icones';
import { AmbienteSalao, AmbienteTaverna, Caneca, TEMAS, Vela, type Tema } from './ambiente';
import { GEO_PRATO, GEO_TIGELA, GEO_TUNICA, obterGeometriaGarfo, precarregarRostos, texturaRosto } from './recursos';

/*
 * Geometria (spec 4.1): numeração anti-horária vista de cima, P0 mais perto da câmera.
 * Pi fica no ângulo -90° + 72°·i; Gi fica entre P(i-1) e Pi, à esquerda de Pi.
 *
 * A cena só ANIMA o que o motor já decidiu: cada evento novo dispara a animação do
 * filósofo que agiu. A posse dos garfos vem sempre de `mesa.donos`.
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
const v3 = (p: [number, number, number]) => new THREE.Vector3(...p);
const suave = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const limitar = (t: number) => Math.min(1, Math.max(0, t));
const clarear = (cor: string, k: number) => '#' + new THREE.Color(cor).lerp(new THREE.Color('#ffffff'), k).getHexString();
const escurecer = (cor: string, k: number) => '#' + new THREE.Color(cor).multiplyScalar(1 - k).getHexString();

const ALVO = new THREE.Vector3(0, 0.75, 0.2);
const DIRECAO_CAMERA = new THREE.Vector3(0, 0.74, 0.67).normalize();
const EIXO_Y = new THREE.Vector3(0, 1, 0);
const RAIO_FILOSOFO = 3.6;
/** Cartões ficam por fora do círculo, na altura da cabeça: nunca cobrem o rosto. */
const RAIO_ROTULO = 4.95;
const ALTURA_ROTULO = 1.75;
const ALTURA_BALAO = 2.95;
const ALCANCE_ESPERA = 0.6;

type Ancoras = MutableRefObject<THREE.Vector3[]>;
const ANCORA_GARFO = (g: number) => NUM_FILOSOFOS + g;
const ANCORA_BALAO = (i: number) => NUM_FILOSOFOS * 2 + i;

/** Cor do anel sob a cadeira: estado legível de longe, sempre junto com ícone e texto no cartão. */
const COR_ANEL: Record<EstadoVisivel | 'impasse', string> = {
  pensando: '#3b82f6',
  tentando: '#3b82f6',
  devolvendo: '#3b82f6',
  comendo: '#22c55e',
  aguardando: '#f5a524',
  falhou: '#ef4444',
  impasse: '#ef4444',
};

precarregarRostos();

/** Mão em repouso (0 = esquerda, 1 = direita) apoiada na borda da mesa. */
const maoRepouso = (i: number, lado: number) => v3(pos(anguloFilosofo(i) + (lado === 0 ? -8 : 8), 3.02, TOPO + 0.14));

interface Props {
  mesa: EstadoMesa;
  inspecionado: number;
  ultimoEvento: Evento | null;
  /** Duração das animações em segundos (0 = sem movimento). */
  duracao: number;
  tema: Tema;
  onFilosofo: (i: number) => void;
  onGarfo: (g: number) => void;
}

export default function Mesa3D(props: Props) {
  const [chaveCamera, setChaveCamera] = useState(0);
  const ancoras = useRef<THREE.Vector3[]>(
    Array.from({ length: NUM_FILOSOFOS * 3 }, (_, k) => {
      if (k < NUM_FILOSOFOS) return v3(pos(anguloFilosofo(k), RAIO_ROTULO, ALTURA_ROTULO));
      if (k >= NUM_FILOSOFOS * 2) return v3(pos(anguloFilosofo(k - NUM_FILOSOFOS * 2), RAIO_FILOSOFO, ALTURA_BALAO));
      return new THREE.Vector3();
    }),
  );
  const rotulos = useRef<(HTMLElement | null)[]>([]);
  const tema = TEMAS[props.tema];

  return (
    <div className={`mesa3d mesa3d--${props.tema}`}>
      <Canvas camera={{ position: [0, 9, 7], fov: 40 }} dpr={[1, 2]} aria-hidden="true">
        <color attach="background" args={[tema.fundo]} />
        <fog attach="fog" args={[tema.fundo, ...tema.neblina]} />
        <Cena {...props} ancoras={ancoras} />
        <ContactShadows position={[0, 0.012, 0]} scale={13} blur={2.4} far={3.5} opacity={0.6} resolution={512} />
        <AjusteCamera chave={chaveCamera} />
        <ProjetorDeRotulos ancoras={ancoras} rotulos={rotulos} />
        <OrbitControls
          key={chaveCamera}
          target={ALVO}
          enablePan={false}
          enableZoom={false} // a roda do mouse rola a página, não a câmera
          minPolarAngle={0.15}
          maxPolarAngle={1.2}
        />
      </Canvas>
      <div className="mesa3d__vinheta" aria-hidden="true" />
      <Rotulos {...props} rotulos={rotulos} />
      <button
        type="button"
        className="botao botao--fantasma botao--pequeno mesa3d__recentralizar"
        onClick={() => setChaveCamera((k) => k + 1)}
      >
        <RotateCcw size={14} aria-hidden="true" /> Recentralizar
      </button>
    </div>
  );
}

/** Câmera estável que enquadra a mesa inteira em qualquer proporção de tela. */
function AjusteCamera({ chave }: { chave: number }) {
  const { camera, size } = useThree();
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const vfov = grau(cam.fov);
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * (size.width / size.height));
    // margem horizontal maior que a mesa: os cartões de P1 e P4 ficam nas laterais
    const distancia = Math.max(5.0 / Math.tan(vfov / 2), 6.6 / Math.tan(hfov / 2));
    cam.position.copy(DIRECAO_CAMERA).multiplyScalar(distancia).add(ALVO);
    cam.lookAt(ALVO);
    cam.updateProjectionMatrix();
  }, [camera, size.width, size.height, chave]);
  return null;
}

/** Projeta as âncoras 3D na tela e move os elementos HTML (camada sobre o canvas). */
function ProjetorDeRotulos({ ancoras, rotulos }: { ancoras: Ancoras; rotulos: MutableRefObject<(HTMLElement | null)[]> }) {
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, size }) => {
    ancoras.current.forEach((a, k) => {
      const el = rotulos.current[k];
      if (!el) return;
      v.copy(a).project(camera);
      // mantém o elemento inteiro dentro da mesa (mesas estreitas cortariam os cartões laterais)
      const meiaL = el.offsetWidth / 2 + 4;
      const meiaA = el.offsetHeight / 2 + 4;
      const x = Math.min(size.width - meiaL, Math.max(meiaL, ((v.x + 1) / 2) * size.width));
      const y = Math.min(size.height - meiaA, Math.max(meiaA, ((1 - v.y) / 2) * size.height));
      el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
      el.style.visibility = v.z < 1 ? 'visible' : 'hidden';
    });
  });
  return null;
}

/* =========================================================
   Camada HTML: cartões de nome, balões de alerta e rótulos dos garfos
   ========================================================= */
function subtitulo(mesa: EstadoMesa, i: number): string {
  const estado = estadoVisivel(mesa, i);
  const g = mesa.filosofos[i].aguardando;
  if (mesa.impasse?.includes(i) && g !== null) return `impasse · espera G${g}`;
  if (estado === 'aguardando' && g !== null) return `esperando G${g}`;
  return ROTULO_ESTADO[estado].texto.toLowerCase();
}

function Rotulos({ mesa, inspecionado, ultimoEvento, onFilosofo, onGarfo, rotulos }: Props & { rotulos: MutableRefObject<(HTMLElement | null)[]> }) {
  const lados: Record<number, 'E' | 'D'> = { [esquerdo(inspecionado)]: 'E', [direito(inspecionado)]: 'D' };
  return (
    <div className="mesa3d__rotulos">
      {Array.from({ length: NUM_FILOSOFOS }, (_, i) => {
        const estado = estadoVisivel(mesa, i);
        const emImpasse = !!mesa.impasse?.includes(i);
        const Icone = ICONE_ESTADO[estado];
        const s = saciedade(mesa, i);
        const nivel = s > 0.5 ? 'ok' : s > 0.25 ? 'alerta' : 'erro';
        return (
          <button
            key={`p${i}`}
            ref={(el) => {
              rotulos.current[i] = el;
            }}
            type="button"
            tabIndex={-1}
            className={`cartao-nome cartao-nome--${emImpasse ? 'impasse' : estado} ${i === inspecionado ? 'cartao-nome--foco' : ''}`}
            onClick={() => onFilosofo(i)}
          >
            <span className="cartao-nome__linha">
              <strong>{VISUAL[i].nome}</strong>
              <span className="cartao-nome__id" style={{ color: COR_FILOSOFO[i] }}>
                P{i}
              </span>
              {ultimoEvento?.filosofo === i && <span className="cartao-nome__agiu">agiu</span>}
            </span>
            <span className="cartao-nome__estado">
              <Icone size={12} aria-hidden="true" /> {subtitulo(mesa, i)}
            </span>
            <span className="cartao-nome__barra" title={`Saciedade: ${Math.round(s * 100)}%`}>
              <span className={`cartao-nome__nivel cartao-nome__nivel--${nivel}`} style={{ width: `${s * 100}%` }} />
            </span>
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
          className={`rotulo-garfo ${lados[g] ? 'rotulo-garfo--foco' : ''}`}
          onClick={() => onGarfo(g)}
        >
          G{g}
          {lados[g] && <span className="rotulo-garfo__lado">{lados[g]}</span>}
        </button>
      ))}

      {Array.from({ length: NUM_FILOSOFOS }, (_, i) => {
        const estado = estadoVisivel(mesa, i);
        const emImpasse = !!mesa.impasse?.includes(i);
        const tipo = emImpasse ? 'impasse' : estado === 'aguardando' ? 'aguardando' : estado === 'falhou' ? 'falhou' : null;
        return (
          <span
            key={`b${i}`}
            ref={(el) => {
              rotulos.current[ANCORA_BALAO(i)] = el;
            }}
            className={`balao ${tipo ? `balao--${tipo}` : 'balao--oculto'}`}
            aria-hidden="true"
          >
            {tipo === 'falhou' ? <X size={14} strokeWidth={3} /> : '!'}
          </span>
        );
      })}
    </div>
  );
}

/* =========================================================
   Cena
   ========================================================= */
function Cena({ mesa, inspecionado, ultimoEvento, duracao, tema, onFilosofo, onGarfo, ancoras }: Props & { ancoras: Ancoras }) {
  const garfosInspecionados = [esquerdo(inspecionado), direito(inspecionado)];
  const animar = duracao > 0;
  return (
    <group>
      {tema === 'taverna' ? <AmbienteTaverna animar={animar} /> : <AmbienteSalao />}
      {tema === 'taverna' ? <MesaTaverna animar={animar} /> : <MesaSalao />}

      {Array.from({ length: NUM_FILOSOFOS }, (_, i) => (
        <Filosofo
          key={i}
          i={i}
          mesa={mesa}
          evento={ultimoEvento?.filosofo === i ? ultimoEvento : null}
          duracao={duracao}
          inspecionado={inspecionado === i}
          tema={tema}
          onClick={() => onFilosofo(i)}
        />
      ))}

      {mesa.donos.map((dono, g) => (
        <Garfo
          key={g}
          g={g}
          dono={dono}
          destaque={garfosInspecionados.includes(g)}
          duracao={duracao}
          ancora={ancoras.current[ANCORA_GARFO(g)]}
          onClick={() => onGarfo(g)}
        />
      ))}

      <LinhasDeDesejo mesa={mesa} animar={animar} />
    </group>
  );
}

function PeDaMesa({ cor }: { cor: string }) {
  return (
    <>
      <mesh position={[0, 0.06, 0]}>
        <cylinderGeometry args={[0.9, 1.0, 0.12, 40]} />
        <meshStandardMaterial color={escurecer(cor, 0.25)} roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.5, 0]}>
        <cylinderGeometry args={[0.22, 0.34, 0.85, 24]} />
        <meshStandardMaterial color={cor} roughness={0.55} />
      </mesh>
    </>
  );
}

/** Mesa de taverna: madeira escura, aro, velas, canecas e a travessa central. */
function MesaTaverna({ animar }: { animar: boolean }) {
  return (
    <group>
      <PeDaMesa cor="#5a3820" />
      <mesh position={[0, TOPO - 0.07, 0]}>
        <cylinderGeometry args={[2.9, 2.85, 0.14, 72]} />
        <meshStandardMaterial color="#6b4224" roughness={0.65} />
      </mesh>
      <mesh position={[0, TOPO - 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.88, 0.05, 8, 96]} />
        <meshStandardMaterial color="#4a2c16" roughness={0.6} />
      </mesh>
      {[0, 72, 144, 216, 288].map((a) => (
        <Vela key={a} posicao={pos(a - 54, 1.05, TOPO)} animar={animar} />
      ))}
      {[0, 2, 4].map((i) => (
        <Caneca key={i} posicao={pos(anguloFilosofo(i) + 17, 2.3, TOPO)} giro={i} />
      ))}
      <TigelaCentral />
    </group>
  );
}

/** Mesa do salão: toalha clara com caimento. */
function MesaSalao() {
  return (
    <group>
      <PeDaMesa cor="#6e4a2e" />
      <mesh position={[0, TOPO - 0.08, 0]}>
        <cylinderGeometry args={[2.9, 2.9, 0.14, 72]} />
        <meshStandardMaterial color="#8a5a36" roughness={0.5} />
      </mesh>
      <mesh position={[0, TOPO + 0.005, 0]}>
        <cylinderGeometry args={[2.62, 2.62, 0.012, 72]} />
        <meshStandardMaterial color="#f1e7d6" roughness={0.9} />
      </mesh>
      <mesh position={[0, TOPO - 0.16, 0]}>
        <cylinderGeometry args={[2.96, 3.02, 0.34, 72, 1, true]} />
        <meshStandardMaterial color="#efe3cf" roughness={0.95} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, TOPO + 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.62, 2.96, 72]} />
        <meshStandardMaterial color="#efe3cf" roughness={0.95} />
      </mesh>
      <TigelaCentral />
    </group>
  );
}

function Massa({ escala = 1 }: { escala?: number }) {
  // fios de espaguete (toros quase deitados) + molho e almôndegas
  const fios = useMemo(
    () =>
      Array.from({ length: 10 }, (_, k) => ({
        rot: [Math.PI / 2 + Math.sin(k * 2.1) * 0.22, k * 0.7, Math.cos(k * 1.7) * 0.22] as [number, number, number],
        y: 0.035 + (k % 4) * 0.014,
        r: 0.08 + (k % 4) * 0.035,
      })),
    [],
  );
  return (
    <group scale={escala}>
      {fios.map((f, k) => (
        <mesh key={k} position={[0, f.y, 0]} rotation={f.rot}>
          <torusGeometry args={[f.r, 0.016, 6, 28]} />
          <meshStandardMaterial color="#f6d37e" roughness={0.85} />
        </mesh>
      ))}
      <mesh position={[0, 0.1, 0]} scale={[1, 0.35, 1]}>
        <sphereGeometry args={[0.13, 16, 10]} />
        <meshStandardMaterial color="#c0392b" roughness={0.6} />
      </mesh>
      {[
        [0.07, 0.12, 0.03],
        [-0.06, 0.11, -0.05],
      ].map((p, k) => (
        <mesh key={k} position={p as [number, number, number]}>
          <sphereGeometry args={[0.055, 12, 10]} />
          <meshStandardMaterial color="#7a3b26" roughness={0.8} />
        </mesh>
      ))}
      <mesh position={[0.02, 0.15, 0]} rotation={[0, 0.6, 0.3]}>
        <boxGeometry args={[0.07, 0.01, 0.04]} />
        <meshStandardMaterial color="#3f8f3a" />
      </mesh>
    </group>
  );
}

function TigelaCentral() {
  return (
    <group position={[0, TOPO + 0.01, 0]}>
      <mesh geometry={GEO_TIGELA}>
        <meshStandardMaterial color="#f7f3ec" roughness={0.35} side={THREE.DoubleSide} />
      </mesh>
      <group position={[0, 0.12, 0]}>
        <Massa escala={2.2} />
      </group>
    </group>
  );
}

function cursor(valor: string) {
  document.body.style.cursor = valor;
}

/** Onde fica o garfo: livre na mesa ou na mão do dono. */
function alvoDoGarfo(g: number, dono: number | null) {
  if (dono === null) {
    const a = anguloGarfo(g);
    return { posicao: v3(pos(a, 2.0, TOPO + 0.03)), rotY: grau(a), inclinacao: 0 };
  }
  // na mão do dono, quase de pé: lê-se "segurando" de qualquer ângulo
  const lado = g === esquerdo(dono) ? -13 : 13;
  const a = anguloFilosofo(dono) + lado;
  return { posicao: v3(pos(a, 2.8, TOPO + 0.42)), rotY: grau(a), inclinacao: 0.95 };
}

/* =========================================================
   Filósofo: cadeira, túnica, braços animados, rosto SVG e anel de estado
   ========================================================= */
function Filosofo({
  i,
  mesa,
  evento,
  duracao,
  inspecionado,
  tema,
  onClick,
}: {
  i: number;
  mesa: EstadoMesa;
  evento: Evento | null;
  duracao: number;
  inspecionado: boolean;
  tema: Tema;
  onClick: () => void;
}) {
  const corpo = useRef<THREE.Group>(null);
  const cabeca = useRef<THREE.Group>(null);
  const materialRosto = useRef<THREE.MeshBasicMaterial>(null);
  const maos = [useRef<THREE.Mesh>(null), useRef<THREE.Mesh>(null)];
  const bracos = [useRef<THREE.Mesh>(null), useRef<THREE.Mesh>(null)];
  const pulso = useRef<THREE.Mesh>(null);
  const materialPulso = useRef<THREE.MeshBasicMaterial>(null);
  const anel = useRef<THREE.Mesh>(null);
  const vapor = useRef<THREE.Group>(null);
  const anim = useRef<{ passo: number; inicio: number; resultado: Resultado; garfo?: number; dono?: number } | null>(null);
  const relogio = useThree((s) => s.clock);
  const [sobre, setSobre] = useState(false);

  const cor = COR_FILOSOFO[i];
  const visual = VISUAL[i];
  const estado = estadoVisivel(mesa, i);
  const expressao = expressaoDe(mesa, i);
  const bloqueado = estaBloqueado(mesa, i);
  const garfoBloqueio = mesa.filosofos[i].aguardando;
  const comendo = estado === 'comendo';
  const corAnel = COR_ANEL[expressao === 'impasse' ? 'impasse' : estado];
  const alertaAnel = estado === 'aguardando' || expressao === 'impasse';

  useEffect(() => {
    if (!evento) return;
    anim.current = {
      passo: evento.passo,
      inicio: relogio.elapsedTime,
      resultado: evento.resultado,
      garfo: evento.garfo,
      dono: evento.donoDoGarfo,
    };
  }, [evento, relogio]);

  const angulo = anguloFilosofo(i);
  const base = useMemo(() => v3(pos(angulo, RAIO_FILOSOFO, 0)), [angulo]);
  const repousoMao = useMemo(() => [maoRepouso(i, 0), maoRepouso(i, 1)], [i]);
  const prato = useMemo(() => v3(pos(angulo, 2.2, TOPO + 0.12)), [angulo]);
  const boca = useMemo(() => v3(pos(angulo, 3.3, 1.95)), [angulo]);
  const ombrosLocais = useMemo(() => [new THREE.Vector3(-0.4, 1.32, -0.02), new THREE.Vector3(0.4, 1.32, -0.02)], []);
  const tmp = useMemo(() => ({ mao: new THREE.Vector3(), ombro: new THREE.Vector3(), dir: new THREE.Vector3() }), []);
  const cores = useMemo(
    () => ({ manga: escurecer(cor, 0.12), barra: escurecer(cor, 0.3), toalhinha: clarear(cor, 0.55) }),
    [cor],
  );

  useFrame(({ clock }) => {
    const agora = clock.elapsedTime;
    const parado = duracao === 0;
    const a = anim.current;
    const t = a && !parado ? limitar((agora - a.inicio) / duracao) : 1;

    /* --- mãos: qual mão (0 = esquerda, 1 = direita) e quanto se estende --- */
    let alcance: [number, number] = [0, 0];
    let alvos: [THREE.Vector3 | null, THREE.Vector3 | null] = [null, null];
    const ladoDe = (g: number) => (g === esquerdo(i) ? 0 : 1);

    if (a && a.garfo !== undefined && t < 1) {
      const lado = ladoDe(a.garfo);
      const f = Math.sin(Math.PI * t);
      if (a.resultado === 'obteve' || a.resultado === 'devolveu') {
        alvos[lado] = alvoDoGarfo(a.garfo, null).posicao;
        alcance[lado] = f;
      } else if (a.resultado === 'falhou') {
        alvos[lado] = alvoDoGarfo(a.garfo, a.dono ?? null).posicao;
        alcance[lado] = f * 0.75;
      }
    }
    if (bloqueado && garfoBloqueio !== null) {
      // bloqueado em lock(): o braço fica estendido na direção do garfo pedido
      const lado = ladoDe(garfoBloqueio);
      alvos[lado] = alvoDoGarfo(garfoBloqueio, mesa.donos[garfoBloqueio]).posicao;
      const entrada = a && (a.resultado === 'aguarda' || a.resultado === 'continua_aguardando') ? suave(t) : 1;
      alcance[lado] = ALCANCE_ESPERA * entrada + (parado ? 0 : Math.sin(agora * 5 + i) * 0.03);
    }
    if (comendo && !parado) {
      // garfada: do prato à boca, alternando as mãos
      const ciclo = (Math.sin(agora * 4) + 1) / 2;
      alvos = [ciclo > 0.5 ? boca : prato, ciclo > 0.5 ? prato : boca];
      alcance = [0.55 * Math.abs(Math.sin(agora * 2)), 0.55 * Math.abs(Math.cos(agora * 2))];
    }

    /* --- corpo: respiração, inclinação ao agir, tremor no impasse --- */
    if (corpo.current) {
      const respira = parado ? 0 : Math.sin(agora * 1.6 + i) * 0.012;
      const inclina = a && t < 1 && a.garfo !== undefined ? Math.sin(Math.PI * t) * 0.14 : 0;
      corpo.current.scale.set(1, 1 + respira, 1);
      corpo.current.rotation.x = -inclina - (bloqueado ? 0.06 : 0);
      corpo.current.position.x = expressao === 'impasse' && !parado ? Math.sin(agora * 22) * 0.012 : 0;
    }

    /* --- braços: cilindro do ombro até a mão (segue a mão em cada quadro) --- */
    maos.forEach((m, k) => {
      if (!m.current || !corpo.current) return;
      tmp.mao.copy(repousoMao[k]);
      const alvo = alvos[k];
      if (alvo) tmp.mao.lerp(alvo, alcance[k]);
      m.current.position.copy(tmp.mao);
      const braco = bracos[k].current;
      if (!braco) return;
      corpo.current.localToWorld(tmp.ombro.copy(ombrosLocais[k]));
      tmp.dir.subVectors(tmp.mao, tmp.ombro);
      const comprimento = tmp.dir.length();
      braco.position.addVectors(tmp.ombro, tmp.mao).multiplyScalar(0.5);
      braco.quaternion.setFromUnitVectors(EIXO_Y, tmp.dir.normalize());
      braco.scale.set(1, comprimento, 1);
    });

    /* --- cabeça: "não" ao falhar, mastigar ao comer, piscar de vez em quando --- */
    if (cabeca.current) {
      const nao = a?.resultado === 'falhou' && t < 1 ? Math.sin(t * Math.PI * 5) * 0.09 * (1 - t) : 0;
      cabeca.current.position.x = nao;
      cabeca.current.position.y = 2.05 + (comendo && !parado ? Math.abs(Math.sin(agora * 4)) * 0.04 : 0);
    }
    if (materialRosto.current) {
      let e: Expressao = expressao;
      if (!parado) {
        if (comendo) e = Math.sin(agora * 8) > 0 ? 'comendo' : 'mastigando';
        else if ((e === 'pensando' || e === 'tentando' || e === 'devolvendo') && (agora + i * 1.37) % 4.2 < 0.14) e = 'piscando';
      }
      const tex = texturaRosto(i, e);
      if (materialRosto.current.map !== tex) materialRosto.current.map = tex;
    }

    /* --- anel de estado: pulsa enquanto espera --- */
    if (anel.current) {
      const m = anel.current.material as THREE.MeshBasicMaterial;
      m.opacity = alertaAnel && !parado ? 0.65 + Math.sin(agora * 5) * 0.3 : 0.85;
    }

    /* --- pulso no chão: cor do resultado do último evento --- */
    if (pulso.current && materialPulso.current) {
      const visivel = a && t < 1 && !parado;
      pulso.current.visible = !!visivel;
      if (visivel) {
        pulso.current.scale.setScalar(1 + t * 1.3);
        materialPulso.current.opacity = 0.9 * (1 - t);
        materialPulso.current.color.set(COR_RESULTADO[a!.resultado]);
      }
    }

    /* --- vapor saindo do prato enquanto come --- */
    if (vapor.current) {
      vapor.current.visible = comendo && !parado;
      vapor.current.children.forEach((c, k) => {
        const fase = (agora * 0.6 + k / 3) % 1;
        c.position.set(Math.sin(agora * 2 + k * 2) * 0.06, 0.15 + fase * 0.6, 0);
        c.scale.setScalar(0.6 + fase * 0.8);
        ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.45 * (1 - fase);
      });
    }
  });

  // o grupo é girado para o filósofo olhar o centro da mesa (local -z aponta para o centro)
  const olhar = grau(angulo) + Math.PI / 2;
  const emissivo = sobre ? 0.18 : 0;
  const madeira = tema === 'taverna' ? ['#5e3b22', '#4c2f1a', '#3d2615'] : ['#6b4529', '#5a3a22', '#4c311d'];

  return (
    <group
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setSobre(true);
        cursor('pointer');
      }}
      onPointerOut={() => {
        setSobre(false);
        cursor('auto');
      }}
    >
      <group position={base} rotation={[0, olhar, 0]}>
        {/* anel de estado no chão, sob a cadeira */}
        <mesh ref={anel} position={[0, 0.02, 0.12]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.62, 0.76, 48]} />
          <meshBasicMaterial color={corAnel} transparent opacity={0.85} toneMapped={false} depthWrite={false} />
        </mesh>
        <mesh position={[0, 0.015, 0.12]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.62, 48]} />
          <meshBasicMaterial color={corAnel} transparent opacity={0.16} depthWrite={false} />
        </mesh>
        {inspecionado && (
          <mesh position={[0, 0.025, 0.12]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.82, 0.9, 48]} />
            <meshBasicMaterial color="#ffffff" toneMapped={false} />
          </mesh>
        )}
        <mesh ref={pulso} position={[0, 0.03, 0.12]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
          <ringGeometry args={[0.66, 0.86, 48]} />
          <meshBasicMaterial ref={materialPulso} transparent opacity={0} depthWrite={false} />
        </mesh>

        {/* banco com encosto */}
        <mesh position={[0, 0.5, 0.12]}>
          <cylinderGeometry args={[0.42, 0.42, 0.08, 24]} />
          <meshStandardMaterial color={madeira[0]} roughness={0.6} />
        </mesh>
        <mesh position={[0, 1.05, 0.52]}>
          <boxGeometry args={[0.8, 1.0, 0.08]} />
          <meshStandardMaterial color={madeira[1]} roughness={0.6} />
        </mesh>
        {[-0.3, 0.3].map((x) =>
          [-0.15, 0.4].map((z) => (
            <mesh key={`${x}${z}`} position={[x, 0.24, z]}>
              <cylinderGeometry args={[0.04, 0.04, 0.48, 8]} />
              <meshStandardMaterial color={madeira[2]} />
            </mesh>
          )),
        )}

        <group ref={corpo}>
          {/* túnica, faixa e gola */}
          <mesh geometry={GEO_TUNICA}>
            <meshStandardMaterial color={cor} roughness={0.75} emissive={cor} emissiveIntensity={emissivo} />
          </mesh>
          <mesh position={[0, 0.07, 0]}>
            <torusGeometry args={[0.515, 0.035, 8, 40]} />
            <meshStandardMaterial color={cores.barra} roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.98, 0]} rotation={[Math.PI / 2 + 0.25, 0.35, 0]}>
            <torusGeometry args={[0.36, 0.045, 8, 40]} />
            <meshStandardMaterial color="#e9cf7a" metalness={0.35} roughness={0.4} />
          </mesh>
          <mesh position={[0, 1.6, 0]}>
            <cylinderGeometry args={[0.11, 0.13, 0.16, 16]} />
            <meshStandardMaterial color={visual.peleSombra} roughness={0.7} />
          </mesh>
          {/* rosto SVG: sempre de frente para a câmera, para a expressão ser legível de qualquer lugar */}
          <group ref={cabeca} position={[0, 2.05, 0]}>
            <Billboard>
              <mesh>
                <planeGeometry args={[1.2, 1.2]} />
                <meshBasicMaterial
                  ref={materialRosto}
                  map={texturaRosto(i, expressao)}
                  transparent
                  alphaTest={0.05}
                  toneMapped={false}
                />
              </mesh>
            </Billboard>
          </group>
        </group>
      </group>

      {/* braços e mãos ficam no espaço do mundo: seguem a mão animada */}
      {bracos.map((b, k) => (
        <mesh key={`b${k}`} ref={b}>
          <cylinderGeometry args={[0.075, 0.095, 1, 12]} />
          <meshStandardMaterial color={cores.manga} roughness={0.75} />
        </mesh>
      ))}
      {maos.map((m, k) => (
        <mesh key={`m${k}`} ref={m} position={repousoMao[k]}>
          <sphereGeometry args={[0.1, 16, 12]} />
          <meshStandardMaterial color={visual.pele} roughness={0.6} />
        </mesh>
      ))}

      {/* lugar à mesa: jogo americano na cor do filósofo, prato e massa */}
      <mesh position={pos(angulo, 2.2, TOPO + 0.014)} rotation={[0, olhar, 0]}>
        <boxGeometry args={[1.05, 0.008, 0.72]} />
        <meshStandardMaterial color={cores.toalhinha} roughness={0.9} />
      </mesh>
      <group position={pos(angulo, 2.2, TOPO + 0.02)}>
        <mesh geometry={GEO_PRATO}>
          <meshStandardMaterial color="#fbfaf7" roughness={0.3} />
        </mesh>
        <group position={[0, 0.02, 0]}>
          <Massa />
        </group>
        <group ref={vapor} visible={false}>
          {[0, 1, 2].map((k) => (
            <mesh key={k}>
              <sphereGeometry args={[0.06, 10, 8]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={0} depthWrite={false} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
}

/* =========================================================
   Garfo: silhueta SVG extrudada; viaja em arco quando a posse muda
   ========================================================= */
function Garfo({
  g,
  dono,
  destaque,
  duracao,
  ancora,
  onClick,
}: {
  g: number;
  dono: number | null;
  destaque: boolean;
  duracao: number;
  ancora: THREE.Vector3;
  onClick: () => void;
}) {
  const ref = useRef<THREE.Group>(null);
  const alvo = useMemo(() => alvoDoGarfo(g, dono), [g, dono]);
  const viagem = useRef<{ de: THREE.Vector3; rotDe: number; incDe: number; inicio: number | null }>({
    de: alvo.posicao.clone(),
    rotDe: alvo.rotY,
    incDe: 0,
    inicio: null,
  });
  const ultimoAlvo = useRef(alvo);
  const geometria = useMemo(() => obterGeometriaGarfo(), []);

  useFrame(({ clock }) => {
    const grupo = ref.current;
    if (!grupo) return;
    if (ultimoAlvo.current !== alvo) {
      // posse mudou: começa uma viagem a partir de onde o garfo está agora
      viagem.current = {
        de: grupo.position.clone(),
        rotDe: grupo.rotation.y,
        incDe: grupo.rotation.z,
        inicio: clock.elapsedTime,
      };
      ultimoAlvo.current = alvo;
    }
    const v = viagem.current;
    const t = v.inicio === null || duracao === 0 ? 1 : limitar((clock.elapsedTime - v.inicio) / duracao);
    const e = suave(t);
    grupo.position.lerpVectors(v.de, alvo.posicao, e);
    grupo.position.y += Math.sin(Math.PI * t) * 0.6; // arco
    const d = Math.atan2(Math.sin(alvo.rotY - v.rotDe), Math.cos(alvo.rotY - v.rotDe));
    grupo.rotation.y = v.rotDe + d * e;
    grupo.rotation.z = v.incDe + (alvo.inclinacao - v.incDe) * e;
    ancora.copy(grupo.position).add(OFFSET_ROTULO_GARFO);
  });

  const livre = dono === null;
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
      <mesh geometry={geometria}>
        <meshStandardMaterial
          color={livre ? '#4d5666' : clarear(COR_FILOSOFO[dono], 0.4)} // mais claro que a manga do dono, para não sumir no braço
          metalness={livre ? 0.7 : 0.3}
          roughness={livre ? 0.3 : 0.4}
          side={THREE.DoubleSide}
          emissive={destaque ? '#ffd23f' : livre ? '#000000' : COR_FILOSOFO[dono]}
          emissiveIntensity={destaque ? 0.35 : livre ? 0 : 0.25}
        />
      </mesh>
      {/* área de clique maior que o garfo */}
      <mesh visible={false}>
        <boxGeometry args={[1.0, 0.4, 0.4]} />
      </mesh>
    </group>
  );
}

const OFFSET_ROTULO_GARFO = new THREE.Vector3(0, 0.36, 0);

/**
 * Linha tracejada "quer este garfo": da mão estendida de quem espera até o garfo que
 * está com o vizinho. No impasse, as linhas fecham o círculo e ficam vermelhas.
 */
function LinhasDeDesejo({ mesa, animar }: { mesa: EstadoMesa; animar: boolean }) {
  const grupo = useRef<THREE.Group>(null);
  const linhas = mesa.filosofos.flatMap((f, i) => {
    if (!estaBloqueado(mesa, i) || f.aguardando === null) return [];
    const g = f.aguardando;
    const lado = g === esquerdo(i) ? 0 : 1;
    const garfo = alvoDoGarfo(g, mesa.donos[g]).posicao;
    const mao = maoRepouso(i, lado).lerp(garfo, ALCANCE_ESPERA);
    return [{ chave: `${i}-${g}`, pontos: [mao, garfo.clone().add(new THREE.Vector3(0, 0.05, 0))] }];
  });
  const cor = mesa.impasse ? '#ff4d4d' : '#ff8a3d';
  useFrame((_, delta) => {
    if (!animar || !grupo.current) return;
    grupo.current.children.forEach((c) => {
      const m = (c as THREE.Mesh).material as THREE.Material & { dashOffset?: number };
      if (m && typeof m.dashOffset === 'number') m.dashOffset -= delta * 0.6; // tracejado andando em direção ao garfo
    });
  });
  return (
    <group ref={grupo}>
      {linhas.map((l) => (
        <Line key={`${l.chave}-${cor}`} points={l.pontos} color={cor} lineWidth={3} dashed dashSize={0.1} gapSize={0.07} />
      ))}
    </group>
  );
}
