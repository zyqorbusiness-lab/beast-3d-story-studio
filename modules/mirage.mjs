// Superior mirage: warm air over cold water bends light downward, so distant objects appear lifted
// and an inverted copy of the sky and the sea stacks up above the horizon. This pass does the bend on
// the frame itself, so the inverted band is made of the same sky, water and ship that were rendered,
// not a flipped copy pasted on top.
import * as THREE from 'three';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';

const MirageShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uHorizon: { value: 0.42 },
    uAmount: { value: 1.0 },
    uBand: { value: 0.020 },
    uMirror: { value: 1.0 },
    uCompress: { value: 0.12 },
    uShimmer: { value: 0.0009 },
    uHaze: { value: 0.55 },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uTime, uHorizon, uAmount, uBand, uMirror, uCompress, uShimmer, uHaze;
    varying vec2 vUv;
    void main(){
      float d = vUv.y - uHorizon;
      float s = exp(-abs(d) / uBand) * uAmount;
      vec2 uv = vUv;
      float w = sin(vUv.y * 260.0 + uTime * 2.3) * 0.6 + sin(vUv.y * 91.0 - uTime * 1.7) * 0.4;
      uv.x += w * uShimmer * s;
      if (d > 0.0) {
        // above the line: an inverted copy of what sits below it, lifted over the water
        float src = uHorizon - (vUv.y - uHorizon) * uMirror;
        uv.y = mix(vUv.y, src, clamp(s * 1.25, 0.0, 0.85));
      } else {
        // below the line: the wet air washes out the waterline, so the hull loses contact with the sea
        uv.y = vUv.y + uCompress * s * uBand;
      }
      vec3 base = texture2D(tDiffuse, vUv).rgb;
      vec3 bent = texture2D(tDiffuse, uv).rgb;
      float k = clamp(s * 0.85, 0.0, 0.72);
      vec3 col = mix(base, bent, k);
      vec3 haze = vec3(0.86, 0.78, 0.70);
      col = mix(col, mix(col, haze, 0.55), k * uHaze);
      gl_FragColor = vec4(col, 1.0);
    }`,
};

export function buildMirage() {
  const pass = new ShaderPass(MirageShader);
  return {
    pass,
    uniforms: pass.uniforms,
    update(t, horizon, amount) {
      pass.uniforms.uTime.value = t;
      if (horizon !== undefined) pass.uniforms.uHorizon.value = horizon;
      if (amount !== undefined) pass.uniforms.uAmount.value = amount;
    },
  };
}

export function horizonUv(camera) {
  const fwd = new THREE.Vector3();
  camera.getWorldDirection(fwd); fwd.y = 0;
  if (fwd.lengthSq() < 1e-9) return 0.5;
  fwd.normalize().multiplyScalar(200000).add(camera.position);
  fwd.project(camera);
  return (fwd.y + 1) * 0.5;
}
