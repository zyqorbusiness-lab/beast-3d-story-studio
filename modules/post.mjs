// Post chain: bloom, then a single grading pass (lift/gamma/gain, saturation, split tone, vignette,
// grain, slight chromatic aberration) and the colour-space output. One pass, so the chain stays cheap
// enough to render a story short on a laptop.
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';

const GradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uResolution: { value: new THREE.Vector2(1080, 1920) },
    uExposure: { value: 1.0 },
    uContrast: { value: 1.06 },
    uSaturation: { value: 1.04 },
    uLift: { value: new THREE.Color(0.010, 0.008, 0.016) },
    uGain: { value: new THREE.Color(1.03, 1.00, 0.965) },
    uShadowTint: { value: new THREE.Color(0.90, 0.97, 1.06) },
    uHighlightTint: { value: new THREE.Color(1.05, 1.00, 0.94) },
    uVignette: { value: 0.34 },
    uGrain: { value: 0.028 },
    uCA: { value: 0.0012 },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float uTime, uExposure, uContrast, uSaturation, uVignette, uGrain, uCA;
    uniform vec3 uLift, uGain, uShadowTint, uHighlightTint; uniform vec2 uResolution;
    varying vec2 vUv;
    float hash(vec2 p){ p = fract(p * vec2(443.897, 441.423)); p += dot(p, p + 19.19); return fract(p.x * p.y); }
    void main(){
      vec2 uv = vUv; vec2 c = uv - 0.5; float r2 = dot(c, c);
      // slight chromatic aberration, stronger toward the corners
      vec2 off = c * uCA * (0.4 + r2 * 2.4);
      vec3 col;
      col.r = texture2D(tDiffuse, uv + off).r;
      col.g = texture2D(tDiffuse, uv).g;
      col.b = texture2D(tDiffuse, uv - off).b;

      col *= uExposure;
      col = (col - 0.5) * uContrast + 0.5;
      float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(l), col, uSaturation);
      // split tone: cool the shadows, warm the highlights
      col *= mix(uShadowTint, uHighlightTint, smoothstep(0.15, 0.85, l));
      col = col * uGain + uLift;
      // vignette
      col *= 1.0 - uVignette * smoothstep(0.18, 0.95, r2 * 1.9);
      // film grain, animated per frame
      float g = hash(uv * uResolution + fract(uTime) * 137.0) - 0.5;
      col += g * uGrain;
      gl_FragColor = vec4(max(col, 0.0), 1.0);
    }`,
};

export function buildComposer(renderer, scene, camera, opt = {}) {
  const O = Object.assign({ w: 1080, h: 1920, bloom: 0.30, bloomRadius: 0.72, bloomThreshold: 0.86 }, opt);
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  for (const p of (opt.prePasses || [])) composer.addPass(p);
  const bloom = new UnrealBloomPass(new THREE.Vector2(O.w, O.h), O.bloom, O.bloomRadius, O.bloomThreshold);
  composer.addPass(bloom);
  const grade = new ShaderPass(GradeShader);
  grade.uniforms.uResolution.value.set(O.w, O.h);
  composer.addPass(grade);
  composer.addPass(new OutputPass());
  return {
    composer, bloom, grade,
    setSize(w, h) { composer.setSize(w, h); grade.uniforms.uResolution.value.set(w, h); },
    update(t) { grade.uniforms.uTime.value = t; },
    render(t) { grade.uniforms.uTime.value = t; composer.render(); },
  };
}
