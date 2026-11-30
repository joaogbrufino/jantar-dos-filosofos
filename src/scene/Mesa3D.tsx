import { ContactShadows, Line, OrbitControls, RoundedBox } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { RotateCcw, X } from 'lucide-react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import * as THREE from 'three';
import type { Line2 } from 'three-stdlib';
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
import { AmbienteSalao, AmbienteTaverna, MesaSalao, Pinos, Plastico, TEMAS, type Tema } from './ambiente';
import { GEO_CABECA, GEO_PRATO, GEO_TAMPO, GEO_TIGELA, GEO_TRONCO, obterGeometriaGarfo } from './recursos';

/*
 * Diorama de brinquedo do Jantar dos Filósofos.
 *
 * Geometria (spec 4.1): numeração anti-horária vista de cima, P0 mais perto da câmera.
 * Pi fica no ângulo -90° + 72°·i; Gi fica entre P(i-1) e Pi, à esquerda de Pi.
 *
 * O motor decide posse, estado e instrução. A cena só anima: cada evento novo move o
 * braço do filósofo que agiu, e o garfo segue a mão do dono registrado em `mesa.donos`.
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

/* ---------- câmera (preservada da versão anterior) ---------- */
const ALVO = new THREE.Vector3(0, 0.75, 0.2);
const DIRECAO_CAMERA = new THREE.Vector3(0, 0.74, 0.67).normalize();
const FOV = 40;
const FUNDO_ESCURO = '#0b1626';

/* ---------- disposição ---------- */
const RAIO_ASSENTO = 3.45;
/** Rotação do grupo de cada filósofo: o eixo local -z aponta do assento para o prato. */
const olharDe = (i: number) => grau(anguloFilosofo(i)) + Math.PI / 2;
/** Converte um ponto no espaço local do lugar de Pi (x lateral, y altura, -z rumo ao prato) para o mundo. */
function paraMundo(i: number, x: number, y: number, z: number, alvo = new THREE.Vector3()) {
  const phi = olharDe(i);
  const [bx, , bz] = pos(anguloFilosofo(i), RAIO_ASSENTO, 0);
  return alvo.set(bx + x * Math.cos(phi) + z * Math.sin(phi), y, bz - x * Math.sin(phi) + z * Math.cos(phi));
}

/* ---------- poses (espaço local do lugar; 0 = mão esquerda, 1 = direita) ---------- */
const LADO_X = [-1, 1];
const POSE_REPOUSO = (i: number, l: number) => paraMundo(i, LADO_X[l] * 0.3, 1.04, -0.66);
const POSE_SEGURA = (i: number, l: number) => paraMundo(i, LADO_X[l] * 0.38, 1.22, -0.58);
// Alvo do punho: os dentes do garfo ficam acima da mão, junto à boca.
const POSE_BOCA = (i: number) => paraMundo(i, 0, 1.16, -0.30);
const POSE_PRATO = (i: number) => paraMundo(i, 0, 1.04, -1.02);

/** Garfo livre: deitado entre os dois pratos vizinhos. */
const GARFO_MESA = Array.from({ length: NUM_FILOSOFOS }, (_, g) => v3(pos(anguloGarfo(g), 2.05, TOPO + 0.02)));
const QUAT_MESA = Array.from({ length: NUM_FILOSOFOS }, (_, g) =>
  new THREE.Quaternion().setFromEuler(new THREE.Euler(0, grau(anguloGarfo(g)), 0)),
);

/* ---------- braço articulado no ombro ---------- */
const OMBRO = [new THREE.Vector3(-0.31, 0.5, 0), new THREE.Vector3(0.31, 0.5, 0)];
const EIXO_MEMBRO = new THREE.Vector3(0, 1, 0);
const COMPRIMENTO_BRACO = 0.44;
const COMPRIMENTO_ANTEBRACO = 0.46;

/* ---------- rótulos ---------- */
const CABECA_MUNDO = Array.from({ length: NUM_FILOSOFOS }, (_, i) => paraMundo(i, 0, 1.62, 0));
const BALAO_MUNDO = Array.from({ length: NUM_FILOSOFOS }, (_, i) => paraMundo(i, 0, 2.12, 0));
const CENTRO_MESA = new THREE.Vector3(0, TOPO, 0);

/** Registro compartilhado por quadro: onde estão as mãos e os garfos agora. */
interface Registro {
  maos: THREE.Vector3[][];
  garfos: THREE.Vector3[];
  rotulosGarfo: THREE.Vector3[];
}

/** Cor do anel sob a cadeira: estado legível de longe, sempre junto com ícone e texto no cartão. */
const COR_ANEL: Record<EstadoVisivel | 'impasse', string> = {
  pensando: '#3b82f6',
  tentando: '#3b82f6',
  devolvendo: '#3b82f6',
  comendo: '#22c55e',
  aguardando: '#f59e0b',
  falhou: '#ef4444',
  impasse: '#ef4444',
};

interface Props {
  mesa: EstadoMesa;
  inspecionado: number;
  ultimoEvento: Evento | null;
  /** Duração das animações em segundos (0 = sem movimento). */
  duracao: number;
  tema: Tema;
  /** Modo escuro da interface: o fundo do diorama acompanha o azul-marinho da página. */
  escuro?: boolean;
  onFilosofo: (i: number) => void;
  onGarfo: (g: number) => void;
}

export default function Mesa3D(props: Props) {
  const [chaveCamera, setChaveCamera] = useState(0);
  const registro = useRef<Registro>({
    maos: Array.from({ length: NUM_FILOSOFOS }, (_, i) => [POSE_REPOUSO(i, 0), POSE_REPOUSO(i, 1)]),
    garfos: GARFO_MESA.map((p) => p.clone()),
    rotulosGarfo: GARFO_MESA.map((p) => p.clone()),
  });
  const camada = useRef<CamadaRefs>({ cartoes: [], linhas: [], baloes: [], garfos: [] });
  const tema = TEMAS[props.tema];

  return (
    <div className={`mesa3d mesa3d--${props.tema}`}>
      <Canvas shadows camera={{ position: [0, 9, 7], fov: FOV }} dpr={[1, 2]} aria-hidden="true">
        <color attach="background" args={[props.escuro ? FUNDO_ESCURO : tema.fundo]} />
        <fog attach="fog" args={[props.escuro ? FUNDO_ESCURO : tema.fundo, ...tema.neblina]} />
        <Cena {...props} registro={registro} />
        <ContactShadows position={[0, 0.02, 0]} scale={12} blur={2.6} far={2.2} opacity={0.45} resolution={512} />
        <AjusteCamera chave={chaveCamera} />
        <ProjetorDeRotulos registro={registro} camada={camada} />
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
      <Rotulos {...props} camada={camada} />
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

/**
 * Câmera estável que enquadra a mesa inteira em qualquer proporção de tela.
 * Recentralizar incrementa `chave`: recria os controles e recalcula esta mesma posição.
 */
function AjusteCamera({ chave }: { chave: number }) {
  const { camera, size } = useThree();
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const vfov = grau(cam.fov);
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * (size.width / size.height));
    const distancia = Math.max(5.0 / Math.tan(vfov / 2), 6.6 / Math.tan(hfov / 2));
    cam.position.copy(DIRECAO_CAMERA).multiplyScalar(distancia).add(ALVO);
    cam.zoom = 1;
    cam.lookAt(ALVO);
    cam.updateProjectionMatrix();
  }, [camera, size.width, size.height, chave]);
  return null;
}

/* =========================================================
   Camada HTML: cartões na periferia com linha de ligação, balões e rótulos dos garfos
   ========================================================= */
interface CamadaRefs {
  cartoes: (HTMLElement | null)[];
  linhas: (SVGLineElement | null)[];
  baloes: (HTMLElement | null)[];
  garfos: (HTMLElement | null)[];
}

function ProjetorDeRotulos({ registro, camada }: { registro: MutableRefObject<Registro>; camada: MutableRefObject<CamadaRefs> }) {
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, size }) => {
    const tela = (p: THREE.Vector3) => {
      v.copy(p).project(camera);
      return { x: ((v.x + 1) / 2) * size.width, y: ((1 - v.y) / 2) * size.height, frente: v.z < 1 };
    };
    const posicionar = (el: HTMLElement, x: number, y: number) => {
      el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
    };
    const centro = tela(CENTRO_MESA);
    const c = camada.current;

    // cartões: empurrados para fora a partir da cabeça, na direção centro → cabeça
    for (let i = 0; i < NUM_FILOSOFOS; i++) {
      const el = c.cartoes[i];
      const linha = c.linhas[i];
      if (!el) continue;
      const h = tela(CABECA_MUNDO[i]);
      let dx = h.x - centro.x;
      let dy = h.y - centro.y;
      const n = Math.hypot(dx, dy) || 1;
      dx /= n;
      dy /= n;
      const meiaL = el.offsetWidth / 2;
      const meiaA = el.offsetHeight / 2;
      const borda = Math.abs(dx) * meiaL + Math.abs(dy) * meiaA;
      const folga = 0.11 * Math.min(size.width, size.height) + 18;
      const x = Math.min(size.width - meiaL - 6, Math.max(meiaL + 6, h.x + dx * (folga + borda)));
      const y = Math.min(size.height - meiaA - 6, Math.max(meiaA + 6, h.y + dy * (folga + borda)));
      posicionar(el, x, y);
      if (linha) {
        linha.setAttribute('x1', String(h.x + dx * 0.045 * size.height));
        linha.setAttribute('y1', String(h.y + dy * 0.045 * size.height));
        linha.setAttribute('x2', String(x - dx * borda));
        linha.setAttribute('y2', String(y - dy * borda));
      }
    }
    // balões sobre a cabeça
    for (let i = 0; i < NUM_FILOSOFOS; i++) {
      const el = c.baloes[i];
      if (!el) continue;
      const b = tela(BALAO_MUNDO[i]);
      posicionar(el, b.x, b.y);
    }
    // rótulos dos garfos acompanham o garfo (na mesa ou na mão)
    for (let g = 0; g < NUM_FILOSOFOS; g++) {
      const el = c.garfos[g];
      if (!el) continue;
      const p = tela(registro.current.rotulosGarfo[g]);
      const meiaL = el.offsetWidth / 2 + 2;
      const meiaA = el.offsetHeight / 2 + 2;
      posicionar(el, Math.min(size.width - meiaL, Math.max(meiaL, p.x)), Math.min(size.height - meiaA, Math.max(meiaA, p.y)));
      el.style.visibility = p.frente ? 'visible' : 'hidden';
    }
  });
  return null;
}

function subtitulo(mesa: EstadoMesa, i: number): string {
  const estado = estadoVisivel(mesa, i);
  const g = mesa.filosofos[i].aguardando;
  if (mesa.impasse?.includes(i) && g !== null) return `impasse · espera G${g}`;
  if (estado === 'aguardando' && g !== null) return `esperando G${g}`;
  return ROTULO_ESTADO[estado].texto.toLowerCase();
}

function Rotulos({ mesa, inspecionado, ultimoEvento, onFilosofo, onGarfo, camada }: Props & { camada: MutableRefObject<CamadaRefs> }) {
  const lados: Record<number, 'E' | 'D'> = { [esquerdo(inspecionado)]: 'E', [direito(inspecionado)]: 'D' };
  return (
    <div className="mesa3d__rotulos">
      <svg className="mesa3d__ligacoes" aria-hidden="true">
        {Array.from({ length: NUM_FILOSOFOS }, (_, i) => (
          <line
            key={i}
            ref={(el) => {
              camada.current.linhas[i] = el;
            }}
            className={i === inspecionado ? 'ligacao ligacao--foco' : 'ligacao'}
          />
        ))}
      </svg>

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
              camada.current.cartoes[i] = el;
            }}
            type="button"
            tabIndex={-1}
            className={`cartao-nome cartao-nome--${emImpasse ? 'impasse' : estado} ${i === inspecionado ? 'cartao-nome--foco' : ''}`}
            onClick={() => onFilosofo(i)}
          >
            <span className="cartao-nome__linha">
              <span className="cartao-nome__cor" style={{ background: COR_FILOSOFO[i] }} />
              <strong>{VISUAL[i].nome}</strong>
              <span className="cartao-nome__id">P{i}</span>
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

      {mesa.donos.map((dono, g) => (
        <button
          key={`g${g}`}
          ref={(el) => {
            camada.current.garfos[g] = el;
          }}
          type="button"
          tabIndex={-1}
          className={`rotulo-garfo ${lados[g] ? 'rotulo-garfo--foco' : ''} ${dono !== null ? 'rotulo-garfo--posse' : ''}`}
          style={dono !== null ? ({ '--dono': COR_FILOSOFO[dono] } as React.CSSProperties) : undefined}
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
              camada.current.baloes[i] = el;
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
function Cena({ mesa, inspecionado, ultimoEvento, duracao, tema, onFilosofo, onGarfo, registro }: Props & { registro: MutableRefObject<Registro> }) {
  const garfosInspecionados = [esquerdo(inspecionado), direito(inspecionado)];
  const animar = duracao > 0;
  const grupo = useRef<THREE.Group>(null);
  const paleta = TEMAS[tema];

  // todas as peças projetam e recebem sombra (separa mãos, garfos e tampo)
  useLayoutEffect(() => {
    grupo.current?.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && !m.userData.semSombra) {
        m.castShadow = true;
        m.receiveShadow = true;
      }
    });
  }, [tema]);

  return (
    <group ref={grupo}>
      {tema === 'taverna' ? <AmbienteTaverna animar={animar} /> : <AmbienteSalao animar={animar} />}
      {tema === 'salao' ? <MesaSalao animar={animar} /> : <Mesa madeira={paleta.madeira} escura={paleta.madeiraEscura} />}

      {Array.from({ length: NUM_FILOSOFOS }, (_, i) => (
        <Filosofo
          key={i}
          i={i}
          mesa={mesa}
          evento={ultimoEvento?.filosofo === i ? ultimoEvento : null}
          duracao={duracao}
          inspecionado={inspecionado === i}
          madeira={paleta.madeira}
          escura={paleta.madeiraEscura}
          tema={tema}
          registro={registro}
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
          registro={registro}
          onClick={() => onGarfo(g)}
        />
      ))}

      <LinhasDeDesejo mesa={mesa} registro={registro} animar={animar} />
    </group>
  );
}

/** Mesa: tampo espesso, coluna central e pé com pinos. O centro fica limpo, só com a travessa. */
function Mesa({ madeira, escura }: { madeira: string; escura: string }) {
  const pinosPe = useMemo(
    () => Array.from({ length: 10 }, (_, k) => [Math.cos((k / 10) * Math.PI * 2) * 0.82, 0.12, Math.sin((k / 10) * Math.PI * 2) * 0.82] as [number, number, number]),
    [],
  );
  return (
    <group>
      <mesh position={[0, 0.06, 0]}>
        <cylinderGeometry args={[1.0, 1.05, 0.12, 48]} />
        <Plastico cor={escura} />
      </mesh>
      <Pinos posicoes={pinosPe} cor={escura} />
      <mesh position={[0, 0.48, 0]}>
        <cylinderGeometry args={[0.3, 0.38, 0.76, 32]} />
        <Plastico cor={madeira} />
      </mesh>
      <mesh geometry={GEO_TAMPO} position={[0, TOPO, 0]}>
        <Plastico cor={madeira} rugosidade={0.42} />
      </mesh>
      <mesh position={[0, TOPO - 0.12, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.9, 0.035, 8, 96]} />
        <Plastico cor={escura} />
      </mesh>
      <group position={[0, TOPO, 0]}>
        <mesh geometry={GEO_TIGELA}>
          <Plastico cor="#f6f3ee" rugosidade={0.25} />
        </mesh>
        <group position={[0, 0.08, 0]}>
          <Massa escala={1.6} />
        </group>
      </group>
    </group>
  );
}

function Massa({ escala = 1 }: { escala?: number }) {
  const fios = useMemo(
    () =>
      Array.from({ length: 8 }, (_, k) => ({
        rot: [Math.PI / 2 + Math.sin(k * 2.1) * 0.22, k * 0.7, Math.cos(k * 1.7) * 0.22] as [number, number, number],
        y: 0.03 + (k % 4) * 0.012,
        r: 0.07 + (k % 4) * 0.03,
      })),
    [],
  );
  return (
    <group scale={escala}>
      {fios.map((f, k) => (
        <mesh key={k} position={[0, f.y, 0]} rotation={f.rot}>
          <torusGeometry args={[f.r, 0.016, 6, 24]} />
          <Plastico cor="#f4cf6e" rugosidade={0.5} />
        </mesh>
      ))}
      <mesh position={[0, 0.085, 0]} scale={[1, 0.35, 1]}>
        <sphereGeometry args={[0.11, 16, 10]} />
        <Plastico cor="#c63a2b" />
      </mesh>
      <mesh position={[0.05, 0.1, 0.02]}>
        <sphereGeometry args={[0.045, 12, 10]} />
        <Plastico cor="#7a3b26" />
      </mesh>
    </group>
  );
}

function cursor(valor: string) {
  document.body.style.cursor = valor;
}

/* =========================================================
   Filósofo de corpo inteiro: pernas dobradas, quadril no assento, tronco e cabeça
   orientados assento → prato, braços articulados nos ombros e mãos em pinça
   ========================================================= */
interface PropsFilosofo {
  i: number;
  mesa: EstadoMesa;
  evento: Evento | null;
  duracao: number;
  inspecionado: boolean;
  madeira: string;
  escura: string;
  tema: Tema;
  registro: MutableRefObject<Registro>;
  onClick: () => void;
}

function Filosofo({ i, mesa, evento, duracao, inspecionado, madeira, escura, tema, registro, onClick }: PropsFilosofo) {
  const tronco = useRef<THREE.Group>(null);
  const cabeca = useRef<THREE.Group>(null);
  const bracos = [useRef<THREE.Group>(null), useRef<THREE.Group>(null)];
  const antebracos = [useRef<THREE.Group>(null), useRef<THREE.Group>(null)];
  const marcadores = [useRef<THREE.Object3D>(null), useRef<THREE.Object3D>(null)];
  const anel = useRef<THREE.Mesh>(null);
  const pulso = useRef<THREE.Mesh>(null);
  const materialPulso = useRef<THREE.MeshBasicMaterial>(null);
  const vapor = useRef<THREE.Group>(null);
  const porcao = useRef<THREE.Group>(null);
  const anim = useRef<{ inicio: number; resultado: Resultado; garfo?: number } | null>(null);
  const relogio = useThree((s) => s.clock);

  const cor = COR_FILOSOFO[i];
  const visual = VISUAL[i];
  const estado = estadoVisivel(mesa, i);
  const expressao = expressaoDe(mesa, i);
  const bloqueado = estaBloqueado(mesa, i);
  const garfoBloqueio = mesa.filosofos[i].aguardando;
  const segura = [mesa.donos[esquerdo(i)] === i, mesa.donos[direito(i)] === i];
  const comendo = segura.every(Boolean) && (estado === 'comendo' || evento?.resultado === 'comeu');
  const corAnel = COR_ANEL[expressao === 'impasse' ? 'impasse' : estado];
  const alertaAnel = estado === 'aguardando' || expressao === 'impasse';

  useEffect(() => {
    if (!evento) {
      anim.current = null;
      return;
    }
    anim.current = { inicio: relogio.elapsedTime, resultado: evento.resultado, garfo: evento.garfo };
  }, [evento, relogio]);

  const poses = useMemo(
    () => ({
      repouso: [POSE_REPOUSO(i, 0), POSE_REPOUSO(i, 1)],
      segura: [POSE_SEGURA(i, 0), POSE_SEGURA(i, 1)],
      boca: POSE_BOCA(i),
      prato: POSE_PRATO(i),
    }),
    [i],
  );
  const tmp = useMemo(
    () => ({
      alvos: [new THREE.Vector3(), new THREE.Vector3()],
      ombro: new THREE.Vector3(),
      dir: new THREE.Vector3(),
      q: new THREE.Quaternion(),
      qAlvo: new THREE.Quaternion(),
      mao: new THREE.Vector3(),
      cotovelo: new THREE.Vector3(),
      dobra: new THREE.Vector3(),
      segmento: new THREE.Vector3(),
    }),
    [],
  );
  const cores = useMemo(
    () => ({ manga: escurecer(cor, 0.08), quadril: escurecer(cor, 0.35), pernas: escurecer(cor, 0.22), toalhinha: clarear(cor, 0.6) }),
    [cor],
  );

  useFrame(({ clock }, delta) => {
    const agora = clock.elapsedTime;
    const parado = duracao === 0;
    const a = anim.current;
    const t = a && !parado ? limitar((agora - a.inicio) / duracao) : 1;
    const ladoDe = (g: number) => (g === esquerdo(i) ? 0 : 1);
    const sinal = (l: number) => (l === 0 ? 1 : -1); // girar o tronco para a esquerda é rotação +y

    // 1) pose de base de cada mão: segurando garfo ou apoiada na borda da mesa
    for (const l of [0, 1]) tmp.alvos[l].copy(segura[l] ? poses.segura[l] : poses.repouso[l]);
    let inclina = 0;
    let giro = 0;
    let giroCabeca = 0;
    let naoCabeca = 0;

    // 2) evento recente: alcançar, devolver ou tentar sem sucesso
    if (a && a.garfo !== undefined && t < 1) {
      const l = ladoDe(a.garfo);
      const f = Math.sin(Math.PI * t);
      const mesaG = GARFO_MESA[a.garfo];
      if (a.resultado === 'obteve') {
        if (t < 0.5) tmp.alvos[l].copy(poses.repouso[l]).lerp(mesaG, suave(t * 2));
        else tmp.alvos[l].copy(mesaG).lerp(poses.segura[l], suave(t * 2 - 1));
      } else if (a.resultado === 'devolveu') {
        if (t < 0.5) tmp.alvos[l].copy(poses.segura[l]).lerp(mesaG, suave(t * 2));
        else tmp.alvos[l].copy(mesaG).lerp(poses.repouso[l], suave(t * 2 - 1));
      } else if (a.resultado === 'falhou') {
        // estende a mão até o garfo na mão do vizinho e recolhe vazia
        tmp.alvos[l].copy(poses.repouso[l]).lerp(registro.current.garfos[a.garfo], f * 0.9);
        naoCabeca = Math.sin(t * Math.PI * 5) * 0.35 * (1 - t);
      }
      if (a.resultado === 'obteve' || a.resultado === 'devolveu' || a.resultado === 'falhou') {
        inclina = f * 0.3;
        giro = sinal(l) * f * 0.45;
        giroCabeca = sinal(l) * f * 0.5;
      }
    }

    // 3) bloqueado em lock(): o outro garfo continua na mão; este braço fica estendido
    if (bloqueado && garfoBloqueio !== null) {
      const l = ladoDe(garfoBloqueio);
      const entrada = a && (a.resultado === 'aguarda' || a.resultado === 'continua_aguardando') ? suave(t) : 1;
      const tremor = parado ? 0 : Math.sin(agora * 6 + i) * 0.03;
      tmp.alvos[l].copy(poses.repouso[l]).lerp(registro.current.garfos[garfoBloqueio], 0.85 * entrada + tremor);
      inclina = Math.max(inclina, 0.2 * entrada);
      giro = sinal(l) * 0.32 * entrada;
      giroCabeca = sinal(l) * 0.5 * entrada;
    }

    // 4) refeição em quatro fases, sincronizada com a velocidade do player.
    let mastigando = false;
    let ladoComida = 0;
    let mostrarPorcao = false;
    if (comendo && !parado) {
      const ciclo = Math.max(0, agora - (a?.inicio ?? agora)) / Math.max(0.3, duracao * 0.95);
      const fase = ciclo % 1;
      ladoComida = Math.floor(ciclo) % 2;
      const alvo = tmp.alvos[ladoComida];
      if (fase < 0.25) alvo.copy(poses.segura[ladoComida]).lerp(poses.prato, suave(fase / 0.25));
      else if (fase < 0.55) alvo.copy(poses.prato).lerp(poses.boca, suave((fase - 0.25) / 0.3));
      else if (fase < 0.72) alvo.copy(poses.boca);
      else alvo.copy(poses.boca).lerp(poses.segura[ladoComida], suave((fase - 0.72) / 0.28));
      mostrarPorcao = fase > 0.25 && fase < 0.62;
      mastigando = fase >= 0.55 && fase < 0.85;
      inclina = 0.05 + (fase < 0.25 ? Math.sin(fase / 0.25 * Math.PI) * 0.12 : 0);
      giroCabeca = LADO_X[ladoComida] * 0.06;
    }

    // 5) tronco (gira no quadril) e cabeça (no pescoço), sem nunca virar para a câmera
    const k = parado ? 1 : 1 - Math.exp(-delta * 14);
    const tr = tronco.current;
    if (tr) {
      const respira = parado ? 0 : Math.sin(agora * 1.6 + i) * 0.015;
      tr.rotation.x += (-inclina - respira - tr.rotation.x) * k;
      tr.rotation.y += (giro - tr.rotation.y) * k;
      tr.position.x = expressao === 'impasse' && !parado ? Math.sin(agora * 22) * 0.01 : 0;
    }
    const cb = cabeca.current;
    if (cb) {
      cb.rotation.y += (giroCabeca + naoCabeca - cb.rotation.y) * k;
      cb.rotation.x = mastigando ? Math.sin(agora * 12) * 0.045 : 0;
    }

    // 6) IK de dois segmentos: cotovelo dobra para baixo e para fora do corpo.
    if (tr) {
      tr.updateWorldMatrix(true, false);
      for (const l of [0, 1]) {
        const braco = bracos[l].current;
        const antebraco = antebracos[l].current;
        const mao = marcadores[l].current;
        if (!braco || !antebraco || !mao) continue;
        tmp.mao.copy(tmp.alvos[l]);
        tr.worldToLocal(tmp.mao);
        tmp.dir.subVectors(tmp.mao, OMBRO[l]);
        const distancia = THREE.MathUtils.clamp(tmp.dir.length(), 0.12, COMPRIMENTO_BRACO + COMPRIMENTO_ANTEBRACO - 0.01);
        tmp.dir.normalize();
        tmp.mao.copy(OMBRO[l]).addScaledVector(tmp.dir, distancia);
        const projecao = (distancia * distancia + COMPRIMENTO_BRACO ** 2 - COMPRIMENTO_ANTEBRACO ** 2) / (2 * distancia);
        const altura = Math.sqrt(Math.max(0, COMPRIMENTO_BRACO ** 2 - projecao ** 2));
        tmp.dobra.set(LADO_X[l] * 0.5, -1, 0.15);
        tmp.dobra.addScaledVector(tmp.dir, -tmp.dobra.dot(tmp.dir)).normalize();
        tmp.cotovelo.copy(OMBRO[l]).addScaledVector(tmp.dir, projecao).addScaledVector(tmp.dobra, altura);
        braco.position.copy(OMBRO[l]);
        braco.quaternion.setFromUnitVectors(EIXO_MEMBRO, tmp.segmento.subVectors(tmp.cotovelo, OMBRO[l]).normalize());
        antebraco.position.copy(tmp.cotovelo);
        antebraco.quaternion.setFromUnitVectors(EIXO_MEMBRO, tmp.segmento.subVectors(tmp.mao, tmp.cotovelo).normalize());
        // A mão e a extremidade do antebraço compartilham o mesmo ponto, sem folga.
        mao.position.copy(tmp.mao);
        tr.updateWorldMatrix(true, true);
        marcadores[l].current?.getWorldPosition(registro.current.maos[i][l]);
      }
    }
    if (porcao.current) {
      porcao.current.visible = mostrarPorcao;
      porcao.current.position.copy(registro.current.maos[i][ladoComida]);
      porcao.current.position.y += 0.43;
    }

    // 7) anel de estado pulsa enquanto espera; pulso colorido marca a ação
    if (anel.current) {
      (anel.current.material as THREE.MeshBasicMaterial).opacity = alertaAnel && !parado ? 0.7 + Math.sin(agora * 5) * 0.25 : 0.9;
    }
    if (pulso.current && materialPulso.current) {
      const visivel = a && t < 1 && !parado;
      pulso.current.visible = !!visivel;
      if (visivel) {
        pulso.current.scale.setScalar(1 + t * 1.2);
        materialPulso.current.opacity = 0.85 * (1 - t);
        materialPulso.current.color.set(COR_RESULTADO[a!.resultado]);
      }
    }
    if (vapor.current) {
      vapor.current.visible = comendo && !parado;
      vapor.current.children.forEach((c, n) => {
        const fase = (agora * 0.6 + n / 3) % 1;
        c.position.set(Math.sin(agora * 2 + n * 2) * 0.06, 0.12 + fase * 0.5, 0);
        c.scale.setScalar(0.6 + fase * 0.7);
        ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.5 * (1 - fase);
      });
    }
  });

  const olhar = olharDe(i);
  const base = pos(anguloFilosofo(i), RAIO_ASSENTO, 0);
  const pinosEncosto = useMemo<[number, number, number][]>(() => [[-0.16, 1.32, 0.36], [0.16, 1.32, 0.36]], []);

  return (
    <group
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        cursor('pointer');
      }}
      onPointerOut={() => cursor('auto')}
    >
      <group position={base} rotation={[0, olhar, 0]}>
        {/* anel de estado e destaque de inspeção, no piso sob a cadeira */}
        <mesh ref={anel} position={[0, 0.03, 0.04]} rotation={[-Math.PI / 2, 0, 0]} userData={{ semSombra: true }}>
          <ringGeometry args={[0.6, 0.72, 48]} />
          <meshBasicMaterial color={corAnel} transparent opacity={0.9} toneMapped={false} depthWrite={false} />
        </mesh>
        {inspecionado && (
          <mesh position={[0, 0.032, 0.04]} rotation={[-Math.PI / 2, 0, 0]} userData={{ semSombra: true }}>
            <ringGeometry args={[0.77, 0.84, 48]} />
            <meshBasicMaterial color="#1f2937" toneMapped={false} />
          </mesh>
        )}
        <mesh ref={pulso} position={[0, 0.035, 0.04]} rotation={[-Math.PI / 2, 0, 0]} visible={false} userData={{ semSombra: true }}>
          <ringGeometry args={[0.62, 0.8, 48]} />
          <meshBasicMaterial ref={materialPulso} transparent opacity={0} depthWrite={false} />
        </mesh>

        {/* cadeira: assento, encosto com pinos e quatro pés */}
        <RoundedBox args={[0.66, 0.1, 0.58]} radius={0.03} smoothness={3} position={[0, 0.53, 0.05]}>
          <Plastico cor={madeira} />
        </RoundedBox>
        <RoundedBox args={[0.66, 0.78, 0.1]} radius={0.03} smoothness={3} position={[0, 0.93, 0.36]}>
          <Plastico cor={escura} />
        </RoundedBox>
        <Pinos posicoes={pinosEncosto} cor={escura} />
        {[-0.27, 0.27].map((x) =>
          [-0.18, 0.28].map((z) => (
            <RoundedBox key={`${x}${z}`} args={[0.09, 0.48, 0.09]} radius={0.02} smoothness={2} position={[x, 0.24, z]}>
              <Plastico cor={escura} />
            </RoundedBox>
          )),
        )}

        {/* quadril sobre o assento, coxas para frente, canelas para baixo, pés à frente da cadeira */}
        <RoundedBox args={[0.54, 0.14, 0.3]} radius={0.035} smoothness={3} position={[0, 0.66, 0.06]}>
          <Plastico cor={cores.quadril} />
        </RoundedBox>
        {[-0.135, 0.135].map((x) => (
          <group key={x}>
            <RoundedBox args={[0.24, 0.15, 0.44]} radius={0.04} smoothness={3} position={[x, 0.665, -0.15]}>
              <Plastico cor={cores.pernas} />
            </RoundedBox>
            <RoundedBox args={[0.24, 0.5, 0.2]} radius={0.04} smoothness={3} position={[x, 0.34, -0.3]}>
              <Plastico cor={cores.pernas} />
            </RoundedBox>
            <mesh position={[x, 0.58, -0.32]}>
              <sphereGeometry args={[0.105, 12, 10]} />
              <Plastico cor={clarear(cores.pernas, 0.12)} />
            </mesh>
            <RoundedBox args={[0.24, 0.09, 0.32]} radius={0.035} smoothness={3} position={[x, 0.045, -0.38]}>
              <Plastico cor="#6f4426" />
            </RoundedBox>
            <RoundedBox args={[0.22, 0.045, 0.09]} radius={0.015} smoothness={2} position={[x, 0.1, -0.44]}>
              <Plastico cor="#b18a58" />
            </RoundedBox>
          </group>
        ))}

        {/* tronco articulado no quadril (inclina e gira) */}
        <group ref={tronco} position={[0, 0.73, 0.06]} rotation-order="YXZ">
          <mesh geometry={GEO_TRONCO}>
            <Plastico cor={cor} />
          </mesh>
          <Tunica i={i} cor={cor} />
          <mesh position={[0, 0.62, 0]}>
            <cylinderGeometry args={[0.085, 0.095, 0.08, 20]} />
            <Plastico cor={visual.peleSombra} />
          </mesh>

          {[0, 1].map((l) => (
            <group key={l}>
              <group ref={bracos[l]} position={OMBRO[l]}>
                <mesh>
                  <sphereGeometry args={[0.095, 16, 12]} />
                  <Plastico cor={cores.manga} />
                </mesh>
                <RoundedBox args={[0.15, COMPRIMENTO_BRACO, 0.16]} radius={0.05} smoothness={3} position={[0, COMPRIMENTO_BRACO / 2, 0]}>
                  <Plastico cor={cores.manga} />
                </RoundedBox>
                <mesh position={[0, COMPRIMENTO_BRACO - 0.07, 0]}>
                  <cylinderGeometry args={[0.087, 0.087, 0.035, 12]} />
                  <Plastico cor={cores.toalhinha} />
                </mesh>
              </group>
              <group ref={antebracos[l]}>
                <mesh>
                  <sphereGeometry args={[0.078, 16, 12]} />
                  <Plastico cor={visual.peleSombra} />
                </mesh>
                <mesh position={[0, COMPRIMENTO_ANTEBRACO / 2, 0]}>
                  <cylinderGeometry args={[0.052, 0.073, COMPRIMENTO_ANTEBRACO, 12]} />
                  <Plastico cor={visual.pele} />
                </mesh>
                <mesh position={[0, COMPRIMENTO_ANTEBRACO - 0.04, 0]}>
                  <cylinderGeometry args={[0.06, 0.06, 0.035, 12]} />
                  <Plastico cor="#d5b568" />
                </mesh>
              </group>
              <group ref={marcadores[l]}>
                <RoundedBox args={[0.12, 0.13, 0.085]} radius={0.025} smoothness={2}>
                  <Plastico cor={visual.pele} />
                </RoundedBox>
                {[0, 1, 2].map((dedo) => (
                  <mesh key={dedo} position={[-0.037 + dedo * 0.037, 0.014, -0.045]} rotation={[Math.PI / 2, 0, 0]}>
                    <capsuleGeometry args={[0.018, 0.045, 3, 8]} />
                    <Plastico cor={visual.pele} />
                  </mesh>
                ))}
                <mesh position={[LADO_X[l] * 0.07, -0.02, -0.01]} rotation={[0, 0, LADO_X[l] * 0.5]}>
                  <capsuleGeometry args={[0.025, 0.05, 3, 8]} />
                  <Plastico cor={visual.peleSombra} />
                </mesh>
              </group>
            </group>
          ))}

          {/* cabeça presa ao pescoço; gira só com o tronco e com o gesto da animação */}
          <group ref={cabeca} position={[0, 0.85, 0]}>
            {[-1, 1].map((lado) => (
              <mesh key={lado} position={[lado * 0.2, -0.01, 0]} scale={[0.55, 1, 0.7]}>
                <sphereGeometry args={[0.065, 12, 10]} />
                <Plastico cor={visual.peleSombra} />
              </mesh>
            ))}
            <mesh geometry={GEO_CABECA}>
              <Plastico cor={visual.pele} rugosidade={0.32} />
            </mesh>
            <mesh position={[0, 0.2, 0]}>
              <cylinderGeometry args={[0.09, 0.09, 0.05, 20]} />
              <Plastico cor={visual.pele} rugosidade={0.32} />
            </mesh>
            <Rosto i={i} expressao={comendo ? 'comendo' : expressao} parado={duracao === 0} />
            <Penteado i={i} />
          </group>
        </group>
      </group>

      {/* Pequena porção acompanha os dentes até a mordida. Não altera o estado do motor. */}
      <group ref={porcao} visible={false}>
        <mesh>
          <torusGeometry args={[0.045, 0.018, 6, 12]} />
          <Plastico cor="#efc45e" />
        </mesh>
        <mesh position={[0.025, 0.02, 0]}>
          <sphereGeometry args={[0.028, 8, 6]} />
          <Plastico cor="#c44930" />
        </mesh>
      </group>

      {/* lugar à mesa: na taverna, jogo americano na cor do filósofo; no salão, sousplat
          dourado, guardanapo na cor do filósofo e taça. Nada avança para a região dos garfos. */}
      <group position={pos(anguloFilosofo(i), 2.2, TOPO)} rotation={[0, olhar, 0]}>
        {tema === 'salao' ? (
          <>
            <mesh position={[0, 0.02, 0]}>
              <cylinderGeometry args={[0.54, 0.54, 0.016, 40]} />
              <Plastico cor="#d4af37" rugosidade={0.25} />
            </mesh>
            <RoundedBox args={[0.34, 0.04, 0.16]} radius={0.015} smoothness={2} position={[0, 0.035, 0.6]} rotation={[0, 0, 0]}>
              <Plastico cor={cor} rugosidade={0.6} />
            </RoundedBox>
            <group position={[0.42, 0.012, 0.42]}>
              <mesh position={[0, 0.02, 0]}>
                <cylinderGeometry args={[0.07, 0.08, 0.03, 16]} />
                <meshStandardMaterial color="#e8f3ff" transparent opacity={0.6} roughness={0.05} />
              </mesh>
              <mesh position={[0, 0.12, 0]}>
                <cylinderGeometry args={[0.012, 0.012, 0.18, 8]} />
                <meshStandardMaterial color="#e8f3ff" transparent opacity={0.6} roughness={0.05} />
              </mesh>
              <mesh position={[0, 0.27, 0]}>
                <cylinderGeometry args={[0.08, 0.05, 0.14, 16, 1, true]} />
                <meshStandardMaterial color="#e8f3ff" transparent opacity={0.45} roughness={0.05} side={THREE.DoubleSide} />
              </mesh>
              <mesh position={[0, 0.24, 0]}>
                <cylinderGeometry args={[0.065, 0.05, 0.07, 16]} />
                <Plastico cor="#7a1027" rugosidade={0.2} />
              </mesh>
            </group>
          </>
        ) : (
          <RoundedBox args={[0.98, 0.012, 0.66]} radius={0.005} smoothness={2} position={[0, 0.006, 0]}>
            <Plastico cor={cores.toalhinha} rugosidade={0.55} />
          </RoundedBox>
        )}
        <mesh geometry={GEO_PRATO} position={[0, tema === 'salao' ? 0.03 : 0.013, 0]}>
          <Plastico cor="#fbfaf7" rugosidade={0.22} />
        </mesh>
        <group position={[0, 0.03, 0]}>
          <Massa escala={0.85} />
        </group>
        <group ref={vapor} visible={false}>
          {[0, 1, 2].map((n) => (
            <mesh key={n} userData={{ semSombra: true }}>
              <sphereGeometry args={[0.055, 10, 8]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={0} depthWrite={false} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
}

/* ---------- túnica: faixa diagonal e saia drapeada (variam por filósofo) ---------- */
function Tunica({ i, cor }: { i: number; cor: string }) {
  const lado = i % 2 === 0 ? 1 : -1;
  const faixa = i === 3 ? '#f2e6c9' : '#e9c45a';
  return (
    <group>
      {/* Cinto, fivela e pregas dão volume e separam tórax e quadril. */}
      <mesh position={[0, 0.045, 0]} scale={[1, 1, 0.55]}>
        <cylinderGeometry args={[0.285, 0.285, 0.065, 24]} />
        <Plastico cor={escurecer(cor, 0.4)} />
      </mesh>
      <RoundedBox args={[0.09, 0.075, 0.035]} radius={0.012} smoothness={2} position={[0, 0.045, -0.165]}>
        <Plastico cor={faixa} />
      </RoundedBox>
      {[-1, 1].map((lado) => (
        <RoundedBox key={lado} args={[0.022, 0.37, 0.018]} radius={0.008} smoothness={2} position={[lado * 0.14, 0.3, -0.145]} rotation={[0, 0, lado * 0.1]}>
          <Plastico cor={clarear(cor, 0.18)} />
        </RoundedBox>
      ))}
      <RoundedBox args={[0.09, 0.66, 0.03]} radius={0.012} smoothness={2} position={[0, 0.3, -0.135]} rotation={[0.03, 0, lado * 0.52]}>
        <Plastico cor={faixa} />
      </RoundedBox>
      <RoundedBox args={[0.09, 0.66, 0.03]} radius={0.012} smoothness={2} position={[0, 0.3, 0.135]} rotation={[-0.03, 0, -lado * 0.52]}>
        <Plastico cor={faixa} />
      </RoundedBox>
      {/* saia da túnica sobre o quadril */}
      <mesh position={[0, -0.02, 0]}>
        <cylinderGeometry args={[0.3, 0.34, 0.16, 28, 1, true]} />
        <Plastico cor={escurecer(cor, 0.05)} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

/* ---------- rosto modelado: olhos em relevo, nariz, sobrancelhas e boca ---------- */
const COR_OLHO = '#1c1a19';
const COR_BOCA = '#5a2a22';

function Rosto({ i, expressao, parado }: { i: number; expressao: Expressao; parado: boolean }) {
  const v = VISUAL[i];
  const olhos = [useRef<THREE.Mesh>(null), useRef<THREE.Mesh>(null)];
  const bocaAberta = useRef<THREE.Mesh>(null);
  const bocaReta = useRef<THREE.Mesh>(null);
  const corSobrancelha = v.cabelo === '#e4e4e4' ? '#b5b0a8' : v.estiloCabelo === 'coque' ? '#1d130e' : v.cabelo;

  // sobrancelhas: inclinação conta o estado (preocupação, frustração, curiosidade)
  const rotSobrancelha: Record<string, number> = {
    aguardando: 0.38,
    impasse: -0.42,
    falhou: -0.32,
    pensando: 0.12,
    tentando: 0.15,
  };
  const r = rotSobrancelha[expressao] ?? 0;
  const ergue = expressao === 'pensando' ? 0.018 : expressao === 'tentando' ? 0.012 : 0;
  const boca: 'reta' | 'sorriso' | 'triste' | 'aberta' =
    expressao === 'impasse' || expressao === 'falhou'
      ? 'triste'
      : expressao === 'devolvendo'
        ? 'sorriso'
        : expressao === 'tentando' || expressao === 'comendo'
          ? 'aberta'
          : 'reta';

  useFrame(({ clock }) => {
    const agora = clock.elapsedTime;
    const piscando = !parado && expressao !== 'falhou' && (agora + i * 1.37) % 4.2 < 0.13;
    olhos.forEach((o) => o.current?.scale.set(1, piscando ? 0.15 : 1, 1));
    if (expressao === 'comendo' && bocaAberta.current && bocaReta.current) {
      const aberta = parado || Math.sin(agora * 8) > 0;
      bocaAberta.current.visible = aberta;
      bocaReta.current.visible = !aberta;
    }
  });

  return (
    <group>
      {[-1, 1].map((s, k) => (
        <group key={s}>
          <mesh ref={olhos[k]} position={[s * 0.075, 0.03, -0.19]}>
            <sphereGeometry args={[0.027, 14, 10]} />
            <meshStandardMaterial color={COR_OLHO} roughness={0.2} />
          </mesh>
          <mesh position={[s * 0.075, 0.088 + (s < 0 ? ergue : 0), -0.195]} rotation={[0, 0, -s * r]}>
            <boxGeometry args={[0.075, 0.016, 0.022]} />
            <Plastico cor={corSobrancelha} />
          </mesh>
        </group>
      ))}
      {/* nariz levemente saliente */}
      <mesh position={[0, -0.02, -0.2]} scale={[0.85, 1.1, 0.9]}>
        <sphereGeometry args={[0.034, 14, 10]} />
        <Plastico cor={v.peleSombra} rugosidade={0.34} />
      </mesh>
      {/* boca */}
      <mesh ref={bocaReta} position={[0, -0.085, -0.196]} visible={boca === 'reta' || expressao === 'comendo'}>
        <boxGeometry args={[expressao === 'aguardando' ? 0.055 : 0.075, 0.014, 0.02]} />
        <meshStandardMaterial color={COR_BOCA} roughness={0.5} />
      </mesh>
      <mesh position={[0, -0.068, -0.195]} rotation={[0, 0, Math.PI]} visible={boca === 'sorriso'}>
        <torusGeometry args={[0.04, 0.009, 6, 18, Math.PI]} />
        <meshStandardMaterial color={COR_BOCA} roughness={0.5} />
      </mesh>
      <mesh position={[0, -0.112, -0.195]} visible={boca === 'triste'}>
        <torusGeometry args={[0.036, 0.009, 6, 18, Math.PI]} />
        <meshStandardMaterial color={COR_BOCA} roughness={0.5} />
      </mesh>
      <mesh ref={bocaAberta} position={[0, -0.09, -0.19]} scale={[1.1, expressao === 'tentando' ? 0.7 : 0.9, 0.45]} visible={boca === 'aberta'}>
        <sphereGeometry args={[0.03, 14, 10]} />
        <meshStandardMaterial color={COR_BOCA} roughness={0.5} />
      </mesh>
    </group>
  );
}

/* ---------- cabelos, barbas e adereços que envolvem o crânio ---------- */
const CALOTA = new THREE.SphereGeometry(0.214, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2);

/** Casca cilíndrica aberta centrada atrás da cabeça (theta 0 = +z = nuca). */
function Casca({ raio, altura, y, abertura, cor, frente = false }: { raio: number; altura: number; y: number; abertura: number; cor: string; frente?: boolean }) {
  const inicio = (frente ? Math.PI : 0) - abertura / 2;
  return (
    <mesh position={[0, y, 0]}>
      <cylinderGeometry args={[raio, raio, altura, 36, 1, true, inicio, abertura]} />
      <Plastico cor={cor} side={THREE.DoubleSide} />
    </mesh>
  );
}

function Penteado({ i }: { i: number }) {
  const v = VISUAL[i];
  const c = v.cabelo;
  const cachos = useMemo(() => {
    const out: [number, number, number][] = [];
    for (const elev of [0.15, 0.5, 0.85, 1.2]) {
      const passos = elev > 1 ? 4 : 11;
      for (let k = 0; k < passos; k++) {
        const az = (k / passos) * Math.PI * 2;
        const frente = Math.abs(Math.atan2(Math.sin(az - Math.PI), Math.cos(az - Math.PI))) < 1.05;
        if (frente && elev < 0.6) continue; // deixa o rosto livre
        out.push([0.215 * Math.cos(elev) * Math.sin(az), 0.05 + 0.2 * Math.sin(elev), 0.215 * Math.cos(elev) * Math.cos(az)]);
      }
    }
    out.push([0, 0.23, 0]);
    return out;
  }, []);

  switch (i) {
    case 0: // Sócrates: calvo, coroa de louros, tufos brancos laterais e barba longa
      return (
        <group>
          <mesh position={[0, 0.07, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.206, 0.016, 8, 40]} />
            <Plastico cor="#3f7f35" />
          </mesh>
          {Array.from({ length: 14 }, (_, k) => {
            const az = (k / 14) * Math.PI * 2;
            return (
              <mesh key={k} position={[0.215 * Math.sin(az), 0.075 + (k % 2) * 0.015, 0.215 * Math.cos(az)]} rotation={[0, az, (k % 2 ? 0.5 : -0.5)]} scale={[1, 0.45, 0.35]}>
                <sphereGeometry args={[0.042, 10, 8]} />
                <Plastico cor={k % 2 ? '#5aa046' : '#4b8f3a'} />
              </mesh>
            );
          })}
          {[-1, 1].map((s) => (
            <RoundedBox key={s} args={[0.05, 0.14, 0.17]} radius={0.022} smoothness={2} position={[s * 0.198, -0.01, 0.06]}>
              <Plastico cor={c} />
            </RoundedBox>
          ))}
          <Casca raio={0.212} altura={0.07} y={-0.145} abertura={Math.PI * 1.2} cor={c} frente />
          <RoundedBox args={[0.26, 0.3, 0.1]} radius={0.045} smoothness={3} position={[0, -0.3, -0.16]} rotation={[0.18, 0, 0]}>
            <Plastico cor={c} />
          </RoundedBox>
        </group>
      );
    case 1: // Heráclito: cabelo cacheado escuro e barba curta
      return (
        <group>
          {cachos.map((p, k) => (
            <mesh key={k} position={p}>
              <sphereGeometry args={[0.068, 12, 10]} />
              <Plastico cor={c} rugosidade={0.5} />
            </mesh>
          ))}
          <Casca raio={0.212} altura={0.075} y={-0.145} abertura={Math.PI * 1.3} cor={c} frente />
          <RoundedBox args={[0.2, 0.08, 0.06]} radius={0.03} smoothness={2} position={[0, -0.19, -0.17]}>
            <Plastico cor={c} />
          </RoundedBox>
        </group>
      );
    case 2: // Platão: cabelo grisalho longo até os ombros, bigode e barba cheia
      return (
        <group>
          <mesh geometry={CALOTA} position={[0, 0.06, 0]}>
            <Plastico cor={c} rugosidade={0.5} />
          </mesh>
          <Casca raio={0.218} altura={0.44} y={-0.07} abertura={Math.PI * 1.25} cor={c} />
          <Casca raio={0.212} altura={0.075} y={-0.145} abertura={Math.PI * 1.1} cor={c} frente />
          <RoundedBox args={[0.12, 0.028, 0.03]} radius={0.012} smoothness={2} position={[0, -0.055, -0.205]}>
            <Plastico cor={c} />
          </RoundedBox>
          <RoundedBox args={[0.28, 0.19, 0.1]} radius={0.045} smoothness={3} position={[0, -0.24, -0.16]} rotation={[0.15, 0, 0]}>
            <Plastico cor={c} />
          </RoundedBox>
        </group>
      );
    case 3: // Hipátia: cabelo preso em coque, sem barba
      return (
        <group>
          <mesh geometry={CALOTA} position={[0, 0.05, 0]}>
            <Plastico cor={c} rugosidade={0.45} />
          </mesh>
          <Casca raio={0.216} altura={0.26} y={-0.04} abertura={Math.PI * 1.25} cor={c} />
          <mesh position={[0, 0.17, 0.17]}>
            <sphereGeometry args={[0.1, 20, 14]} />
            <Plastico cor={c} rugosidade={0.45} />
          </mesh>
          <mesh position={[0, 0.13, 0.13]} rotation={[0.9, 0, 0]}>
            <torusGeometry args={[0.07, 0.016, 8, 24]} />
            <Plastico cor="#e9c45a" />
          </mesh>
        </group>
      );
    default: // Pitágoras: cabelo curto, faixa na cabeça e cavanhaque
      return (
        <group>
          <mesh geometry={CALOTA} position={[0, 0.05, 0]} scale={[1, 0.85, 1]}>
            <Plastico cor={c} rugosidade={0.5} />
          </mesh>
          <Casca raio={0.214} altura={0.12} y={0.0} abertura={Math.PI * 1.2} cor={c} />
          <mesh position={[0, 0.075, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.212, 0.024, 10, 40]} />
            <Plastico cor={COR_FILOSOFO[i]} />
          </mesh>
          <RoundedBox args={[0.075, 0.08, 0.05]} radius={0.022} smoothness={2} position={[0, -0.17, -0.185]}>
            <Plastico cor={c} />
          </RoundedBox>
        </group>
      );
  }
}

/* =========================================================
   Garfo: na mesa, deitado entre os pratos; em posse, em pé na mão correta do dono
   ========================================================= */
function Garfo({
  g,
  dono,
  destaque,
  duracao,
  registro,
  onClick,
}: {
  g: number;
  dono: number | null;
  destaque: boolean;
  duracao: number;
  registro: MutableRefObject<Registro>;
  onClick: () => void;
}) {
  const ref = useRef<THREE.Group>(null);
  const geometria = useMemo(() => obterGeometriaGarfo(), []);
  const camera = useThree((s) => s.camera);
  const transicao = useRef<{ dono: number | null; inicio: number | null; de: THREE.Vector3; qDe: THREE.Quaternion }>({
    dono,
    inicio: null,
    de: GARFO_MESA[g].clone(),
    qDe: QUAT_MESA[g].clone(),
  });
  const tmp = useMemo(() => ({ alvo: new THREE.Vector3(), q: new THREE.Quaternion(), e: new THREE.Euler() }), []);

  useFrame(({ clock }) => {
    const grupo = ref.current;
    if (!grupo) return;
    const tr = transicao.current;
    if (tr.dono !== dono) {
      tr.dono = dono;
      tr.inicio = clock.elapsedTime;
      tr.de.copy(grupo.position);
      tr.qDe.copy(grupo.quaternion);
    }
    // destino: na mesa (deitado) ou na mão do dono (em pé, face voltada para a câmera)
    if (dono === null) {
      tmp.alvo.copy(GARFO_MESA[g]);
      tmp.q.copy(QUAT_MESA[g]);
    } else {
      const lado = g === esquerdo(dono) ? 0 : 1;
      tmp.alvo.copy(registro.current.maos[dono][lado]);
      tmp.alvo.y += 0.17;
      const psi = Math.atan2(-(camera.position.z - tmp.alvo.z), camera.position.x - tmp.alvo.x);
      tmp.q.setFromEuler(tmp.e.set(0, psi, -Math.PI / 2 + (lado === 0 ? 0.12 : -0.12)));
    }
    const t = tr.inicio === null || duracao === 0 ? 1 : limitar((clock.elapsedTime - tr.inicio) / duracao);
    const e = suave(t);
    grupo.position.lerpVectors(tr.de, tmp.alvo, e);
    grupo.position.y += Math.sin(Math.PI * t) * 0.35; // arco
    grupo.quaternion.slerpQuaternions(tr.qDe, tmp.q, e);

    registro.current.garfos[g].copy(grupo.position);
    // rótulo nunca em cima do garfo: livre → para fora, rumo à borda; em posse → acima dos dentes
    const rotulo = registro.current.rotulosGarfo[g].copy(grupo.position);
    if (dono === null) {
      const r = Math.hypot(rotulo.x, rotulo.z) || 1;
      rotulo.x += (rotulo.x / r) * 0.62;
      rotulo.z += (rotulo.z / r) * 0.62;
      rotulo.y += 0.04;
    } else {
      rotulo.y += 0.52;
    }
  });

  const livre = dono === null;
  return (
    <group
      ref={ref}
      position={GARFO_MESA[g]}
      quaternion={QUAT_MESA[g]}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      onPointerOver={() => cursor('pointer')}
      onPointerOut={() => cursor('auto')}
    >
      <mesh geometry={geometria}>
        <meshStandardMaterial
          color={livre ? '#6f7b8c' : clarear(COR_FILOSOFO[dono], 0.25)} // aço médio: contrasta com madeira e com toalha branca
          roughness={0.3}
          metalness={livre ? 0.35 : 0}
          envMapIntensity={1.1}
          side={THREE.DoubleSide}
          emissive={destaque ? '#ffd23f' : '#000000'}
          emissiveIntensity={destaque ? 0.35 : 0}
        />
      </mesh>
      <mesh visible={false} userData={{ semSombra: true }}>
        <boxGeometry args={[0.8, 0.3, 0.3]} />
      </mesh>
    </group>
  );
}

/**
 * Linha tracejada "quer este garfo": da mão estendida de quem espera até o garfo,
 * que está na mão do vizinho. No impasse, as linhas fecham o círculo e ficam vermelhas.
 */
function LinhasDeDesejo({ mesa, registro, animar }: { mesa: EstadoMesa; registro: MutableRefObject<Registro>; animar: boolean }) {
  const refs = useRef<(Line2 | null)[]>([]);
  const pares = mesa.filosofos.flatMap((f, i) =>
    estaBloqueado(mesa, i) && f.aguardando !== null ? [{ i, g: f.aguardando, lado: f.aguardando === esquerdo(i) ? 0 : 1 }] : [],
  );
  const cor = mesa.impasse ? '#e11d48' : '#f97316';
  useFrame((_, delta) => {
    pares.forEach((p, k) => {
      const linha = refs.current[k];
      if (!linha) return;
      const a = registro.current.maos[p.i][p.lado];
      const b = registro.current.garfos[p.g];
      linha.geometry.setPositions([a.x, a.y, a.z, b.x, b.y + 0.12, b.z]);
      linha.computeLineDistances();
      if (animar) linha.material.dashOffset -= delta * 0.6;
    });
  });
  return (
    <group>
      {pares.map((p, k) => (
        <Line
          key={`${p.i}-${p.g}-${cor}`}
          ref={(el) => {
            refs.current[k] = el as unknown as Line2 | null;
          }}
          points={[
            [0, 0, 0],
            [0, 0.01, 0],
          ]}
          color={cor}
          lineWidth={3}
          dashed
          dashSize={0.09}
          gapSize={0.06}
          userData={{ semSombra: true }}
        />
      ))}
    </group>
  );
}
