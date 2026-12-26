// One flight over a city. The page's scroll says where the camera is; nothing here knows about copy.
import {
  Color, DirectionalLight, Fog, InstancedMesh, Matrix4, MeshBasicMaterial, PCFSoftShadowMap, PerspectiveCamera, PMREMGenerator, PointLight, Raycaster, Scene,
  SphereGeometry, SpotLight, SRGBColorSpace, Texture, TextureLoader, Vector2, Vector3, WebGLRenderer, type WebGLRenderTarget,
} from 'three';
import { loadScans, phone, type Phone3D } from './kit';
import { city, DAY_SUN, GROUND } from './city';
import { air, dome } from './sky';
import { lens } from './lens';
import { courts, nameCourt, neighbourTowers, ring, ROOFS, shelf, type Venue } from './venues';

export interface WorldOptions {
  canvas: HTMLCanvasElement;
  handle: HTMLElement;
  words: string[];
  shots: string[][];
  /** Where the surface scans are served from. */
  scans: string;
  day: boolean;
  calm: boolean;
  onScore(n: number): void;
  /** Where the opening copy starts, in pixels from the top of the stage. */
  copyTop(): number;
}

// The blue hour, half an hour after sunset; and a clear afternoon.
const MOODS = {
  night: { top: '#0a1728', mid: '#21405f', low: '#48667f', glow: '#a8692b', sunColor: '#000000', ambient: '#2b4362', key: '#ffefdf', keyI: 1.9, pool: 360, screen: 26, env: 0.75, exposure: 1.1, bloom: 0.17, night: 1, haze: 0.0013 },
  day: { top: '#3f74ad', mid: '#86acd0', low: '#ccd9e2', glow: '#2a2118', sunColor: '#fff0d8', ambient: '#8ea6bf', key: '#fff0d8', keyI: 3.4, pool: 0, screen: 0, env: 0.8, exposure: 0.92, bloom: 0.04, night: 0, haze: 0.0013 },
};
type Mood = typeof MOODS.night;
const FOV = 30;
const TAN = Math.tan((FOV * Math.PI) / 360);
const G = 17;

export async function createWorld(o: WorldOptions) {
  const renderer = new WebGLRenderer({ canvas: o.canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  const film = lens(renderer);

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
  const [shots] = await Promise.all([
    Promise.all(o.shots.map((set) => Promise.all(set.map(load)))),
    loadScans(o.scans),
    document.fonts.load('750 100px "Archivo Variable"').catch(() => {}),
  ]);

  const scene = new Scene();
  scene.fog = new Fog('#000', 60, 900);
  const camera = new PerspectiveCamera(FOV, 1, 0.5, 4000);

  /* Places: four roofs along one avenue */
  const portrait = () => innerWidth / innerHeight < 0.9;
  let tall = portrait();
  const at = [new Vector3(0, 0, 0), new Vector3(78, 7, -4), new Vector3(156, -3, 2), new Vector3(234, 9, -4)];
  const under = (p: Vector3, r: { w: number; d: number }, z = 0) => ({ x: p.x, z: p.z + z, w: r.w + 0.6, d: r.d + 0.6, h: p.y - GROUND - 0.45 });
  const town = city([
    { ...under(at[0]!, ROOFS.court, -3.4), kind: 0, seed: 0.31 },
    { ...under(at[1]!, ROOFS.ring), kind: 3, seed: 0.62 },
    { ...under(at[2]!, ROOFS.courts), kind: 2, seed: 0.44 },
    { ...under(at[3]!, ROOFS.shelf), kind: 1, seed: 0.77 },
    ...neighbourTowers(at[2]!),
  ]);
  scene.add(town.group);
  const makeCourt = () => nameCourt(tall ? 9 : 17, tall ? 15 : 14.5, o.words);
  let court = makeCourt();
  scene.add(court.group);
  const venues: Venue[] = [ring(), courts(), shelf()];
  const stand = [1.15, 0, 0.9];
  const phones: Phone3D[] = venues.map((v, i) => {
    v.group.position.copy(at[i + 1]!);
    const p = phone(shots[i]!, 8.2);
    p.group.position.set(i === 0 ? -0.9 : i === 1 ? -0.3 : -0.7, stand[i]! + 4.12, i === 2 ? 0.2 : -0.3);
    p.group.rotation.y = i === 1 ? -0.16 : 0.16;
    v.group.add(p.group);
    scene.add(v.group);
    return p;
  });

  /* Light: the sky everywhere, and one set of lamps that follows the camera from roof to roof */
  const key = new DirectionalLight();
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 70 });
  key.shadow.normalBias = 0.05;
  key.shadow.radius = 4;
  const pool = new SpotLight('#ffdcb8', 0, 60, 0.75, 0.9, 1.7);
  const glass = new PointLight('#dfe9ff', 0, 22, 1.8);
  scene.add(key, key.target, pool, pool.target, glass);

  const pmrem = new PMREMGenerator(renderer);
  const envs: Partial<Record<'day' | 'night', WebGLRenderTarget>> = {};

  /* Time of day */
  const now: Record<string, Color | number> = {};
  const goal = () => (o.day ? MOODS.day : MOODS.night);
  const paintSky = () => {
    for (const n of ['top', 'mid', 'low', 'glow', 'sunColor', 'ambient'] as const) air[n].value.copy(now[n] as Color);
    air.night.value = now.night as number;
    air.haze.value = now.haze as number;
    air.sun.value.set(0.42, 0.03, -1).normalize().lerp(DAY_SUN, 1 - air.night.value).normalize();
  };
  const blend = (k: number) => {
    for (const [name, v] of Object.entries(goal() as Mood)) {
      if (typeof v === 'number') now[name] = ((now[name] as number) ?? v) + (v - ((now[name] as number) ?? v)) * k;
      else ((now[name] as Color) ??= new Color(v)).lerp(new Color(v), k);
    }
    paintSky();
    scene.fog!.color.copy(now.low as Color).lerp(now.mid as Color, 0.4);
    key.color.copy(now.key as Color);
    film.exposure.value = now.exposure as number;
    film.glow.value = now.bloom as number;
    scene.environmentIntensity = now.env as number;
  };
  /** What metal and glass reflect: the sky of that hour, over a dark city. */
  const reflect = () => {
    const name = o.day ? 'day' : 'night';
    if (!envs[name]) {
      const kept = { ...now };
      for (const [n, v] of Object.entries(goal() as Mood)) now[n] = typeof v === 'number' ? v : new Color(v);
      paintSky();
      const room = new Scene();
      room.add(dome());
      const street = new MeshBasicMaterial({ color: o.day ? '#5d5a55' : '#1a1613' });
      const low = new InstancedMesh(new SphereGeometry(1, 16, 8), street, 1);
      low.setMatrixAt(0, new Matrix4().makeScale(400, 60, 400).setPosition(0, -75, 0));
      room.add(low);
      if (!o.day) {
        // The floodlights, as soft boxes: they draw the highlights along the phone's frame.
        const lampM = new MeshBasicMaterial({ color: new Color('#ffe4c4').multiplyScalar(14) });
        const lamps = new InstancedMesh(new SphereGeometry(1, 12, 8), lampM, 3);
        [[-9, 8, 5], [10, 9, 4], [3, 12, -9]].forEach(([x, y, z], i) => lamps.setMatrixAt(i, new Matrix4().makeScale(1.5, 0.7, 1.5).setPosition(x!, y!, z!)));
        room.add(lamps);
      }
      envs[name] = pmrem.fromScene(room, 0, 0.5, 4000);
      Object.assign(now, kept);
      paintSky();
    }
    scene.environment = envs[name]!.texture;
  };
  blend(1);
  reflect();

  /* Camera: one pose per place, and an arc between them */
  interface Pose { eye: Vector3; look: Vector3; sx: number; sy: number }
  let poses: Pose[] = [];
  let W = 0;
  let H = 0;
  /** Drops a step when the machine can't keep up. */
  let quality = 1;
  const layout = () => {
    const box = o.canvas.parentElement!;
    W = box.clientWidth;
    H = box.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, W < 700 ? 2 : 1.75) * quality);
    renderer.setSize(W, H, false);
    film.size(o.canvas.width, o.canvas.height);
    camera.aspect = W / H;
    if (portrait() !== tall) {
      tall = !tall;
      scene.remove(court.group);
      court = makeCourt();
      scene.add(court.group);
      resetBall();
    }
    // A phone on its side has no height to stack, so it keeps the side by side layout.
    const side = H < 500 && W > H;
    const narrow = W < 860 && !side;
    const heroW = tall ? 10.4 : 21;
    const pitch = tall ? 0.62 : 0.4;
    let heroD = Math.max(heroW / (2 * TAN * camera.aspect), (tall ? 15 : 13) / (2 * TAN)) + (tall ? 2 : 3);
    if (side) heroD *= 1.22;
    const look0 = new Vector3(0, tall ? 0.4 : 1.7, tall ? 0 : -0.2);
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
        b = down(0, tall ? 7.5 : 7.25);
        if (b - a <= bottom - top) break;
        heroD *= 1.03;
      }
      heroY = (top + bottom - a - b) / 2;
    }
    poses = [{ look: look0, eye: heroEye(), sx: side ? 0.21 : 0, sy: heroY }];
    // The phone takes a fixed share of the height; the copy gets the rest.
    const dist = 8.200 / (narrow ? 0.54 : 0.74) / (2 * TAN);
    const swing = [-0.26, 0.24, -0.24];
    at.slice(1).forEach((p, i) => {
      const look = p.clone().add(new Vector3(0, stand[i]! + 3.6, 0));
      const s = narrow ? swing[i]! * 0.4 : swing[i]!;
      poses.push({ look, eye: look.clone().add(new Vector3(Math.sin(s) * dist, dist * 0.2, Math.cos(s) * dist)), sx: narrow ? 0 : 0.21, sy: narrow ? 0.17 : 0.01 });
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
    eye.y += arc * 9;
    eye.z += arc * 16;
    look.lerpVectors(a.look, b.look, k);
    eye.x += drift.x * 1.300;
    eye.y -= drift.y * 0.8;
    camera.position.copy(eye);
    camera.lookAt(look);
    const sx = a.sx + (b.sx - a.sx) * k;
    const sy = a.sy + (b.sy - a.sy) * k;
    camera.setViewOffset(W, H, -sx * W, -sy * H, W, H);
    camera.updateMatrixWorld();
    town.sky.position.copy(camera.position);
    light(p);
  };

  const light = (p: number) => {
    const n = Math.round(p);
    const near = at[n]!;
    const night = now.night as number;
    // Lamps come up as the camera arrives, and go down behind it.
    const here = Math.min(1, Math.max(0, (0.5 - Math.abs(p - n)) * 4));
    const lit = (n === 0 ? court.lights : venues[n - 1]!.lights).level * here;
    key.target.position.copy(near);
    key.position.copy(near).add(new Vector3(-13, 22, 12).lerp(DAY_SUN.clone().multiplyScalar(32), 1 - night));
    key.intensity = (now.keyI as number) * (1 - night + night * lit);
    pool.target.position.copy(near).add(new Vector3(0, 0, 1));
    pool.position.copy(near).add(new Vector3(9, 13, -7));
    pool.intensity = (now.pool as number) * lit;
    glass.position.copy(near).add(new Vector3(-0.6, 4, 4));
    glass.intensity = n === 0 ? 0 : (now.screen as number) * here;
  };

  /* The ball: pull back, let go */
  const vel = new Vector3();
  let flying = 0;
  let scored = false;
  let score = 0;
  let swish = 0;
  let pull: { x: number; y: number; dx: number; dy: number } | null = null;
  const dots = new InstancedMesh(new SphereGeometry(0.06, 12, 10), new MeshBasicMaterial({ color: new Color('#fff6e4').multiplyScalar(1.4) }), 16);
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
      const fence = court.fence;
      if (b.z - 0.42 < fence && vel.z < 0 && b.y < 4.2) {
        b.z = fence + 0.42;
        vel.z *= -0.3;
      }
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
      const { deck } = court;
      if (b.y < 0.42 && b.y > -0.4 && Math.abs(b.x) < deck.w / 2 && Math.abs(b.z - deck.z) < deck.d / 2) {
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
  let slow = 0;
  let frames = 0;
  const frame = (t: number) => {
    if (!running) return;
    requestAnimationFrame(frame);
    const dt = Math.min(0.04, (t - last) / 1000 || 0.016);
    // A second of slow frames: draw fewer pixels.
    slow += t - last > 27 ? 1 : 0;
    if (++frames === 50) {
      if (slow > 32 && quality > 0.5) {
        quality *= 0.8;
        layout();
      }
      frames = slow = 0;
    }
    last = t;
    step(dt);
  };
  const step = (dt: number) => {
    time += dt;
    if (!o.calm) air.time.value = time;
    if (mood > 0) {
      mood -= dt;
      blend(o.calm ? 1 : 1 - Math.exp(-dt * 3.500));
    }
    drift.lerp(mouse, Math.min(1, dt * 3));
    moveBall(dt);
    if (swish > 0) {
      swish = Math.max(0, swish - dt * 1.700);
      court.net.scale.set(1 - Math.sin(swish * 9) * 0.12 * swish, 1 + Math.sin(swish * 12) * 0.28 * swish, 1);
    }
    court.lights.set(now.night as number);
    venues.forEach((v, i) => Math.abs(place - i - 1) < 1.2 && v.tick(dt, time, now.night as number));
    aim(place);
    placeHandle();
    film.render(scene, camera, time);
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
      reflect();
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
