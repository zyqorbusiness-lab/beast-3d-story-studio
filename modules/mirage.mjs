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
    uBand: { value: 0.013 },
    uMirror: { value: 0.62 },
    uCompress: { value: 0.12 },
    uMirrorY: { value: 0.55 },   // line the inverted image is mirrored about (top of the subject)
    uShimmer: { value: 0.0009 },
    uHaze: { value: 0.42 },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uTime, uHorizon, uAmount, uBand, uMirror, uCompress, uShimmer, uHaze, uMirrorY;
    varying vec2 vUv;
    void main(){
      // the hot layer is not a ruler: its edges wander with the air
      float wob = (sin(vUv.x * 9.0 + uTime * 0.9) * 0.5 + sin(vUv.x * 23.0 - uTime * 1.4) * 0.3
                 + sin(vUv.x * 51.0 + uTime * 2.1) * 0.2) * uBand * 0.55;
      float d = vUv.y - (uHorizon + wob);
      float s = exp(-abs(d) / uBand) * uAmount;   // strength right at the waterline
      float dm = vUv.y - uMirrorY;
      // the inverted layer does not end in a straight line: its height wanders along the horizon and it
      // fades out rather than stopping, so the top edge breaks up the way a real inverted image does
      float hgt = uBand * 9.0 * (0.80
                + 0.055 * sin(vUv.x * 11.9 + uTime * 0.33)
                + 0.045 * sin(vUv.x * 27.7 - uTime * 0.62 + 1.7)
                + 0.038 * sin(vUv.x * 59.3 + uTime * 1.07 + 0.4)
                + 0.030 * sin(vUv.x * 133.1 - uTime * 1.83 + 2.6)
                + 0.024 * sin(vUv.x * 211.7 + uTime * 2.6 + 4.1));
      float e = clamp(max(dm, 0.0) / max(hgt, 1e-4), 0.0, 1.0);
      // fine horizontal striations inside the band: a mirage is layered air, not a sheet of glass
      float striate = 0.95 + 0.05 * sin(vUv.y * 190.0 + uTime * 1.7);
      float sm = uAmount * (1.0 - smoothstep(0.62, 1.0, e)) * (1.0 - 0.16 * e) * striate;

      vec2 uv = vUv;
      float w = sin(vUv.y * 260.0 + uTime * 2.3) * 0.6 + sin(vUv.y * 91.0 - uTime * 1.7) * 0.4;
      uv.x += w * uShimmer * max(s, sm);

      float k;
      if (dm > 0.0) {
        // above the subject: an inverted copy of it, mirrored about its own top edge
        uv.y = mix(vUv.y, uMirrorY - dm * uMirror, clamp(sm * 1.25, 0.0, 0.90));
        k = clamp(sm * 1.25, 0.0, 0.90);
      } else {
        // at the waterline: the wet air washes the hull out of contact with the sea
        uv.y = vUv.y + uCompress * s * uBand;
        k = clamp(s * 1.15, 0.0, 0.85);
      }
      vec3 base = texture2D(tDiffuse, vUv).rgb;
      // the inverted image is seen through a column of hot air: it smears vertically and loses
      // contrast with height instead of arriving as a sharp mirrored copy
      vec3 bent;
      if (dm > 0.0) {
        float smear = (0.0025 + 0.010 * e) * uMirror;
        bent = vec3(0.0);
        for (int i = 0; i < 5; i++) {
          float o = (float(i) - 2.0) * 0.5;
          bent += texture2D(tDiffuse, uv + vec2(0.0, o * smear)).rgb;
        }
        bent /= 5.0;
      } else {
        bent = texture2D(tDiffuse, uv).rgb;
      }
      vec3 col = mix(base, bent, k);
      // the inverted layer keeps more of its colour than the waterline wash does
      vec3 haze = vec3(0.88, 0.80, 0.71);
      float hz = (dm > 0.0) ? 0.10 : 0.55;
      col = mix(col, mix(col, haze, hz), k * uHaze);
      // the inverted layer is a real image of the ship, not a wash: keep its contrast and let it
      // sit slightly darker than the sky it is standing in, the way a mirage does
      if (dm > 0.0) {
        // wash the inverted layer toward the sky it is standing in, more of it the higher it goes,
        // and drop its contrast with height so the top of the band melts into the air
        // only where the inverted sample actually differs from the sky does the air get to touch it:
        // washing the whole band would bleach the sunset the band is sitting in
        float content = smoothstep(0.02, 0.12, length(bent - base));
        vec3 air = texture2D(tDiffuse, vec2(vUv.x, min(uMirrorY + hgt + 0.03, 0.99))).rgb;
        col = mix(col, air, (0.10 + 0.26 * e) * k * content);
        float g = dot(col, vec3(0.299, 0.587, 0.114));
        col = mix(vec3(g), col, mix(1.06, 0.74, e * content)) * mix(0.95, 1.0, e * content);
      }
      // the inversion line itself: a thin bright seam where the two images meet
      float seam = exp(-abs(vUv.y - uMirrorY) / (uBand * 0.45));
      col += vec3(0.10, 0.085, 0.06) * seam * uAmount;
      gl_FragColor = vec4(col, 1.0);
    }`,
};

export function buildMirage() {
  const pass = new ShaderPass(MirageShader);
  return {
    pass,
    uniforms: pass.uniforms,
    update(t, horizon, amount, mirrorY) {
      pass.uniforms.uTime.value = t;
      if (horizon !== undefined) pass.uniforms.uHorizon.value = horizon;
      if (amount !== undefined) pass.uniforms.uAmount.value = amount;
      if (mirrorY !== undefined) pass.uniforms.uMirrorY.value = mirrorY;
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

// Screen height of a world point, for anchoring the inversion at the subject's own top edge.
export function projectUvY(camera, p) {
  const v = p.clone().project(camera);
  return (v.y + 1) * 0.5;
}
