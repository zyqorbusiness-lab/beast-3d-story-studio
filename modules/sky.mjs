// Sky: gradient dome, sun disc with bloom-ish halo, procedural cloud deck, horizon haze that
// matches the ocean shader so the waterline dissolves instead of drawing a hard edge.
import * as THREE from 'three';
const srgb = h => new THREE.Color(h).convertSRGBToLinear();

export function buildSky(opt = {}) {
  const O = Object.assign({
    zenith: 0x2f6fa4, mid: 0x7fb0cf, horizon: 0xf3cba0, ground: 0xb98d6a,
    sunDir: new THREE.Vector3(-0.55, 0.34, 0.76).normalize(),
    sunColor: 0xffd9a8, sunSize: 0.9994, cloudCover: 0.52, cloudSpeed: 0.004,
    radius: 2500,
  }, opt);
  const uniforms = {
    uZenith: { value: srgb(O.zenith) }, uMid: { value: srgb(O.mid) }, uHorizon: { value: srgb(O.horizon) },
    uGround: { value: srgb(O.ground) }, uSunDir: { value: O.sunDir.clone() },
    uSunColor: { value: srgb(O.sunColor) }, uSunSize: { value: O.sunSize }, uSunGain: { value: O.sunGain ?? 1.0 },
    uCover: { value: O.cloudCover }, uCloudT: { value: 0 }, uCloudSpeed: { value: O.cloudSpeed },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide, depthWrite: false, toneMapped: false,
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }`,
    fragmentShader: `
      uniform vec3 uZenith, uMid, uHorizon, uGround, uSunColor, uSunDir;
      uniform float uSunSize, uCover, uCloudT, uCloudSpeed, uSunGain;
      varying vec3 vDir;
      float hash(vec2 p){ p = fract(p*vec2(127.1,311.7)); p += dot(p,p+34.5); return fract(p.x*p.y); }
      float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        float a=hash(i), b=hash(i+vec2(1,0)), c=hash(i+vec2(0,1)), d=hash(i+vec2(1,1));
        return mix(mix(a,b,f.x), mix(c,d,f.x), f.y); }
      float fbm(vec2 p){ float s=0.0, a=0.5; for(int i=0;i<6;i++){ s+=a*vnoise(p); p=p*2.07+vec2(11.3,7.1); a*=0.5; } return s; }
      void main(){
        vec3 d = normalize(vDir);
        float y = d.y;
        // vertical gradient, three stops, warm at the horizon
        vec3 col = y > 0.0
          ? mix(mix(uHorizon, uMid, smoothstep(0.0, 0.22, y)), uZenith, smoothstep(0.15, 0.75, y))
          : mix(uHorizon, uGround, smoothstep(0.0, -0.12, y));


        // cloud deck: project the view direction onto a plane above the camera
        if (y > 0.004) {
          vec2 p = d.xz / max(y, 0.012) * 0.55;
          vec2 q = p * 1.0 + vec2(uCloudT * uCloudSpeed * 60.0, uCloudT * uCloudSpeed * 22.0);
          float n = fbm(q * 1.15);
          float n2 = fbm(q * 3.1 + 4.7);
          float cov = uCover;
          float c = smoothstep(0.62 - cov * 0.42, 1.02 - cov * 0.35, n * 0.78 + n2 * 0.30);
          // lit edge: brighter where the cloud faces the sun
          float lit = pow(max(dot(normalize(vec3(d.x, 0.35, d.z)), uSunDir), 0.0), 2.0);
          vec3 cloudCol = mix(uMid * 1.06, uSunColor * 1.25, 0.35 + lit * 0.55);
          float fade = smoothstep(0.004, 0.10, y);          // no clouds glued to the horizon
          col = mix(col, cloudCol, c * fade * 0.92);
        }

        // horizon haze: swallow the waterline
        float haze = smoothstep(0.055, -0.005, y) * smoothstep(-0.10, 0.0, y);
        col = mix(col, uHorizon * 1.02, clamp(haze, 0.0, 1.0) * 0.9);

        // sun disc and halo, added after the haze so the haze cannot swallow it
        float s = max(dot(d, uSunDir), 0.0);
        // angular distance from the sun's centre, in radians, as a fraction of the disc radius
        float r = sqrt(max(0.0, 2.0 * (1.0 - s)));
        float discR = sqrt(max(0.0, 2.0 * (1.0 - uSunSize)));
        float q = r / max(discR, 1e-5);
        // a real disc is not a sticker: soft edge from the air, and limb darkening toward the rim
        float disc = smoothstep(1.06, 0.90, q);
        float limb = pow(max(0.0, 1.0 - 0.85 * q * q), 0.45);
        float halo = pow(s, 900.0) * 2.2 + pow(s, 120.0) * 0.55 + pow(s, 20.0) * 0.22 + pow(s, 5.0) * 0.11;
        col += uSunColor * (disc * (1.1 + 2.0 * limb) + halo) * uSunGain;

        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(O.radius, 64, 32), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  return { mesh, uniforms, update(t) { uniforms.uCloudT.value = t; } };
}
