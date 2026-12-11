// Procedural freighter. Parametric: change the numbers, get a different ship.
// Lofted hull from cross-sections, sheer line, bulwark, superstructure with lit windows,
// container bays with corrugated sides, railings, funnel, mast, cranes.
import * as THREE from 'three';
import {steelTextures} from './textures.mjs';

const srgb = h => new THREE.Color(h).convertSRGBToLinear();
const smooth01 = x => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

// Hull plating: horizontal strakes, vertical butt welds, pitting and streaks, drawn into a canvas
// and used as a bump map. The uv of the lofted shell is (station, height), so lines drawn along u
// at constant v land as strakes running the length of the ship.
function hullPlateTexture(seed = 5) {
  const S = 1024;
  const c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d');
  g.fillStyle = '#808080'; g.fillRect(0, 0, S, S);
  let r = seed;
  const rnd = () => { r = (r * 1664525 + 1013904223) % 4294967296; return r / 4294967296; };
  const strakes = 14;
  for (let i = 0; i <= strakes; i++) {
    const y = (i / strakes) * S;
    g.strokeStyle = 'rgba(40,40,40,0.85)'; g.lineWidth = 3.0;
    g.beginPath(); g.moveTo(0, y); g.lineTo(S, y); g.stroke();
    g.strokeStyle = 'rgba(215,215,215,0.35)'; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(0, y + 2.4); g.lineTo(S, y + 2.4); g.stroke();
  }
  const butts = 26;
  for (let i = 0; i <= butts; i++) {
    const x = (i / butts) * S + (rnd() - 0.5) * 6;
    g.strokeStyle = 'rgba(60,60,60,0.55)'; g.lineWidth = 2.0;
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x, S); g.stroke();
  }
  for (let i = 0; i < 2400; i++) {           // pitting and streaks
    const x = rnd() * S, y = rnd() * S, w = 1 + rnd() * 3, h = 2 + rnd() * 40;
    g.fillStyle = `rgba(${rnd() < 0.5 ? 30 : 220},${rnd() < 0.5 ? 30 : 220},${rnd() < 0.5 ? 30 : 220},${0.04 + rnd() * 0.10})`;
    g.fillRect(x, y, w, h);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}


// Hull graphics: a generic class marking and a draught scale, drawn into canvases and laid on the shell
// as thin decals. Deliberately not a vessel name or an IMO number: those are real-world identifiers and
// this hull is a recreation, so it carries nothing that could be mistaken for the identity of a real ship.
// Without a scale cue a 120 m hull still reads as a toy, which is what the draught marks are for.
function markingTexture() {
  const W = 1024, H = 256;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.clearRect(0, 0, W, H);
  g.fillStyle = '#f2f0ea';
  g.font = 'bold 78px Helvetica, Arial, sans-serif';
  g.textBaseline = 'middle';
  g.fillText('CONTAINER SHIP', 24, 104);
  g.font = '40px Helvetica, Arial, sans-serif';
  g.fillStyle = 'rgba(240,238,232,0.80)';
  g.fillText('3D RECREATION', 26, 186);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
function draughtTexture() {
  const W = 256, H = 1024;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.clearRect(0, 0, W, H);
  g.fillStyle = '#eceae2';
  g.font = 'bold 96px Helvetica, Arial, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 1; i <= 9; i++) {
    const y = H - (i / 10) * H;
    g.fillText(String(i), W * 0.5, y);
    g.fillRect(W * 0.1, y - 40, W * 0.22, 6);
  }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}

export function buildFreighter(opt = {}) {
  const O = Object.assign({
        length: 120, beam: 19, depth: 9.5, stations: 56, sectionPts: 14,
    sheer: 3.2, bowTaper: 2.4, sternTaper: 1.6, flare: 0.45, bowRake: 0.09, bottomWidth: 0.62,
    containers: { bays: 7, rows: 4, tiers: 5, colours: [0x2f5d7a, 0x8c3a2f, 0x3f6b3a, 0xb08a3c, 0x6b6f74] },
    rust: 0.35,
  }, opt);

  const L = O.length, B = O.beam, D = O.depth;
  const halfBeam = B / 2;
  const yDeck = t => D + O.sheer * Math.pow(Math.abs(2 * t - 1), 2);
  // half breadth at station t and height h (0 keel, 1 deck)
  // Section shape from keel (h=0) to deck (h=1): a flat bottom, a rounded bilge, then near-vertical
  // sides with a little flare above the waterline. A knife keel reads as a yacht, not a freighter.
  const sectionShape = h => {
    const bottom = O.bottomWidth;
    const bilge = smooth01((h - 0.02) / 0.42);          // rounded turn of the bilge
    const topside = smooth01((h - 0.80) / 0.20);        // slight flare at the sheer
    return bottom + (1 - bottom) * bilge + O.flare * 0.08 * topside;
  };
  const halfWidth = (t, h) => {
    const tb = Math.pow(Math.abs(2 * t - 1), 1.0);
    let taper;
    if (t < 0.5) taper = 1 - Math.pow(tb, O.bowTaper) * 0.90;       // fine bow
    else taper = 1 - Math.pow(tb, O.sternTaper) * 0.62;             // fuller stern
    return halfBeam * taper * sectionShape(h);
  };
  // raked stem: the deck-level bow stands further forward than the keel
  const zAt = (t, h) => (t - 0.5) * L - O.bowRake * L * h * Math.pow(Math.max(0, 0.5 - t) * 2, 2);
  const yAt = (t, h) => yDeck(t) * h - D * 0.22 * (1 - h) * 0;      // keel sits at 0
  // keel: h=0 -> y=0 ; deck: h=1 -> yDeck(t). straight in between with slight rocker
  const yHull = (t, h) => h * yDeck(t) - 0.9 * Math.sin(Math.PI * h) * (1 - h) * 0;

  // ---- hull surface (lofted grid, mirrored) ----
  const S = O.stations, P = O.sectionPts;
  const pos = [], idx = [], uv = [];
  for (let i = 0; i <= S; i++) {
    const t = i / S;
    for (let j = 0; j <= P; j++) {
      const h = j / P;
      const x = halfWidth(t, h);
      const y = yHull(t, h);
      const z = zAt(t, h);
      pos.push(-x, y, z, x, y, z);
      uv.push(t, h, t, h);
    }
  }
  const row = (P + 1) * 2;
  const bootIdx = [];                      // below the waterline: red boot topping
  for (let i = 0; i < S; i++) {
    for (let j = 0; j < P; j++) {
      const target = (j / P) < 0.17 ? bootIdx : idx;
      for (let sd = 0; sd < 2; sd++) {
        const v00 = i * row + j * 2 + sd;
        const v01 = i * row + (j + 1) * 2 + sd;
        const v10 = (i + 1) * row + j * 2 + sd;
        const v11 = (i + 1) * row + (j + 1) * 2 + sd;
        if (sd === 0) target.push(v00, v01, v11, v00, v11, v10);
        else target.push(v00, v11, v01, v00, v10, v11);
      }
    }
  }
  const hullGeo = new THREE.BufferGeometry();
  hullGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  hullGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const allIdx = idx.concat(bootIdx);
  // The loft parameterisation winds triangles the opposite way to the outward normal, so reverse
  // each triangle before computing normals. Without this the shell renders as black paint.
  for (let k = 0; k < allIdx.length; k += 3) { const t = allIdx[k + 1]; allIdx[k + 1] = allIdx[k + 2]; allIdx[k + 2] = t; }
  hullGeo.setIndex(allIdx);
  hullGeo.computeVertexNormals();
  hullGeo.addGroup(0, idx.length, 0);
  hullGeo.addGroup(idx.length, bootIdx.length, 1);

  const plate = steelTextures(3);
  for (const m of [plate.rough, plate.color]) { m.wrapS = m.wrapT = THREE.RepeatWrapping; m.repeat.set(6, 2); }
  const seams = hullPlateTexture(5);
  seams.repeat.set(1.6, 1.0);
  const steel = new THREE.MeshStandardMaterial({ color: srgb(0x7b8d9a), roughness: 0.66, metalness: 0.12,
    bumpMap: seams, bumpScale: 2.2, side: THREE.DoubleSide, envMapIntensity: 1.2 });
  const boot = new THREE.MeshStandardMaterial({ color: srgb(0x8c2a1c), roughness: 0.7, metalness: 0.15,
    bumpMap: seams, bumpScale: 2.2, side: THREE.DoubleSide, envMapIntensity: 1.0 });
  const hull = new THREE.Mesh(hullGeo, [steel, boot]);
  hull.castShadow = false; hull.receiveShadow = true;   // self-shadow acne on a curved shell reads as black paint

  const g = new THREE.Group();
  g.add(hull);

  // ---- hull graphics: name forward on the port side, draught scale at the stem ----
  const decal = (tex, w, h, t, hFrac, sideSign) => {
    const x = halfWidth(t, hFrac) * sideSign;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.7, metalness: 0.05,
        depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.position.set(x + sideSign * 0.12, yDeck(t) * hFrac, zAt(t, hFrac));
    m.rotation.y = sideSign > 0 ? Math.PI / 2 : -Math.PI / 2;
    m.renderOrder = 2;
    g.add(m);
    return m;
  };
  const nameTex = markingTexture();
  const draughtTex = draughtTexture();
  for (const sideSign of [-1, 1]) {
    decal(nameTex, 22, 5.5, 0.30, 0.80, sideSign);
    decal(draughtTex, 3.2, 12.5, 0.045, 0.62, sideSign);
  }

  // ---- deck plate ----
  const deckShape = [];
  for (let i = 0; i <= S; i++) { const t = i / S; deckShape.push(new THREE.Vector2(zAt(t, 1), halfWidth(t, 1))); }
  const deckGeo = new THREE.BufferGeometry();
  const dp = [], di = [];
  for (let i = 0; i <= S; i++) {
    const t = i / S, w = halfWidth(t, 1) * 0.985, z = zAt(t, 1), y = yDeck(t);
    dp.push(-w, y, z, w, y, z);
  }
  for (let i = 0; i < S; i++) { const a = i * 2, b = a + 1, c = a + 2, d = a + 3; di.push(a, c, b, b, c, d); }
  deckGeo.setAttribute('position', new THREE.Float32BufferAttribute(dp, 3));
  deckGeo.setIndex(di); deckGeo.computeVertexNormals();
  const deck = new THREE.Mesh(deckGeo, new THREE.MeshStandardMaterial({ color: srgb(0x4c524e), roughness: 0.88, metalness: 0.05, side: THREE.DoubleSide }));
  deck.receiveShadow = true; g.add(deck);

  // ---- bulwark: a thin wall along the deck edge ----
  const bw = [], bwi = [];
  for (let i = 0; i <= S; i++) {
    const t = i / S, w = halfWidth(t, 1), z = zAt(t, 1), y = yDeck(t);
    bw.push(-w, y, z, -w, y + 1.15, z, w, y, z, w, y + 1.15, z);
  }
  for (let i = 0; i < S; i++) {
    const a = i * 4, b = a + 4;
    bwi.push(a, a + 1, b, a + 1, b + 1, b);          // port
    bwi.push(a + 2, b + 2, a + 3, a + 3, b + 2, b + 3); // starboard
  }
  const bwGeo = new THREE.BufferGeometry();
  bwGeo.setAttribute('position', new THREE.Float32BufferAttribute(bw, 3));
  bwGeo.setIndex(bwi); bwGeo.computeVertexNormals();
  g.add(new THREE.Mesh(bwGeo, new THREE.MeshStandardMaterial({ color: srgb(0x2f3d47), roughness: 0.66, metalness: 0.3, roughnessMap: plate.rough, side: THREE.DoubleSide })));

  // ---- superstructure ----
  const house = new THREE.Group();
  const deckY = yDeck(0.72);
  const HOUSE_Z = -L * 0.26;
  const white = new THREE.MeshStandardMaterial({ color: srgb(0xb8b4a6), roughness: 0.58, metalness: 0.06 });
  const dark = new THREE.MeshStandardMaterial({ color: srgb(0x2b2f33), roughness: 0.5, metalness: 0.35 });
  const lit = new THREE.MeshStandardMaterial({ color: srgb(0xffd9a0), emissive: srgb(0xffc978), emissiveIntensity: 1.0, roughness: 0.35 });
  const levels = [{ w: 17, h: 4.6, d: 27, y: 0 }, { w: 16, h: 4.2, d: 23, y: 4.6 }, { w: 20, h: 3.6, d: 13, y: 8.8 }];
  for (const lv of levels) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(lv.w, lv.h, lv.d), white);
    m.position.set(0, deckY + lv.y + lv.h / 2, HOUSE_Z); m.castShadow = true; m.receiveShadow = true; house.add(m);
    const rows = Math.max(2, Math.floor(lv.w / 2.4));
    for (let i = 0; i < rows; i++) {
      for (const side of [-1, 1]) {
        const w = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.72, 0.08), Math.random() < 0.62 ? lit : dark);
        w.position.set(-lv.w / 2 + 1.2 + i * (lv.w - 2.4) / Math.max(1, rows - 1), deckY + lv.y + lv.h * 0.58, HOUSE_Z + side * (lv.d / 2 + 0.02));
        house.add(w);
      }
    }
  }
  g.add(house);

  // ---- containers: corrugated boxes in bays ----
  const contW = 2.44, contH = 2.59, contL = 12.2;
  const corrugate = (w, h, l) => {
    const segs = Math.max(6, Math.round(l / 0.6));
    const geo = new THREE.BoxGeometry(w, h, l, 1, 1, segs);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      if (Math.abs(Math.abs(x) - w / 2) < 1e-4) {
        const rib = Math.round(z / (l / segs));
        p.setX(i, x + (rib % 2 === 0 ? 0.035 : -0.035) * Math.sign(x));
      }
    }
    p.needsUpdate = true; geo.computeVertexNormals();
    return geo;
  };
  const contGeo = corrugate(contW, contH, contL);
  const bayStart = HOUSE_Z + 20, bayGap = 13.4;
  for (let b = 0; b < O.containers.bays; b++) {
    const z = bayStart + b * bayGap;
    if (z > L * 0.40) break;
    for (let r = 0; r < O.containers.rows; r++) {
      for (let t2 = 0; t2 < O.containers.tiers; t2++) {
        if (r === 0 && t2 === O.containers.tiers - 1 && b % 3 === 0) continue; // a gap so the stack is not a slab
        const col = O.containers.colours[(b + r + t2) % O.containers.colours.length];
        const m = new THREE.Mesh(contGeo, new THREE.MeshStandardMaterial({ color: srgb(col), roughness: 0.78, metalness: 0.12 }));
        m.position.set((r - (O.containers.rows - 1) / 2) * (contW + 0.12), deckY + contH / 2 + t2 * contH + 0.1, z);
        m.castShadow = true; m.receiveShadow = true; g.add(m);
      }
    }
  }


  // ---- deck clutter: the things a working ship actually carries ----
  // Sized against the containers: a person is 1.8 m, a bollard is knee height, a ladder rung is
  // 30 cm apart. Without this a close insert has nothing to read as scale.
  const deckSteel = new THREE.MeshStandardMaterial({ color: srgb(0x53585c), roughness: 0.62, metalness: 0.45 });
  const deckRust = new THREE.MeshStandardMaterial({ color: srgb(0x6e4a38), roughness: 0.85, metalness: 0.2 });
  const zAtT = (t) => zAt(Math.min(0.97, Math.max(0.03, t)), 1);

  // hatch covers: raised coamings forward of the container bays
  for (let i = 0; i < 3; i++) {
    const t = 0.90 - i * 0.033;
    const w = halfWidth(t, 1) * 1.5;
    const coaming = new THREE.Mesh(new THREE.BoxGeometry(w, 1.05, 9.2), deckSteel);
    coaming.position.set(0, yAt(t, 1) + 0.52, zAtT(t));
    coaming.castShadow = true; coaming.receiveShadow = true; g.add(coaming);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, 0.22, 8.6), deckRust);
    lid.position.set(0, yAt(t, 1) + 1.16, zAtT(t));
    lid.castShadow = true; g.add(lid);
  }

  // foremast and breakwater: the tallest things on the foredeck, so they clear the bulwark
  {
    const tm = 0.135, wm = halfWidth(tm, 1), zm = zAt(tm, 1), ym = yDeck(tm);
    const fm = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 11, 8), deckSteel);
    fm.position.set(0, ym + 6.4, zm); fm.castShadow = true; g.add(fm);
    const yard = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.12, 0.12), deckSteel);
    yard.position.set(0, ym + 9.6, zm); g.add(yard);
    const breakw = new THREE.Mesh(new THREE.BoxGeometry(wm * 1.3, 1.5, 0.35), deckSteel);
    breakw.position.set(0, ym + 0.75, zm - 3.2); breakw.castShadow = true; g.add(breakw);
  }

  // big shapes that read at distance: a deck crane on the bow deck, a lifeboat on its davits.
  // Anything under about 3 m is invisible from 300 m, which is where the cut's cameras sit.
  {
    const tc = 0.10, zc = zAt(tc, 1), yc = yDeck(tc);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.8, 2.2, 12), deckSteel);
    base.position.set(3.2, yc + 1.1, zc); base.castShadow = true; g.add(base);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.8, 8.5, 10), deckRust);
    post.position.set(3.2, yc + 6.4, zc); post.castShadow = true; g.add(post);
    const jib = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 13), deckRust);
    jib.position.set(3.2, yc + 10.4, zc - 5.0); jib.rotation.x = 0.30; jib.castShadow = true; g.add(jib);
    const hook = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.2, 0.5), dark);
    hook.position.set(3.2, yc + 8.2, zc - 10.6); g.add(hook);

    const tb = 0.30, zb = zAt(tb, 1), yb = yDeck(tb), wb = halfWidth(tb, 1);
    for (const side of [-1, 1]) {
      const boat = new THREE.Mesh(new THREE.CapsuleGeometry(1.1, 5.0, 6, 12), new THREE.MeshStandardMaterial({ color: srgb(0xd8892a), roughness: 0.7, metalness: 0.1 }));
      boat.rotation.z = Math.PI / 2; boat.rotation.y = Math.PI / 2;
      boat.position.set(side * (wb - 1.6), yb + 3.2, zb); boat.castShadow = true; g.add(boat);
      const davit = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.4, 0.35), deckSteel);
      davit.position.set(side * (wb - 0.9), yb + 1.7, zb); g.add(davit);
    }
  }

  // bollards down both sides, in pairs, at the mooring stations
  for (const side of [-1, 1]) {
    for (let i = 4; i < S - 4; i += 9) {
      const t = i / S, w = halfWidth(t, 1) * 0.93, z = zAt(t, 1), y = yDeck(t);
      if (w < 0.9) continue;
      for (const dz of [-0.55, 0.55]) {
        const b = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.24, 0.62, 8), deckSteel);
        b.position.set(side * w, y + 0.31, z + dz); b.castShadow = true; g.add(b);
      }
    }
  }

  // pipe runs along the deck edge
  for (const side of [-1, 1]) {
    for (let i = 6; i < S - 6; i += 2) {
      const t = i / S, w = halfWidth(t, 1) * 0.80, z = zAt(t, 1), y = yDeck(t);
      if (w < 1.0) continue;
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 1.9, 6), deckSteel);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(side * w, y + 0.55, z); g.add(pipe);
    }
  }

  // vents and fan housings on the accommodation roof
  for (let i = 0; i < 5; i++) {
    const v = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 1.5, 10), deckSteel);
    v.position.set(-2.4 + i * 1.2, deckY + 11.4, HOUSE_Z - 1.4); v.castShadow = true; g.add(v);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.16, 10), dark);
    cap.position.set(-2.4 + i * 1.2, deckY + 12.2, HOUSE_Z - 1.4); g.add(cap);
  }

  // access ladders: two rails and real rungs, 30 cm apart
  for (const side of [-1, 1]) {
    const lx = side * 3.1, lz = HOUSE_Z + 3.4;
    for (const dx of [-0.28, 0.28]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 9.0, 0.07), deckSteel);
      rail.position.set(lx + dx, deckY + 4.5, lz); g.add(rail);
    }
    for (let r = 0; r < 28; r++) {
      const rung = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.05, 0.05), deckSteel);
      rung.position.set(lx, deckY + 0.45 + r * 0.30, lz); g.add(rung);
    }
  }

  // deck cargo that is not a container: a drum, a coil, a stack of crates
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 1.5, 12), deckRust);
  drum.position.set(2.6, deckY + 0.75, HOUSE_Z + 12.5); drum.castShadow = true; g.add(drum);
  const coil = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.42, 8, 20), deckSteel);
  coil.rotation.x = Math.PI / 2; coil.position.set(-3.0, deckY + 0.45, HOUSE_Z + 12.5);
  coil.castShadow = true; g.add(coil);
  for (let i = 0; i < 3; i++) {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.2, 1.2), deckRust);
    crate.position.set(0.4 + i * 0.2, deckY + 0.6 + i * 1.2, HOUSE_Z + 16.5);
    crate.rotation.y = 0.1 * i; crate.castShadow = true; g.add(crate);
  }

  // ---- funnel ----
  const funnel = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.4, 6.5, 14), new THREE.MeshStandardMaterial({ color: srgb(0x1f2429), roughness: 0.6, metalness: 0.3 }));
  funnel.position.set(0, deckY + 9.5, -15); funnel.castShadow = true; g.add(funnel);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(2.16, 2.16, 1.1, 14), new THREE.MeshStandardMaterial({ color: srgb(0xc8a24a), roughness: 0.5, metalness: 0.3 }));
  band.position.set(0, deckY + 11.6, -15); g.add(band);

  // ---- mast + cranes ----
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 13, 8), dark);
  mast.position.set(0, deckY + 6.5, 6); g.add(mast);
  for (const side of [-1, 1]) {
    const crane = new THREE.Group();
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 7, 10), new THREE.MeshStandardMaterial({ color: srgb(0xc9b26a), roughness: 0.6, metalness: 0.25 }));
    post.position.y = 3.5; crane.add(post);
    const jib = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 11), new THREE.MeshStandardMaterial({ color: srgb(0xc9b26a), roughness: 0.6, metalness: 0.25 }));
    jib.position.set(0, 7, -4.6); jib.rotation.x = 0.34; crane.add(jib);
    crane.position.set(side * 4.2, deckY, 24); g.add(crane);
  }

  // ---- railings ----
  const railMat = new THREE.MeshStandardMaterial({ color: srgb(0x3a3f42), roughness: 0.55, metalness: 0.45 });
  for (const side of [-1, 1]) {
    for (let i = 0; i <= S; i += 3) {
      const t = i / S, w = halfWidth(t, 1), z = zAt(t, 1), y = yDeck(t);
      if (w < 0.6) continue;
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.0, 5), railMat);
      st.position.set(side * w * 0.99, y + 1.6, z); g.add(st);
    }
  }

  // ---- rust: patches on the hull near the waterline ----
  const rustMat = new THREE.MeshStandardMaterial({ color: srgb(0x6b3a2a), roughness: 0.95, metalness: 0.02 });
  for (let i = 0; i < Math.round(18 * O.rust); i++) {
    const t = 0.08 + Math.random() * 0.84;
    const w = halfWidth(t, 0.28) + 0.03;
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.7 + Math.random() * 1.6, 1.2 + Math.random() * 3.4), rustMat);
    p.position.set((Math.random() < 0.5 ? -1 : 1) * w, yHull(t, 0.3), (t - 0.5) * L);
    g.add(p);
  }

  g.userData.hull = hull;
  g.userData.hullMats = [steel, boot];
  g.userData.plate = plate;
  g.userData.deckY = yDeck;
  g.userData.halfWidth = halfWidth;
  return g;
}

export { srgb };
