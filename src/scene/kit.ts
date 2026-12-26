// What the roofs are built from: scanned surfaces, paint, steel, light, and the phone.
import {
  BoxGeometry, CanvasTexture, Color, CustomBlending, CylinderGeometry, DoubleSide, ExtrudeGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  OneFactor, PlaneGeometry, Quaternion, RepeatWrapping, Shape, ShaderMaterial, ShapeGeometry, Sprite, SpriteMaterial, SRGBColorSpace, Texture, TextureLoader, Vector2, Vector3, ZeroFactor,
  type ColorRepresentation, type Material, type MeshStandardMaterialParameters,
} from 'three';

import { AIR, air } from './sky';

/* Surfaces. Photo scans from Poly Haven (CC0), in public/tex. */
export type Scan = 'concrete' | 'concrete-n' | 'concrete-r' | 'wall' | 'wall-n' | 'planks' | 'planks-n' | 'planks-r' | 'walnut' | 'walnut-n';
const scans = {} as Record<Scan, Texture>;
export async function loadScans(base: string) {
  const names: Scan[] = ['concrete', 'concrete-n', 'concrete-r', 'wall', 'wall-n', 'planks', 'planks-n', 'planks-r', 'walnut', 'walnut-n'];
  const loader = new TextureLoader();
  await Promise.all(
    names.map(async (n) => {
      const t = await loader.loadAsync(`${base}${n}.webp`);
      t.wrapS = t.wrapT = RepeatWrapping;
      t.anisotropy = 8;
      if (!/-[nr]$/.test(n)) t.colorSpace = SRGBColorSpace;
      scans[n] = t;
    }),
  );
}
/** A scan repeated `x` by `y` times. */
export function scan(n: Scan, x: number, y: number) {
  const t = scans[n].clone();
  t.repeat.set(x, y);
  return t;
}

export const mat = (color: ColorRepresentation, roughness = 0.8, metalness = 0, more: MeshStandardMaterialParameters = {}) =>
  new MeshStandardMaterial({ color, roughness, metalness, ...more });
export const steel = () => mat('#8b9095', 0.42, 0.85);
export const paintedSteel = (c: ColorRepresentation = '#23272b') => mat(c, 0.46, 0.35);

export function box(w: number, h: number, d: number, m: Material | Material[], x = 0, y = 0, z = 0) {
  const b = new Mesh(new BoxGeometry(w, h, d), m);
  b.position.set(x, y, z);
  b.castShadow = b.receiveShadow = true;
  return b;
}

export function rod(r: number, len: number, m: Material, x = 0, y = 0, z = 0, r2 = r) {
  const c = new Mesh(new CylinderGeometry(r2, r, len, 24), m);
  c.position.set(x, y, z);
  c.castShadow = c.receiveShadow = true;
  return c;
}

const UP = new Vector3(0, 1, 0);
/** A tube from one point to another. */
export function tube(a: Vector3, b: Vector3, r: number, m: Material) {
  const d = b.clone().sub(a);
  const c = rod(r, d.length(), m);
  c.position.copy(a).addScaledVector(d, 0.5);
  c.quaternion.setFromUnitVectors(UP, d.normalize());
  return c;
}
/** Many thin tubes in one draw: nets, chains, wires. */
export function strands(pairs: [Vector3, Vector3][], r: number, m: Material) {
  const mesh = new InstancedMesh(new CylinderGeometry(1, 1, 1, 6), m, pairs.length);
  const q = new Quaternion();
  const m4 = new Matrix4();
  pairs.forEach(([a, b], i) => {
    const d = b.clone().sub(a);
    const len = d.length();
    mesh.setMatrixAt(i, m4.compose(a.clone().addScaledVector(d, 0.5), q.setFromUnitVectors(UP, d.normalize()), new Vector3(r, len, r)));
  });
  mesh.castShadow = true;
  return mesh;
}

/** A box with soft edges: padding, cushions, moulded cases. */
export function soft(w: number, h: number, d: number, r: number, m: Material, x = 0, y = 0, z = 0) {
  const g = new ExtrudeGeometry(rounded(w - r, h - r, r * 0.8), { depth: d - r, bevelEnabled: true, bevelSize: r / 2, bevelThickness: r / 2, bevelSegments: 4, curveSegments: 8 });
  g.translate(0, 0, -(d - r) / 2);
  const b = new Mesh(g, m);
  b.position.set(x, y, z);
  b.castShadow = b.receiveShadow = true;
  return b;
}

/** A texture painted in code: `unit` pixels per scene unit. */
export function paint(w: number, h: number, unit: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void, data = false) {
  const el = document.createElement('canvas');
  el.width = Math.round(w * unit);
  el.height = Math.round(h * unit);
  const c = el.getContext('2d')!;
  c.scale(unit, unit);
  draw(c, w, h);
  const t = new CanvasTexture(el);
  if (!data) t.colorSpace = SRGBColorSpace;
  t.anisotropy = 16;
  return t;
}

/** A steady stream of numbers, so wear lands in the same place on every visit. */
export const dice = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

/** Drags a scan over what is already painted, so paint takes the grain of the concrete under it. */
export function grain(c: CanvasRenderingContext2D, w: number, h: number, size: number, n: Scan = 'concrete', how: GlobalCompositeOperation = 'overlay', alpha = 1) {
  c.save();
  c.globalCompositeOperation = how;
  c.globalAlpha = alpha;
  for (let x = 0; x < w; x += size) for (let y = 0; y < h; y += size) c.drawImage(scans[n].image as CanvasImageSource, x, y, size, size);
  c.restore();
}

/** Scuffs, stains and dust. */
export function wear(c: CanvasRenderingContext2D, w: number, h: number, amount: number, seed = 5) {
  const r = dice(seed);
  c.save();
  for (let i = 0; i < amount * 26; i++) {
    const x = r() * w;
    const y = r() * h;
    const s = 0.3 + r() * r() * 2.6;
    const g = c.createRadialGradient(x, y, 0, x, y, s);
    const dark = r() < 0.62;
    g.addColorStop(0, dark ? `rgba(10,10,10,${0.05 + r() * 0.13})` : `rgba(215,205,190,${0.02 + r() * 0.06})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.fillRect(x - s, y - s, s * 2, s * 2);
  }
  c.lineCap = 'round';
  for (let i = 0; i < amount * 60; i++) {
    const x = r() * w;
    const y = r() * h;
    const a = r() * 7;
    const l = 0.1 + r() * 0.7;
    c.strokeStyle = r() < 0.75 ? `rgba(12,12,12,${0.06 + r() * 0.2})` : `rgba(230,225,215,${0.04 + r() * 0.12})`;
    c.lineWidth = 0.008 + r() * 0.03;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + r() * 0.1, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l);
    c.stroke();
  }
  c.restore();
}

/** Soft dark contact where something heavy meets the floor. */
export function contact(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, spread = 0.7, dark = 0.6) {
  c.save();
  c.shadowColor = `rgba(0,0,0,${dark})`;
  const k = c.getTransform().a;
  c.shadowBlur = spread * k;
  c.shadowOffsetX = 9999;
  c.fillStyle = '#000';
  c.fillRect(x - w / 2 - 9999 / k, y - h / 2, w, h);
  c.restore();
}

/** Text stretched to fill a box exactly, like lettering painted on a floor. */
export function fillText(c: CanvasRenderingContext2D, text: string, x: number, y: number, w: number, h: number) {
  c.save();
  c.font = '750 100px "Archivo Variable", "Arial Black", sans-serif';
  c.textBaseline = 'alphabetic';
  const m = c.measureText(text);
  const tw = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
  const th = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  c.translate(x, y + h);
  c.scale(w / tw, h / th);
  c.fillText(text, m.actualBoundingBoxLeft, -m.actualBoundingBoxDescent);
  c.restore();
}

/** Bumps for things no scan covers: pebbled leather, woven canvas. */
export function bumps(kind: 'leather' | 'weave' | 'grooves', x: number, y: number) {
  const N = 256;
  const hgt = new Float32Array(N * N).fill(kind === 'leather' ? 9 : 0);
  if (kind === 'leather') {
    const r = dice(77);
    const pts = Array.from({ length: 420 }, () => [r() * N, r() * N] as const);
    for (const [px, py] of pts) {
      for (let j = -12; j <= 12; j++) for (let i = -12; i <= 12; i++) {
        const k = ((Math.floor(py) + j + N) % N) * N + ((Math.floor(px) + i + N) % N);
        hgt[k] = Math.min(hgt[k]!, Math.hypot(i, j) / 9);
      }
    }
    for (let i = 0; i < hgt.length; i++) hgt[i] = 1 - Math.min(1, hgt[i]!) ** 2;
  } else {
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const u = (i / N) * Math.PI * 32;
      const v = (j / N) * Math.PI * 32;
      hgt[j * N + i] = kind === 'grooves' ? Math.sin(u * 2) * 0.5 : (Math.floor(i / 8) + Math.floor(j / 8)) % 2 ? Math.abs(Math.sin(u)) : Math.abs(Math.sin(v));
    }
  }
  const el = document.createElement('canvas');
  el.width = el.height = N;
  const c = el.getContext('2d')!;
  const img = c.createImageData(N, N);
  const at = (i: number, j: number) => hgt[((j + N) % N) * N + ((i + N) % N)]!;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const dx = (at(i - 1, j) - at(i + 1, j)) * 1.6;
    const dy = (at(i, j + 1) - at(i, j - 1)) * 1.6;
    const l = Math.hypot(dx, dy, 1);
    img.data.set([(dx / l) * 127 + 128, (dy / l) * 127 + 128, (1 / l) * 127 + 128, 255], (j * N + i) * 4);
  }
  c.putImageData(img, 0, 0);
  const t = new CanvasTexture(el);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.repeat.set(x, y);
  t.anisotropy = 8;
  return t;
}

/** A floor: painted colour on top, the grain and the shine of real concrete under it. */
export function floor(w: number, d: number, top: Texture, grainSize = 5, rough = 0.95) {
  const m = new MeshStandardMaterial({
    map: top, normalMap: scan('concrete-n', w / grainSize, d / grainSize), normalScale: new Vector2(0.7, 0.7), roughnessMap: scan('concrete-r', w / 9, d / 9), roughness: rough,
  });
  const p = new Mesh(new PlaneGeometry(w, d), m);
  p.rotation.x = -Math.PI / 2;
  p.receiveShadow = true;
  return p;
}

/** A roof: the deck, and a parapet with a metal cap. The building under it belongs to the city. */
export function roof(w: number, d: number, top: Texture, rail = 0.9, front = 0.32) {
  const g = new Group();
  g.add(floor(w, d, top));
  const cap = mat('#5b5f63', 0.5, 0.6);
  const side = (len: number, h: number, x: number, z: number, turn: boolean) => {
    const m = mat('#a5a29c', 0.9, 0, { map: scan('wall', len / 4, h / 4), normalMap: scan('wall-n', len / 4, h / 4) });
    const s = new Group();
    s.add(box(len, h + 0.7, 0.35, m, 0, h / 2 - 0.35, 0), box(len + 0.1, 0.07, 0.5, cap, 0, h + 0.03, 0));
    s.position.set(x, 0, z);
    if (turn) s.rotation.y = Math.PI / 2;
    g.add(s);
  };
  side(w + 0.7, rail, 0, -d / 2 - 0.17, false);
  side(w + 0.7, front, 0, d / 2 + 0.17, false);
  side(d, rail, -w / 2 - 0.17, 0, true);
  side(d, rail, w / 2 + 0.17, 0, true);
  return g;
}

/** Bare roof concrete in pavers, ready to be painted on. */
export function pavers(c: CanvasRenderingContext2D, w: number, d: number, seed = 3, tone = '#8f8d88') {
  c.fillStyle = tone;
  c.fillRect(0, 0, w, d);
  const r = dice(seed);
  const s = 1.2;
  for (let x = 0; x < w; x += s) for (let y = 0; y < d; y += s) {
    c.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${r() * 0.07})`;
    c.fillRect(x, y, s, s);
  }
  c.strokeStyle = 'rgba(20,20,20,.55)';
  c.lineWidth = 0.025;
  c.beginPath();
  for (let x = s; x < w; x += s) { c.moveTo(x, 0); c.lineTo(x, d); }
  for (let y = s; y < d; y += s) { c.moveTo(0, y); c.lineTo(w, y); }
  c.stroke();
}

let mesh: CanvasTexture | undefined;
/** Chain-link fence between steel posts. */
export function fence(len: number, h: number) {
  const g = new Group();
  mesh ??= (() => {
    const t = paint(1, 1, 128, (c) => {
      c.strokeStyle = '#fff';
      c.lineWidth = 0.07;
      c.beginPath();
      for (const o of [-1, 0, 1]) { c.moveTo(o - 0.1, -0.1); c.lineTo(o + 1.1, 1.1); c.moveTo(o + 1.1, -0.1); c.lineTo(o - 0.1, 1.1); }
      c.stroke();
    });
    t.wrapS = t.wrapT = RepeatWrapping;
    return t;
  })();
  const t = mesh.clone();
  t.repeat.set(len / 0.17, h / 0.17);
  const link = new Mesh(new PlaneGeometry(len, h), mat('#b4babd', 0.45, 0.6, { map: t, transparent: true, depthWrite: false, side: DoubleSide }));
  link.position.y = h / 2;
  g.add(link);
  const m = steel();
  const n = Math.max(1, Math.round(len / 3));
  for (let i = 0; i <= n; i++) g.add(rod(0.045, h + 0.1, m, -len / 2 + (len / n) * i, h / 2, 0));
  for (const y of [0.06, h]) {
    const r = rod(0.035, len, m, 0, y, 0);
    r.rotation.z = Math.PI / 2;
    g.add(r);
  }
  return g;
}

/** Air handling unit with its fan. */
export function airUnit(w = 2.2, h = 1.5, d = 1.6) {
  const g = new Group();
  const skin = mat('#9a9d9e', 0.55, 0.35);
  const slats = paint(1, 1, 128, (c) => {
    c.fillStyle = '#8d9091';
    c.fillRect(0, 0, 1, 1);
    for (let y = 0.08; y < 0.92; y += 0.075) {
      c.fillStyle = '#1d1f20';
      c.fillRect(0.06, y, 0.88, 0.035);
      c.fillStyle = '#b5b8b9';
      c.fillRect(0.06, y + 0.035, 0.88, 0.01);
    }
  });
  const grille = mat('#fff', 0.55, 0.3, { map: slats });
  g.add(box(w, h, d, [grille, grille, skin, skin, grille, skin], 0, h / 2 + 0.15, 0));
  for (const x of [-1, 1]) g.add(box(0.12, 0.15, d, paintedSteel(), x * w * 0.38, 0.075, 0));
  g.add(rod(d * 0.36, 0.18, mat('#6c7072', 0.5, 0.6), 0, h + 0.22, 0), rod(d * 0.31, 0.02, mat('#0c0d0e', 0.8), 0, h + 0.315, 0));
  for (let i = 0; i < 3; i++) {
    const b = box(d * 0.62, 0.015, 0.07, paintedSteel('#3a3e41'), 0, h + 0.335, 0);
    b.rotation.y = (i * Math.PI) / 3;
    g.add(b);
  }
  return g;
}

let halo: CanvasTexture | undefined;
const haloTexture = () =>
  (halo ??= paint(1, 1, 128, (c) => {
    const g = c.createRadialGradient(0.5, 0.5, 0, 0.5, 0.5, 0.5);
    g.addColorStop(0, 'rgba(255,240,220,.9)');
    g.addColorStop(0.1, 'rgba(255,232,205,.28)');
    g.addColorStop(0.4, 'rgba(255,226,195,.06)');
    g.addColorStop(1, 'rgba(255,220,190,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 1, 1);
  }));

/** Adds light to the picture without touching the alpha that marks the phone screens. */
const LIGHT = { blending: CustomBlending, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor, blendDst: OneFactor, depthWrite: false, transparent: true } as const;

/** One switch per circuit: 0 is off, 1 is on. */
export class Circuit {
  level = 1;
  private heads: { m: MeshBasicMaterial; c: Color }[] = [];
  private halos: SpriteMaterial[] = [];
  bulb(color: ColorRepresentation = '#ffe9cf', power = 9) {
    const c = new Color(color).multiplyScalar(power);
    const m = new MeshBasicMaterial({ color: c });
    this.heads.push({ m, c });
    return m;
  }
  halo(size: number) {
    const m = new SpriteMaterial({ map: haloTexture(), ...LIGHT });
    this.halos.push(m);
    const s = new Sprite(m);
    s.scale.setScalar(size);
    return s;
  }
  set(night: number) {
    const k = night * this.level;
    this.heads.forEach(({ m, c }) => m.color.copy(c).multiplyScalar(0.05 + 0.95 * k));
    this.halos.forEach((m) => (m.opacity = k));
  }
}

/** A floodlight mast. */
export function mast(on: Circuit, x: number, z: number, h: number, turn = 0) {
  const g = new Group();
  const m = steel();
  g.add(rod(0.11, h, m, 0, h / 2, 0, 0.07), rod(0.2, 0.06, m, 0, 0.03, 0), box(2, 0.09, 0.09, m, 0, h, 0));
  const head = on.bulb();
  for (const i of [-1, 0, 1]) {
    const f = new Group();
    f.position.set(i * 0.68, h + 0.02, 0.16);
    f.rotation.x = 0.6;
    f.add(box(0.58, 0.44, 0.12, paintedSteel('#2c3033'), 0, 0, 0));
    for (let k = 0; k < 7; k++) f.add(box(0.02, 0.4, 0.09, paintedSteel('#3a3f43'), -0.25 + k * 0.083, 0, -0.1));
    const leds = new Mesh(new PlaneGeometry(0.5, 0.36), head);
    leds.position.z = 0.065;
    f.add(leds);
    g.add(f);
  }
  const s = on.halo(5);
  s.position.set(0, h, 0.35);
  g.add(s);
  g.position.set(x, 0, z);
  g.rotation.y = turn;
  return g;
}

export function rounded(w: number, h: number, r: number) {
  const s = new Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y).absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - r).absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h).absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r).absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

export interface Phone3D {
  group: Group;
  /** Moves to a screen; `at` is fractional while the finger is between two of them. */
  show(at: number): void;
}

/** The phone, in titanium and glass. Its screen is a strip of real screenshots. */
export function phone(shots: (Texture | null)[], h = 8): Phone3D {
  const group = new Group();
  const w = h * 0.483;
  const r = w * 0.17;
  const deep = h * 0.052;
  const solid = (sw: number, sh: number, sr: number, depth: number, bevel: number, m: Material, z: number) => {
    const g = new ExtrudeGeometry(rounded(sw - bevel * 2, sh - bevel * 2, sr - bevel), { depth: depth - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 6, curveSegments: 32 });
    const b = new Mesh(g, m);
    b.position.z = z;
    b.castShadow = true;
    group.add(b);
    return b;
  };
  const titanium = mat('#8f8a83', 0.36, 1);
  solid(w, h, r, deep, h * 0.009, titanium, -deep + h * 0.007);
  // Black glass, a hair proud of the frame.
  const face = new Mesh(new ShapeGeometry(rounded(w * 0.975, h * 0.988, r * 0.93), 32), mat('#020202', 0.12, 0));
  face.position.z = 0.004;
  group.add(face);
  const button = (len: number, x: number, y: number) => group.add(soft(0.05, len, deep * 0.3, 0.03, titanium, x, y, -deep * 0.4));
  button(h * 0.045, -w / 2 - 0.012, h * 0.29);
  button(h * 0.075, -w / 2 - 0.012, h * 0.2);
  button(h * 0.075, -w / 2 - 0.012, h * 0.105);
  button(h * 0.115, w / 2 + 0.012, h * 0.16);

  const sw = w * 0.942;
  const sh = h * 0.972;
  const geo = new ShapeGeometry(rounded(sw, sh, r * 0.84), 32);
  const p = geo.attributes.position!;
  const uv = geo.attributes.uv!;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / sw + 0.5, p.getY(i) / sh + 0.5);
  const u = { a: { value: null as Texture | null }, b: { value: null as Texture | null }, t: { value: 0 }, ra: { value: 1 }, rb: { value: 1 } };
  const screen = new Mesh(
    geo,
    new ShaderMaterial({
      uniforms: u,
      vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      // Screens are top-aligned: a taller screenshot loses its bottom edge, never its top.
      // Alpha 0 tells the lens to leave these colours alone.
      fragmentShader: `varying vec2 v; uniform sampler2D a,b; uniform float t,ra,rb;
        vec3 pick(sampler2D s, vec2 p, float r){ return texture2D(s, vec2(p.x, 1.-(1.-p.y)*r)).rgb; }
        void main(){
          float x=v.x+t; vec3 c = x<1. ? pick(a,vec2(x,v.y),ra) : pick(b,vec2(x-1.,v.y),rb);
          gl_FragColor=vec4(c*.93,0.);
        }`,
    }),
  );
  screen.position.z = 0.012;
  const island = new Mesh(new ShapeGeometry(rounded(w * 0.27, h * 0.034, h * 0.017), 16), new MeshBasicMaterial({ color: '#000' }));
  island.position.set(0, h / 2 - h * 0.046, 0.02);
  // The reflection on the glass, and nothing else.
  const sheen = new Mesh(
    face.geometry,
    new ShaderMaterial({
      ...LIGHT,
      uniforms: air,
      vertexShader: 'varying vec3 w,n; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; n=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*p; }',
      fragmentShader: `varying vec3 w,n; ${AIR} void main(){ vec3 v=normalize(w-cameraPosition), m=normalize(n), r=reflect(v,m);
        float f=.04+.96*pow(1.-max(dot(-v,m),0.),5.); gl_FragColor=vec4(skyAt(normalize(vec3(r.x,abs(r.y)+.05,r.z)))*f*.8,1.); }`,
    }),
  );
  sheen.position.z = 0.03;
  sheen.renderOrder = 2;
  group.add(screen, island, sheen);

  const ratio = (t: Texture | null) => {
    const img = t?.image as { width: number; height: number } | undefined;
    return img ? Math.min(1, (sh / sw) * (img.width / img.height)) : 1;
  };
  const show = (at: number) => {
    const i = Math.max(0, Math.min(shots.length - 1, Math.floor(at)));
    const a = shots[i] ?? null;
    const b = shots[Math.min(i + 1, shots.length - 1)] ?? a;
    u.a.value = a;
    u.b.value = b;
    u.ra.value = ratio(a);
    u.rb.value = ratio(b);
    u.t.value = Math.min(0.9999, Math.max(0, at - i));
  };
  show(0);
  return { group, show };
}
