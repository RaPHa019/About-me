// What a camera adds: highlights that bleed, a film curve, a little grain. The phones skip the curve, so
// the apps keep their exact colours: a material that writes alpha 0 is copied to the page as it is.
import {
  AdditiveBlending, BufferGeometry, Camera, Float32BufferAttribute, HalfFloatType, Mesh, NoBlending, NoColorSpace, Scene, ShaderMaterial, Vector2, WebGLRenderTarget, type PerspectiveCamera, type WebGLRenderer,
} from 'three';

const VERT = 'varying vec2 v; void main(){ v=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }';
const LEVELS = 5;

export function lens(renderer: WebGLRenderer) {
  const opts = { type: HalfFloatType, depthBuffer: false } as const;
  const main = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 });
  const chain = Array.from({ length: LEVELS }, () => new WebGLRenderTarget(1, 1, opts));
  main.texture.colorSpace = NoColorSpace;
  const tri = new BufferGeometry().setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const make = (fragmentShader: string, uniforms: ShaderMaterial['uniforms'], add = false) =>
    new ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false, blending: add ? AdditiveBlending : NoBlending, transparent: add });

  const down = make(
    `varying vec2 v; uniform sampler2D t; uniform vec2 px; uniform float first;
    vec3 g(vec2 o){ vec4 c=texture2D(t,v+o*px); if(first<.5) return c.rgb;
      vec3 x=min(c.rgb*c.a,vec3(12.)); float l=max(x.r,max(x.g,x.b)); return x*max(l-.9,0.)/max(l,1e-4); }
    void main(){ gl_FragColor=vec4(g(vec2(0.))*.25+(g(vec2(-1.))+g(vec2(1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.)))*.1875,1.); }`,
    { t: { value: null }, px: { value: new Vector2() }, first: { value: 0 } },
  );
  const up = make(
    `varying vec2 v; uniform sampler2D t; uniform vec2 px; uniform float k;
    vec3 g(float x,float y){ return texture2D(t,v+vec2(x,y)*px).rgb; }
    void main(){ gl_FragColor=vec4((g(0.,0.)*4.+(g(1.,0.)+g(-1.,0.)+g(0.,1.)+g(0.,-1.))*2.+g(1.,1.)+g(-1.,1.)+g(1.,-1.)+g(-1.,-1.))/16.*k,1.); }`,
    { t: { value: null }, px: { value: new Vector2() }, k: { value: 1 } },
    true,
  );
  const print = make(
    `varying vec2 v; uniform sampler2D t,b; uniform float exposure,glow,time;
    vec3 film(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
    vec3 srgb(vec3 c){ return mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c)); }
    float r(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    void main(){
      vec4 s=texture2D(t,v); float a=clamp(s.a,0.,1.);
      vec2 q=v-.5; float edge=1.-dot(q,q)*.5;
      vec3 c=film((s.rgb+texture2D(b,v).rgb*glow)*exposure*edge);
      c=srgb(c);
      c+=(r(v*917.+fract(time))-.5)*.022;
      gl_FragColor=vec4(mix(srgb(clamp(s.rgb,0.,1.)),c,a),1.);
    }`,
    { t: { value: main.texture }, b: { value: chain[0]!.texture }, exposure: { value: 1 }, glow: { value: 0.1 }, time: { value: 0 } },
  );

  const quad = new Mesh(tri, print);
  quad.frustumCulled = false;
  const flat = new Scene();
  flat.add(quad);
  const eye = new Camera();
  const pass = (m: ShaderMaterial, to: WebGLRenderTarget | null) => {
    quad.material = m;
    renderer.setRenderTarget(to);
    renderer.render(flat, eye);
  };

  return {
    exposure: print.uniforms.exposure!,
    glow: print.uniforms.glow!,
    size(w: number, h: number) {
      main.setSize(w, h);
      chain.forEach((c, i) => c.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1))));
    },
    render(scene: Scene, camera: PerspectiveCamera, time: number) {
      renderer.setRenderTarget(main);
      renderer.render(scene, camera);
      renderer.autoClear = false;
      let from = main;
      chain.forEach((to, i) => {
        down.uniforms.t!.value = from.texture;
        down.uniforms.px!.value.set(1 / from.width, 1 / from.height);
        down.uniforms.first!.value = i === 0 ? 1 : 0;
        pass(down, to);
        from = to;
      });
      for (let i = LEVELS - 1; i > 0; i--) {
        up.uniforms.t!.value = chain[i]!.texture;
        up.uniforms.px!.value.set(1 / chain[i]!.width, 1 / chain[i]!.height);
        pass(up, chain[i - 1]!);
      }
      print.uniforms.time!.value = time % 10;
      pass(print, null);
      renderer.autoClear = true;
    },
  };
}
