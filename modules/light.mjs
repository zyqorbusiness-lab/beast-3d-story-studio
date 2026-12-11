// Light rig: key (sun), rim, cool sky fill and a warm sea bounce, plus a shadow camera fitted to the
// subject. One function, two presets: 'backlit' for hero and turn shots, 'sidelit' for inserts where
// the plating has to read.
import * as THREE from 'three';
const srgb = h => new THREE.Color(h).convertSRGBToLinear();

const PRESETS = {
  backlit: { key: 3.6, keyColor: 0xffd2a2, fill: 0.55, fillColor: 0x9ec4e8, rim: 2.2, rimColor: 0xffe0b4, bounce: 0.55, bounceColor: 0xffb27a },
  sidelit: { key: 3.2, keyColor: 0xffe0bc, fill: 0.95, fillColor: 0xa8c8ee, rim: 1.1, rimColor: 0xffd9a8, bounce: 0.45, bounceColor: 0xffc08a },
};

export function buildLightRig(scene, opt = {}) {
  const O = Object.assign({ preset: 'backlit', sunDir: new THREE.Vector3(0.55, 0.1, -0.83).normalize(),
    target: new THREE.Vector3(0, 12, -40), radius: 160, shadowMap: 2048 }, opt);
  const P = Object.assign({}, PRESETS[O.preset] || PRESETS.backlit, opt.overrides || {});
  const target = new THREE.Object3D();
  target.position.copy(O.target);
  scene.add(target);

  const key = new THREE.DirectionalLight(srgb(P.keyColor), P.key);
  key.position.copy(O.sunDir).multiplyScalar(400).add(O.target);
  key.target = target;
  key.castShadow = true;
  key.shadow.mapSize.set(O.shadowMap, O.shadowMap);
  const sc = key.shadow.camera;
  sc.left = -O.radius; sc.right = O.radius; sc.top = O.radius; sc.bottom = -O.radius;
  sc.near = 1; sc.far = 1400;
  sc.updateProjectionMatrix();
  key.shadow.normalBias = 1.2; key.shadow.bias = -0.0004;
  scene.add(key);

  // rim: from behind the subject, along the sun, gives the edge that separates hull from water
  const rim = new THREE.DirectionalLight(srgb(P.rimColor), P.rim);
  rim.position.copy(O.sunDir).multiplyScalar(-380).add(new THREE.Vector3(0, 60, 0));
  scene.add(rim);

  // sky fill from the opposite side, cool, no shadows
  const fill = new THREE.DirectionalLight(srgb(P.fillColor), P.fill);
  fill.position.set(-O.sunDir.x * 300, 180, -O.sunDir.z * 300);
  scene.add(fill);

  // sea bounce: warm light coming up off the water
  const bounce = new THREE.DirectionalLight(srgb(P.bounceColor), P.bounce);
  bounce.position.set(0, -100, 0);
  scene.add(bounce);

  const hemi = new THREE.HemisphereLight(srgb(P.fillColor), srgb(0x3a4440), 0.55);
  scene.add(hemi);

  return {
    key, rim, fill, bounce, hemi, preset: O.preset,
    update(sunDir) {
      if (sunDir) {
        key.position.copy(sunDir).multiplyScalar(400).add(O.target);
        rim.position.copy(sunDir).multiplyScalar(-380).add(new THREE.Vector3(0, 60, 0));
        fill.position.set(-sunDir.x * 300, 180, -sunDir.z * 300);
      }
    },
  };
}
