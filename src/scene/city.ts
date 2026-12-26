// The city below, at real scale: one unit is one metre. Every tower is an instanced box; windows, rooms,
// streets and traffic are drawn by the shaders, so a thousand buildings cost a couple of draw calls.
import {
  BoxGeometry, ClampToEdgeWrapping, DataTexture, Group, HalfFloatType, InstancedBufferAttribute, InstancedMesh, LinearFilter, Matrix4, Mesh, PlaneGeometry,
  Quaternion, RedFormat, ShaderMaterial, Vector3, Vector4, DataUtils,
} from 'three';
import { AIR, air, dome } from './sky';

export const GROUND = -64;
/** Street grid: one block, roads included. */
export const BLOCK = { x: 78, z: 62 };
const ROAD = { x: 9, z: 7 };

export interface Tower { x: number; z: number; w: number; d: number; y?: number; h: number; kind?: number; seed?: number }

/** `keep` are the roofs the camera lands on; nothing may stand in front of them. */
export function city(keep: Tower[]) {
  // A fixed seed: the same city on every visit.
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const pick = (a: number, b: number) => a + (b - a) * rnd();
  const all: Required<Tower>[] = [];
  const add = (t: Tower) => all.push({ y: GROUND, kind: Math.floor(rnd() * 4), seed: rnd(), ...t });

  const roofs = (t: { x: number; z: number; w: number; d: number; top: number }) => {
    // Plant rooms and air handling: no real roof is empty.
    const n = 1 + Math.floor(rnd() * 3);
    for (let i = 0; i < n; i++) {
      const w = pick(0.14, 0.42) * t.w;
      const d = pick(0.14, 0.4) * t.d;
      add({ x: t.x + pick(-0.5, 0.5) * (t.w - w - 2), z: t.z + pick(-0.5, 0.5) * (t.d - d - 2), w, d, y: t.top, h: pick(1.4, 4.2), kind: 9 });
    }
  };

  keep.forEach((t) => add(t));
  const clear = (x: number, z: number, w: number, d: number) => keep.every((k) => Math.abs(k.x - x) > (k.w + w) / 2 + 2 || Math.abs(k.z - z) > (k.d + d) / 2 + 2);

  for (let bx = -7; bx <= 11; bx++) {
    for (let bz = -17; bz <= 1; bz++) {
      const cx = bx * BLOCK.x;
      const cz = bz * BLOCK.z;
      const inW = BLOCK.x - ROAD.x * 2 - 7;
      const inD = BLOCK.z - ROAD.z * 2 - 7;
      const nx = rnd() < 0.55 ? 3 : 2;
      const nz = 2;
      for (let i = 0; i < nx; i++) {
        for (let j = 0; j < nz; j++) {
          if (rnd() < 0.05) continue;
          const w = (inW / nx) * pick(0.78, 0.97);
          const d = (inD / nz) * pick(0.78, 0.97);
          const x = cx + ((i + 0.5) / nx - 0.5) * inW;
          const z = cz + ((j + 0.5) / nz - 0.5) * inD;
          if (!clear(x, z, w, d)) continue;
          const back = -z;
          // Low around the roofs, rising with distance: the skyline needs sky over it.
          let h = pick(16, 44);
          if (back > 90 && rnd() < 0.24) h = pick(44, 66);
          if (back > 220 && rnd() < 0.15) h = pick(66, 108);
          if (back > 420 && rnd() < 0.09) h = pick(110, 190);
          // The corridor the camera flies through stays below it.
          if (back < 34) h = Math.min(h, pick(18, 48));
          const kind = Math.floor(rnd() * 4);
          const s = rnd();
          if (h > 60 && rnd() < 0.6) {
            const low = h * pick(0.45, 0.75);
            add({ x, z, w, d, h: low, kind, seed: s });
            const w2 = w * pick(0.6, 0.84);
            const d2 = d * pick(0.6, 0.84);
            add({ x, z, w: w2, d: d2, y: GROUND + low, h: h - low, kind, seed: s });
            roofs({ x, z, w: w2, d: d2, top: GROUND + h });
          } else {
            add({ x, z, w, d, h, kind, seed: s });
            roofs({ x, z, w, d, top: GROUND + h });
          }
        }
      }
    }
  }

  /* How high the shade reaches over each spot, looking towards the day's sun */
  const area = new Vector4(-560, -1090, 1430, 1210);
  const NX = 420;
  const NZ = 356;
  const tall = new Float32Array(NX * NZ).fill(GROUND);
  const shade = new Uint16Array(NX * NZ);
  const cellX = area.z / NX;
  const cellZ = area.w / NZ;
  for (const t of all) {
    const x0 = Math.max(0, Math.round((t.x - t.w / 2 - area.x) / cellX));
    const x1 = Math.min(NX, Math.round((t.x + t.w / 2 - area.x) / cellX));
    const z0 = Math.max(0, Math.round((t.z - t.d / 2 - area.y) / cellZ));
    const z1 = Math.min(NZ, Math.round((t.z + t.d / 2 - area.y) / cellZ));
    for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) tall[z * NX + x] = Math.max(tall[z * NX + x]!, t.y + t.h);
  }
  const flat = Math.hypot(DAY_SUN.x, DAY_SUN.z);
  const dx = DAY_SUN.x / flat;
  const dz = DAY_SUN.z / flat;
  const drop = (DAY_SUN.y / flat) * cellX;
  for (let z = 0; z < NZ; z++) {
    for (let x = 0; x < NX; x++) {
      let top = GROUND - 50;
      for (let i = 1; i < 56; i++) {
        const sx = Math.round(x + dx * i);
        const sz = Math.round(z + dz * i);
        if (sx < 0 || sz < 0 || sx >= NX || sz >= NZ) break;
        top = Math.max(top, tall[sz * NX + sx]! - drop * i);
      }
      shade[z * NX + x] = DataUtils.toHalfFloat(top);
    }
  }
  const shadeMap = new DataTexture(shade, NX, NZ, RedFormat, HalfFloatType);
  shadeMap.minFilter = shadeMap.magFilter = LinearFilter;
  shadeMap.wrapS = shadeMap.wrapT = ClampToEdgeWrapping;
  shadeMap.needsUpdate = true;

  const uniforms = { ...air, shadeMap: { value: shadeMap }, area: { value: area }, sunHigh: { value: DAY_SUN } };
  const LIT = /* glsl */ `
    uniform sampler2D shadeMap; uniform vec4 area; uniform vec3 sunHigh;
    float sunlit(vec3 p, vec3 n){
      vec2 q=(p.xz+n.xz*4.-area.xy)/area.zw;
      return smoothstep(-2.5,1.5,p.y-texture2D(shadeMap,q).r);
    }
    vec3 light(vec3 p, vec3 n){
      float open=mix(.32,1.,smoothstep(${GROUND}.,${GROUND + 58}.,p.y));
      vec3 l=ambient*open*(.62+.38*n.y);
      l+=sunColor*(1.-night)*max(dot(n,sunHigh),0.)*sunlit(p,n);
      // Street light climbs the first floors.
      l+=night*vec3(1.,.6,.3)*.3*exp(-(p.y-(${GROUND}.))/7.)*(1.-n.y*.5);
      return l;
    }`;

  const seeds = new Float32Array(all.length * 2);
  const towers = new InstancedMesh(
    new BoxGeometry(1, 1, 1),
    new ShaderMaterial({
      uniforms,
      vertexShader: /* glsl */ `
        attribute vec2 seed; varying vec3 wp, lp, size; varying vec3 wn; flat varying vec2 s;
        void main(){
          size=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
          lp=(position+.5)*size; wn=normal; s=seed;
          vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); wp=w.xyz;
          gl_Position=projectionMatrix*viewMatrix*w;
        }`,
      fragmentShader: FACADE(LIT),
    }),
    all.length,
  );
  const m = new Matrix4();
  const q = new Quaternion();
  all.forEach((t, i) => {
    towers.setMatrixAt(i, m.compose(new Vector3(t.x, t.y + t.h / 2, t.z), q, new Vector3(t.w, t.h, t.d)));
    seeds.set([t.kind, t.seed], i * 2);
  });
  towers.geometry.setAttribute('seed', new InstancedBufferAttribute(seeds, 2));
  towers.frustumCulled = false;

  const ground = new Mesh(
    new PlaneGeometry(4000, 3200),
    new ShaderMaterial({
      uniforms,
      vertexShader: 'varying vec3 wp; void main(){ vec4 w=modelMatrix*vec4(position,1.); wp=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: STREETS(LIT),
    }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(150, GROUND, -900);

  const sky = dome();
  const group = new Group();
  group.add(towers, ground, sky);
  return { group, sky };
}

export const DAY_SUN = new Vector3(-0.62, 0.56, 0.5).normalize();

const FACADE = (LIT: string) => /* glsl */ `
varying vec3 wp, lp, size, wn; flat varying vec2 s;
${AIR}
${LIT}
void main(){
  float kind=s.x, id=s.y;
  vec3 n=normalize(wn), V=normalize(cameraPosition-wp);
  vec3 wall=mix(vec3(.20,.19,.18),vec3(.42,.39,.35),fract(id*7.3));
  if(kind>.5&&kind<1.5) wall=mix(vec3(.05,.06,.07),vec3(.13,.14,.15),fract(id*5.1));
  if(kind>2.5&&kind<3.5) wall=mix(vec3(.30,.20,.15),vec3(.46,.40,.34),fract(id*9.7));
  float grime=.78+.3*fbm(vec2(lp.x+lp.z,wp.y*.35)*.35+id*90.);
  vec3 c;
  if(kind>8.5||abs(n.y)>.5){
    // Roofs and plant rooms.
    float g=.75+.5*fbm(wp.xz*.4+id*40.);
    vec3 a=kind>8.5 ? vec3(.24,.245,.25) : vec3(.17,.168,.165);
    vec2 e=min(lp.xz,size.xz-lp.xz);
    float edge=1.-smoothstep(.35,.55,min(e.x,e.y));
    if(n.y>.5) a=mix(a*g,vec3(.3,.29,.28),edge*(kind>8.5?0.:1.));
    else { float f=fract(wp.y*3.2); float w=fwidth(wp.y*3.2); a*=mix(.65+.35*smoothstep(.2,.5,f),.85,clamp(w*1.5,0.,1.)); }
    if(n.y>.5&&kind<8.5) a*=mix(.55,1.,smoothstep(.4,2.2,min(e.x,e.y))+edge);
    c=a*light(wp,n);
  } else {
    float along=abs(n.x)>.5?lp.z:lp.x, wide=abs(n.x)>.5?size.z:size.x;
    float side=abs(n.x)>.5?3.:7.;
    float pitch=kind<.5?3.1:kind<1.5?1.55:kind<2.5?2.6:3.6;
    float floorH=kind<1.5&&kind>.5?3.9:3.2;
    float cols=max(1.,floor(wide/pitch)), rows=max(1.,floor(size.y/floorH));
    vec2 uv=vec2(along/wide*cols, lp.y/size.y*rows), cell=floor(uv), f=fract(uv);
    vec2 w=fwidth(uv); float far=smoothstep(.35,1.1,max(w.x,w.y));
    // Openings: punched, curtain wall, ribbon, balconies.
    vec4 r=kind<.5?vec4(.24,.76,.24,.8):kind<1.5?vec4(.035,.965,.05,.95):kind<2.5?vec4(.0,1.,.34,.86):vec4(.14,.86,.1,.82);
    vec2 aa=w*.75+.004;
    float open=smoothstep(r.x-aa.x,r.x+aa.x,f.x)*(1.-smoothstep(r.y-aa.x,r.y+aa.x,f.x))*smoothstep(r.z-aa.y,r.z+aa.y,f.y)*(1.-smoothstep(r.w-aa.y,r.w+aa.y,f.y));
    if(kind>1.5&&kind<2.5) open=smoothstep(r.z-aa.y,r.z+aa.y,f.y)*(1.-smoothstep(r.w-aa.y,r.w+aa.y,f.y))*(1.-.8*(1.-smoothstep(.02,.02+aa.x*2.,min(f.x,1.-f.x))));
    float cover=(r.y-r.x)*(r.w-r.z);
    open=mix(open,cover,far);
    // Depth of the reveal: shade along the top and one jamb.
    float reveal=1.-.55*(1.-far)*smoothstep(r.w-.14,r.w-.02,f.y)-.25*(1.-far)*(1.-smoothstep(r.x+.02,r.x+.1,f.x));
    vec3 L=light(wp,n);
    vec3 solid=wall*grime*L;
    // Slab lines and balcony shade.
    solid*=1.-.35*(1.-far)*(1.-smoothstep(.0,.05,f.y));
    if(kind>2.5) solid*=1.-.3*(1.-far)*step(f.y,.1);
    // Glass: mostly sky, seen at an angle.
    vec3 R=reflect(-V,n); R.y=abs(R.y)*.7+.02;
    float fres=.06+.94*pow(1.-max(dot(n,V),0.),4.);
    float wob=h2(vec3(cell,id*61.+side));
    vec3 sky=skyAt(normalize(R+vec3(0.,(wob-.5)*.07,0.)));
    vec3 pane=vec3(.018,.022,.026)*L+sky*clamp(fres+(kind>.5&&kind<1.5?.26:.12),0.,1.)*mix(.35,1.,smoothstep(${GROUND}.,0.,wp.y));
    // Rooms: whole floors stay late in offices, single windows at home.
    float home=step(kind,.5)+step(2.5,kind);
    float unit=home>.5?cell.x:floor(cell.x/(2.+floor(fract(id*31.)*4.)));
    float awake=h2(vec3(unit,cell.y,id*97.+side));
    float late=h2(vec3(cell.y,id*13.,2.));
    float share=mix(late>.84?.6:.09,.24,home)*(.5+.8*fract(id*17.));
    float on=step(awake,share);
    float tone=h2(vec3(unit,cell.y+7.,id*53.));
    vec3 lamp=mix(mix(vec3(1.,.50,.19),vec3(1.,.70,.40),tone),mix(vec3(1.,.82,.60),vec3(.80,.90,1.),step(.55,tone)),1.-home);
    float power=(.16+1.25*tone*tone*tone)*mix(.7,1.,home);
    // Ceiling light falls off to the sill; curtains cut part of the window.
    vec2 g=vec2((f.x-r.x)/(r.y-r.x),(f.y-r.z)/(r.w-r.z));
    float room=mix((.35+.9*g.y*g.y)*(home>.5&&h1(vec2(awake*91.,cell.y))>.5?step(.42,abs(g.x-h1(cell))+.2)*.8+.2:1.),.62,far);
    float sum=mix(on,share,smoothstep(.9,2.4,max(w.x,w.y)));
    pane*=reveal; pane+=night*lamp*power*room*sum*.95;
    pane+=(1.-night)*vec3(.02,.018,.015)*on;
    c=mix(solid,pane,open);
    // Shops along the pavement.
    float street=(1.-smoothstep(4.,4.6,lp.y))*step(wp.y,${GROUND + 6}.);
    c+=night*street*step(.35,h2(vec3(floor(along/6.),id,side)))*mix(vec3(1.,.62,.3),vec3(.8,.9,1.),h2(vec3(floor(along/6.),id,1.)))*.22*smoothstep(4.4,1.,lp.y);
  }
  gl_FragColor=vec4(inAir(c,wp),1.);
}`;

const STREETS = (LIT: string) => /* glsl */ `
varying vec3 wp;
${AIR}
${LIT}
// Cars in one lane: x along the road, y across it, in metres.
vec4 cars(float u, float v, float lane, float dir, float density){
  float x=u*dir-time*(9.+3.*h1(vec2(lane,3.)));
  float i=floor(x/11.), f=(fract(x/11.)-.5)*11.;
  float here=step(h1(vec2(i,lane)),density);
  float body=here*smoothstep(2.3,2.1,abs(f))*smoothstep(.95,.85,abs(v));
  return vec4(here,f,body,h1(vec2(i,lane+5.)));
}
vec3 road(vec3 c, float u, float v, float half_, float id, float w){
  float lanes=half_-2.4, lw=lanes/2.;
  for(int k=0;k<4;k++){
    float o=(float(k)-1.5)*lw, dir=k<2?1.:-1.;
    vec4 a=cars(u,v-o,id*8.+float(k),dir,.34);
    vec3 paint=mix(vec3(.55),vec3(.05,.055,.065),step(.45,a.w));
    c=mix(c,paint*light(wp,vec3(0.,1.,0.)),a.z*(1.-smoothstep(1.,3.,w)));
    float dx=a.y, dy=v-o;
    float beam=a.x*exp(-dy*dy*.7)*(smoothstep(1.8,3.,dx)*exp(-(dx-1.8)*.5));
    float head=a.x*exp(-dy*dy*1.4-(dx-2.2)*(dx-2.2)*2.), tail=a.x*exp(-dy*dy*1.4-(dx+2.2)*(dx+2.2)*2.);
    c+=night*(vec3(1.,.9,.74)*(head*3.+beam*.28)+vec3(1.,.05,.02)*tail*2.2);
  }
  return c;
}
void main(){
  vec2 b=vec2(${BLOCK.x}.,${BLOCK.z}.);
  vec2 p=wp.xz+b*.5, i=floor(p/b), q=mod(p,b);
  vec2 e=min(q,b-q); // distance to the middle of each road
  vec2 v=vec2(q.x<b.x*.5?q.x:q.x-b.x, q.y<b.y*.5?q.y:q.y-b.y);
  vec2 rid=vec2(q.x<b.x*.5?i.x:i.x+1., q.y<b.y*.5?i.y:i.y+1.);
  float w=fwidth(wp.x)+fwidth(wp.z);
  bool rx=e.x<${ROAD.x}.-2., rz=e.y<${ROAD.z}.-2.;
  float n=fbm(wp.xz*.25);
  vec3 up=vec3(0.,1.,0.), L=light(wp,up);
  vec3 c;
  if(rx||rz){
    c=vec3(.052,.053,.056)*(.75+.5*n);
    float soft=1.-smoothstep(.3,1.6,w);
    if(!(rx&&rz)){
      float u=rx?wp.z:wp.x, a=rx?v.x:v.y;
      float mid=smoothstep(.22,.1,abs(abs(a)-.25));
      float dash=smoothstep(.16,.06,abs(abs(a)-(rx?3.3:2.3)))*step(.55,fract(u/6.));
      c=mix(c,vec3(.55,.42,.12),mid*soft*.8); c=mix(c,vec3(.5),dash*soft*.8);
      float cross=rx?e.y:e.x, edge=rx?${ROAD.z}.:${ROAD.x}.;
      c=mix(c,vec3(.5),step(edge-.5,cross)*step(cross,edge+2.6)*step(.5,fract(a/1.1))*soft*.85);
    }
    c*=L;
    if(rx&&!rz) c=road(c,wp.z,v.x,${ROAD.x}.,rid.x,w);
    if(rz&&!rx) c=road(c,wp.x,v.y,${ROAD.z}.,rid.y+50.,w);
  } else c=vec3(.2,.195,.19)*(.7+.5*n)*L;
  // Lamp posts every 24 metres, on both kerbs.
  vec2 lu=(fract((wp.zx-vec2(9.,3.))/24.)-.5)*24., la=e-vec2(${ROAD.x}.-1.4,${ROAD.z}.-1.4);
  vec2 d2=lu*lu+la*la;
  c+=night*vec3(1.,.66,.36)*(.34*(exp(-d2.x/34.)+exp(-d2.y/34.))*(rx||rz?.55:1.)+2.*(exp(-d2.x*2.2)*step(${ROAD.z}.,e.y)+exp(-d2.y*2.2)*step(${ROAD.x}.,e.x)));
  gl_FragColor=vec4(inAir(c,wp),1.);
}`;
