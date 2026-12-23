// Small helpers shared by the scene: paint on canvas, boxes, lamps, phones.
import {
  BoxGeometry, CanvasTexture, CylinderGeometry, ExtrudeGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  Shape, ShaderMaterial, ShapeGeometry, Sprite, SpriteMaterial, SRGBColorSpace, Texture, AdditiveBlending,
  type ColorRepresentation, type Material,
} from 'three';

export const mat = (color: ColorRepresentation, roughness = 0.8, metalness = 0) => new MeshStandardMaterial({ color, roughness, metalness });

export function box(w: number, h: number, d: number, m: Material | Material[], x = 0, y = 0, z = 0) {
  const b = new Mesh(new BoxGeometry(w, h, d), m);
  b.position.set(x, y, z);
  b.castShadow = b.receiveShadow = true;
  return b;
}

export function rod(r: number, len: number, m: Material, x = 0, y = 0, z = 0, r2 = r) {
  const c = new Mesh(new CylinderGeometry(r2, r, len, 20), m);
  c.position.set(x, y, z);
  c.castShadow = c.receiveShadow = true;
  return c;
}

/** A texture painted in code: `unit` pixels per scene unit. */
export function paint(w: number, h: number, unit: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void) {
  const el = document.createElement('canvas');
  el.width = w * unit;
  el.height = h * unit;
  const c = el.getContext('2d')!;
  c.scale(unit, unit);
  draw(c, w, h);
  const t = new CanvasTexture(el);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Text stretched to fill a box exactly, like lettering painted on a floor. */
export function fillText(c: CanvasRenderingContext2D, text: string, x: number, y: number, w: number, h: number) {
  c.save();
  c.font = '800 100px "Archivo Variable", "Arial Black", sans-serif';
  c.textBaseline = 'alphabetic';
  const m = c.measureText(text);
  const tw = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
  const th = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  c.translate(x, y + h);
  c.scale(w / tw, h / th);
  c.fillText(text, m.actualBoundingBoxLeft, -m.actualBoundingBoxDescent);
  c.restore();
}

/** A floating slab with a painted top. */
export function slab(w: number, d: number, top: Texture, side: ColorRepresentation = '#10131f', h = 0.7) {
  const s = mat(side, 0.6);
  return box(w, h, d, [s, s, new MeshStandardMaterial({ map: top, roughness: 0.62, emissive: '#fff', emissiveMap: top, emissiveIntensity: 0.16 }), s, s, s], 0, -h / 2, 0);
}

let glow: CanvasTexture | undefined;
const glowTexture = () =>
  (glow ??= paint(1, 1, 128, (c) => {
    const g = c.createRadialGradient(0.5, 0.5, 0, 0.5, 0.5, 0.5);
    g.addColorStop(0, 'rgba(255,226,170,1)');
    g.addColorStop(0.18, 'rgba(255,206,140,.42)');
    g.addColorStop(1, 'rgba(255,190,110,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 1, 1);
  }));

export const lampHeads: MeshBasicMaterial[] = [];
export const lampGlows: SpriteMaterial[] = [];

export function lamp(x: number, z: number, h: number, turn = 0) {
  const g = new Group();
  const steel = mat('#2a2f45', 0.4, 0.5);
  g.add(rod(0.07, h, steel, 0, h / 2, 0));
  const head = new MeshBasicMaterial({ color: '#fff3d6' });
  lampHeads.push(head);
  for (const i of [-1, 0, 1]) g.add(box(0.44, 0.3, 0.14, head, i * 0.52, h, 0.08));
  g.add(box(1.7, 0.08, 0.1, steel, 0, h - 0.2, 0));
  const sm = new SpriteMaterial({ map: glowTexture(), blending: AdditiveBlending, depthWrite: false, transparent: true });
  lampGlows.push(sm);
  const s = new Sprite(sm);
  s.scale.setScalar(5.500);
  s.position.set(0, h, 0.3);
  g.add(s);
  g.position.set(x, 0, z);
  g.rotation.y = turn;
  return g;
}

function rounded(w: number, h: number, r: number) {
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

/** A phone as tall as a building. Its screen is a strip of real screenshots. */
export function phone(shots: (Texture | null)[], h = 8): Phone3D {
  const group = new Group();
  const w = h * 0.475;
  const r = w * 0.165;
  const body = new Mesh(
    new ExtrudeGeometry(rounded(w, h, r), { depth: 0.3, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 4, curveSegments: 20 }),
    mat('#14151c', 0.3, 0.7),
  );
  body.position.z = -0.36;
  body.castShadow = true;
  const sw = w * 0.945;
  const sh = h * 0.974;
  const geo = new ShapeGeometry(rounded(sw, sh, r * 0.86), 20);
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
      fragmentShader: `varying vec2 v; uniform sampler2D a,b; uniform float t,ra,rb;
        vec3 pick(sampler2D s, vec2 p, float r){ return texture2D(s, vec2(p.x, 1.-(1.-p.y)*r)).rgb; }
        void main(){
          float x=v.x+t; vec3 c = x<1. ? pick(a,vec2(x,v.y),ra) : pick(b,vec2(x-1.,v.y),rb);
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }`,
    }),
  );
  screen.position.z = 0.012;
  const island = new Mesh(new ShapeGeometry(rounded(w * 0.27, h * 0.034, h * 0.017), 12), new MeshBasicMaterial({ color: '#000' }));
  island.position.set(0, h / 2 - h * 0.044, 0.03);
  group.add(body, screen, island);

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
