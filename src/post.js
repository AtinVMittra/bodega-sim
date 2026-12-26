import * as THREE from 'three';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const quad = (fs, uniforms) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false, toneMapped: false });
const U = (v = null) => ({ value: v });

/** HDR scene → screen-space AO → bloom → lens and film grade. */
export class Post {
  constructor(r, samples = 4) {
    this.r = r; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.mesh.frustumCulled = false; this.scene = new THREE.Scene(); this.scene.add(this.mesh); this.ao = true; this.exposure = 1;
    const hf = { type: THREE.HalfFloatType };
    this.main = new THREE.WebGLRenderTarget(4, 4, { ...hf, samples, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) }); this.aoT = new THREE.WebGLRenderTarget(4, 4, { type: THREE.UnsignedByteType }); this.comp = new THREE.WebGLRenderTarget(4, 4, hf);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.09, 0.55, 1.2);
    this.aoM = quad(/* glsl */`varying vec2 vUv; uniform highp sampler2D tD; uniform mat4 uP,uI; uniform vec2 uS;
      vec3 P(vec2 u){ vec4 q=uI*vec4(vec3(u,texture2D(tD,u).r)*2.-1.,1.); return q.xyz/q.w; }
      void main(){ vec3 p=P(vUv); if(p.z<-60.){ gl_FragColor=vec4(1.); return; } vec2 e=1./uS;
        vec3 a=P(vUv+vec2(e.x,0.))-p,b=p-P(vUv-vec2(e.x,0.)),c=P(vUv+vec2(0.,e.y))-p,d=p-P(vUv-vec2(0.,e.y));
        vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d)); float s=0.,rot=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831;
        for(int i=0;i<18;i++){ float f=(float(i)+.5)/18.,R=mix(.03,.55,f*f),t=rot+float(i)*2.39996; vec2 o=vec2(cos(t),sin(t))*R*.5*vec2(uP[0][0],uP[1][1])/-p.z; if(length(o)>.35) o*=.35/length(o);
          vec3 v=P(vUv+o)-p; float l=length(v)+1e-4; s+=max(0.,dot(n,v/l)-.09-.002*-p.z)*(1.-smoothstep(R*.8,R*2.6+.05,l)); }
        float o=clamp(1.-s/18.*2.5,0.,1.); gl_FragColor=vec4(o,o,o,1.); }`, { tD: U(), uP: U(), uI: U(), uS: U(new THREE.Vector2()) });
    this.cM = quad(/* glsl */`varying vec2 vUv; uniform sampler2D tC,tA; uniform highp sampler2D tD; uniform vec2 uS,uN; uniform float uA;
      float L(vec2 u){ float z=texture2D(tD,u).r; return uN.x*uN.y/(uN.y-z*(uN.y-uN.x)); }
      void main(){ vec3 c=min(texture2D(tC,vUv).rgb,vec3(40.)); float o=1.;
        if(uA>0.){ float z=L(vUv),w=0.; o=0.; for(int i=-2;i<2;i++)for(int j=-2;j<2;j++){ vec2 u=vUv+(vec2(i,j)+.5)/uS; float k=max(1e-3,1.-abs(L(u)-z)/(z*.03+.02)); o+=texture2D(tA,u).r*k; w+=k; } o/=w; o=mix(1.,o,.92); o=mix(o,1.,smoothstep(1.,2.5,max(c.r,max(c.g,c.b)))); }
        gl_FragColor=vec4(c*mix(vec3(o),vec3(1.),0.)*mix(vec3(1.06,1.,.95),vec3(1.),o),1.); }`, { tC: U(), tA: U(), tD: U(), uS: U(new THREE.Vector2()), uN: U(new THREE.Vector2()), uA: U(1) });
    this.fM = quad(/* glsl */`varying vec2 vUv; uniform sampler2D tC; uniform float uE,uT,uV; uniform vec2 uS;
      vec3 aces(vec3 c){ mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); c=a*c; c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.432951)+.238081); return clamp(b*c,0.,1.); }
      float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      void main(){ vec2 q=vUv-.5; float r=dot(q,q); vec2 ca=q*r*.006; vec3 c=vec3(texture2D(tC,vUv+ca).r,texture2D(tC,vUv).g,texture2D(tC,vUv-ca).b);
        c*=uE*(1.-r*uV); c=aces(c*1.35); c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,1.06); c=pow(c,vec3(1./2.2));
        float g=h(gl_FragCoord.xy+fract(uT)*777.)-.5; c+=g*(.028*(1.-c.g)+.006); gl_FragColor=vec4(c,1.); }`, { tC: U(), uE: U(1), uT: U(0), uV: U(0.4), uS: U(new THREE.Vector2()) });
  }
  size(w, h) { this.main.setSize(w, h); this.comp.setSize(w, h); const a = Math.ceil(w / 2), b = Math.ceil(h / 2); this.aoT.setSize(a, b); this.bloom.setSize(w / 2, h / 2); this.aoM.uniforms.uS.value.set(a, b); this.cM.uniforms.uS.value.set(a, b); }
  pass(m, t) { this.mesh.material = m; this.r.setRenderTarget(t); this.r.render(this.scene, this.cam); }
  render(scene, cam, t) {
    const r = this.r; r.setRenderTarget(this.main); r.clear(); r.render(scene, cam); const D = this.main.depthTexture;
    if (this.ao) { const u = this.aoM.uniforms; u.tD.value = D; u.uP.value = cam.projectionMatrix; u.uI.value = cam.projectionMatrixInverse; this.pass(this.aoM, this.aoT); }
    const c = this.cM.uniforms; c.tC.value = this.main.texture; c.tA.value = this.aoT.texture; c.tD.value = D; c.uN.value.set(cam.near, cam.far); c.uA.value = this.ao ? 1 : 0; this.pass(this.cM, this.comp);
    this.bloom.renderToScreen = false; this.bloom.render(r, null, this.comp, 0, false);
    const f = this.fM.uniforms; f.tC.value = this.comp.texture; f.uE.value = this.exposure; f.uT.value = t; this.pass(this.fM, null);
  }
}
