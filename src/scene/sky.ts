// The air everything sits in: one sky, shared as GLSL by the dome, the city, the streets and the reflections.
import { BackSide, Color, Mesh, ShaderMaterial, SphereGeometry, Vector3 } from 'three';

export const air = {
  top: { value: new Color() },
  mid: { value: new Color() },
  low: { value: new Color() },
  glow: { value: new Color() },
  sun: { value: new Vector3(0.42, 0.03, -1).normalize() },
  sunColor: { value: new Color() },
  ambient: { value: new Color() },
  night: { value: 1 },
  haze: { value: 0.0021 },
  time: { value: 0 },
};

export const AIR = /* glsl */ `
uniform vec3 top, mid, low, glow, sun, sunColor, ambient;
uniform float night, haze, time;
float h1(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float h2(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h1(i),h1(i+vec2(1,0)),f.x), mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float a=.5, s=0.; for(int i=0;i<4;i++){ s+=a*vn(p); p=p*2.03+17.1; a*=.5; } return s; }
vec3 skyAt(vec3 d){
  float y=max(d.y,0.);
  vec3 c=mix(low,mid,smoothstep(0.,.16,y));
  c=mix(c,top,smoothstep(.1,.6,y));
  float a=max(dot(normalize(vec3(d.x,0.,d.z)),normalize(vec3(sun.x,0.,sun.z))),0.);
  // The last light gathers around where the sun went down.
  c+=glow*pow(a,5.)*exp(-y*mix(3.5,11.,night));
  c+=sunColor*(1.-night)*(pow(max(dot(d,sun),0.),900.)*8.+pow(max(dot(d,sun),0.),12.)*.06);
  return c;
}
vec3 clouds(vec3 d, vec3 c){
  if(d.y<.005) return c;
  vec2 p=d.xz/(d.y+.12);
  float n=smoothstep(.5,.86,fbm(p*vec2(.55,1.5)+4.+time*.002));
  float a=max(dot(normalize(vec3(d.x,0.,d.z)),normalize(vec3(sun.x,0.,sun.z))),0.);
  vec3 lit=mix(vec3(1.),mix(mid*.7,low*.9+glow*.8,pow(a,3.)*exp(-d.y*4.)),night);
  return mix(c,lit,n*smoothstep(.01,.12,d.y)*mix(.5,.55,night));
}
vec3 inAir(vec3 c, vec3 p){
  vec3 v=p-cameraPosition; float d=length(v); v/=d;
  // Thicker near the streets than up on the roofs.
  float k=haze*mix(1.35,.7,smoothstep(-60.,60.,p.y));
  float f=1.-exp(-pow(d*k,1.35));
  return mix(c, (skyAt(normalize(vec3(v.x,.03,v.z)))-glow*.35*night*pow(max(dot(v,sun),0.),5.))*mix(.95,.8,night), f);
}`;

export const dome = () =>
  new Mesh(
    new SphereGeometry(1800, 48, 32),
    new ShaderMaterial({
      side: BackSide,
      depthWrite: false,
      uniforms: air,
      vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 d; ${AIR} void main(){ vec3 v=normalize(d); gl_FragColor=vec4(clouds(v,skyAt(v)),1.); }`,
    }),
  );
