// Shot rig: a camera that follows a shot list. Each shot has a time window, a start and end camera
// position and look-at point, an easing curve and optional handheld drift. Cut points are explicit,
// so the edit rhythm (the reference account cuts every 1.17 s) is a data change, not a code change.
import * as THREE from 'three';
import {easeInOut, smooth, shake} from './anim.mjs';

export function buildShotRig(camera, shots, opt = {}) {
  const O = Object.assign({ drift: 1.0, aspect: 9 / 16 }, opt);
  const pos = new THREE.Vector3(), look = new THREE.Vector3();
  let current = null;
  return {
    shots,
    at(t) {
      let shot = shots[shots.length - 1];
      for (const s of shots) { if (t >= s.t0 && t < s.t1) { shot = s; break; } }
      const dur = Math.max(1e-6, shot.t1 - shot.t0);
      const u = Math.min(1, Math.max(0, (t - shot.t0) / dur));
      const e = (shot.ease || easeInOut)(u);
      const from = shot.from, to = shot.to || shot.from;
      pos.lerpVectors(from, to, e);
      look.lerpVectors(shot.lookFrom || shot.lookTo, shot.lookTo, e);
      if (shot.drift !== false && O.drift) {
        const s = shake(t, (shot.driftAmp || 1) * O.drift, shot.seed || 0);
        pos.x += s[0] * (shot.driftScale || 40);
        pos.y += s[1] * (shot.driftScale || 40);
        pos.z += s[2] * (shot.driftScale || 40);
      }
      camera.position.copy(pos);
      if (shot.roll) camera.up.set(Math.sin(shot.roll), Math.cos(shot.roll), 0); else camera.up.set(0, 1, 0);
      const fov = shot.fov || camera.fov;
      if (Math.abs(camera.fov - fov) > 1e-3) { camera.fov = fov; camera.updateProjectionMatrix(); }
      camera.lookAt(look);
      current = shot;
      return shot;
    },
    get shot() { return current; },
  };
}

// Camera setups as functions of the subject, so a different ship or a different scene still frames.
export const CAMERAS = {
  // hero: long lens, subject pushed to the left third, sky above, water below
  hero: (c = [0, 10, 0]) => ({ from: new THREE.Vector3(c[0] - 400, c[1] + 120, c[2] + 300), lookTo: new THREE.Vector3(c[0] + 6, c[1] + 26, c[2]), fov: 28 }),
  // lowWater: camera just above the swell, ship against the sun, horizon in the upper third
  lowWater: (c = [0, 10, 0]) => ({ from: new THREE.Vector3(c[0] - 190, c[1] - 3, c[2] + 215), lookTo: new THREE.Vector3(c[0] + 34, c[1] + 30, c[2]), fov: 30 }),
  // detail: hull and deckhouse insert from outside the hull, not from inside the container stack
  detail: (c = [0, 10, 0]) => ({ from: new THREE.Vector3(c[0] - 128, c[1] + 20, c[2] + 86), lookTo: new THREE.Vector3(c[0] - 30, c[1] + 8, c[2] - 18), fov: 30 }),
  topDown: (c = [0, 10, 0]) => ({ from: new THREE.Vector3(c[0] + 20, c[1] + 260, c[2] + 90), lookTo: new THREE.Vector3(c[0], c[1], c[2]), fov: 36 }),
};
