// The four places the camera visits. Each returns its group and a `play` that sets its toy off.
import {
  AdditiveBlending, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, SphereGeometry, TorusGeometry, Vector3, LineSegments, LineBasicMaterial, BufferGeometry, Float32BufferAttribute, type Object3D,
} from 'three';
import { box, fillText, lamp, mat, paint, rod, slab } from './kit';
import { GROUND } from './city';

const CREAM = '#fbf1dc';
type C2D = CanvasRenderingContext2D;

export interface Venue {
  group: Group;
  play(): void;
  tick(dt: number, t: number): void;
  /** What the visitor can press. */
  targets: Object3D[];
}

const line = (c: C2D, w = 0.09, color = CREAM) => {
  c.strokeStyle = color;
  c.lineWidth = w;
  c.lineJoin = 'round';
};

/** Half court with his name on the floor, and a ball to throw. */
export function nameCourt(W: number, D: number, words: string[]) {
  const group = new Group();
  const top = paint(W, D, 90, (c) => {
    c.fillStyle = '#0d5a56';
    c.fillRect(0, 0, W, D);
    c.fillStyle = '#17897c';
    c.fillRect(0.45, 0.45, W - 0.9, D - 0.9);
    // Worn paint: soft streaks, so the floor is not a flat colour.
    for (let i = 0; i < 70; i++) {
      c.fillStyle = `rgba(255,255,255,${0.012 + (i % 5) * 0.004})`;
      c.fillRect((i * 1.713) % W, (i * 2.391) % D, 1.500 + (i % 4), 0.05 + (i % 3) * 0.05);
    }
    line(c);
    c.strokeRect(0.45, 0.45, W - 0.9, D - 0.9);
    const key = W * 0.27;
    const keyD = D * 0.29;
    c.fillStyle = '#ff5a2b';
    c.fillRect(W / 2 - key / 2, 0.45, key, keyD);
    c.strokeRect(W / 2 - key / 2, 0.45, key, keyD);
    c.beginPath();
    c.arc(W / 2, 0.45 + keyD, key / 2, 0, Math.PI);
    c.stroke();
    c.fillStyle = CREAM;
    const y0 = 0.45 + keyD + key / 2 + 0.25;
    const lh = (D - 0.45 - y0 - 1.35) / words.length;
    words.forEach((t, i) => fillText(c, t.toUpperCase(), 0.95, y0 + lh * i + 0.16, W - 1.900, lh - 0.32));
  });
  group.add(slab(W, D, top));

  const hoop = new Vector3(0, 3.700, -D / 2 + 1.500);
  const steel = mat('#1b2036', 0.4, 0.5);
  group.add(rod(0.13, 4.6, steel, 0, 2.300, -D / 2 + 0.25));
  group.add(box(0.16, 0.16, 0.8, steel, 0, 4.300, -D / 2 + 0.55));
  const boardTex = paint(2.8, 1.800, 128, (c) => {
    c.fillStyle = '#fdf8ee';
    c.fillRect(0, 0, 2.8, 1.800);
    line(c, 0.1, '#ff5a2b');
    c.strokeRect(0.05, 0.05, 2.700, 1.700);
    c.strokeRect(0.95, 0.75, 0.9, 0.7);
  });
  const boardFace = mat('#fff', 0.5);
  boardFace.map = boardTex;
  group.add(box(2.8, 1.800, 0.1, boardFace, 0, 4.450, hoop.z - 0.78));
  const rim = new Mesh(new TorusGeometry(0.62, 0.05, 10, 40), mat('#ff4a1c', 0.4));
  rim.rotation.x = Math.PI / 2;
  rim.position.copy(hoop);
  rim.castShadow = true;
  group.add(rim);
  const pts: number[] = [];
  const ringAt = (k: number, i: number) => {
    const a = ((i + (k % 2) / 2) / 12) * Math.PI * 2;
    const r = 0.6 - k * 0.075;
    return [Math.cos(a) * r, -k * 0.24, Math.sin(a) * r] as const;
  };
  for (let k = 0; k < 4; k++) for (let i = 0; i < 12; i++) {
    pts.push(...ringAt(k, i), ...ringAt(k + 1, i));
    pts.push(...ringAt(k, i), ...ringAt(k + 1, k % 2 ? i + 1 : i - 1));
  }
  const net = new LineSegments(new BufferGeometry().setAttribute('position', new Float32BufferAttribute(pts, 3)), new LineBasicMaterial({ color: '#fff6e4' }));
  net.position.copy(hoop);
  group.add(net);
  group.add(lamp(-W / 2 + 0.5, -D / 2 + 0.5, 4.6, 0.5), lamp(W / 2 - 0.5, -D / 2 + 0.5, 4.6, -0.5));

  const ballTex = paint(4, 2, 128, (c) => {
    c.fillStyle = '#f0752e';
    c.fillRect(0, 0, 4, 2);
    line(c, 0.06, '#2a120a');
    c.beginPath();
    c.moveTo(0, 1); c.lineTo(4, 1);
    for (const x of [0, 1, 2, 3, 4]) { c.moveTo(x, 0); c.lineTo(x, 2); }
    c.stroke();
  });
  const ball = new Mesh(new SphereGeometry(0.42, 32, 24), mat('#fff', 0.7));
  ball.material.map = ballTex;
  ball.castShadow = true;
  group.add(ball);
  return { group, hoop, net, ball, rest: new Vector3(0, 0.42, D / 2 - 1.050) };
}

/** WaiKru: a Muay Thai ring, and a heavy bag that takes the kick. */
export function ring(): Venue {
  const group = new Group();
  const S = 9.5;
  const canvas = paint(S, S, 80, (c) => {
    c.fillStyle = '#8f1019';
    c.fillRect(0, 0, S, S);
    c.fillStyle = '#c3202c';
    c.fillRect(0.5, 0.5, S - 1, S - 1);
    line(c, 0.12);
    c.strokeRect(0.5, 0.5, S - 1, S - 1);
    c.beginPath();
    c.arc(S / 2, S / 2, 2.4, 0, 7);
    c.stroke();
  });
  group.add(slab(S, S, canvas, '#5b0b12', 0.3));
  const apron = paint(S, 1.500, 90, (c) => {
    c.fillStyle = '#16080a';
    c.fillRect(0, 0, S, 1.500);
    c.fillStyle = CREAM;
    fillText(c, 'WAIKRU', 2.300, 0.36, S - 4.6, 0.78);
  });
  const dark = mat('#16080a', 0.7);
  const front = mat('#fff', 0.7);
  front.map = apron;
  group.add(box(S - 0.1, 1.500, S - 0.1, [dark, dark, dark, dark, front, dark], 0, -1.050, 0));
  const e = S / 2 - 0.45;
  const ropes = [mat('#c3202c', 0.5), mat(CREAM, 0.5), mat('#c3202c', 0.5)];
  for (const [x, z, c] of [[-e, -e, '#c3202c'], [e, -e, CREAM], [e, e, '#1f3fae'], [-e, e, CREAM]] as const) {
    group.add(rod(0.12, 2.4, mat('#23252f', 0.4, 0.6), x, 1.200, z));
    const pad = box(0.42, 1.650, 0.42, mat(c, 0.55), x * 0.965, 1.200, z * 0.965);
    pad.rotation.y = Math.PI / 4;
    group.add(pad);
  }
  ropes.forEach((m, i) => {
    const y = 0.65 + i * 0.6;
    for (const s of [-1, 1]) {
      const a = rod(0.05, e * 2, m, 0, y, s * e);
      a.rotation.z = Math.PI / 2;
      const b = rod(0.05, e * 2, m, s * e, y, 0);
      b.rotation.x = Math.PI / 2;
      group.add(a, b);
    }
  });
  // The bag hangs from an arm, clear of the phone.
  const steel = mat('#23252f', 0.4, 0.6);
  const bx = 3.300;
  const bz = 1.300;
  group.add(rod(0.14, 7.2, steel, bx + 1, 3.600, bz - 1.700));
  const arm = rod(0.1, 2.300, steel, bx + 0.5, 7.100, bz - 0.85);
  arm.rotation.set(Math.PI / 2, 0, 0.53);
  group.add(arm);
  const bag = new Group();
  bag.position.set(bx, 7.050, bz);
  bag.add(rod(0.035, 1.700, steel, 0, -0.85, 0));
  const leather = rod(0.62, 3.100, mat('#17181f', 0.45), 0, -3.200, 0);
  const cap = new Mesh(new SphereGeometry(0.62, 24, 12), leather.material);
  cap.scale.y = 0.3;
  cap.position.y = -4.750;
  bag.add(leather, cap);
  for (const y of [-2.200, -4.2]) bag.add(rod(0.635, 0.3, mat('#c3202c', 0.5), 0, y, 0));
  group.add(bag);

  const a = { x: 0, z: 0, vx: 0, vz: 0 };
  return {
    group,
    targets: [bag],
    play() {
      a.vz += 3.4;
      a.vx -= 1.300;
    },
    tick(dt) {
      a.vx += (-9 * a.x - 0.7 * a.vx) * dt;
      a.vz += (-9 * a.z - 0.7 * a.vz) * dt;
      a.x += a.vx * dt;
      a.z += a.vz * dt;
      bag.rotation.set(a.x, 0, a.z);
    },
  };
}

function courtArt(kind: 'basket' | 'volley' | 'tennis' | 'soccer', W: number, D: number) {
  const [edge, floor] = { basket: ['#171c33', '#ff4a1c'], volley: ['#1d56a8', '#f0b64a'], tennis: ['#1c3f7d', '#2f7ed0'], soccer: ['#14532d', '#3da35d'] }[kind] as [string, string];
  return paint(W, D, 70, (c) => {
    c.fillStyle = edge;
    c.fillRect(0, 0, W, D);
    const m = W * 0.06;
    c.fillStyle = floor;
    c.fillRect(m, m, W - 2 * m, D - 2 * m);
    line(c, W * 0.009);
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
      circle(W / 2, D * 0.13);
      for (const s of [0, 1]) {
        const x = s ? W - m - W * 0.18 : m;
        c.fillStyle = edge;
        c.fillRect(x, D * 0.35, W * 0.18, D * 0.3);
        c.strokeRect(x, D * 0.35, W * 0.18, D * 0.3);
        circle(s ? W - m : m, D * 0.42, s ? Math.PI / 2 : -Math.PI / 2, s ? Math.PI * 1.500 : Math.PI / 2);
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
  });
}

export const beams: MeshBasicMaterial[] = [];
/** The light that ties a floating court to its address, as on SportHub's map. */
function beam(r: number, len: number, color: string) {
  const m = new MeshBasicMaterial({ color, transparent: true, opacity: 0.2, blending: AdditiveBlending, depthWrite: false, side: DoubleSide });
  beams.push(m);
  const b = new Mesh(new CylinderGeometry(r, r * 0.12, len, 4, 1, true), m);
  b.rotation.y = Math.PI / 4;
  b.position.y = -len / 2 - 0.5;
  return b;
}

/** SportHub: courts over the city, each with its beam. */
export function courts(y: number): Venue {
  const group = new Group();
  const main = new Group();
  main.add(slab(11, 7, courtArt('basket', 11, 7), '#171c33'));
  const steel = mat('#1b2036', 0.4, 0.5);
  for (const s of [-1, 1]) {
    main.add(rod(0.09, 2.700, steel, s * 5.2, 1.350, 0));
    main.add(box(0.08, 0.95, 1.500, mat('#fdf8ee'), s * 4.85, 2.8, 0));
    const r = new Mesh(new TorusGeometry(0.32, 0.035, 8, 28), mat('#ff4a1c'));
    r.rotation.x = Math.PI / 2;
    r.position.set(s * 4.45, 2.500, 0);
    main.add(r);
  }
  main.add(lamp(-4.6, -3.200, 5.500, 0.4), lamp(4.6, -3.200, 5.500, -0.4), beam(4.4, y - GROUND, '#ff6a3c'));
  group.add(main);
  const small = (
    [
      ['volley', 4.9, 3.700, 5.200, '#f0b64a'],
      ['soccer', 6.700, -1.900, 5.800, '#58c97c'],
      ['tennis', -5.900, 5.600, -7, '#5aa7f5'],
    ] as const
  ).map(([kind, x, h, z, color]) => {
    const g = new Group();
    const turn = new Group();
    turn.add(slab(4, 2.500, courtArt(kind, 4, 2.500), '#10131f', 0.3));
    if (kind !== 'soccer') {
      const net = box(0.03, 0.5, 2.300, new MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.65 }), 0, 0.3, 0);
      turn.add(net);
    }
    g.add(turn, beam(1.500, y + h - GROUND, color));
    g.position.set(x, h, z);
    g.userData = { h, turn };
    group.add(g);
    return g;
  });
  let spin = 0;
  let left = 0;
  return {
    group,
    targets: [main, ...small],
    play() {
      left += Math.PI * 2;
    },
    tick(dt, t) {
      const go = Math.min(left, (left * 3.200 + 0.02) * dt);
      left -= go;
      spin += go;
      small.forEach((g, i) => {
        g.position.y = g.userData.h + Math.sin(t * 0.8 + i * 2) * 0.22;
        g.userData.turn.rotation.y = 0.35 - i * 0.3 + spin * (i % 2 ? -1 : 1);
      });
    },
  };
}

/** MyCollections: a shelf's worth of things, and a record player. */
export function shelf(): Venue {
  const group = new Group();
  const wood = paint(11, 7.500, 70, (c) => {
    c.fillStyle = '#0b63b5';
    c.fillRect(0, 0, 11, 7.500);
    c.fillStyle = '#0f7ddb';
    c.fillRect(0.3, 0.3, 10.4, 6.900);
  });
  group.add(slab(11, 7.500, wood, '#08467f', 0.7));
  const spines = ['#ffd23f', '#f2efe6', '#e23d3d', '#1b2036', '#ff8a3c', '#f2efe6', '#2fae8f', '#ffd23f'];
  let x = -5;
  spines.forEach((color, i) => {
    const w = 0.42 + ((i * 7) % 4) * 0.09;
    const h = 2.700 + ((i * 5) % 4) * 0.28;
    const b = box(w, h, 2, mat(color, 0.7), x + w / 2, h / 2, -2.4);
    b.add(box(w * 1.010, 0.12, 2.010, mat(i % 2 ? '#1b2036' : CREAM, 0.7), 0, h * 0.3, 0));
    if (i === spines.length - 1) {
      b.rotation.z = -0.2;
      b.position.x += 0.42;
    }
    group.add(b);
    x += w + 0.04;
  });
  const deck = new Group();
  deck.position.set(3.350, 0, 1.900);
  deck.add(box(3.700, 0.6, 2.900, mat('#f6eedd', 0.5), 0, 0.3, 0));
  const disc = new Group();
  disc.position.set(-0.4, 0.66, 0);
  const vinyl = paint(3, 3, 128, (c) => {
    c.fillStyle = '#121216';
    c.fillRect(0, 0, 3, 3);
    for (let r = 0.55; r < 1.300; r += 0.05) {
      line(c, 0.012, r % 0.2 < 0.05 ? '#4a4a55' : '#26262e');
      c.beginPath();
      c.arc(1.500, 1.500, r, 0, 7);
      c.stroke();
    }
    // A highlight, so the spin shows.
    c.fillStyle = 'rgba(255,255,255,.14)';
    for (const a of [0.3, 3.44]) {
      c.beginPath();
      c.moveTo(1.500, 1.500);
      c.arc(1.500, 1.500, 1.300, a, a + 0.4);
      c.fill();
    }
  });
  const face = mat('#fff', 0.35);
  face.map = vinyl;
  const rec = new Mesh(new CylinderGeometry(1.260, 1.260, 0.06, 64), [mat('#121216'), face, face]);
  rec.castShadow = true;
  const labels = ['#ff4a1c', '#ffd23f', '#2fae8f', '#c3202c', '#5aa7f5'];
  const label = mat(labels[0]!, 0.6);
  disc.add(rec, rod(0.42, 0.075, label, 0, 0.005, 0), rod(0.05, 0.2, mat('#ccc', 0.3, 0.8), 0, 0.06, 0));
  deck.add(disc);
  const arm = new Group();
  arm.position.set(1.450, 0.85, -1);
  const metal = mat('#c9c9cf', 0.25, 0.8);
  arm.add(rod(0.2, 0.3, metal, 0, -0.1, 0));
  const stick = rod(0.05, 1.800, metal, 0, 0.08, 0.85);
  stick.rotation.x = Math.PI / 2;
  arm.add(stick, box(0.2, 0.12, 0.36, mat('#1b2036'), 0, 0.04, 1.750));
  arm.rotation.y = -0.5;
  deck.add(arm);
  group.add(deck);
  // Sleeves leaning on each other.
  (['#e23d3d', '#ffd23f', '#f2efe6'] as const).forEach((c, i) => {
    const s = box(2.300, 2.300, 0.07, mat(c, 0.6), -3.700 + i * 0.25, 1.120, 1.750 + i * 0.34);
    s.rotation.x = -0.22;
    const dot = rod(0.55 + i * 0.12, 0.03, mat(['#ffd23f', '#1b2036', '#ff4a1c'][i]!, 0.6), 0, 0, 0.04);
    dot.rotation.x = Math.PI / 2;
    s.add(dot);
    group.add(s);
  });
  let speed = 3.4;
  let n = 0;
  let lift = 0;
  return {
    group,
    targets: [deck],
    play() {
      speed = 26;
      lift = 1;
      label.color.set(labels[++n % labels.length]!);
    },
    tick(dt) {
      speed += (3.4 - speed) * Math.min(1, dt * 1.200);
      lift = Math.max(0, lift - dt * 1.300);
      disc.rotation.y -= speed * dt;
      disc.position.y = 0.66 + Math.sin(lift * Math.PI) * 1.400;
      arm.rotation.y = -0.5 + Math.sin(lift * Math.PI) * 0.6;
    },
  };
}
