// The four roofs the camera visits. Each returns its group and a `play` that sets its toy off.
import {
  CatmullRomCurve3, CircleGeometry, CylinderGeometry, DoubleSide, Group, LatheGeometry, Mesh, MeshStandardMaterial, PlaneGeometry, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3, type Object3D, type Texture,
} from 'three';
import {
  airUnit, box, bumps, Circuit, contact, dice, fence, fillText, floor, grain, mast, mat, paint, paintedSteel, pavers, rod, roof, scan, soft, steel, strands, tube, wear,
} from './kit';
import type { Tower } from './city';

const LINE = '#dcd8cc';
type C2D = CanvasRenderingContext2D;

export interface Venue {
  group: Group;
  lights: Circuit;
  play(): void;
  tick(dt: number, t: number, night: number): void;
  /** What the visitor can press. */
  targets: Object3D[];
}

/** Roof sizes, for the city to put a building under each. */
export const ROOFS = { court: { w: 25, d: 24 }, tallCourt: { w: 14.5, d: 22 }, ring: { w: 25, d: 20 }, courts: { w: 26, d: 20 }, shelf: { w: 25, d: 19 } };

const line = (c: C2D, w = 0.07, color = LINE) => {
  c.strokeStyle = color;
  c.lineWidth = w;
  c.lineJoin = 'round';
};

/** Rim, board, bracket and post, facing +z. The origin is on the floor under the rim. */
function basket(rimY: number, back: number) {
  const g = new Group();
  const post = paintedSteel('#1f2427');
  const boardZ = -0.78;
  g.add(rod(0.13, rimY + 0.4, post, 0, (rimY + 0.4) / 2, back));
  g.add(soft(0.5, 2.1, 0.5, 0.12, mat('#20262a', 0.55, 0, { normalMap: bumps('leather', 3, 8) }), 0, 1.1, back));
  g.add(tube(new Vector3(0, rimY + 0.36, back), new Vector3(0, rimY + 1, boardZ - 0.1), 0.075, post));
  g.add(tube(new Vector3(0, rimY - 0.5, back), new Vector3(0, rimY + 0.35, boardZ - 0.1), 0.06, post));
  // Tempered glass in an aluminium frame.
  const W = 2.8;
  const H = 1.7;
  const cy = rimY + 0.72;
  const marks = paint(W, H, 128, (c) => {
    c.fillStyle = 'rgba(190,205,212,.16)';
    c.fillRect(0, 0, W, H);
    line(c, 0.08, 'rgba(255,255,255,.95)');
    c.strokeRect(0.08, 0.08, W - 0.16, H - 0.16);
    c.strokeRect(W / 2 - 0.42, H - 0.95, 0.84, 0.62);
  });
  const glass = new Mesh(new PlaneGeometry(W, H), mat('#fff', 0.08, 0, { map: marks, transparent: true, side: DoubleSide, depthWrite: false }));
  glass.position.set(0, cy, boardZ + 0.03);
  glass.castShadow = true;
  g.add(glass);
  const alu = mat('#b9bdc0', 0.35, 0.9);
  for (const s of [-1, 1]) g.add(box(0.06, H + 0.06, 0.08, alu, (s * W) / 2, cy, boardZ), box(W, 0.06, 0.08, alu, 0, cy + (s * H) / 2, boardZ));
  g.add(soft(W + 0.1, 0.16, 0.16, 0.05, mat('#26292b', 0.7), 0, cy - H / 2 - 0.02, boardZ));
  const orange = mat('#c2410f', 0.38, 0.4);
  const rim = new Mesh(new TorusGeometry(0.62, 0.032, 12, 56), orange);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = rimY;
  rim.castShadow = true;
  g.add(rim, box(0.34, 0.24, 0.05, orange, 0, rimY - 0.02, boardZ + 0.07), box(0.22, 0.04, 0.16, orange, 0, rimY, -0.67));

  const pairs: [Vector3, Vector3][] = [];
  const knot = (k: number, i: number) => {
    const a = ((i + (k % 2) / 2) / 12) * Math.PI * 2;
    const r = [0.6, 0.5, 0.42, 0.36, 0.34, 0.35][k]!;
    return new Vector3(Math.cos(a) * r, -k * 0.19 + (k ? 0 : 0.02), Math.sin(a) * r);
  };
  for (let k = 0; k < 5; k++) for (let i = 0; i < 12; i++) pairs.push([knot(k, i), knot(k + 1, i)], [knot(k, i), knot(k + 1, k % 2 ? i + 1 : i - 1)]);
  const net = strands(pairs, 0.012, mat('#e9e6df', 0.9));
  net.position.y = rimY;
  g.add(net);
  return { group: g, net };
}

/** A basketball with its real seams: two great circles and two curves. */
function basketball(r: number) {
  const skin = paint(2, 1, 1024, (c) => {
    const w = 2048;
    const h = 1024;
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    const img = c.createImageData(w, h);
    for (let y = 0; y < h; y++) {
      const t = (y / h) * Math.PI;
      const st = Math.sin(t);
      const py = Math.cos(t);
      for (let x = 0; x < w; x++) {
        const a = (x / w) * Math.PI * 2;
        const px = Math.cos(a) * st;
        const pz = Math.sin(a) * st;
        const d = Math.min(Math.abs(py), Math.abs(px), Math.abs(Math.hypot(pz - 1.02, py * 0.86) - 0.86), Math.abs(Math.hypot(pz + 1.02, py * 0.86) - 0.86));
        const k = Math.min(1, Math.max(0, (d - 0.012) / 0.008));
        const i = (y * w + x) * 4;
        img.data[i] = 14 + 154 * k;
        img.data[i + 1] = 11 + 66 * k;
        img.data[i + 2] = 10 + 26 * k;
        img.data[i + 3] = 255;
      }
    }
    c.putImageData(img, 0, 0);
    c.restore();
    c.globalAlpha = 0.5;
    wear(c, 2, 1, 1, 21);
  });
  const ball = new Mesh(new SphereGeometry(r, 64, 48), mat('#fff', 0.62, 0, { map: skin, normalMap: bumps('leather', 9, 5), normalScale: new Vector2(0.55, 0.55) }));
  ball.castShadow = true;
  return ball;
}

/** Things every roof has at the back. */
function plant(g: Group, W: number, D: number, seed: number) {
  const r = dice(seed);
  const z = -D / 2 + 1.5;
  const a = airUnit(2.4, 1.6, 1.7);
  a.position.set(-W / 2 + 2.6, 0, z);
  const b = airUnit(1.8, 1.3, 1.5);
  b.position.set(-W / 2 + 5.3, 0, z + 0.1);
  g.add(a, b);
  const pipe = mat('#8f9497', 0.4, 0.7);
  for (const i of [0, 1]) {
    const y = 0.28 + i * 0.26;
    const p = rod(0.08, W * 0.5, pipe, W * 0.1, y, -D / 2 + 0.45);
    p.rotation.z = Math.PI / 2;
    g.add(p);
  }
  const vent = rod(0.22, 1.5, pipe, W * 0.2 + r(), 0.75, z - 0.2);
  g.add(vent, rod(0.32, 0.18, pipe, vent.position.x, 1.62, z - 0.2, 0.2));
}

/** The court with his name on the floor, and a ball to throw. */
export function nameCourt(W: number, D: number, words: string[]) {
  const group = new Group();
  const lights = new Circuit();
  const tall = W < 12;
  const R = tall ? ROOFS.tallCourt : ROOFS.court;
  const zoff = R.d / 2 - D / 2 - 1.6;
  const deck = paint(R.w, R.d, tall ? 100 : 82, (c) => {
    pavers(c, R.w, R.d);
    const ox = (R.w - W) / 2;
    const oy = R.d / 2 + zoff - D / 2;
    // Paint goes on its own layer, gets worn there, and is then laid over the concrete.
    const coat = document.createElement('canvas');
    const k = c.getTransform().a;
    coat.width = Math.round(W * k);
    coat.height = Math.round(D * k);
    const p = coat.getContext('2d')!;
    p.scale(k, k);
    p.fillStyle = '#1b3f3d';
    p.fillRect(0, 0, W, D);
    p.fillStyle = '#2b615b';
    p.fillRect(0.7, 0.7, W - 1.4, D - 1.4);
    const key = W * 0.27;
    const keyD = D * 0.27;
    p.fillStyle = '#a84524';
    p.fillRect(W / 2 - key / 2, 0.7, key, keyD);
    line(p);
    p.strokeRect(0.7, 0.7, W - 1.4, D - 1.4);
    p.strokeRect(W / 2 - key / 2, 0.7, key, keyD);
    p.beginPath();
    p.arc(W / 2, 0.7 + keyD, key / 2, 0, Math.PI);
    p.stroke();
    p.fillStyle = LINE;
    const y0 = 0.7 + keyD + key / 2 + 0.35;
    const lh = (D - 0.7 - y0 - 1.5) / words.length;
    words.forEach((t, i) => fillText(p, t.toUpperCase(), 1.3, y0 + lh * i + 0.18, W - 2.6, lh - 0.36));
    const r = dice(91);
    p.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 2600; i++) {
      p.globalAlpha = 0.15 + r() * 0.5;
      const s = 0.008 + r() ** 9 * 0.09;
      p.beginPath();
      p.ellipse(r() * W, r() * D, s * (1 + r()), s, r() * 3, 0, 7);
      p.fill();
    }
    contact(c, R.w / 2, oy + D / 2, W, D, 0.25, 0.5);
    c.drawImage(coat, ox, oy, W, D);
    grain(c, R.w, R.d, 6, 'concrete', 'overlay', 0.75);
    wear(c, R.w, R.d, 7);
    contact(c, R.w / 2, 0, R.w, 0.4, 1, 0.7);
    for (const x of [0, R.w]) contact(c, x, R.d / 2, 0.4, R.d, 1, 0.7);
  });
  const base = roof(R.w, R.d, deck, 0.9, 0.35);
  base.position.z = -zoff;
  group.add(base);

  const hoop = new Vector3(0, 3.7, -D / 2 + 1.9);
  const b = basket(hoop.y, -1.95);
  b.group.position.set(0, 0, hoop.z);
  group.add(b.group);

  const fz = -D / 2 - 0.35;
  const back = fence(W + 1.4, 4.2);
  back.position.set(0, 0, fz);
  group.add(back);
  for (const s of [-1, 1]) {
    const len = D * 0.62;
    const f = fence(len, 4.2);
    f.rotation.y = Math.PI / 2;
    f.position.set(s * (W / 2 + 0.7), 0, fz + len / 2);
    group.add(f);
  }
  group.add(mast(lights, -W / 2 - 0.1, fz + 0.35, 6.6, 0.55), mast(lights, W / 2 + 0.1, fz + 0.35, 6.6, -0.55));
  const kit = new Group();
  plant(kit, R.w, R.d, 5);
  kit.position.z = -zoff;
  group.add(kit);
  // A bench by the line, with a towel on it.
  if (!tall) {
    const bench = new Group();
    const wood = mat('#8a6a4c', 0.65, 0, { map: scan('walnut', 1, 0.2), normalMap: scan('walnut-n', 1, 0.2) });
    for (const i of [-1, 0, 1]) bench.add(box(0.16, 0.06, 3, wood, i * 0.2, 0.5, 0));
    for (const i of [-1, 1]) bench.add(box(0.5, 0.48, 0.08, paintedSteel(), 0, 0.24, i * 1.15));
    bench.position.set(W / 2 + 2, 0, 1.6);
    group.add(bench);
  }

  const ball = basketball(0.42);
  group.add(ball);
  return { group, lights, hoop, net: b.net, ball, rest: new Vector3(0, 0.42, D / 2 - 1.3), deck: { w: R.w, d: R.d, z: -zoff }, fence: fz };
}

/** WaiKru: a Muay Thai ring, and a heavy bag that takes the kick. */
export function ring(): Venue {
  const group = new Group();
  const lights = new Circuit();
  const R = ROOFS.ring;
  const S = 10.5;
  const up = 1.15;
  const deck = paint(R.w, R.d, 60, (c) => {
    pavers(c, R.w, R.d, 8, '#7d7b77');
    grain(c, R.w, R.d, 6, 'concrete', 'overlay', 0.8);
    wear(c, R.w, R.d, 6, 31);
    contact(c, R.w / 2, R.d / 2, S, S, 1.6, 0.95);
  });
  group.add(roof(R.w, R.d, deck));
  const stage = new Group();
  stage.position.y = up;
  group.add(stage);

  const cloth = paint(S, S, 128, (c) => {
    c.fillStyle = '#7e1a1d';
    c.fillRect(0, 0, S, S);
    c.fillStyle = '#96201f';
    c.fillRect(0.75, 0.75, S - 1.5, S - 1.5);
    // The canvas is laced from strips.
    c.fillStyle = 'rgba(0,0,0,.16)';
    for (const x of [S / 3, (S * 2) / 3]) c.fillRect(x, 0, 0.02, S);
    line(c, 0.06, 'rgba(226,220,206,.85)');
    c.strokeRect(0.75, 0.75, S - 1.5, S - 1.5);
    c.beginPath();
    c.arc(S / 2, S / 2, 2.3, 0, 7);
    c.stroke();
    grain(c, S, S, 5, 'concrete', 'soft-light', 0.55);
    wear(c, S, S, 9, 44);
  });
  const mat1 = new Mesh(new PlaneGeometry(S, S), mat('#fff', 0.88, 0, { map: cloth, normalMap: bumps('weave', 14, 14), normalScale: new Vector2(0.25, 0.25) }));
  mat1.rotation.x = -Math.PI / 2;
  mat1.receiveShadow = true;
  stage.add(mat1);

  const skirt = paint(S, up, 110, (c) => {
    c.fillStyle = '#121314';
    c.fillRect(0, 0, S, up);
    for (let x = 0; x < S; x += 0.21) {
      const g = c.createLinearGradient(x, 0, x + 0.21, 0);
      g.addColorStop(0, 'rgba(255,255,255,.05)');
      g.addColorStop(0.6, 'rgba(0,0,0,.25)');
      g.addColorStop(1, 'rgba(255,255,255,.02)');
      c.fillStyle = g;
      c.fillRect(x, 0, 0.21, up);
    }
    c.fillStyle = 'rgba(222,216,204,.92)';
    fillText(c, 'WAIKRU', S / 2 - 1.9, 0.38, 3.8, 0.44);
    const g = c.createLinearGradient(0, 0, 0, up);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,.65)');
    c.fillStyle = g;
    c.fillRect(0, 0, S, up);
  });
  const dark = mat('#121314', 0.85);
  const front = mat('#fff', 0.85, 0, { map: skirt });
  stage.add(box(S - 0.06, up - 0.02, S - 0.06, [dark, dark, dark, dark, front, dark], 0, -up / 2 - 0.01, 0));
  for (const s of [-1, 1]) {
    const m = mat('#6d1719', 0.6, 0, { normalMap: bumps('leather', 20, 1) });
    const a = soft(S + 0.16, 0.2, 0.2, 0.09, m, 0, -0.07, (s * S) / 2);
    const b = soft(S + 0.16, 0.2, 0.2, 0.09, m, (s * S) / 2, -0.07, 0);
    b.rotation.y = Math.PI / 2;
    stage.add(a, b);
  }

  const e = S / 2 - 0.7;
  const post = steel();
  const pads = { red: '#8c1b1c', blue: '#1d3157', white: '#c9c5bb' };
  for (const [x, z, c] of [[-e, -e, pads.red], [e, -e, pads.white], [e, e, pads.blue], [-e, e, pads.white]] as const) {
    stage.add(rod(0.1, 1.9, post, x * 1.05, 0.95, z * 1.05), rod(0.12, 0.05, post, x * 1.05, 1.92, z * 1.05));
    const pad = soft(0.34, 1.45, 0.22, 0.12, mat(c, 0.5, 0, { normalMap: bumps('leather', 2, 6), normalScale: new Vector2(0.4, 0.4) }), x * 0.985, 1.05, z * 0.985);
    pad.rotation.y = Math.atan2(-x, -z);
    stage.add(pad);
  }
  [pads.red, pads.white, pads.red, pads.white].forEach((c, i) => {
    const y = 0.45 + i * 0.4;
    const m = mat(c, 0.55, 0, { normalMap: bumps('leather', 40, 1), normalScale: new Vector2(0.3, 0.3) });
    for (const s of [-1, 1]) {
      // Ropes hang a little: nothing under its own weight is straight.
      const sag = (a: Vector3, b: Vector3) => {
        const mid = a.clone().lerp(b, 0.5);
        mid.y -= 0.05;
        const t = new Mesh(new TubeGeometry(new CatmullRomCurve3([a, mid, b]), 24, 0.038, 10), m);
        t.castShadow = true;
        return t;
      };
      stage.add(sag(new Vector3(-e, y, s * e), new Vector3(e, y, s * e)), sag(new Vector3(s * e, y, -e), new Vector3(s * e, y, e)));
    }
  });
  // Steps, stool and bucket.
  const step = paintedSteel('#2b2f32');
  for (let i = 0; i < 3; i++) group.add(box(1.5, 0.06, 0.34, step, -2.9, 0.34 + i * 0.34, S / 2 + 1.15 - i * 0.36));
  for (const s of [-1, 1]) group.add(tube(new Vector3(-2.9 + s * 0.72, 0, S / 2 + 1.35), new Vector3(-2.9 + s * 0.72, up, S / 2 + 0.15), 0.04, step));
  stage.add(rod(0.26, 0.07, mat('#20262a', 0.5), -e + 1.05, 0.55, -e + 1), rod(0.04, 0.5, post, -e + 1.05, 0.27, -e + 1), rod(0.24, 0.03, post, -e + 1.05, 0.02, -e + 1));

  // Lighting truss over the ring.
  const alu = mat('#a9adb0', 0.35, 0.9);
  const T = S / 2 + 0.75;
  const high = 9.9;
  const pairs: [Vector3, Vector3][] = [];
  const truss = (a: Vector3, b: Vector3) => {
    const n = Math.round(a.distanceTo(b) / 0.5);
    const dir = b.clone().sub(a).normalize();
    const u = Math.abs(dir.y) > 0.9 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0);
    const w = dir.clone().cross(u).normalize();
    const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => u.clone().multiplyScalar(i! * 0.15).addScaledVector(w, j! * 0.15));
    c.forEach((o) => group.add(tube(a.clone().add(o), b.clone().add(o), 0.028, alu)));
    for (let i = 0; i < n; i++) c.forEach((o, k) => pairs.push([a.clone().lerp(b, i / n).add(o), a.clone().lerp(b, (i + 1) / n).add(c[(k + 1) % 4]!)]));
  };
  for (const x of [-T, T]) truss(new Vector3(x, 0, -T), new Vector3(x, high, -T));
  truss(new Vector3(-T, high, -T), new Vector3(T, high, -T));
  group.add(strands(pairs, 0.014, alu));
  const beam = lights.bulb('#ffe4c4', 8);
  for (const x of [-3.9, -1.3, 1.3, 3.9]) {
    const can = new Group();
    can.position.set(x, high - 0.42, -T + 0.1);
    can.rotation.x = -0.75;
    can.add(rod(0.2, 0.5, paintedSteel('#141618'), 0, 0, 0, 0.17));
    const lens1 = new Mesh(new CircleGeometry(0.16, 24), beam);
    lens1.rotation.x = Math.PI / 2;
    lens1.position.y = -0.255;
    can.add(lens1);
    const h = lights.halo(2.6);
    h.position.y = -0.3;
    can.add(h);
    group.add(can);
  }

  // The bag hangs from a steel arm, clear of the phone.
  const bx = 3.55;
  const bz = 1.5;
  const frame = paintedSteel('#1c2023');
  const foot = new Vector3(bx + 1.05, 0, bz - 2.3);
  stage.add(box(0.2, 7.7, 0.2, frame, foot.x, 3.85, foot.z), box(0.6, 0.05, 0.6, frame, foot.x, 0.03, foot.z));
  stage.add(tube(new Vector3(foot.x, 7.6, foot.z), new Vector3(bx, 7.6, bz), 0.085, frame), tube(new Vector3(foot.x, 6.5, foot.z), new Vector3(bx + 0.45, 7.55, bz - 1), 0.05, frame));
  const bag = new Group();
  bag.position.set(bx, 7.5, bz);
  const chain: [Vector3, Vector3][] = [];
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2 + 0.6;
    chain.push([new Vector3(0, -0.75, 0), new Vector3(Math.cos(a) * 0.46, -1.65, Math.sin(a) * 0.46)]);
  }
  for (let k = 0; k < 9; k++) chain.push([new Vector3(k % 2 ? 0.025 : -0.025, -k * 0.083, k % 2 ? -0.02 : 0.02), new Vector3(k % 2 ? -0.025 : 0.025, -(k + 1) * 0.083, k % 2 ? 0.02 : -0.02)]);
  bag.add(strands(chain, 0.022, post), rod(0.07, 0.12, post, 0, -0.78, 0));
  const hide = paint(4, 4, 128, (c) => {
    c.fillStyle = '#1a1b1d';
    c.fillRect(0, 0, 4, 4);
    c.fillStyle = '#7a191b';
    c.fillRect(0, 0.35, 4, 0.34);
    c.fillStyle = 'rgba(222,216,204,.9)';
    for (const x of [0.6, 2.6]) fillText(c, 'WAIKRU', x, 0.44, 0.75, 0.15);
    c.strokeStyle = 'rgba(200,190,175,.35)';
    c.lineWidth = 0.012;
    c.setLineDash([0.035, 0.025]);
    for (const y of [0.3, 0.74, 1.95, 3.6]) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(4, y);
      c.stroke();
    }
    c.setLineDash([]);
    wear(c, 4, 4, 5, 63);
  });
  const leather = mat('#fff', 0.42, 0, { map: hide, normalMap: bumps('leather', 7, 7), normalScale: new Vector2(0.45, 0.45) });
  // Filling settles: the bag is a little fuller at the bottom.
  const outline = [[0.02, 1.95], [0.42, 1.93], [0.53, 1.86], [0.56, 1.7], [0.56, 0.6], [0.58, -0.4], [0.61, -1.3], [0.6, -1.72], [0.5, -1.9], [0.02, -1.96]].map(([x, y]) => new Vector2(x, y)).reverse();
  const body = new Mesh(new LatheGeometry(outline, 48), leather);
  body.position.y = -3.5;
  body.castShadow = body.receiveShadow = true;
  bag.add(body);
  stage.add(bag);
  plant(group, R.w, R.d, 9);

  const a = { x: 0, z: 0, vx: 0, vz: 0 };
  return {
    group,
    lights,
    targets: [bag],
    play() {
      a.vz += 2.3;
      a.vx -= 0.9;
    },
    tick(dt, _t, night) {
      lights.set(night);
      a.vx += (-7 * a.x - 0.8 * a.vx) * dt;
      a.vz += (-7 * a.z - 0.8 * a.vz) * dt;
      a.x += a.vx * dt;
      a.z += a.vz * dt;
      bag.rotation.set(a.x, 0, a.z);
    },
  };
}

type Sport = 'basket' | 'volley' | 'tennis' | 'soccer';
function courtArt(kind: Sport, W: number, D: number, unit: number, over?: (c: C2D) => void) {
  const [edge, inner] = { basket: ['#1f2b36', '#8f3a22'], volley: ['#1f4263', '#b98435'], tennis: ['#28493c', '#2c5a86'], soccer: ['#1d3a26', '#35653c'] }[kind] as [string, string];
  return paint(W, D, unit, (c) => {
    c.fillStyle = edge;
    c.fillRect(0, 0, W, D);
    const m = W * 0.07;
    c.fillStyle = inner;
    c.fillRect(m, m, W - 2 * m, D - 2 * m);
    if (kind === 'soccer') for (let i = 0; i < 10; i += 2) {
      c.fillStyle = 'rgba(255,255,255,.05)';
      c.fillRect(m + (i * (W - 2 * m)) / 10, m, (W - 2 * m) / 10, D - 2 * m);
    }
    line(c, Math.max(0.06, W * 0.005));
    c.strokeRect(m, m, W - 2 * m, D - 2 * m);
    const seg = (...p: number[]) => {
      c.beginPath();
      c.moveTo(p[0]!, p[1]!);
      c.lineTo(p[2]!, p[3]!);
      c.stroke();
    };
    const circle = (x: number, r: number, a = 0, b = 7) => {
      c.beginPath();
      c.arc(x, D / 2, r, a, b);
      c.stroke();
    };
    seg(W / 2, m, W / 2, D - m);
    if (kind === 'basket') {
      circle(W / 2, D * 0.12);
      for (const s of [0, 1]) {
        const x = s ? W - m - W * 0.19 : m;
        c.fillStyle = edge;
        c.fillRect(x, D * 0.35, W * 0.19, D * 0.3);
        c.strokeRect(x, D * 0.35, W * 0.19, D * 0.3);
        circle(s ? W - m - W * 0.19 : m + W * 0.19, D * 0.15, s ? Math.PI / 2 : -Math.PI / 2, s ? Math.PI * 1.5 : Math.PI / 2);
        circle(s ? W - m : m, D * 0.4, s ? Math.PI / 2 : -Math.PI / 2, s ? Math.PI * 1.5 : Math.PI / 2);
      }
    } else if (kind === 'soccer') {
      circle(W / 2, D * 0.15);
      for (const x of [m, W - m - W * 0.14]) c.strokeRect(x, D * 0.27, W * 0.14, D * 0.46);
    } else if (kind === 'volley') {
      for (const x of [0.36, 0.64]) seg(W * x, m, W * x, D - m);
    } else {
      for (const y of [0.24, 0.76]) seg(m, D * y, W - m, D * y);
      for (const x of [0.28, 0.72]) seg(W * x, D * 0.24, W * x, D * 0.76);
      seg(W * 0.28, D / 2, W * 0.72, D / 2);
    }
    grain(c, W, D, 6, 'concrete', 'overlay', 0.6);
    wear(c, W, D, W * D * 0.02, 17);
    over?.(c);
  });
}

/** The courts on the roofs around SportHub's: where each one stands, from its centre. */
export const NEIGHBOURS: { kind: Sport; x: number; y: number; z: number; w: number; d: number }[] = [
  { kind: 'volley', x: -17, y: -13, z: -46, w: 22, d: 14 },
  { kind: 'soccer', x: 27, y: -8, z: -52, w: 30, d: 18 },
  { kind: 'tennis', x: 8, y: -1, z: -98, w: 27, d: 16 },
  { kind: 'basket', x: 51, y: 2, z: -108, w: 24, d: 15 },
  { kind: 'tennis', x: -39, y: 5, z: -112, w: 26, d: 16 },
];
export const neighbourTowers = (at: Vector3): Tower[] =>
  NEIGHBOURS.map((n, i) => ({ x: at.x + n.x, z: at.z + n.z, w: n.w + 3, d: n.d + 3, h: at.y + n.y + 64 - 0.05, kind: i % 4, seed: 0.13 + i * 0.17 }));

/** SportHub: a street court on a roof, and the other courts of the city lit up behind it. */
export function courts(): Venue {
  const group = new Group();
  const lights = new Circuit();
  const R = ROOFS.courts;
  const W = 20;
  const D = 12.5;
  const deck = paint(R.w, R.d, 66, (c) => {
    pavers(c, R.w, R.d, 12, '#86847f');
    c.drawImage(courtArt('basket', W, D, 66).image as CanvasImageSource, (R.w - W) / 2, (R.d - D) / 2 + 1.4, W, D);
    grain(c, R.w, R.d, 6, 'concrete', 'overlay', 0.3);
    contact(c, R.w / 2, 0, R.w, 0.4, 1, 0.7);
  });
  group.add(roof(R.w, R.d, deck));
  for (const s of [-1, 1]) {
    const b = basket(3.05, -1.5);
    b.group.rotation.y = -s * (Math.PI / 2);
    b.group.position.set(s * (W / 2 - 2.2), 0, 1.4);
    group.add(b.group);
  }
  const back = fence(W + 2, 3.6);
  back.position.set(0, 0, -D / 2 + 0.9);
  group.add(back);
  group.add(mast(lights, -7.2, -D / 2 + 0.6, 7.2, 0.35), mast(lights, 7.6, -D / 2 + 0.6, 7.2, -0.35));
  plant(group, R.w, R.d, 14);

  const small = NEIGHBOURS.map((n) => {
    const g = new Group();
    const on = new Circuit();
    // Light pools under each mast: these roofs are too far for the real lamps.
    const pools = (c: C2D) => {
      c.save();
      c.globalCompositeOperation = 'multiply';
      const r = c.createRadialGradient(n.w / 2, n.d / 2, n.d * 0.15, n.w / 2, n.d / 2, n.w * 0.62);
      r.addColorStop(0, '#fff');
      r.addColorStop(1, '#5a544c');
      c.fillStyle = r;
      c.fillRect(0, 0, n.w, n.d);
      c.restore();
    };
    const map: Texture = courtArt(n.kind, n.w, n.d, 26, pools);
    const f = floor(n.w, n.d, map);
    const m = f.material as MeshStandardMaterial;
    m.emissive.set('#ffe9cf');
    m.emissiveMap = map;
    f.position.y = 0.06;
    g.add(f);
    const frame = paintedSteel('#3a3f42');
    if (n.kind !== 'soccer') {
      const net = fence(n.d * 0.8, n.kind === 'volley' ? 2.2 : 1);
      net.rotation.y = Math.PI / 2;
      g.add(net);
    }
    for (const s of [-1, 1]) {
      const wall = fence(n.w, 3);
      wall.position.z = (s * n.d) / 2;
      g.add(wall);
      const head = on.bulb('#fff0dc', 16);
      for (const k of [-1, 1]) {
        g.add(rod(0.09, 7, frame, k * n.w * 0.32, 3.5, (s * n.d) / 2), box(1.7, 0.4, 0.2, head, k * n.w * 0.32, 7, (s * n.d) / 2));
        const h = on.halo(9);
        h.position.set(k * n.w * 0.32, 7, (s * n.d) / 2);
        g.add(h);
      }
    }
    g.position.set(n.x, n.y, n.z);
    group.add(g);
    return { on, m };
  });

  let since = 9;
  return {
    group,
    lights,
    targets: [group],
    play() {
      since = 0;
    },
    tick(dt, _t, night) {
      since += dt;
      // Everything goes dark, then each court comes back with the flicker of a real lamp striking.
      const strike = (at: number) => {
        const s = since - at;
        if (since < 0.12) return 1 - since / 0.12;
        return s < 0 ? 0 : s < 0.1 ? 0.5 : s < 0.2 ? 0.08 : Math.min(1, 0.35 + s * 1.1);
      };
      lights.level = strike(0.55);
      // By day the lamps are off, so pressing turns them on for a while.
      const shown = Math.max(night, Math.min(1, Math.max(0, 7 - since)) * 0.7);
      lights.set(shown);
      small.forEach(({ on, m }, i) => {
        on.level = strike(1 + i * 0.32);
        on.set(shown);
        m.emissiveIntensity = shown * on.level * 1.5;
      });
    },
  };
}

/** Record sleeves, printed: quiet type and one idea each. */
function sleeve(i: number) {
  const r = dice(100 + i * 37);
  const looks = [['#d8cfbf', '#8c3a22'], ['#1d2a33', '#c58b4a'], ['#b7472a', '#efe4d0'], ['#e4dccb', '#22302c'], ['#27231f', '#a9b4b0'], ['#6f7f78', '#e9dfcb'], ['#c79a4b', '#2a201a']];
  const [bg, ink] = looks[i % looks.length] as [string, string];
  return paint(1, 1, 512, (c) => {
    c.fillStyle = bg;
    c.fillRect(0, 0, 1, 1);
    c.fillStyle = c.strokeStyle = ink;
    const k = i % 4;
    if (k === 0) for (let n = 0; n < 26; n++) {
      c.lineWidth = 0.006;
      c.beginPath();
      for (let x = 0; x <= 1; x += 0.02) c.lineTo(x, 0.42 + n * 0.018 - Math.exp(-(((x - 0.5) / 0.17) ** 2)) * (0.05 + 0.13 * r()));
      c.stroke();
    } else if (k === 1) {
      const g = c.createLinearGradient(0, 0.2, 0, 1);
      g.addColorStop(0, bg);
      g.addColorStop(1, ink);
      c.fillStyle = g;
      c.fillRect(0, 0.2, 1, 0.8);
    } else if (k === 2) {
      for (let n = 0; n < 9; n++) c.fillRect(0.1 + n * 0.09, 0.9 - 0.12 - r() * 0.5, 0.055, 0.12 + r() * 0.1);
    } else c.fillRect(0.08, 0.34, 0.84, 0.36);
    c.fillStyle = k === 1 ? '#efe4d0' : ink;
    c.font = '650 .062px "Archivo Variable", sans-serif';
    c.fillText(['Side A', 'Night bus', 'Campinas', 'Slow hands'][k]!, 0.08, 0.13);
    // Ring wear from the record inside.
    c.strokeStyle = 'rgba(255,255,255,.13)';
    c.lineWidth = 0.012;
    c.beginPath();
    c.arc(0.5, 0.5, 0.44, 0, 7);
    c.stroke();
    wear(c, 1, 1, 0.5, 9 + i);
  });
}

/** MyCollections: records, books and a turntable, on a terrace. */
export function shelf(): Venue {
  const group = new Group();
  const lights = new Circuit();
  const R = ROOFS.shelf;
  const boards = paint(R.w, R.d, 60, (c) => {
    grain(c, R.w, R.d, 5, 'planks', 'source-over');
    c.fillStyle = 'rgba(120,84,52,.35)';
    c.fillRect(0, 0, R.w, R.d);
    contact(c, R.w / 2 + 0.6, R.d / 2 + 0.4, 15.4, 9.4, 1.5, 0.9);
    contact(c, R.w / 2, 0, R.w, 0.4, 1, 0.7);
  });
  const terrace = roof(R.w, R.d, boards);
  const deckMat = (terrace.children[0] as Mesh).material as MeshStandardMaterial;
  deckMat.normalMap = scan('planks-n', R.w / 5, R.d / 5);
  deckMat.roughnessMap = scan('planks-r', R.w / 5, R.d / 5);
  group.add(terrace);

  // One long walnut table.
  const T = 0.9;
  const top = mat('#7a5a44', 0.42, 0, { map: scan('walnut', 2.4, 1.5), normalMap: scan('walnut-n', 2.4, 1.5) });
  const edge = mat('#6b4d39', 0.5, 0, { map: scan('walnut', 2.4, 0.1) });
  const table = new Group();
  table.position.y = T;
  group.add(table);
  table.add(box(15, 0.34, 9, [edge, edge, top, edge, edge, edge], 0.6, -0.17, 0.4));
  table.add(box(14.2, 0.56, 8.2, mat('#141210', 0.8), 0.6, -0.6, 0.4));

  // Books, with page blocks and cloth covers.
  const cloth = ['#7c2f22', '#d3cab8', '#24332f', '#b98a3f', '#2a3440', '#8b8375', '#5a2323', '#ccbfa6'];
  let x = -6.2;
  const names = ['ATLAS', 'FILMES', 'RUAS', 'CINEMA', 'NOITE', 'JOGO', 'MAPAS', 'DISCOS'];
  cloth.forEach((color, i) => {
    const w = 0.42 + ((i * 7) % 4) * 0.1;
    const h = 3.3 + ((i * 5) % 4) * 0.3;
    const d = 2.35;
    const b = new Group();
    const cover = mat(color, 0.82, 0, { normalMap: bumps('weave', 3, 8), normalScale: new Vector2(0.35, 0.35) });
    const light = i % 2 === 1 && i !== 3;
    const spine = mat('#fff', 0.8, 0, {
      map: paint(w, h, 128, (c) => {
        c.fillStyle = color;
        c.fillRect(0, 0, w, h);
        c.fillStyle = light ? '#2a2420' : '#d9c79c';
        c.fillRect(0, 0.28, w, 0.018);
        c.fillRect(0, h - 0.3, w, 0.018);
        c.translate(w / 2, h * 0.42);
        c.rotate(Math.PI / 2);
        c.font = `650 ${w * 0.42}px "Archivo Variable", sans-serif`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(names[i]!, 0, 0);
      }),
    });
    b.add(box(w, h, 0.05, [cover, cover, cover, cover, spine, cover], 0, h / 2, d / 2), box(0.045, h, d, cover, -w / 2 + 0.022, h / 2, 0), box(0.045, h, d, cover, w / 2 - 0.022, h / 2, 0));
    b.add(box(w - 0.09, h - 0.12, d - 0.1, mat('#cfc4ac', 0.95), 0, h / 2, -0.03));
    b.position.set(x + w / 2, 0, -2.1);
    if (i === cloth.length - 1) {
      b.rotation.z = 0.13;
      b.position.x += 0.42;
    }
    table.add(b);
    x += w + 0.015;
  });

  // Sleeves leaning in a crate.
  const crate = new Group();
  const pine = mat('#8c6a4a', 0.75, 0, { map: scan('planks', 0.6, 0.18), normalMap: scan('planks-n', 0.6, 0.18) });
  const cw = 3.5;
  for (const y of [0.35, 0.95]) crate.add(box(cw, 0.46, 0.09, pine, 0, y, 1), box(cw, 0.46, 0.09, pine, 0, y, -1), box(0.09, 0.46, 2, pine, -cw / 2, y, 0), box(0.09, 0.46, 2, pine, cw / 2, y, 0));
  crate.add(box(cw, 0.08, 2, pine, 0, 0.08, 0));
  for (let i = 0; i < 7; i++) {
    const art = mat('#fff', 0.45, 0, { map: sleeve(i) });
    const paper = mat('#c9c0ae', 0.9);
    const s = box(3.15, 3.15, 0.05, [paper, paper, paper, paper, art, art], (i % 3) * 0.05 - 0.05, 1.68, 0.78 - i * 0.2);
    s.rotation.x = -0.14 - i * 0.012;
    crate.add(s);
  }
  crate.position.set(-4.05, 0, 2.3);
  crate.rotation.y = 0.22;
  table.add(crate);

  // The turntable.
  const deck = new Group();
  deck.position.set(4.3, 0, 1.7);
  deck.rotation.y = -0.1;
  table.add(deck);
  const plinth = mat('#4a3426', 0.38, 0, { map: scan('walnut', 1, 0.12) });
  const slate = mat('#1a1b1d', 0.34, 0.1);
  deck.add(soft(5.4, 0.5, 4.3, 0.1, plinth, 0, 0.42, 0), box(5.2, 0.04, 4.1, slate, 0, 0.69, 0));
  for (const i of [-1, 1]) for (const k of [-1, 1]) deck.add(rod(0.24, 0.17, mat('#111', 0.7), i * 2.2, 0.085, k * 1.7));
  const disc = new Group();
  disc.position.set(-0.6, 0.74, 0);
  const alu = mat('#c4c7c9', 0.24, 1);
  deck.add(rod(1.86, 0.12, alu, -0.6, 0.77, 0));
  const vinyl = paint(3.6, 3.6, 284, (c) => {
    c.fillStyle = '#0b0b0c';
    c.fillRect(0, 0, 3.6, 3.6);
    const r = dice(8);
    for (let q = 0.66; q < 1.75; q += 0.009) {
      line(c, 0.005, `rgba(255,255,255,${0.02 + r() * 0.06})`);
      c.beginPath();
      c.arc(1.8, 1.8, q, 0, 7);
      c.stroke();
    }
    for (const q of [0.95, 1.2, 1.5]) {
      line(c, 0.022, '#050505');
      c.beginPath();
      c.arc(1.8, 1.8, q, 0, 7);
      c.stroke();
    }
    // Light catches the grooves in two wedges, and the wedges stay put on a real record;
    // a faint one turns, so the spin shows.
    c.fillStyle = 'rgba(255,255,255,.05)';
    c.beginPath();
    c.moveTo(1.8, 1.8);
    c.arc(1.8, 1.8, 1.76, 0.2, 0.42);
    c.fill();
  });
  const face = mat('#fff', 0.26, 0, { map: vinyl });
  const rec = new Mesh(new CylinderGeometry(1.78, 1.78, 0.03, 96), [mat('#0b0b0c', 0.4), face, face]);
  rec.position.y = 0.115;
  rec.castShadow = rec.receiveShadow = true;
  const inks = ['#a4401f', '#c0913f', '#2f5a52', '#7d2226', '#38597c'];
  const labels = inks.map((ink) =>
    paint(1.2, 1.2, 256, (c) => {
      c.fillStyle = ink;
      c.fillRect(0, 0, 1.2, 1.2);
      c.fillStyle = '#e8dfcc';
      c.textAlign = 'center';
      c.font = '700 .13px "Archivo Variable", sans-serif';
      c.fillText('MyCollections', 0.6, 0.36);
      c.font = '500 .07px "Archivo Variable", sans-serif';
      c.fillText('Side A   33 rpm', 0.6, 0.92);
    }),
  );
  const label = mat('#fff', 0.7, 0, { map: labels[0]! });
  const sticker = new Mesh(new CircleGeometry(0.58, 48), label);
  sticker.rotation.x = -Math.PI / 2;
  sticker.position.y = 0.132;
  disc.add(rec, sticker);
  deck.add(disc, rod(0.035, 0.3, alu, -0.6, 0.98, 0));
  const arm = new Group();
  arm.position.set(1.95, 0.95, -1.25);
  arm.add(rod(0.33, 0.12, slate, 0, -0.2, 0), rod(0.17, 0.42, alu, 0, -0.04, 0));
  const bend = new CatmullRomCurve3([new Vector3(0, 0.12, -0.62), new Vector3(0, 0.12, 0.2), new Vector3(0.05, 0.12, 1.3), new Vector3(0.16, 0.1, 1.95), new Vector3(0.04, 0.06, 2.6)]);
  const wand = new Mesh(new TubeGeometry(bend, 40, 0.042, 12), alu);
  wand.castShadow = true;
  const weight = rod(0.16, 0.34, alu, 0, 0.12, -0.66);
  weight.rotation.x = Math.PI / 2;
  const shell = box(0.2, 0.08, 0.42, slate, 0.01, 0.03, 2.72);
  shell.rotation.y = -0.3;
  arm.add(wand, weight, shell);
  arm.rotation.y = -0.42;
  deck.add(arm);
  deck.add(rod(0.2, 0.09, alu, 2.2, 0.74, 1.6), box(0.12, 0.02, 1, mat('#0c0c0d', 0.6), 2.2, 0.715, 0.75), box(0.24, 0.07, 0.1, alu, 2.2, 0.75, 0.6));

  // Festoon lights along the back of the terrace.
  const pole = paintedSteel('#1d2022');
  const wire: [Vector3, Vector3][] = [];
  const bulb = lights.bulb('#ffb469', 7);
  const back = -R.d / 2 + 0.7;
  const xs = [-11.4, -3.8, 3.8, 11.4];
  xs.forEach((px) => group.add(rod(0.06, 5.6, pole, px, 2.8, back)));
  for (let s = 0; s < 3; s++) {
    let was: Vector3 | null = null;
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      const p = new Vector3(xs[s]! + (xs[s + 1]! - xs[s]!) * t, 5.5 - Math.sin(t * Math.PI) * 0.9, back);
      if (was) wire.push([was, p]);
      if (i % 2 === 1) {
        const b = new Mesh(new SphereGeometry(0.1, 12, 10), bulb);
        b.position.copy(p).add(new Vector3(0, -0.19, 0));
        group.add(b, rod(0.045, 0.1, pole, p.x, p.y - 0.07, p.z));
        const h = lights.halo(1.5);
        h.position.copy(b.position);
        group.add(h);
      }
      was = p;
    }
  }
  group.add(strands(wire, 0.015, pole));

  let speed = 3.4;
  let n = 0;
  let lift = 0;
  let swapped = true;
  return {
    group,
    lights,
    targets: [deck],
    play() {
      if (lift > 0) return;
      lift = 1;
      swapped = false;
    },
    tick(dt, _t, night) {
      lights.set(night);
      lift = Math.max(0, lift - dt * 0.55);
      const up = Math.sin(lift * Math.PI);
      // The arm goes back, the record lifts, the label changes at the top.
      if (!swapped && lift < 0.5) {
        swapped = true;
        label.map = labels[++n % labels.length]!;
      }
      speed += ((lift > 0 ? 0.4 : 3.4) - speed) * Math.min(1, dt * 3);
      disc.rotation.y -= speed * dt;
      disc.position.y = 0.74 + Math.max(0, up - 0.25) * 1.3;
      disc.rotation.z = Math.max(0, up - 0.25) * 0.35;
      arm.rotation.y = -0.42 + Math.min(1, up * 2) * 0.42;
    },
  };
}
