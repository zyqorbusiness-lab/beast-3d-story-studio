// Studio environment for image-based lighting, adapted from claude-animation-skills (zach-d-films
// engine main.js), MIT License, Copyright (c) 2026 Artem Novitckii. See ATTRIBUTION.md.
import * as THREE from 'three';
export function buildStudioEnv(renderer, opt = {}) {
  const O = Object.assign({ top: 0x9aa6b6, mid: 0xb7c2cf, horizon: 0xe2e6ea, floor: 0x5c6066, key: 3.2, rim: 1.6, fill: 1.0 }, opt);
  const scene = new THREE.Scene();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(20, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, toneMapped: false,
    uniforms: { top: { value: new THREE.Color(O.top) }, mid: { value: new THREE.Color(O.mid) }, horizon: { value: new THREE.Color(O.horizon) }, floorC: { value: new THREE.Color(O.floor) } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = (modelMatrix*vec4(position,1.)).xyz - cameraPosition; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position.z = gl_Position.w; }',
    fragmentShader: 'uniform vec3 top, mid, horizon, floorC; varying vec3 vDir;\nvoid main(){ vec3 d = normalize(vDir); float y = d.y;\nvec3 c = y > 0.0 ? mix(mix(horizon, mid, smoothstep(0.0,0.12,y)), top, smoothstep(0.1,0.8,y)) : mix(horizon, floorC, smoothstep(0.0,-0.08,y));\ngl_FragColor = vec4(c,1.0);\n#include <colorspace_fragment>\n}',
  }));
  scene.add(sky);
  const panel = (w, h, pos, inten) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(inten, inten, inten), side: THREE.DoubleSide }));
    m.position.set(pos[0], pos[1], pos[2]); m.lookAt(0, 0, 0); scene.add(m);
  };
  panel(8, 4, [-6, 8, 6], O.key); panel(4, 10, [9, 3, -2], O.rim); panel(10, 3, [0, 4, -9], O.fill);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const tex = pmrem.fromScene(scene, 0.02).texture;
  pmrem.dispose();
  return tex;
}
