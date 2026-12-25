// One flight over a city. The page's scroll says where the camera is; nothing here knows about copy.
import {
  Color, DirectionalLight, Fog, HemisphereLight, InstancedMesh, Matrix4, MeshBasicMaterial, PCFSoftShadowMap, PerspectiveCamera, Raycaster, Scene,
  SphereGeometry, SRGBColorSpace, Texture, TextureLoader, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { lampGlows, lampHeads, phone, type Phone3D } from './kit';
import { city } from './city';
import { beams, courts, nameCourt, ring, shelf, type Venue } from './venues';

export interface WorldOptions {
  canvas: HTMLCanvasElement;
  handle: HTMLElement;
  words: string[];
  shots: string[][];
  day: boolean;
  calm: boolean;
  onScore(n: number): void;
  /** Where the opening copy starts, in pixels from the top of the stage. */
  copyTop(): number;
}

const MOODS = {
  night: { top: '#0b0f2e', mid: '#3a2a58', low: '#c25a48', clay: '#322f57', floor: '#1b1937', water: '#51406f', key: '#ffe9d2', keyI: 2.300, hemi: '#8f8ad6', earth: '#5b2f3c', hemiI: 1.500, lit: 1 },
  day: { top: '#5fb1ea', mid: '#b9dcef', low: '#f6ecda', clay: '#f7f1e4', floor: '#ddd5c4', water: '#8fbfd6', key: '#fff4dd', keyI: 3, hemi: '#e6f3ff', earth: '#cdbfa6', hemiI: 1.700, lit: 0 },
};
const FOV = 30;
const TAN = Math.tan((FOV * Math.PI) / 360);
const G = 17;

export async function createWorld(o: WorldOptions) {
  const renderer = new WebGLRenderer({ canvas: o.canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  await document.fonts.load('800 100px "Archivo Variable"').catch(() => {});

  const loader = new TextureLoader();
  const load = (src: string) =>
    loader.loadAsync(src).then(
      (t) => {
        t.colorSpace = SRGBColorSpace;
        t.anisotropy = renderer.capabilities.getMaxAnisotropy();
        return t as Texture;
      },
      () => null,
    );
  const shots = await Promise.all(o.shots.map((set) => Promise.all(set.map(load))));

  const scene = new Scene();
  scene.fog = new Fog('#000', 34, 165);
  const camera = new PerspectiveCamera(FOV, 1, 0.5, 600);
  const hemi = new HemisphereLight();
  const key = new DirectionalLight();
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 60 });
  key.shadow.normalBias = 0.04;
  key.shadow.radius = 5;
  scene.add(hemi, key, key.target);
  const town = city();
  scene.add(town.group);

  /* Places */
  const portrait = () => innerWidth / innerHeight < 0.9;
  let tall = portrait();
  let court = nameCourt(tall ? 9 : 17, tall ? 13 : 11.6, o.words);
  scene.add(court.group);
  const at = [new Vector3(0, 0, 0), new Vector3(29, 1, -8), new Vector3(58, 0, 3), new Vector3(87, 2, -7)];
  const venues: Venue[] = [ring(), courts(at[2]!.y), shelf()];
  const phones: Phone3D[] = venues.map((v, i) => {
    v.group.position.copy(at[i + 1]!);
    const p = phone(shots[i]!, 8.200);
    p.group.position.set(i === 0 ? -0.9 : i === 1 ? -0.3 : -0.7, 4.250, i === 2 ? -0.2 : -0.6);
    p.group.rotation.y = i === 1 ? -0.16 : 0.16;
    v.group.add(p.group);
    scene.add(v.group);
    return p;
  });

  /* Time of day */
  const now: Record<string, Color | number> = {};
  const goal = () => (o.day ? MOODS.day : MOODS.night);
  const blend = (k: number) => {
    for (const [name, v] of Object.entries(goal())) {
      if (typeof v === 'number') now[name] = ((now[name] as number) ?? v) + (v - ((now[name] as number) ?? v)) * k;
      else ((now[name] as Color) ??= new Color(v)).lerp(new Color(v), k);
    }
    const c = (n: string) => now[n] as Color;
    const f = (n: string) => now[n] as number;
    town.sky.top.value.copy(c('top'));
    town.sky.mid.value.copy(c('mid'));
    town.sky.low.value.copy(c('low'));
    town.clay.copy(c('clay'));
    town.floor.copy(c('floor'));
    town.water.copy(c('water'));
    town.night.value = f('lit');
    scene.fog!.color.copy(c('low')).lerp(c('mid'), 0.45);
    key.color.copy(c('key'));
    key.intensity = f('keyI');
    hemi.color.copy(c('hemi'));
    hemi.groundColor.copy(c('earth'));
    hemi.intensity = f('hemiI');
    lampGlows.forEach((m) => (m.opacity = f('lit') * 0.9));
    lampHeads.forEach((m) => m.color.set('#fff3d6').multiplyScalar(0.8 + 0.2 * f('lit')));
    beams.forEach((m) => (m.opacity = 0.07 + 0.17 * f('lit')));
  };
  blend(1);

  /* Camera: one pose per place, and an arc between them */
  interface Pose { eye: Vector3; look: Vector3; sx: number; sy: number }
  let poses: Pose[] = [];
  let W = 0;
  let H = 0;
  const layout = () => {
    const box = o.canvas.parentElement!;
    W = box.clientWidth;
    H = box.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, W < 700 ? 2 : 1.750));
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    if (portrait() !== tall) {
      tall = !tall;
      scene.remove(court.group);
      court = nameCourt(tall ? 9 : 17, tall ? 13 : 11.6, o.words);
      scene.add(court.group);
      resetBall();
    }
    // A phone on its side has no height to stack, so it keeps the side by side layout.
    const side = H < 500 && W > H;
    const narrow = W < 860 && !side;
    const heroW = tall ? 10.4 : 19.5;
    const pitch = tall ? 0.72 : 0.62;
    let heroD = Math.max(heroW / (2 * TAN * camera.aspect), (tall ? 15 : 13) / (2 * TAN)) + (tall ? 2 : 3);
    const look0 = new Vector3(0, tall ? 0.4 : 0.9, tall ? 0 : -0.2);
    const heroEye = () => look0.clone().add(new Vector3(0, Math.sin(pitch) * heroD, Math.cos(pitch) * heroD));
    let heroY = -0.005;
    if (narrow) {
      // The court fits between the top bar and the copy: step back until it does, then centre it there.
      const top = 64 / H;
      const bottom = (o.copyTop() - 8) / H;
      camera.clearViewOffset();
      const down = (y: number, z: number) => (1 - new Vector3(0, y, z).project(camera).y) / 2;
      let a = 0;
      let b = 0;
      for (let i = 0; i < 40; i++) {
        camera.position.copy(heroEye());
        camera.lookAt(look0);
        camera.updateMatrixWorld();
        a = down(5.4, court.hoop.z - 0.78);
        b = down(-0.7, tall ? 6.5 : 5.8);
        if (b - a <= bottom - top) break;
        heroD *= 1.03;
      }
      heroY = (top + bottom - a - b) / 2;
    }
    poses = [{ look: look0, eye: heroEye(), sx: side ? 0.19 : 0, sy: heroY }];
    // The phone takes a fixed share of the height; the copy gets the rest.
    const dist = 8.200 / (narrow ? 0.54 : 0.74) / (2 * TAN);
    const swing = [-0.26, 0.24, -0.24];
    at.slice(1).forEach((p, i) => {
      const look = p.clone().add(new Vector3(0, 3.700, 0));
      const s = narrow ? swing[i]! * 0.4 : swing[i]!;
      poses.push({ look, eye: look.clone().add(new Vector3(Math.sin(s) * dist, dist * 0.24, Math.cos(s) * dist)), sx: narrow ? 0 : 0.21, sy: narrow ? 0.17 : 0.01 });
    });
  };

  let place = 0;
  const mouse = new Vector2();
  const drift = new Vector2();
  const eye = new Vector3();
  const look = new Vector3();
  const aim = (p: number) => {
    const i = Math.min(poses.length - 2, Math.max(0, Math.floor(p)));
    const k = Math.min(1, p - i);
    const a = poses[i]!;
    const b = poses[i + 1]!;
    const arc = Math.sin(k * Math.PI);
    eye.lerpVectors(a.eye, b.eye, k);
    eye.y += arc * 5;
    eye.z += arc * 7;
    look.lerpVectors(a.look, b.look, k);
    eye.x += drift.x * 1.300;
    eye.y -= drift.y * 0.8;
    camera.position.copy(eye);
    camera.lookAt(look);
    const sx = a.sx + (b.sx - a.sx) * k;
    const sy = a.sy + (b.sy - a.sy) * k;
    camera.setViewOffset(W, H, -sx * W, -sy * H, W, H);
    camera.updateMatrixWorld();
    town.dome.position.copy(camera.position);
    const near = at[Math.round(p)]!;
    key.target.position.copy(near);
    key.position.copy(near).add(new Vector3(-9, 20, 13));
  };

  /* The ball: pull back, let go */
  const vel = new Vector3();
  let flying = 0;
  let scored = false;
  let score = 0;
  let swish = 0;
  let pull: { x: number; y: number; dx: number; dy: number } | null = null;
  const dots = new InstancedMesh(new SphereGeometry(0.09, 10, 8), new MeshBasicMaterial({ color: '#fff6e4' }), 16);
  dots.count = 0;
  dots.frustumCulled = false;
  scene.add(dots);
  function resetBall() {
    flying = 0;
    scored = false;
    vel.set(0, 0, 0);
    court.ball.position.copy(court.rest);
    court.ball.rotation.set(0.4, 0.3, 0.2);
  }
  resetBall();
  const perfect = (from = court.rest.z) => {
    const apex = court.hoop.y + 2.4;
    const vy = Math.sqrt(2 * G * (apex - court.rest.y));
    const time = vy / G + Math.sqrt((2 * (apex - court.hoop.y)) / G);
    return new Vector3(0, vy, (court.hoop.z - from) / time);
  };
  const aimed = () => {
    if (!pull) return perfect();
    let p = Math.min(1.500, pull.dy / (H * 0.17));
    // The pull also moves the ball back, so the throw starts from there.
    const v = perfect(court.rest.z + Math.min(1, p) * 0.5);
    // A little help near the right strength, so it feels fair.
    if (Math.abs(p - 1) < 0.14) p = 1 + (p - 1) * 0.3;
    let side = -pull.dx / (H * 0.17);
    if (Math.abs(side) < 0.1) side *= 0.3;
    return new Vector3(side * 2.800, v.y * (0.55 + 0.45 * p), v.z * (0.35 + 0.65 * p));
  };
  const throwBall = (v: Vector3) => {
    if (flying) return;
    vel.copy(v);
    flying = 0.001;
    scored = false;
  };
  o.handle.addEventListener('pointerdown', (e) => {
    if (flying) return;
    pull = { x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
    o.handle.setPointerCapture(e.pointerId);
  });
  o.handle.addEventListener('pointermove', (e) => {
    if (!pull) return;
    pull.dx = e.clientX - pull.x;
    pull.dy = Math.max(0, e.clientY - pull.y);
  });
  const release = () => {
    if (!pull) return;
    const v = Math.hypot(pull.dx, pull.dy) > 14 ? aimed() : perfect();
    pull = null;
    dots.count = 0;
    throwBall(v);
  };
  o.handle.addEventListener('pointerup', release);
  o.handle.addEventListener('pointercancel', () => {
    pull = null;
    dots.count = 0;
  });
  o.handle.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    throwBall(perfect());
  });

  const m4 = new Matrix4();
  const moveBall = (dt: number) => {
    const b = court.ball.position;
    const { hoop } = court;
    if (pull) {
      const k = Math.min(1, pull.dy / (H * 0.17));
      b.copy(court.rest).add(new Vector3((pull.dx / H) * 3, 0, k * 0.5));
      const v = aimed();
      dots.count = pull.dy > 14 ? 16 : 0;
      for (let i = 0; i < 16; i++) {
        const t = 0.06 + i * 0.055;
        m4.makeTranslation(b.x + v.x * t, b.y + v.y * t - (G * t * t) / 2, b.z + v.z * t);
        dots.setMatrixAt(i, m4);
      }
      dots.instanceMatrix.needsUpdate = true;
      return;
    }
    if (!flying) return;
    flying += dt;
    const n = 4;
    for (let s = 0; s < n; s++) {
      const h = dt / n;
      const before = b.y;
      vel.y -= G * h;
      b.addScaledVector(vel, h);
      const boardZ = hoop.z - 0.72;
      if (vel.z < 0 && b.z - 0.42 < boardZ && b.z > boardZ - 0.6 && Math.abs(b.x) < 1.500 && b.y > 3.400 && b.y < 5.500) {
        b.z = boardZ + 0.42;
        vel.z *= -0.45;
      }
      const dx = b.x - hoop.x;
      const dz = b.z - hoop.z;
      const d = Math.hypot(dx, dz);
      if (vel.y < 0 && before >= hoop.y && b.y < hoop.y) {
        if (d < 0.5) {
          if (!scored) {
            scored = true;
            swish = 1;
            o.onScore(++score);
          }
          vel.x *= 0.25;
          vel.z *= 0.25;
        } else if (d < 1.050) {
          b.y = hoop.y;
          vel.y *= -0.5;
          vel.x += (dx / d) * 1.800;
          vel.z += (dz / d) * 1.800;
        }
      }
      const { width, depth } = floorSize();
      if (b.y < 0.42 && b.y > -0.4 && Math.abs(b.x) < width / 2 && Math.abs(b.z) < depth / 2) {
        b.y = 0.42;
        vel.y = Math.abs(vel.y) * 0.66;
        vel.x *= 0.9;
        vel.z *= 0.9;
      }
    }
    court.ball.rotation.x += vel.z * dt * 1.500;
    court.ball.rotation.z -= vel.x * dt * 1.500;
    if (flying > 3 || b.y < -14) resetBall();
  };
  const floorSize = () => (tall ? { width: 9, depth: 13 } : { width: 17, depth: 11.6 });

  const spot = new Vector3();
  const placeHandle = () => {
    spot.copy(court.rest).project(camera);
    const r = (0.42 / camera.position.distanceTo(court.rest) / TAN) * (H / 2);
    const size = Math.max(60, r * 3);
    o.handle.style.cssText = `width:${size}px;height:${size}px;translate:${((spot.x + 1) / 2) * W - size / 2}px ${((1 - spot.y) / 2) * H - size / 2}px`;
  };

  /* Pressing things in the scene */
  const ray = new Raycaster();
  const hit = (x: number, y: number) => {
    const v = venues[Math.round(place) - 1];
    if (!v) return null;
    ray.setFromCamera(new Vector2((x / W) * 2 - 1, 1 - (y / H) * 2), camera);
    return ray.intersectObjects(v.targets, true).length ? v : null;
  };

  let last = 0;
  let time = 0;
  let running = false;
  let mood = 0;
  const frame = (t: number) => {
    if (!running) return;
    requestAnimationFrame(frame);
    const dt = Math.min(0.04, (t - last) / 1000 || 0.016);
    last = t;
    step(dt);
  };
  const step = (dt: number) => {
    time += dt;
    if (mood > 0) {
      mood -= dt;
      blend(o.calm ? 1 : 1 - Math.exp(-dt * 3.500));
    }
    drift.lerp(mouse, Math.min(1, dt * 3));
    aim(place);
    moveBall(dt);
    if (swish > 0) {
      swish = Math.max(0, swish - dt * 1.700);
      court.net.scale.set(1 - Math.sin(swish * 9) * 0.12 * swish, 1 + Math.sin(swish * 12) * 0.28 * swish, 1);
    }
    venues.forEach((v, i) => Math.abs(place - i - 1) < 0.9 && v.tick(dt, o.calm ? 0 : time));
    placeHandle();
    renderer.render(scene, camera);
  };

  layout();
  addEventListener('resize', layout);

  return {
    /** 0 is the name, 1… are the projects. Fractions are in flight. */
    go(p: number) {
      place = p;
    },
    /** Which screen the current phone shows. */
    screen(i: number, s: number) {
      phones[i]?.show(s);
    },
    play(i: number) {
      venues[i]?.play();
    },
    press(x: number, y: number) {
      const v = hit(x, y);
      v?.play();
      return !!v;
    },
    over: (x: number, y: number) => !!hit(x, y),
    point(x: number, y: number) {
      if (!o.calm) mouse.set(x, y);
    },
    day(on: boolean) {
      o.day = on;
      mood = 3;
    },
    run(on: boolean) {
      if (on === running) return;
      running = on;
      last = performance.now();
      if (on) requestAnimationFrame(frame);
    },
    step,
  };
}
