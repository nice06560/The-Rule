import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finalizeColorTex(
  canvas: HTMLCanvasElement,
  maxAniso: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export interface ProceduralTextureSet {
  asphalt: THREE.CanvasTexture;
  asphaltBump: THREE.CanvasTexture;
  grass: THREE.CanvasTexture;
  concrete: THREE.CanvasTexture;
  concreteBump: THREE.CanvasTexture;
  buildingFacade: THREE.CanvasTexture;
  facadeBlue4F: THREE.CanvasTexture;
  industrialRoofBlue: THREE.CanvasTexture;
  facadeMaroon4F: THREE.CanvasTexture;
  facadeAdmin3F: THREE.CanvasTexture;
  adminReliefPlaque: THREE.CanvasTexture;
  facadeWorkshop1F: THREE.CanvasTexture;
  roofMetal: THREE.CanvasTexture;
  lightPool: THREE.CanvasTexture;
  handprintDoor: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  footballPitch: THREE.CanvasTexture;
  notebookPages: THREE.CanvasTexture;
  ghostTeacherUniform: THREE.CanvasTexture;
  ghostStudentWhiteUniform: THREE.CanvasTexture;
  ghostStudentShopUniform: THREE.CanvasTexture;
  ghostStudentFemaleUniform: THREE.CanvasTexture;
  ghostBloodLimb: THREE.CanvasTexture;
  ghostShadowFace: THREE.CanvasTexture;
  signCache: Map<string, THREE.CanvasTexture>;
  dispose: () => void;
}

export function createProceduralTextures(maxAniso: number): ProceduralTextureSet {
  const signCache = new Map<string, THREE.CanvasTexture>();

  // 1. Asphalt Road Texture
  const [ac, actx] = makeCanvas(256, 256);
  actx.fillStyle = '#25272d';
  actx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4200; i++) {
    const v = 28 + Math.floor(Math.random() * 24);
    actx.fillStyle = `rgb(${v},${v},${v + 3})`;
    actx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  // Subtle weathered center lane dashes
  actx.fillStyle = 'rgba(210, 182, 118, 0.38)';
  actx.fillRect(124, 18, 8, 92);
  actx.fillRect(124, 146, 8, 92);
  const asphalt = finalizeColorTex(ac, maxAniso, 1, 16);

  // Asphalt Bump (linear)
  const [abc, abctx] = makeCanvas(128, 128);
  abctx.fillStyle = '#808080';
  abctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 2000; i++) {
    const v = 90 + Math.floor(Math.random() * 80);
    abctx.fillStyle = `rgb(${v},${v},${v})`;
    abctx.fillRect(Math.random() * 128, Math.random() * 128, 2, 2);
  }
  const asphaltBump = new THREE.CanvasTexture(abc);
  asphaltBump.wrapS = THREE.RepeatWrapping;
  asphaltBump.wrapT = THREE.RepeatWrapping;
  asphaltBump.repeat.set(2, 24);

  // 2. Night Campus Ground Grass / Earth
  const [gc, gctx] = makeCanvas(256, 256);
  gctx.fillStyle = '#1b231d';
  gctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5500; i++) {
    const r = 20 + Math.floor(Math.random() * 16);
    const g = 30 + Math.floor(Math.random() * 22);
    const b = 22 + Math.floor(Math.random() * 14);
    gctx.fillStyle = `rgb(${r},${g},${b})`;
    gctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 3);
  }
  const grass = finalizeColorTex(gc, maxAniso, 26, 26);

  // 3. Weathered Concrete Slab
  const [cc, cctx] = makeCanvas(256, 256);
  cctx.fillStyle = '#47494f';
  cctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3000; i++) {
    const v = 58 + Math.floor(Math.random() * 26);
    cctx.fillStyle = `rgb(${v},${v},${v + 2})`;
    cctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  cctx.strokeStyle = 'rgba(20, 22, 26, 0.45)';
  cctx.lineWidth = 2;
  cctx.strokeRect(2, 2, 124, 124);
  cctx.strokeRect(130, 2, 124, 124);
  cctx.strokeRect(2, 130, 124, 124);
  cctx.strokeRect(130, 130, 124, 124);
  const concrete = finalizeColorTex(cc, maxAniso, 4, 4);

  const concreteBump = new THREE.CanvasTexture(abc);
  concreteBump.wrapS = THREE.RepeatWrapping;
  concreteBump.wrapT = THREE.RepeatWrapping;
  concreteBump.repeat.set(4, 4);

  // 4. Thai Technical College Building Facade (plaster + recessed dark windows + concrete bands)
  const [fc, fctx] = makeCanvas(512, 256);
  fctx.fillStyle = '#5c5852';
  fctx.fillRect(0, 0, 512, 256);
  // Subtle stucco grain
  for (let i = 0; i < 3500; i++) {
    const v = 80 + Math.floor(Math.random() * 24);
    fctx.fillStyle = `rgba(${v},${v - 2},${v - 5},0.35)`;
    fctx.fillRect(Math.random() * 512, Math.random() * 256, 2, 2);
  }
  // Horizontal floor ledges (2 floors)
  fctx.fillStyle = '#3d3c3a';
  fctx.fillRect(0, 122, 512, 14);
  fctx.fillRect(0, 240, 512, 16);
  fctx.fillRect(0, 0, 512, 12);
  // Windows across 2 stories
  for (let row = 0; row < 2; row++) {
    const wy = row === 0 ? 28 : 150;
    for (let col = 0; col < 6; col++) {
      const wx = 20 + col * 82;
      // Outer window frame
      fctx.fillStyle = '#252830';
      fctx.fillRect(wx, wy, 56, 72);
      // Glass pane (occasional dim warm interior flicker light)
      const lit = (row === 1 && col === 2) || (row === 0 && col === 4);
      fctx.fillStyle = lit ? '#6e5838' : '#131822';
      fctx.fillRect(wx + 4, wy + 4, 48, 64);
      // Mullions
      fctx.fillStyle = '#2f333b';
      fctx.fillRect(wx + 26, wy + 4, 4, 64);
      fctx.fillRect(wx + 4, wy + 34, 48, 4);
    }
  }
  const buildingFacade = finalizeColorTex(fc, maxAniso, 2, 1);

  // 4b. Photo 1 — Industrial Building 4-Story Facade (White plaster + Bright Sky-Blue bands + Strip windows)
  const [ic, ictx] = makeCanvas(512, 512);
  ictx.fillStyle = '#d4dae0';
  ictx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4200; i++) {
    const v = 198 + Math.floor(Math.random() * 24);
    ictx.fillStyle = `rgba(${v},${v + 2},${v + 6},0.28)`;
    ictx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  for (let floor = 0; floor < 4; floor++) {
    const fy = floor * 128;
    // Upper protruding bright sky-cobalt blue horizontal spandrel band (signature Photo 1 feature)
    if (floor < 3) {
      ictx.fillStyle = '#2282e6';
      ictx.fillRect(0, fy + 82, 512, 42);
      // Horizontal dark ventilation slits along upper floors' blue spandrels
      if (floor < 2) {
        ictx.fillStyle = '#15447a';
        for (let sx = 12; sx < 500; sx += 64) {
          ictx.fillRect(sx, fy + 99, 52, 6);
        }
      }
      ictx.fillStyle = '#1458a8';
      ictx.fillRect(0, fy + 122, 512, 6);
    } else {
      // Crisp white ground-floor base skirt
      ictx.fillStyle = '#e2e6ea';
      ictx.fillRect(0, fy + 92, 512, 36);
    }
    // Continuous recessed dark-glass classroom strip windows
    for (let col = 0; col < 8; col++) {
      const wx = 8 + col * 63;
      const wy = fy + 14;
      ictx.fillStyle = '#222a34';
      ictx.fillRect(wx, wy, 56, 62);
      const lit = (floor === 2 && col === 2) || (floor === 1 && col === 5);
      ictx.fillStyle = lit ? '#70848f' : '#121822';
      ictx.fillRect(wx + 3, wy + 3, 50, 56);
      // Fine multi-pane glass mullions
      ictx.fillStyle = '#2d3744';
      ictx.fillRect(wx + 19, wy + 3, 2, 56);
      ictx.fillRect(wx + 36, wy + 3, 2, 56);
      ictx.fillRect(wx + 3, wy + 24, 50, 3);
    }
  }
  const facadeBlue4F = finalizeColorTex(ic, maxAniso, 3, 1);

  // Photo 1 — Deep Royal-Navy Corrugated Metal Roof Fascia Skirt
  const [rbc, rbctx] = makeCanvas(256, 128);
  rbctx.fillStyle = '#203f91';
  rbctx.fillRect(0, 0, 256, 128);
  for (let x = 0; x < 256; x += 8) {
    rbctx.fillStyle = '#152b69';
    rbctx.fillRect(x, 0, 3, 128);
    rbctx.fillStyle = '#3258bd';
    rbctx.fillRect(x + 3, 0, 2, 128);
  }
  rbctx.fillStyle = '#0f204e';
  rbctx.fillRect(0, 118, 256, 10);
  const industrialRoofBlue = finalizeColorTex(rbc, maxAniso, 10, 1);

  // 4c. Photo 2 — Commerce Building 4-Story Facade (Butter-Yellow bands + Pale Blush-Cream walls + Maroon accent)
  const [cc4, cctx4] = makeCanvas(512, 512);
  cctx4.fillStyle = '#dccbc7'; // pale blush-cream corridor walls from Photo 2
  cctx4.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4200; i++) {
    const v = 205 + Math.floor(Math.random() * 20);
    cctx4.fillStyle = `rgba(${v},${v - 14},${v - 18},0.28)`;
    cctx4.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  for (let floor = 0; floor < 4; floor++) {
    const fy = floor * 128;
    // Warm butter-yellow horizontal floor balcony fascia band (exact Photo 2 cadence)
    cctx4.fillStyle = '#e2be64';
    cctx4.fillRect(0, fy + 86, 512, 34);
    // Crisp dark recess shadow slot beneath yellow band
    cctx4.fillStyle = '#6c5124';
    cctx4.fillRect(0, fy + 106, 512, 4);
    cctx4.fillStyle = '#b99342';
    cctx4.fillRect(0, fy + 120, 512, 8);
    // Recessed corridor dark grey louver/grille strip windows above cream parapet
    for (let col = 0; col < 6; col++) {
      const wx = 12 + col * 84;
      const wy = fy + 10;
      cctx4.fillStyle = '#393e46';
      cctx4.fillRect(wx, wy, 72, 46);
      const lit = (floor === 1 && col === 2) || (floor === 2 && col === 4);
      cctx4.fillStyle = lit ? '#8e744e' : '#181e27';
      cctx4.fillRect(wx + 3, wy + 3, 66, 40);
      // Horizontal security grille bars
      cctx4.fillStyle = '#4e5560';
      for (let gy = wy + 10; gy < wy + 40; gy += 8) {
        cctx4.fillRect(wx + 3, gy, 66, 1.5);
      }
      cctx4.fillRect(wx + 24, wy + 3, 2, 40);
      cctx4.fillRect(wx + 48, wy + 3, 2, 40);
    }
    // Lower pale blush-cream parapet panel directly beneath windows
    cctx4.fillStyle = '#d4c0bc';
    cctx4.fillRect(0, fy + 58, 512, 28);
  }
  const facadeMaroon4F = finalizeColorTex(cc4, maxAniso, 3, 1);

  // 4d. Photo 3 — Admin Building 3-Story Golden-Yellow Wing Facade (Yellow slabs + Sage-Cream walls + 3F windows)
  const [adc, adctx] = makeCanvas(512, 384);
  adctx.fillStyle = '#c8c4a8'; // pale warm sage-cream recessed corridor wall
  adctx.fillRect(0, 0, 512, 384);
  for (let i = 0; i < 3200; i++) {
    const v = 186 + Math.floor(Math.random() * 22);
    adctx.fillStyle = `rgba(${v},${v - 4},${v - 22},0.28)`;
    adctx.fillRect(Math.random() * 512, Math.random() * 384, 2, 2);
  }
  for (let floor = 0; floor < 3; floor++) {
    const fy = floor * 128;
    // Signature bright golden-yellow horizontal slab fascia
    adctx.fillStyle = '#e6b122';
    adctx.fillRect(0, fy, 512, 28);
    adctx.fillStyle = '#b88814';
    adctx.fillRect(0, fy + 26, 512, 4);
    // Wide continuous classroom glass windows
    for (let col = 0; col < 5; col++) {
      const wx = 14 + col * 98;
      const wy = fy + 38;
      adctx.fillStyle = '#242a32';
      adctx.fillRect(wx, wy, 82, 58);
      const lit = (floor === 1 && col === 1) || (floor === 0 && col === 3);
      adctx.fillStyle = lit ? '#8e7845' : '#141a22';
      adctx.fillRect(wx + 3, wy + 3, 76, 52);
      adctx.fillStyle = '#38404b';
      adctx.fillRect(wx + 27, wy + 3, 2, 52);
      adctx.fillRect(wx + 53, wy + 3, 2, 52);
      adctx.fillRect(wx + 3, wy + 28, 76, 2);
    }
  }
  const facadeAdmin3F = finalizeColorTex(adc, maxAniso, 2, 1);

  // Photo 3 — Admin Central Gable Terracotta Brown Relief Mural Plaque
  const [rpc, rpctx] = makeCanvas(256, 128);
  rpctx.fillStyle = '#734836';
  rpctx.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 2400; i++) {
    const r = 90 + Math.floor(Math.random() * 44);
    const g = 54 + Math.floor(Math.random() * 30);
    const b = 38 + Math.floor(Math.random() * 24);
    rpctx.fillStyle = `rgb(${r},${g},${b})`;
    rpctx.fillRect(Math.random() * 256, Math.random() * 128, 3, 3);
  }
  // Carved Thai relief border & geometric motif
  rpctx.strokeStyle = '#4e2d20';
  rpctx.lineWidth = 6;
  rpctx.strokeRect(5, 5, 246, 118);
  rpctx.strokeStyle = '#9c6a52';
  rpctx.lineWidth = 3;
  for (let x = 28; x < 230; x += 28) {
    rpctx.beginPath();
    rpctx.arc(x, 64, 14, 0, Math.PI * 2);
    rpctx.stroke();
  }
  const adminReliefPlaque = finalizeColorTex(rpc, maxAniso);

  // 4c. 1-Story Row Workshop Facade (ตึกแถวชั้นเดียว — แผนกโลหะการ / ช่างกล / ก่อสร้าง)
  const [wc, wctx] = makeCanvas(512, 128);
  wctx.fillStyle = '#5e5b54';
  wctx.fillRect(0, 0, 512, 128);
  for (let i = 0; i < 2200; i++) {
    const v = 82 + Math.floor(Math.random() * 24);
    wctx.fillStyle = `rgba(${v},${v - 2},${v - 5},0.32)`;
    wctx.fillRect(Math.random() * 512, Math.random() * 128, 2, 2);
  }
  // Upper transom beam & lower concrete dado skirt
  wctx.fillStyle = '#3a3b3e';
  wctx.fillRect(0, 0, 512, 14);
  wctx.fillStyle = '#474540';
  wctx.fillRect(0, 102, 512, 26);
  // 4 shop-house/workshop row bays per tile with roller shutter doors + transom louvers
  for (let bay = 0; bay < 4; bay++) {
    const bx = bay * 128;
    // Vertical concrete bay divider pier
    wctx.fillStyle = '#424246';
    wctx.fillRect(bx, 0, 10, 128);
    // Upper horizontal louver transom window
    wctx.fillStyle = '#20242c';
    wctx.fillRect(bx + 18, 20, 96, 18);
    wctx.fillStyle = '#343a44';
    for (let ly = 24; ly < 36; ly += 4) {
      wctx.fillRect(bx + 20, ly, 92, 1.5);
    }
    // Wide corrugated steel roller shutter door
    wctx.fillStyle = '#31363f';
    wctx.fillRect(bx + 18, 44, 96, 82);
    for (let sy = 48; sy < 124; sy += 6) {
      wctx.fillStyle = '#242931';
      wctx.fillRect(bx + 20, sy, 92, 2);
      wctx.fillStyle = '#424954';
      wctx.fillRect(bx + 20, sy + 2, 92, 1);
    }
  }
  const facadeWorkshop1F = finalizeColorTex(wc, maxAniso, 2, 1);

  // 5. Corrugated Dome Metal Roof
  const [rc, rctx] = makeCanvas(256, 256);
  rctx.fillStyle = '#3b424c';
  rctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 12) {
    rctx.fillStyle = '#2b313a';
    rctx.fillRect(x, 0, 5, 256);
    rctx.fillStyle = '#4c5562';
    rctx.fillRect(x + 5, 0, 2, 256);
  }
  const roofMetal = finalizeColorTex(rc, maxAniso, 4, 2);

  // 6. Warm Sodium Streetlamp Ground Light Pool (พื้นที่ปลอดภัยใต้แสงเสาไฟ — Rule 01)
  const [sc, sctx] = makeCanvas(512, 512);
  sctx.clearRect(0, 0, 512, 512);
  const cx = 256;
  const cy = 256;
  // Soft realistic warm sodium illumination pool spilling onto asphalt
  const pool = sctx.createRadialGradient(cx, cy, 12, cx, cy, 246);
  pool.addColorStop(0, 'rgba(255, 232, 182, 0.72)');
  pool.addColorStop(0.28, 'rgba(255, 204, 126, 0.44)');
  pool.addColorStop(0.58, 'rgba(245, 166, 76, 0.18)');
  pool.addColorStop(0.84, 'rgba(215, 130, 48, 0.05)');
  pool.addColorStop(1, 'rgba(200, 115, 40, 0)');
  sctx.fillStyle = pool;
  sctx.beginPath();
  sctx.arc(cx, cy, 246, 0, Math.PI * 2);
  sctx.fill();

  // Subtle soft inner bright hotspot directly under the bulb
  const core = sctx.createRadialGradient(cx, cy, 4, cx, cy, 92);
  core.addColorStop(0, 'rgba(255, 246, 224, 0.55)');
  core.addColorStop(1, 'rgba(255, 230, 175, 0)');
  sctx.fillStyle = core;
  sctx.beginPath();
  sctx.arc(cx, cy, 92, 0, Math.PI * 2);
  sctx.fill();

  const lightPool = finalizeColorTex(sc, maxAniso);

  // 7. Black Handprint Door Decal (Rule 04 — ตึกอำนวยการ)
  const [hc, hctx] = makeCanvas(256, 512);
  hctx.fillStyle = '#4e3c2f';
  hctx.fillRect(0, 0, 256, 512);
  hctx.strokeStyle = '#2d2119';
  hctx.lineWidth = 10;
  hctx.strokeRect(16, 16, 224, 480);
  hctx.strokeRect(36, 44, 184, 180);
  hctx.strokeRect(36, 260, 184, 210);
  // Eerie black smudged handprints
  const drawHand = (hx: number, hy: number, rot: number, scale: number) => {
    hctx.save();
    hctx.translate(hx, hy);
    hctx.rotate(rot);
    hctx.scale(scale, scale);
    hctx.fillStyle = 'rgba(8, 7, 9, 0.92)';
    hctx.beginPath();
    hctx.ellipse(0, 12, 22, 26, 0, 0, Math.PI * 2);
    hctx.fill();
    // 5 fingers
    const fingers = [
      [-24, 4, -0.5, 6, 18],
      [-15, -24, -0.15, 6, 26],
      [-3, -30, 0, 6, 30],
      [10, -26, 0.12, 6, 27],
      [20, -16, 0.28, 5, 22],
    ];
    fingers.forEach(([fx, fy, fr, fw, fh]) => {
      hctx.save();
      hctx.translate(fx, fy);
      hctx.rotate(fr);
      hctx.beginPath();
      hctx.ellipse(0, 0, fw, fh * 0.5, 0, 0, Math.PI * 2);
      hctx.fill();
      hctx.restore();
    });
    hctx.restore();
  };
  drawHand(118, 210, -0.22, 1.15);
  drawHand(154, 275, 0.28, 0.95);
  drawHand(92, 315, -0.4, 0.8);
  const handprintDoor = finalizeColorTex(hc, maxAniso);

  // 8. Soft Radial Contact Shadow Disc
  const [shc, shctx] = makeCanvas(128, 128);
  const sgrad = shctx.createRadialGradient(64, 64, 6, 64, 64, 62);
  sgrad.addColorStop(0, 'rgba(0,0,0,0.72)');
  sgrad.addColorStop(0.55, 'rgba(0,0,0,0.32)');
  sgrad.addColorStop(1, 'rgba(0,0,0,0)');
  shctx.fillStyle = sgrad;
  shctx.fillRect(0, 0, 128, 128);
  const contactShadow = finalizeColorTex(shc, maxAniso);

  // 9. Football Field Pitch Markings
  const [pc, pctx] = makeCanvas(512, 512);
  pctx.fillStyle = '#1d3120';
  pctx.fillRect(0, 0, 512, 512);
  // Mowed stripes
  for (let y = 0; y < 512; y += 64) {
    pctx.fillStyle = 'rgba(255,255,255,0.035)';
    pctx.fillRect(0, y, 512, 32);
  }
  pctx.strokeStyle = 'rgba(235, 232, 220, 0.45)';
  pctx.lineWidth = 6;
  pctx.strokeRect(24, 24, 464, 464);
  // Halfway line & center circle
  pctx.beginPath();
  pctx.moveTo(24, 256);
  pctx.lineTo(488, 256);
  pctx.stroke();
  pctx.beginPath();
  pctx.arc(256, 256, 64, 0, Math.PI * 2);
  pctx.stroke();
  // Penalty boxes
  pctx.strokeRect(136, 24, 240, 80);
  pctx.strokeRect(136, 408, 240, 80);
  const footballPitch = finalizeColorTex(pc, maxAniso);

  // 10. Open Mission Notebook Page Texture (สมุดบันทึกภารกิจ)
  const [nc, nctx] = makeCanvas(256, 256);
  nctx.fillStyle = '#efe5cf';
  nctx.fillRect(0, 0, 256, 256);
  // Subtle aged paper vignette along edges
  nctx.strokeStyle = 'rgba(130, 102, 72, 0.45)';
  nctx.lineWidth = 10;
  nctx.strokeRect(5, 5, 246, 246);
  // Crimson header stripe & rule margin
  nctx.fillStyle = '#a63a30';
  nctx.fillRect(20, 22, 216, 12);
  nctx.strokeStyle = 'rgba(180, 74, 62, 0.45)';
  nctx.lineWidth = 2;
  nctx.beginPath();
  nctx.moveTo(42, 40);
  nctx.lineTo(42, 240);
  nctx.stroke();
  // Ruled notebook lines & dark ink writing strokes
  for (let y = 56; y <= 228; y += 18) {
    nctx.strokeStyle = 'rgba(84, 108, 138, 0.35)';
    nctx.lineWidth = 1.5;
    nctx.beginPath();
    nctx.moveTo(20, y);
    nctx.lineTo(236, y);
    nctx.stroke();

    // Stylized handwritten notes
    nctx.fillStyle = 'rgba(34, 30, 28, 0.72)';
    const lineW = 88 + ((y * 37) % 86);
    nctx.fillRect(50, y - 6, lineW, 3);
  }
  // Small streetlamp safety note sketch on corner of page
  nctx.strokeStyle = '#9e332a';
  nctx.lineWidth = 2.5;
  nctx.beginPath();
  nctx.moveTo(192, 220);
  nctx.lineTo(192, 182);
  nctx.lineTo(208, 182);
  nctx.stroke();
  nctx.fillStyle = 'rgba(220, 145, 58, 0.45)';
  nctx.beginPath();
  nctx.moveTo(208, 184);
  nctx.lineTo(196, 220);
  nctx.lineTo(222, 220);
  nctx.closePath();
  nctx.fill();
  const notebookPages = finalizeColorTex(nc, maxAniso);

  // 11. Bloodstained Thai Uniform Ghost Textures (Photo 1 Teacher + Photos 2, 3, 4 Students)
  const paintBloodStains = (ctx: CanvasRenderingContext2D, seedOffset: number, heavy = true) => {
    let s = 1337 + seedOffset * 971;
    const rnd = () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
    // Large dark arterial crimson soak blotches & downward blood drips
    const blotches = heavy ? 11 : 7;
    for (let i = 0; i < blotches; i++) {
      const bx = 24 + rnd() * 208;
      const by = 22 + rnd() * 195;
      const rx = 10 + rnd() * 24;
      const ry = 12 + rnd() * 28;
      const g = ctx.createRadialGradient(bx, by, 2, bx, by, Math.max(rx, ry));
      g.addColorStop(0, 'rgba(92, 6, 8, 0.92)');
      g.addColorStop(0.55, 'rgba(128, 12, 16, 0.72)');
      g.addColorStop(1, 'rgba(105, 10, 12, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(bx, by, rx, ry, (rnd() - 0.5) * 0.8, 0, Math.PI * 2);
      ctx.fill();

      // Downward gravity drip trails
      const drips = 2 + Math.floor(rnd() * 4);
      for (let d = 0; d < drips; d++) {
        const dx = bx + (rnd() - 0.5) * rx * 1.1;
        const len = 18 + rnd() * 68;
        ctx.fillStyle = 'rgba(106, 8, 12, 0.78)';
        ctx.fillRect(dx, by, 2.2 + rnd() * 2.5, len);
      }
    }
    // Fine crimson splatter droplets
    for (let i = 0; i < 65; i++) {
      ctx.fillStyle = rnd() > 0.4 ? 'rgba(118, 10, 14, 0.82)' : 'rgba(68, 4, 6, 0.88)';
      ctx.beginPath();
      ctx.arc(rnd() * 256, rnd() * 256, 1.2 + rnd() * 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  // 11a. Photo 1: Teacher Ghost — Khaki Thai Civil Servant Uniform + Gold Ribbons + Name Tag + Gold Buckle + Blood
  const [gtC, gtCtx] = makeCanvas(256, 256);
  gtCtx.fillStyle = '#9f8f7b'; // authentic Thai khaki civil-servant cloth
  gtCtx.fillRect(0, 0, 256, 256);
  // Subtle fabric weave
  for (let y = 0; y < 256; y += 3) {
    gtCtx.fillStyle = 'rgba(65, 56, 44, 0.14)';
    gtCtx.fillRect(0, y, 256, 1);
  }
  // Center shirt placket & buttons (front is centered around x = 128 on CylinderGeometry UV)
  gtCtx.fillStyle = '#8b7b68';
  gtCtx.fillRect(120, 0, 16, 210);
  for (let by = 38; by <= 186; by += 36) {
    gtCtx.fillStyle = '#685b4c';
    gtCtx.beginPath();
    gtCtx.arc(128, by, 4, 0, Math.PI * 2);
    gtCtx.fill();
  }
  // Left & Right chest flap pockets
  gtCtx.strokeStyle = '#6c5d4c';
  gtCtx.lineWidth = 2;
  gtCtx.strokeRect(72, 86, 40, 44);
  gtCtx.strokeRect(144, 86, 40, 44);
  // Black & gold civil servant name badge (right chest)
  gtCtx.fillStyle = '#18181c';
  gtCtx.fillRect(74, 68, 36, 11);
  gtCtx.strokeStyle = '#d8b24c';
  gtCtx.strokeRect(74, 68, 36, 11);
  // Colorful yellow-blue-white service ribbon bar (left chest, Photo 1 detail)
  gtCtx.fillStyle = '#f2c938';
  gtCtx.fillRect(144, 64, 42, 14);
  gtCtx.fillStyle = '#2e5eb8';
  gtCtx.fillRect(156, 64, 14, 14);
  gtCtx.fillStyle = '#e8ecf2';
  gtCtx.fillRect(148, 64, 4, 14);
  gtCtx.fillRect(174, 64, 4, 14);
  gtCtx.fillStyle = '#50348c';
  gtCtx.fillRect(144, 71, 42, 7);
  // Khaki waist belt + shiny gold Garuda buckle
  gtCtx.fillStyle = '#82735f';
  gtCtx.fillRect(0, 212, 256, 24);
  gtCtx.fillStyle = '#dfb548';
  gtCtx.fillRect(114, 210, 28, 28);
  paintBloodStains(gtCtx, 1, true);
  const ghostTeacherUniform = finalizeColorTex(gtC, maxAniso);

  // 11b. Photo 2: Male Student Ghost — White Short-Sleeve Shirt + Blue Monogram + Black Belt + Heavy Blood
  const [gswC, gswCtx] = makeCanvas(256, 256);
  gswCtx.fillStyle = '#dfe2e8'; // crisp white technical student shirt
  gswCtx.fillRect(0, 0, 256, 256);
  // Subtle shirt shadows & collar V
  gswCtx.fillStyle = '#c8ccd4';
  gswCtx.fillRect(121, 0, 14, 216);
  gswCtx.fillStyle = '#2d4e9c'; // embroidered blue Thai initials on right chest
  gswCtx.fillRect(82, 74, 22, 6);
  gswCtx.strokeStyle = '#bec3cc';
  gswCtx.lineWidth = 2;
  gswCtx.strokeRect(146, 78, 38, 44);
  // Black student belt + brass buckle
  gswCtx.fillStyle = '#181a20';
  gswCtx.fillRect(0, 216, 256, 24);
  gswCtx.fillStyle = '#b99344';
  gswCtx.fillRect(116, 214, 24, 26);
  paintBloodStains(gswCtx, 2, true);
  const ghostStudentWhiteUniform = finalizeColorTex(gswC, maxAniso);

  // 11c. Photo 3: Male Vocational Shop Ghost — Brown SWTC Shop Shirt + Orange Circular Emblem + Yellow Text + Blood
  const [gssC, gssCtx] = makeCanvas(256, 256);
  gssCtx.fillStyle = '#6f4e43'; // authentic SWTC brown technical shop shirt
  gssCtx.fillRect(0, 0, 256, 256);
  // Dark grey undershirt peek at top collar
  gssCtx.fillStyle = '#5c6066';
  gssCtx.beginPath();
  gssCtx.moveTo(108, 0);
  gssCtx.lineTo(148, 0);
  gssCtx.lineTo(128, 36);
  gssCtx.closePath();
  gssCtx.fill();
  // Button placket
  gssCtx.fillStyle = '#5b3f36';
  gssCtx.fillRect(122, 24, 12, 232);
  for (let by = 52; by <= 212; by += 42) {
    gssCtx.fillStyle = '#c6c0b8';
    gssCtx.beginPath();
    gssCtx.arc(128, by, 3.5, 0, Math.PI * 2);
    gssCtx.fill();
  }
  // Yellow embroidered department text on right chest
  gssCtx.fillStyle = '#e5b338';
  gssCtx.fillRect(76, 68, 30, 8);
  // Iconic golden-orange circular SWTC emblem on left chest pocket (Photo 3!)
  gssCtx.strokeStyle = '#54382f';
  gssCtx.lineWidth = 2;
  gssCtx.strokeRect(145, 72, 42, 46);
  gssCtx.fillStyle = '#e69828';
  gssCtx.beginPath();
  gssCtx.arc(166, 95, 14, 0, Math.PI * 2);
  gssCtx.fill();
  gssCtx.strokeStyle = '#9e471c';
  gssCtx.lineWidth = 2;
  gssCtx.stroke();
  paintBloodStains(gssCtx, 3, true);
  const ghostStudentShopUniform = finalizeColorTex(gssC, maxAniso);

  // 11d. Photo 4: Female Student Ghost — White Vocational Blouse + Brass Pin + Silver Buttons + Black Belt + Blood
  const [gsfC, gsfCtx] = makeCanvas(256, 256);
  gsfCtx.fillStyle = '#e3e2ec'; // crisp slightly lavender-white female blouse from Photo 4
  gsfCtx.fillRect(0, 0, 256, 256);
  gsfCtx.fillStyle = '#cfceda';
  gsfCtx.fillRect(122, 0, 12, 214);
  // Silver metallic blouse buttons
  for (let by = 58; by <= 182; by += 42) {
    gsfCtx.fillStyle = '#b4bac4';
    gsfCtx.beginPath();
    gsfCtx.arc(128, by, 5, 0, Math.PI * 2);
    gsfCtx.fill();
  }
  // Round brass pin on right chest (Photo 4 detail)
  gsfCtx.fillStyle = '#b98b34';
  gsfCtx.beginPath();
  gsfCtx.arc(92, 68, 7, 0, Math.PI * 2);
  gsfCtx.fill();
  // Black leather belt + rectangular bronze-brass buckle
  gsfCtx.fillStyle = '#18181e';
  gsfCtx.fillRect(0, 214, 256, 26);
  gsfCtx.fillStyle = '#9c7d48';
  gsfCtx.fillRect(112, 212, 32, 28);
  paintBloodStains(gsfCtx, 4, true);
  const ghostStudentFemaleUniform = finalizeColorTex(gsfC, maxAniso);

  // 11e. Pale Ashy Blood-Streaked Limbs & Hands
  const [glC, glCtx] = makeCanvas(128, 128);
  glCtx.fillStyle = '#b6a89e';
  glCtx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 24; i++) {
    glCtx.fillStyle = i % 2 === 0 ? 'rgba(112, 10, 14, 0.78)' : 'rgba(72, 6, 8, 0.85)';
    glCtx.fillRect((i * 19) % 120, 48 + ((i * 23) % 78), 3 + (i % 5), 14 + (i % 24));
  }
  // Darker bloody hands/ankles toward bottom edge
  const handGrad = glCtx.createLinearGradient(0, 74, 0, 128);
  handGrad.addColorStop(0, 'rgba(98, 8, 12, 0)');
  handGrad.addColorStop(1, 'rgba(84, 6, 10, 0.86)');
  glCtx.fillStyle = handGrad;
  glCtx.fillRect(0, 74, 128, 54);
  const ghostBloodLimb = finalizeColorTex(glC, maxAniso);

  // 11f. Shadowy Obscured Ghost Face (หน้าจะเป็นเงาๆ — smoky dark shadow over face, eerie hollow gloom)
  const [gfC, gfCtx] = makeCanvas(128, 128);
  gfCtx.fillStyle = '#141318';
  gfCtx.fillRect(0, 0, 128, 128);
  const faceVoid = gfCtx.createRadialGradient(64, 62, 6, 64, 62, 58);
  faceVoid.addColorStop(0, 'rgba(4, 3, 6, 0.98)');
  faceVoid.addColorStop(0.55, 'rgba(16, 14, 20, 0.92)');
  faceVoid.addColorStop(1, 'rgba(42, 36, 40, 0.88)');
  gfCtx.fillStyle = faceVoid;
  gfCtx.fillRect(0, 0, 128, 128);
  // Subtle hollow eye shadows & dark blood trickle below chin
  gfCtx.fillStyle = 'rgba(0, 0, 0, 0.95)';
  gfCtx.beginPath();
  gfCtx.ellipse(48, 54, 9, 6, 0, 0, Math.PI * 2);
  gfCtx.ellipse(80, 54, 9, 6, 0, 0, Math.PI * 2);
  gfCtx.fill();
  gfCtx.fillStyle = 'rgba(88, 6, 10, 0.72)';
  gfCtx.fillRect(58, 88, 4, 38);
  gfCtx.fillRect(68, 92, 3, 32);
  const ghostShadowFace = finalizeColorTex(gfC, maxAniso);

  return {
    asphalt,
    asphaltBump,
    grass,
    concrete,
    concreteBump,
    buildingFacade,
    facadeBlue4F,
    industrialRoofBlue,
    facadeMaroon4F,
    facadeAdmin3F,
    adminReliefPlaque,
    facadeWorkshop1F,
    roofMetal,
    lightPool,
    handprintDoor,
    contactShadow,
    footballPitch,
    notebookPages,
    ghostTeacherUniform,
    ghostStudentWhiteUniform,
    ghostStudentShopUniform,
    ghostStudentFemaleUniform,
    ghostBloodLimb,
    ghostShadowFace,
    signCache,
    dispose: () => {
      asphalt.dispose();
      asphaltBump.dispose();
      grass.dispose();
      concrete.dispose();
      concreteBump.dispose();
      buildingFacade.dispose();
      facadeBlue4F.dispose();
      industrialRoofBlue.dispose();
      facadeMaroon4F.dispose();
      facadeAdmin3F.dispose();
      adminReliefPlaque.dispose();
      facadeWorkshop1F.dispose();
      roofMetal.dispose();
      lightPool.dispose();
      handprintDoor.dispose();
      contactShadow.dispose();
      footballPitch.dispose();
      notebookPages.dispose();
      ghostTeacherUniform.dispose();
      ghostStudentWhiteUniform.dispose();
      ghostStudentShopUniform.dispose();
      ghostStudentFemaleUniform.dispose();
      ghostBloodLimb.dispose();
      ghostShadowFace.dispose();
      signCache.forEach((t) => t.dispose());
      signCache.clear();
    },
  };
}

export function createBuildingSignTexture(
  titleTh: string,
  subtitleEn: string,
  maxAniso: number,
  cache: Map<string, THREE.CanvasTexture>,
): THREE.CanvasTexture {
  const key = `${titleTh}|${subtitleEn}`;
  const existing = cache.get(key);
  if (existing) return existing;

  const [c, ctx] = makeCanvas(512, 128);
  ctx.fillStyle = '#181a20';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#b94a3e';
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 500, 116);

  ctx.fillStyle = '#f2eadc';
  ctx.font = 'bold 34px "Noto Sans Thai", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(titleTh, 256, 50);

  ctx.fillStyle = '#c88c7b';
  ctx.font = '600 18px "IBM Plex Mono", monospace';
  ctx.fillText(subtitleEn.toUpperCase(), 256, 94);

  const tex = finalizeColorTex(c, maxAniso);
  cache.set(key, tex);
  return tex;
}

/**
 * Photo-matched royal-blue ribbed gable sign for อาคารวิทยบริการ วิทยาลัยเทคนิคสุวรรณภูมิ.
 */
export function createLibraryGableSignTexture(
  maxAniso: number,
  cache: Map<string, THREE.CanvasTexture>,
): THREE.CanvasTexture {
  const key = '__LIBRARY_GABLE_SIGN__';
  const existing = cache.get(key);
  if (existing) return existing;

  const [c, ctx] = makeCanvas(512, 320);
  // Royal-blue ribbed metal cladding background (#3568ba)
  ctx.fillStyle = '#3568ba';
  ctx.fillRect(0, 0, 512, 320);
  for (let y = 0; y < 320; y += 10) {
    ctx.fillStyle = y % 20 === 0 ? 'rgba(20, 44, 96, 0.24)' : 'rgba(130, 178, 255, 0.12)';
    ctx.fillRect(0, y, 512, 3);
  }
  // Subtle perimeter shadow
  ctx.strokeStyle = 'rgba(22, 42, 86, 0.45)';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 506, 314);

  // Crisp white Thai lettering matching reference photo
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(10, 22, 48, 0.72)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 2;

  ctx.fillStyle = '#f4f7fc';
  ctx.font = 'bold 42px "Noto Sans Thai", sans-serif';
  ctx.fillText('อาคารวิทยบริการ', 256, 138);

  ctx.font = 'bold 36px "Noto Sans Thai", sans-serif';
  ctx.fillText('วิทยาลัยเทคนิคสุวรรณภูมิ', 256, 206);

  const tex = finalizeColorTex(c, maxAniso);
  cache.set(key, tex);
  return tex;
}

/**
 * Photo-matched 5x5 square glass-block window grid for the purple walls of อาคารวิทยบริการ.
 */
export function createLibraryGlassBlockTexture(
  maxAniso: number,
  cache: Map<string, THREE.CanvasTexture>,
): THREE.CanvasTexture {
  const key = '__LIBRARY_GLASS_BLOCK__';
  const existing = cache.get(key);
  if (existing) return existing;

  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#474f5c';
  ctx.fillRect(0, 0, 256, 256);

  const cells = 5;
  const step = 256 / cells;
  for (let row = 0; row < cells; row++) {
    for (let col = 0; col < cells; col++) {
      const x = col * step + 4;
      const y = row * step + 4;
      const s = step - 8;
      ctx.fillStyle = '#687484';
      ctx.fillRect(x, y, s, s);
      ctx.fillStyle = '#8b99ab';
      ctx.fillRect(x + 4, y + 4, s - 10, s - 10);
      ctx.strokeStyle = '#c8d2de';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 2, y + 2, s - 4, s - 4);
    }
  }
  ctx.strokeStyle = '#d8dce2';
  ctx.lineWidth = 5;
  ctx.strokeRect(2.5, 2.5, 251, 251);

  const tex = finalizeColorTex(c, maxAniso);
  cache.set(key, tex);
  return tex;
}

