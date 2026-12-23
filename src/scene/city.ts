// The clay city from SportHub's map, by day and by night. One instanced box, windows in the shader.
import {
  BackSide, Color, Group, InstancedMesh, BoxGeometry, Matrix4, Mesh, MeshLambertMaterial, PlaneGeometry, ShaderMaterial, SphereGeometry, Vector3, Quaternion,
} from 'three';

export const GROUND = -17;
const river = (x: number) => -24 + Math.sin(x * 0.045) * 11;

export function city() {
  const group = new Group();
  const night = { value: 1 };
  // A fixed seed: the same city on every visit.
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  const spots: { x: number; z: number; w: number; h: number; d: number }[] = [];
  const step = 4.2;
  for (let gx = -78; gx < 188; gx += step) {
    for (let gz = -122; gz < 34; gz += step) {
      // Avenues every few blocks, a river across, a park here and there.
      if (Math.round((gx + 78) / step) % 6 === 0 || Math.round((gz + 122) / step) % 7 === 0) continue;
      if (Math.abs(gz - river(gx)) < 5.500) continue;
      if (Math.sin(gx * 0.11) * Math.cos(gz * 0.13) > 0.86) continue;
      const far = Math.max(0, (-gz - 52) / 60);
      const tower = rnd() < 0.04 + far * 0.3;
      const h = tower ? 7 + rnd() * (5 + far * 17) : 1.200 + rnd() * 4.2;
      spots.push({ x: gx + rnd() * 0.8, z: gz + rnd() * 0.8, w: 2.2 + rnd() * 1.300, h, d: 2.2 + rnd() * 1.300 });
    }
  }

  const material = new MeshLambertMaterial({ color: '#fff' });
  material.onBeforeCompile = (s) => {
    s.uniforms.night = night;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 wp; varying vec3 wn;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nwp=(instanceMatrix*vec4(position,1.)).xyz; wn=normal;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 wp; varying vec3 wn; uniform float night;\nfloat hh(vec3 p){ return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453); }')
      .replace(
        '#include <opaque_fragment>',
        `if(wn.y<.5){
          vec2 q = vec2(abs(wn.x)>.5 ? wp.z : wp.x, wp.y)*vec2(2.4,2.);
          vec2 f = fract(q); float on = step(.74, hh(vec3(floor(q), floor(wp.x*.24)+floor(wp.z*.24)*3.)));
          float pane = step(.22,f.x)*step(f.x,.78)*step(.24,f.y)*step(f.y,.8);
          float warm = hh(vec3(floor(q).yx,3.));
          outgoingLight += night*on*pane*mix(vec3(1.,.55,.2),vec3(1.,.82,.52),warm)*(.2+.5*warm)*smoothstep(150.,40.,vFogDepth);
          outgoingLight *= 1.-(1.-night)*pane*.07;
        }
        #include <opaque_fragment>`,
      );
  };
  const mesh = new InstancedMesh(new BoxGeometry(1, 1, 1), material, spots.length);
  const m = new Matrix4();
  const q = new Quaternion();
  spots.forEach((b, i) => mesh.setMatrixAt(i, m.compose(new Vector3(b.x, GROUND + b.h / 2, b.z), q, new Vector3(b.w, b.h, b.d))));
  mesh.frustumCulled = false;

  const ground = new Mesh(new PlaneGeometry(420, 260), new MeshLambertMaterial({ color: '#fff' }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(55, GROUND, -40);

  const wet = new PlaneGeometry(300, 9, 120, 1);
  const p = wet.attributes.position!;
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - river(p.getX(i) + 55));
  const water = new Mesh(wet, new MeshLambertMaterial({ color: '#fff' }));
  water.rotation.x = -Math.PI / 2;
  water.position.set(55, GROUND + 0.05, 0);

  const sky = { top: { value: new Color() }, mid: { value: new Color() }, low: { value: new Color() } };
  const dome = new Mesh(
    new SphereGeometry(300, 32, 20),
    new ShaderMaterial({
      side: BackSide, depthWrite: false, fog: false, uniforms: sky,
      vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 d; uniform vec3 top,mid,low;
        void main(){ float y=normalize(d).y; vec3 c=mix(low,mid,smoothstep(-.02,.13,y)); c=mix(c,top,smoothstep(.1,.42,y)); gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        }`,
    }),
  );

  group.add(mesh, ground, water, dome);
  return { group, dome, sky, night, clay: material.color, floor: ground.material.color, water: water.material.color };
}
