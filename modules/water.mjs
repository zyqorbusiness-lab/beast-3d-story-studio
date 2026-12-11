// Ocean: Gerstner waves with analytic normals, per-pixel detail normals, Fresnel sky reflection,
// two-lobe sun specular, crest and hull-contact foam. Built from scratch for this repo.
import * as THREE from 'three';
const srgb = h => new THREE.Color(h).convertSRGBToLinear();

const NOISE = `
  float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
  float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
    float a=hash(i), b=hash(i+vec2(1,0)), c=hash(i+vec2(0,1)), d=hash(i+vec2(1,1));
    return mix(mix(a,b,f.x), mix(c,d,f.x), f.y); }
  float fbm(vec2 p){ float s=0.0, a=0.5; for(int i=0;i<5;i++){ s+=a*vnoise(p); p*=2.03; a*=0.5; } return s; }
`;

export function buildOcean(opt = {}) {
  const O = Object.assign({
    size: 6000, segs: 600,
    // amplitude (m), wavelength (m), direction (radians)
    waveA: [2.35, 0.58, 0.30, 0.15], waveL: [235, 121, 71, 43], waveDir: [0.15, 0.62, -0.42, 1.05],
    speed: 1.0, deep: 0x0a2c3e, shallow: 0x1f6f86, skyLow: 0xffcda4, skyHigh: 0x8fb6d8,
    sunDir: new THREE.Vector3(-0.55, 0.34, 0.76).normalize(), sunColor: 0xffd2a6, foam: true,
  }, opt);
  const uniforms = {
    uTime: { value: 0 }, uDeep: { value: srgb(O.deep) }, uShallow: { value: srgb(O.shallow) },
    uSkyLow: { value: srgb(O.skyLow) }, uSkyHigh: { value: srgb(O.skyHigh) },
    uSunDir: { value: O.sunDir.clone() }, uSunColor: { value: srgb(O.sunColor) },
    uAmp: { value: new THREE.Vector4(...O.waveA) }, uLen: { value: new THREE.Vector4(...O.waveL) },
    uDir: { value: new THREE.Vector4(...O.waveDir) }, uSpeed: { value: O.speed },
    uFoam: { value: O.foam ? 1 : 0 }, uHullXZ: { value: new THREE.Vector2(0, 0) },
    uHullR: { value: 30 }, uCamXZ: { value: new THREE.Vector2(0, 0) },
    uShipDir: { value: new THREE.Vector2(0, 1) }, uShipLen: { value: 120 }, uShipBeam: { value: 19 },
  };
  const geo = new THREE.PlaneGeometry(O.size, O.size, O.segs, O.segs);
  geo.rotateX(-Math.PI / 2);

  const WAVE = `
    uniform float uTime, uSpeed; uniform vec4 uAmp, uLen, uDir;
    // sum of gerstner-ish sine waves; returns height and analytic gradient
    float oceanH(vec2 p, out vec2 grad){
      grad = vec2(0.0); float h = 0.0;
      for (int i = 0; i < 4; i++) {
        float amp = uAmp[i], len = uLen[i], dir = uDir[i];
        float k = 6.283185 / len;
        vec2 d = vec2(cos(dir), sin(dir));
        float f = k * dot(d, p) - sqrt(9.8 * k) * uTime * uSpeed;
        h += amp * sin(f);
        grad += d * (k * amp * cos(f));
      }
      return h;
    }`;

  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `${WAVE}
      varying vec3 vWorld; varying vec2 vXZ; varying float vCrest;
      void main(){
        vec3 pos = position; vec2 g;
        float h = oceanH(pos.xz, g);
        pos.y += h; vCrest = h;
        vec4 wp = modelMatrix * vec4(pos, 1.0); vWorld = wp.xyz; vXZ = pos.xz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: `${WAVE}
      ${NOISE}
      uniform vec3 uDeep, uShallow, uSkyLow, uSkyHigh, uSunColor, uSunDir;
      uniform float uFoam, uHullR, uShipLen, uShipBeam; uniform vec2 uHullXZ, uCamXZ, uShipDir;
      varying vec3 vWorld; varying vec2 vXZ; varying float vCrest;

      vec3 skyColor(vec3 d){
        float y = clamp(d.y * 1.4 + 0.06, 0.0, 1.0);
        return mix(uSkyLow, uSkyHigh, pow(y, 0.75));
      }

      void main(){
        // base normal from the big waves
        vec2 g; oceanH(vXZ, g);
        // detail normals: three short waves + two noise octaves, all analytic in screen space
        float t = uTime;
        vec2 gp = vec2(0.0);
        gp += vec2(cos(0.62), sin(0.62)) * (6.283185/17.0) * 0.055 * cos(6.283185/17.0*dot(vec2(cos(0.62),sin(0.62)),vXZ) - 2.6*t);
        gp += vec2(cos(-0.9), sin(-0.9)) * (6.283185/9.0) * 0.030 * cos(6.283185/9.0*dot(vec2(cos(-0.9),sin(-0.9)),vXZ) - 3.4*t);
        gp += vec2(cos(2.1), sin(2.1)) * (6.283185/5.0) * 0.016 * cos(6.283185/5.0*dot(vec2(cos(2.1),sin(2.1)),vXZ) - 4.6*t);
        vec2 nq = vXZ * 0.9 + vec2(t * 0.35, -t * 0.22);
        float e = 0.35;
        float n0 = fbm(nq), nx = fbm(nq + vec2(e, 0.0)), nz = fbm(nq + vec2(0.0, e));
        gp += vec2(nx - n0, nz - n0) / e * 0.085;

        // Ripples: the small chop that makes water read as water at a grazing angle. The three waves
        // above are metres long, so past a couple of hundred metres they are sub-pixel and the surface
        // turns to glass. These are 1.1 m and 0.45 m, faded by distance so they never alias.
        float dist0 = length(cameraPosition - vWorld);
        float chop = exp(-dist0 / 190.0);
        float k1 = 6.283185 / 1.10, k2 = 6.283185 / 0.45;
        vec2 d1 = vec2(cos(1.35), sin(1.35)), d2 = vec2(cos(-2.4), sin(-2.4));
        // patchy amplitude: a uniform chop reads as corduroy, real wind chop comes in patches
        float windPatch = 0.45 + 0.95 * fbm(vXZ * 0.035 + vec2(t * 0.02, t * 0.01));
        gp += d1 * k1 * 0.0105 * chop * windPatch * cos(k1 * dot(d1, vXZ) - 5.4 * t);
        gp += d2 * k2 * 0.0048 * chop * windPatch * cos(k2 * dot(d2, vXZ) - 7.1 * t);
        // at a grazing angle a slope of the same size tilts the reflected ray much further, so the detail
        // has to be weighted up or the far water looks like a mirror with no surface at all
        float graze = 1.0 + 2.2 * pow(1.0 - clamp(dot(normalize(vec3(-g.x, 1.0, -g.y)), normalize(cameraPosition - vWorld)), 0.0, 1.0), 2.0);
        vec3 N = normalize(vec3(-(g.x + gp.x * graze), 1.0, -(g.y + gp.y * graze)));

        vec3 V = normalize(cameraPosition - vWorld);
        float ndv = max(dot(N, V), 0.0);
        float fres = 0.02 + 0.98 * pow(1.0 - ndv, 5.0);

        // water body: dark in troughs, green-teal on crests, plus light bleeding through thin crests
        float crestT = clamp(vCrest * 1.5 + 0.45, 0.0, 1.0);
        vec3 body = mix(uDeep, uShallow, crestT);
        float sss = pow(clamp(vCrest * 2.4, 0.0, 1.0), 1.6) * pow(max(dot(V, -uSunDir) * 0.5 + 0.5, 0.0), 2.0);
        body += uShallow * sss * 0.55;

        vec3 R = reflect(-V, N);
        R.y = abs(R.y);
        vec3 col = mix(body, skyColor(R), clamp(fres, 0.0, 0.92));

        // sun: tight glint + broad sheen
        vec3 H = normalize(uSunDir + V);
        float ndh = max(dot(N, H), 0.0);
        float glint = pow(ndh, 900.0) * 6.0 + pow(ndh, 90.0) * 0.55 + pow(ndh, 12.0) * 0.06;
        col += uSunColor * glint;

        if (uFoam > 0.5) {
          float dist = length(cameraPosition - vWorld);
          float fade = smoothstep(2200.0, 300.0, dist);

          // domain-warped noise: filaments and lace instead of round blobs
          vec2 w = vec2(fbm(vXZ * 0.11 + vec2(t * 0.03, 0.0)), fbm(vXZ * 0.11 + vec2(5.2, -t * 0.03)));
          // two scales: broad lace far away, finer structure up close, blended by camera distance so
          // close-ups never read as soft blobs and distant water never reads as static
          float coarse = fbm(vXZ * 0.16 + w * 1.7 + vec2(t * 0.05, -t * 0.03));
          float fine = fbm(vXZ * 1.05 + w * 0.55 + vec2(t * 0.21, -t * 0.13));
          float nearW = smoothstep(700.0, 70.0, dist);
          float field = mix(coarse, coarse * 0.52 + fine * 0.48, nearW);
          float lace = smoothstep(0.50, 0.78, field);

          // crest foam: only on the tops of the swell
          float swell = fbm(vXZ * 0.09 + vec2(t * 0.04, -t * 0.03));
          float crestMask = smoothstep(0.34, 0.60, vCrest + (swell - 0.5) * 0.20);
          float crest = crestMask * lace;

          // collar hugging the hull, and a breaking crest at the stem
          vec2 rel0 = vXZ - uHullXZ;
          float along0 = dot(rel0, uShipDir), across0 = dot(rel0, vec2(-uShipDir.y, uShipDir.x));
          float el = length(vec2(across0 / (uShipBeam * 0.58), along0 / (uShipLen * 0.50)));
          float collar = smoothstep(1.20, 0.98, el);
          float ring = collar * mix(0.55, 1.0, smoothstep(0.22, 0.60, field));
          float bowBand = smoothstep(0.0, 0.55, along0 / (uShipLen * 0.5)) * smoothstep(1.5, 1.0, el);
          float bowWave = bowBand * smoothstep(0.30, 0.62, field) * 0.95;

          // wake: a widening churn behind the stern plus two diverging arms
          vec2 rel = vXZ - uHullXZ;
          float along = dot(rel, uShipDir);                       // + ahead of the ship, - astern
          float across = dot(rel, vec2(-uShipDir.y, uShipDir.x));
          float astern = smoothstep(0.0, -uShipLen * 0.08, along);
          float wWid = uShipBeam * 0.40 + (-along) * 0.26;
          float churn = astern * smoothstep(wWid, wWid * 0.20, abs(across));
          float armW = uShipBeam * 0.28 + (-along) * 0.20;
          float arms = astern * smoothstep(armW * 1.8, armW, abs(abs(across) - (-along) * 0.32));
          // a long, softening trail behind the stern, so the ship leaves something behind it
          float trail = smoothstep(wWid * 1.25, 0.0, abs(across)) * astern * exp(-(-along) / (uShipLen * 1.1));
          float wake = clamp(churn * 1.0 + arms * 0.75 + trail * 1.1, 0.0, 1.0) * smoothstep(0.20, 0.58, field);

          float f = clamp(crest * 0.75 + ring * 0.70 + bowWave * 0.85 + wake * 0.9, 0.0, 1.0) * fade;
          col = mix(col, vec3(0.95, 0.96, 0.97) * (0.70 + 0.40 * fres), clamp(f, 0.0, 0.92));
        }

        // aerial perspective: distant water fades into the sky it reflects
        float dcam = length(cameraPosition - vWorld);
        float haze = smoothstep(900.0, 6000.0, dcam);
        // keep the water's own colour and texture out to the middle distance: a haze that starts at
        // 500 m turns every wide shot into a flat grey band where the sea meets the sky
        col = mix(col, skyColor(normalize(vWorld - cameraPosition)), haze * 0.85);

        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  return {
    mesh, uniforms,
    update(t, hullPos, camPos, yaw = 0) {
      uniforms.uTime.value = t;
      if (hullPos) uniforms.uHullXZ.value.set(hullPos.x, hullPos.z);
      if (camPos) uniforms.uCamXZ.value.set(camPos.x, camPos.z);
      uniforms.uShipDir.value.set(Math.sin(yaw), Math.cos(yaw));
    },
    heightAt(x, z, t) {
      let h = 0; const A = O.waveA, L = O.waveL, D = O.waveDir;
      for (let i = 0; i < 4; i++) {
        const k = 6.28318 / L[i], d = [Math.cos(D[i]), Math.sin(D[i])];
        h += A[i] * Math.sin(k * (d[0] * x + d[1] * z) - Math.sqrt(9.8 * k) * t * O.speed);
      }
      return h;
    },
  };
}
export { srgb };
