import * as THREE from 'three';
import { CHALK_CIRCLES } from './data';
import {
  createBuildingSignTexture,
  createLibraryGableSignTexture,
  createLibraryGlassBlockTexture,
  ProceduralTextureSet,
} from './textures';
import { Aabb2D, GhostVariant } from './types';

export interface WorldInteractable {
  id: string;
  label: string;
  sublabel?: string;
  danger?: boolean;
  position: THREE.Vector3;
  radius: number;
  mesh?: THREE.Object3D;
  beacon?: THREE.Mesh;
  activeEvents: number[]; // empty = always available
}

export interface HazardZone {
  id: string;
  ruleId: number;
  eventId: number;
  centerX: number;
  centerZ: number;
  halfW: number;
  halfD: number;
  safePushX: number;
  safePushZ: number;
  message: string;
}

export interface CampusWorldRefs {
  colliders: Aabb2D[];
  interactables: WorldInteractable[];
  hazards: HazardZone[];
  watcherGroup: THREE.Group;
  roamingGhosts: Record<GhostVariant, THREE.Group>;
  assemblyShadows: THREE.Group[];
  canteenShadows: THREE.Group[];
  scoutShadows: THREE.Group[];
  soccerBall: THREE.Group;
  canteenCardMeshes: Map<number, THREE.Group>;
  gateLeftDoor: THREE.Group;
  gateRightDoor: THREE.Group;
  falseSunriseGlow: THREE.Mesh;
  beaconMesh: THREE.Group;
  streetLights: THREE.PointLight[];
  spinningMachinePart: THREE.Object3D | null;
  chalkRingMeshes: THREE.Mesh[];
  lightConeMeshes: THREE.Mesh[];
  disposables: { geometries: THREE.BufferGeometry[]; materials: THREE.Material[] };
}

export function buildSwtcCampus(
  scene: THREE.Scene,
  textures: ProceduralTextureSet,
  maxAniso: number,
  isSoftwareGl: boolean,
): CampusWorldRefs {
  const colliders: Aabb2D[] = [];
  const interactables: WorldInteractable[] = [];
  const hazards: HazardZone[] = [];
  const assemblyShadows: THREE.Group[] = [];
  const canteenShadows: THREE.Group[] = [];
  const scoutShadows: THREE.Group[] = [];
  const canteenCardMeshes = new Map<number, THREE.Group>();
  const streetLights: THREE.PointLight[] = [];
  const chalkRingMeshes: THREE.Mesh[] = [];
  const lightConeMeshes: THREE.Mesh[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Tune texture tiling for expansive 168-rai (~460m x 540m) estate
  textures.grass.repeat.set(95, 95);
  textures.asphalt.repeat.set(1, 52);
  textures.asphaltBump.repeat.set(2, 64);

  // Shared PBR Materials with distinct roughness/metalness contrast
  const groundMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.grass,
      roughness: 0.94,
      metalness: 0.02,
    }),
  );
  const asphaltMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.asphalt,
      bumpMap: textures.asphaltBump,
      bumpScale: 0.05,
      roughness: 0.88,
      metalness: 0.04,
    }),
  );
  const concreteMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.concrete,
      bumpMap: textures.concreteBump,
      bumpScale: 0.04,
      roughness: 0.82,
      metalness: 0.05,
    }),
  );
  const facadeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.buildingFacade,
      roughness: 0.78,
      metalness: 0.06,
    }),
  );
  const industrialBlue4FMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.facadeBlue4F,
      roughness: 0.72,
      metalness: 0.08,
    }),
  );
  const industrialSkyBlueMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2282e6,
      roughness: 0.56,
      metalness: 0.12,
    }),
  );
  const industrialNavyRoofMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.industrialRoofBlue,
      roughness: 0.42,
      metalness: 0.45,
    }),
  );
  const industrialWhiteWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdce2e8,
      roughness: 0.78,
      metalness: 0.04,
    }),
  );
  const commerceMaroon4FMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.facadeMaroon4F,
      roughness: 0.74,
      metalness: 0.06,
    }),
  );
  const commerceMaroonTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7c2229,
      roughness: 0.6,
      metalness: 0.12,
    }),
  );
  const commerceTerracottaPillarMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7d3225,
      roughness: 0.72,
      metalness: 0.08,
    }),
  );
  const commerceYellowBandMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe2be64,
      roughness: 0.66,
      metalness: 0.06,
    }),
  );
  const commerceCreamWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdfceca,
      roughness: 0.78,
      metalness: 0.04,
    }),
  );
  const admin3FFacadeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.facadeAdmin3F,
      roughness: 0.74,
      metalness: 0.05,
    }),
  );
  const adminGoldYellowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe6b122,
      roughness: 0.58,
      metalness: 0.08,
    }),
  );
  const adminDarkBrownWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x563024,
      roughness: 0.74,
      metalness: 0.06,
    }),
  );
  const adminReliefMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.adminReliefPlaque,
      roughness: 0.76,
      metalness: 0.05,
    }),
  );
  const adminTerracottaRoofMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x8a4530,
      roughness: 0.62,
      metalness: 0.14,
    }),
  );
  const darkGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x101620,
      roughness: 0.24,
      metalness: 0.55,
    }),
  );
  const workshopRow1FMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.facadeWorkshop1F,
      roughness: 0.8,
      metalness: 0.12,
    }),
  );
  const shutterSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b414c,
      roughness: 0.45,
      metalness: 0.62,
    }),
  );
  const roofMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.roofMetal,
      roughness: 0.42,
      metalness: 0.55,
    }),
  );
  const darkSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x262a33,
      roughness: 0.36,
      metalness: 0.78,
    }),
  );
  const trimCrimsonMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x6f2d27,
      roughness: 0.62,
      metalness: 0.14,
    }),
  );
  const woodMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x563f2e,
      roughness: 0.76,
      metalness: 0.05,
    }),
  );
  const warmBulbMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffd296,
      emissive: 0xffa64d,
      emissiveIntensity: 2.3,
      roughness: 0.2,
      metalness: 0.1,
    }),
  );
  const shadowBodyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0c0d11,
      roughness: 0.85,
      metalness: 0.08,
    }),
  );
  const shadowHeadMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1a191f,
      roughness: 0.55,
      metalness: 0.12,
    }),
  );
  const contactShadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    }),
  );
  const contactDiscGeo = trackGeo(new THREE.CircleGeometry(0.75, 16));
  contactDiscGeo.rotateX(-Math.PI / 2);

  // Shared 3D Notebook Materials (used for mission objective notebooks on every desk)
  const pageBlockMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe6dbc4,
      roughness: 0.86,
      metalness: 0.02,
    }),
  );
  const openPageMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.notebookPages,
      emissive: 0x453a28,
      emissiveMap: textures.notebookPages,
      emissiveIntensity: 0.42,
      roughness: 0.78,
      metalness: 0.02,
    }),
  );
  const ribbonMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb5342a,
      emissive: 0x42100c,
      emissiveIntensity: 0.35,
      roughness: 0.52,
      metalness: 0.08,
    }),
  );

  // =========================================================================
  // 1. EXTENDED 168-RAI TERRAIN & WIDE CAMPUS AVENUES (460m x 540m estate)
  // =========================================================================
  const terrain = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1400, 1400, 1, 1)), groundMat);
  terrain.rotation.x = -Math.PI / 2;
  terrain.position.y = 0;
  terrain.receiveShadow = !isSoftwareGl;
  scene.add(terrain);

  const addRoad = (x: number, z: number, w: number, l: number) => {
    const road = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.06, l)), asphaltMat);
    road.position.set(x, 0.03, z);
    road.receiveShadow = !isSoftwareGl;
    scene.add(road);
  };
  // Exact SWTC Satellite Campus Road Network (matching green road map)
  // 1. Lower Main Entrance Spine Road (X = 92, Z = -28..238)
  addRoad(92, 105, 12, 266);
  // 2. Upper Main Spine Road (shifts west to X = 66, Z = -248..-20)
  addRoad(66, -134, 12, 228);
  // 3. Central Horizontal Road (North of Admin/Commerce, South of Chompoo/Faculty Parking)
  addRoad(-31, -24, 258, 9.5);
  // 4. South-Central Horizontal Road (South of Admin/Commerce, North of Flagpole/Library/Welfare)
  addRoad(-31, 72, 258, 9.5);
  // 5. West Vertical Loop Road (West of Admin)
  addRoad(-156, 24, 8.5, 104);
  // 6. Middle Vertical Road (Between Admin & Commerce)
  addRoad(-46, 24, 8.5, 104);
  // 7. Workshop Road 1 (Between Construction & Metallurgy/Machining)
  addRoad(145, -142, 158, 8.5);
  // 8. Workshop Road 2 (Between Metallurgy/Machining & Canteen Dome)
  addRoad(145, -100, 158, 8.5);
  // 9. Canteen Inner Lane (Between Canteen Dome & Food Stalls / Jay Sri)
  addRoad(161, -70, 126, 6.5);
  // 10. Arun Prasert Highway (AH121 / Route 202) outside South Main Gate
  addRoad(0, 258, 860, 16);

  // =========================================================================
  // 2. HELPER: COMPOSITE CAMPUS BUILDING (6-10 distinct parts, scaled for 168 rai)
  // =========================================================================
  const addBuilding = (opts: {
    id: string;
    titleTh: string;
    subtitleEn: string;
    x: number;
    z: number;
    w: number;
    h: number;
    d: number;
    signFace: 'south' | 'north' | 'east' | 'west';
    floors?: 1 | 2 | 4;
    facadeMatOverride?: THREE.MeshStandardMaterial;
    fasciaMatOverride?: THREE.MeshStandardMaterial;
    rowBays?: number;
  }) => {
    const group = new THREE.Group();
    group.position.set(opts.x, 0, opts.z);
    const activeFacadeMat = opts.facadeMatOverride ?? facadeMat;
    const activeFasciaMat = opts.fasciaMatOverride ?? trimCrimsonMat;
    const hw = opts.w / 2;
    const hd = opts.d / 2;

    // 1) Concrete plinth base
    const plinthH = opts.floors === 1 ? 0.36 : 0.65;
    const plinth = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(opts.w + 1.4, plinthH, opts.d + 1.4)),
      concreteMat,
    );
    plinth.position.y = plinthH / 2;
    plinth.receiveShadow = !isSoftwareGl;
    group.add(plinth);

    // 2) Main plastered building body
    const body = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(opts.w, opts.h, opts.d)),
      activeFacadeMat,
    );
    body.position.y = plinthH + opts.h / 2;
    body.castShadow = !isSoftwareGl;
    body.receiveShadow = !isSoftwareGl;
    group.add(body);

    // 2b) 4-Story architectural exterior floor-slab ledges & structural columns
    if (opts.floors === 4) {
      const floorStep = opts.h / 4;
      const ledgeGeo = trackGeo(new THREE.BoxGeometry(opts.w + 0.85, 0.34, opts.d + 0.85));
      for (let fl = 1; fl <= 3; fl++) {
        const ledge = new THREE.Mesh(ledgeGeo, activeFasciaMat);
        ledge.position.y = plinthH + fl * floorStep;
        group.add(ledge);
      }
      // Vertical structural piers along all 4 faces so 4-story rhythm reads clearly from every road
      const pierGeo = trackGeo(new THREE.BoxGeometry(0.65, opts.h + 0.3, 0.65));
      const colsX = Math.max(3, Math.round(opts.w / 18));
      for (let i = 1; i < colsX; i++) {
        const px = -hw + (opts.w * i) / colsX;
        const pN = new THREE.Mesh(pierGeo, activeFasciaMat);
        pN.position.set(px, plinthH + opts.h / 2, -hd - 0.08);
        const pS = new THREE.Mesh(pierGeo, activeFasciaMat);
        pS.position.set(px, plinthH + opts.h / 2, hd + 0.08);
        group.add(pN, pS);
      }
      const colsZ = Math.max(2, Math.round(opts.d / 16));
      for (let i = 1; i < colsZ; i++) {
        const pz = -hd + (opts.d * i) / colsZ;
        const pW = new THREE.Mesh(pierGeo, activeFasciaMat);
        pW.position.set(-hw - 0.08, plinthH + opts.h / 2, pz);
        const pE = new THREE.Mesh(pierGeo, activeFasciaMat);
        pE.position.set(hw + 0.08, plinthH + opts.h / 2, pz);
        group.add(pW, pE);
      }
    }

    // 2c) Single-story row-house workshop details (ตึกแถวชั้นเดียว: bay dividers + shutter bays + continuous awning)
    if (opts.rowBays && opts.rowBays > 0) {
      const bays = opts.rowBays;
      const bayW = opts.w / bays;
      const frontDir = opts.signFace === 'north' ? -1 : 1;
      const frontZ = frontDir * hd;

      // Full-length front row-house veranda awning (กันสาดหน้าตึกแถว)
      const awning = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(opts.w + 0.8, 0.2, 2.8)),
        roofMat,
      );
      awning.position.set(0, 3.25, frontZ + frontDir * 1.4);
      awning.rotation.x = frontDir * 0.12;
      group.add(awning);

      // Exterior concrete bay-divider pilasters + front steel awning columns + roller-shutter bay doors
      const divPierGeo = trackGeo(new THREE.BoxGeometry(0.45, opts.h + 0.2, 0.45));
      const postGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 3.2, 8));
      const shutterGeo = trackGeo(new THREE.BoxGeometry(Math.max(2.6, bayW - 2.6), 2.75, 0.14));

      for (let b = 0; b <= bays; b++) {
        const bx = -hw + b * bayW;
        const pier = new THREE.Mesh(divPierGeo, concreteMat);
        pier.position.set(bx, plinthH + opts.h / 2, frontZ + frontDir * 0.12);
        group.add(pier);

        const post = new THREE.Mesh(postGeo, darkSteelMat);
        post.position.set(bx, 1.6, frontZ + frontDir * 2.55);
        group.add(post);

        if (b < bays) {
          const shutter = new THREE.Mesh(shutterGeo, shutterSteelMat);
          shutter.position.set(bx + bayW / 2, plinthH + 1.4, frontZ + frontDir * 0.08);
          group.add(shutter);
        }
      }
    }

    // 3) Architectural fascia band
    const fascia = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(opts.w + 0.7, opts.floors === 1 ? 0.55 : 0.75, opts.d + 0.7)),
      activeFasciaMat,
    );
    fascia.position.y = plinthH + opts.h + 0.22;
    group.add(fascia);

    // 4) Sloped metal gabled / hipped roof
    const roof = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(opts.w + 2.2, 0.45, opts.d + 2.2)),
      roofMat,
    );
    roof.position.y = plinthH + opts.h + 0.68;
    roof.castShadow = !isSoftwareGl;
    group.add(roof);

    const ridgeH = opts.floors === 1 ? 0.95 : 1.35;
    const ridge = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(opts.w * 0.84, ridgeH, opts.d * 0.62)),
      roofMat,
    );
    ridge.position.y = plinthH + opts.h + 0.9 + ridgeH * 0.5;
    group.add(ridge);

    // 5) Exterior structural pilasters at corners
    const pilasterGeo = trackGeo(new THREE.BoxGeometry(0.85, opts.h + 0.5, 0.85));
    [
      [-hw, -hd],
      [hw, -hd],
      [-hw, hd],
      [hw, hd],
    ].forEach(([px, pz]) => {
      const p = new THREE.Mesh(pilasterGeo, concreteMat);
      p.position.set(px, plinthH + opts.h / 2, pz);
      group.add(p);
    });

    // 6) Large Readable Building Sign Plaque + Entry Canopy
    const signTex = createBuildingSignTexture(
      opts.titleTh,
      opts.subtitleEn,
      maxAniso,
      textures.signCache,
    );
    const signMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: signTex,
        emissive: 0x2d1c18,
        emissiveMap: signTex,
        emissiveIntensity: 0.34,
        roughness: 0.5,
        metalness: 0.15,
      }),
    );
    const signW = Math.min(opts.w * 0.72, 9.2);
    const signH = Math.min(signW * 0.24, opts.floors === 1 ? 1.55 : opts.h * 0.36);
    const signBoard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(signW, signH, 0.18)), signMat);
    const canopy = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(Math.min(opts.w * 0.62, 9.6), 0.24, 2.4)),
      darkSteelMat,
    );
    const canopyY = opts.h < 6 ? 2.75 : 3.4;
    const signY = opts.rowBays
      ? plinthH + opts.h + 0.25
      : opts.floors === 4
        ? plinthH + (opts.h / 4) * 1.5
        : Math.max(canopyY + signH * 0.5 + 0.32, Math.min(opts.h - 0.45, 5.4));
    const signOut = opts.rowBays ? 0.55 : opts.floors === 4 ? 0.52 : 0.22;

    if (opts.signFace === 'south') {
      signBoard.position.set(0, signY, hd + signOut);
      canopy.position.set(0, canopyY, hd + 1.2);
    } else if (opts.signFace === 'north') {
      signBoard.position.set(0, signY, -hd - signOut);
      signBoard.rotation.y = Math.PI;
      canopy.position.set(0, canopyY, -hd - 1.2);
    } else if (opts.signFace === 'east') {
      signBoard.position.set(hw + signOut, signY, 0);
      signBoard.rotation.y = Math.PI / 2;
      canopy.position.set(hw + 1.2, canopyY, 0);
      canopy.rotation.y = Math.PI / 2;
    } else {
      signBoard.position.set(-hw - signOut, signY, 0);
      signBoard.rotation.y = -Math.PI / 2;
      canopy.position.set(-hw - 1.2, canopyY, 0);
      canopy.rotation.y = Math.PI / 2;
    }
    group.add(signBoard);
    if (!opts.rowBays) {
      group.add(canopy);
    }

    scene.add(group);
    colliders.push({
      id: opts.id,
      minX: opts.x - hw - 0.5,
      maxX: opts.x + hw + 0.5,
      minZ: opts.z - hd - 0.5,
      maxZ: opts.z + hd + 0.5,
    });
    return group;
  };

  // =========================================================================
  // 3. HELPER: OPEN-AIR STEEL DOME CANOPY (Parking, Flagpole, Faculty, Canteen, Chompoo)
  // =========================================================================
  const addDomePavilion = (opts: {
    id: string;
    titleTh: string;
    subtitleEn: string;
    x: number;
    z: number;
    w: number;
    d: number;
    h: number;
    signSide: 'south' | 'north' | 'east' | 'west';
  }) => {
    const group = new THREE.Group();
    group.position.set(opts.x, 0, opts.z);

    // Concrete court slab
    const slab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(opts.w, 0.1, opts.d)), concreteMat);
    slab.position.y = 0.05;
    slab.receiveShadow = !isSoftwareGl;
    group.add(slab);

    const eastWestVault = opts.w > opts.d;
    const pillarGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.28, opts.h, 8));

    if (eastWestVault) {
      // Columns along North & South long edges; barrel vault spans across Z (opts.d) along X (opts.w)
      const colsZ = [-opts.d / 2 + 0.9, opts.d / 2 - 0.9];
      const xCount = Math.max(3, Math.round(opts.w / 11));
      for (let zi = 0; zi < colsZ.length; zi++) {
        for (let xi = 0; xi <= xCount; xi++) {
          const px = -opts.w / 2 + 0.9 + (xi / xCount) * (opts.w - 1.8);
          const col = new THREE.Mesh(pillarGeo, darkSteelMat);
          col.position.set(px, opts.h / 2, colsZ[zi]);
          group.add(col);
        }
      }
      const archGeo = trackGeo(
        new THREE.CylinderGeometry(opts.d * 0.53, opts.d * 0.53, opts.w + 1.2, 18, 1, true, 0, Math.PI),
      );
      archGeo.rotateZ(Math.PI / 2);
      const archMat = roofMat.clone();
      archMat.side = THREE.DoubleSide;
      materials.push(archMat);
      const archMesh = new THREE.Mesh(archGeo, archMat);
      archMesh.scale.set(1, 0.25, 1);
      archMesh.position.y = opts.h - 0.22;
      group.add(archMesh);

      const strip = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(opts.w * 0.72, 0.18, 0.55)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0x2a2d34, roughness: 0.7, metalness: 0.2 })),
      );
      strip.position.y = opts.h + 0.55;
      group.add(strip);
    } else {
      // Columns along East & West long edges; barrel vault spans across X (opts.w) along Z (opts.d)
      const colsX = [-opts.w / 2 + 0.9, opts.w / 2 - 0.9];
      const zCount = Math.max(3, Math.round(opts.d / 9));
      for (let xi = 0; xi < colsX.length; xi++) {
        for (let zi = 0; zi <= zCount; zi++) {
          const pz = -opts.d / 2 + 0.9 + (zi / zCount) * (opts.d - 1.8);
          const col = new THREE.Mesh(pillarGeo, darkSteelMat);
          col.position.set(colsX[xi], opts.h / 2, pz);
          group.add(col);
        }
      }
      const archGeo = trackGeo(
        new THREE.CylinderGeometry(opts.w * 0.53, opts.w * 0.53, opts.d + 1.2, 18, 1, true, 0, Math.PI),
      );
      archGeo.rotateZ(Math.PI / 2);
      archGeo.rotateY(Math.PI / 2);
      const archMat = roofMat.clone();
      archMat.side = THREE.DoubleSide;
      materials.push(archMat);
      const archMesh = new THREE.Mesh(archGeo, archMat);
      archMesh.scale.set(1, 0.25, 1);
      archMesh.position.y = opts.h - 0.22;
      group.add(archMesh);

      const strip = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.55, 0.18, opts.d * 0.68)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0x2a2d34, roughness: 0.7, metalness: 0.2 })),
      );
      strip.position.y = opts.h + 0.55;
      group.add(strip);
    }

    // Mounted Thai dome sign
    const signTex = createBuildingSignTexture(
      opts.titleTh,
      opts.subtitleEn,
      maxAniso,
      textures.signCache,
    );
    const signMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: signTex,
        emissive: 0x2b1b17,
        emissiveMap: signTex,
        emissiveIntensity: 0.34,
        roughness: 0.5,
      }),
    );
    const sign = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.6, 1.9, 0.18)), signMat);
    if (opts.signSide === 'south') {
      sign.position.set(0, opts.h - 0.1, opts.d / 2 + 0.3);
    } else if (opts.signSide === 'north') {
      sign.position.set(0, opts.h - 0.1, -opts.d / 2 - 0.3);
      sign.rotation.y = Math.PI;
    } else if (opts.signSide === 'east') {
      sign.position.set(opts.w / 2 + 0.3, opts.h - 0.1, 0);
      sign.rotation.y = Math.PI / 2;
    } else {
      sign.position.set(-opts.w / 2 - 0.3, opts.h - 0.1, 0);
      sign.rotation.y = -Math.PI / 2;
    }
    group.add(sign);

    scene.add(group);
    return group;
  };

  // =========================================================================
  // 4. HELPER: COMPOSITE 3D OPEN MISSION NOTEBOOK (สมุด — replaces old box!)
  // =========================================================================
  const createMissionNotebook = (coverColorHex: number): THREE.Group => {
    const book = new THREE.Group();

    const coverMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: coverColorHex,
        emissive: coverColorHex,
        emissiveIntensity: 0.28,
        roughness: 0.42,
        metalness: 0.14,
      }),
    );

    // 1) Left & Right angled hardcover boards
    const coverGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.026, 0.44));
    const leftCover = new THREE.Mesh(coverGeo, coverMat);
    leftCover.position.set(-0.165, 0.02, 0);
    leftCover.rotation.z = -0.07;

    const rightCover = new THREE.Mesh(coverGeo, coverMat);
    rightCover.position.set(0.165, 0.02, 0);
    rightCover.rotation.z = 0.07;

    // 2) Rounded central spine binding
    const spine = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.45, 10)),
      coverMat,
    );
    spine.rotation.x = Math.PI / 2;
    spine.position.set(0, 0.022, 0);

    // 3) Left & Right thick paper page stacks
    const pageStackGeo = trackGeo(new THREE.BoxGeometry(0.285, 0.042, 0.4));
    const leftStack = new THREE.Mesh(pageStackGeo, pageBlockMat);
    leftStack.position.set(-0.152, 0.052, 0);
    leftStack.rotation.z = -0.07;

    const rightStack = new THREE.Mesh(pageStackGeo, pageBlockMat);
    rightStack.position.set(0.152, 0.052, 0);
    rightStack.rotation.z = 0.07;

    // 4) Top textured written notebook pages (showing ruled lines & Thai/rulebook marks)
    const topPageGeo = trackGeo(new THREE.PlaneGeometry(0.275, 0.39));
    topPageGeo.rotateX(-Math.PI / 2);

    const leftPage = new THREE.Mesh(topPageGeo, openPageMat);
    leftPage.position.set(-0.152, 0.076, 0);
    leftPage.rotation.z = -0.07;

    const rightPage = new THREE.Mesh(topPageGeo, openPageMat);
    rightPage.position.set(0.152, 0.076, 0);
    rightPage.rotation.z = 0.07;

    // 5) Crimson silk bookmark ribbon draped across center fold & overhanging edge
    const ribbonTop = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.036, 0.008, 0.46)),
      ribbonMat,
    );
    ribbonTop.position.set(0.025, 0.078, 0.03);
    ribbonTop.rotation.y = 0.09;

    const ribbonTail = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.036, 0.085, 0.01)),
      ribbonMat,
    );
    ribbonTail.position.set(0.046, 0.038, 0.258);
    ribbonTail.rotation.x = -0.25;

    book.add(
      leftCover,
      rightCover,
      spine,
      leftStack,
      rightStack,
      leftPage,
      rightPage,
      ribbonTop,
      ribbonTail,
    );
    return book;
  };

  // =========================================================================
  // 5. HELPER: INTERACTIVE WORKBENCH WITH 3D MISSION NOTEBOOK (สมุด)
  // =========================================================================
  const addInteractiveDesk = (opts: {
    id: string;
    label: string;
    sublabel: string;
    x: number;
    z: number;
    coverColor: number;
    activeEvents: number[];
    danger?: boolean;
    notebookYaw?: number;
  }) => {
    const g = new THREE.Group();
    g.position.set(opts.x, 0, opts.z);

    // Table top + 4 metal legs
    const top = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.85, 0.1, 1.05)), woodMat);
    top.position.y = 0.86;
    g.add(top);

    const legGeo = trackGeo(new THREE.BoxGeometry(0.1, 0.86, 0.1));
    [
      [-0.82, -0.42],
      [0.82, -0.42],
      [-0.82, 0.42],
      [0.82, 0.42],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, darkSteelMat);
      leg.position.set(lx, 0.43, lz);
      g.add(leg);
    });

    // Detailed 3D Open Mission Notebook (สมุด) resting naturally on the desk!
    const notebook = createMissionNotebook(opts.coverColor);
    notebook.position.set(-0.14, 0.91, 0.04);
    notebook.rotation.y = opts.notebookYaw ?? 0.22;
    notebook.scale.setScalar(1.35);
    g.add(notebook);

    // Pen resting beside the notebook
    const pen = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.014, 0.01, 0.26, 8)),
      darkSteelMat,
    );
    pen.rotation.z = Math.PI / 2;
    pen.rotation.y = 0.55;
    pen.position.set(0.36, 0.925, 0.24);
    g.add(pen);

    // Warm desk lamp post
    const lampBase = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 0.05, 10)),
      darkSteelMat,
    );
    lampBase.position.set(0.62, 0.935, -0.25);
    const lampStem = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.03, 0.04, 0.48, 8)),
      darkSteelMat,
    );
    lampStem.position.set(0.62, 1.18, -0.25);
    const lampBulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.1, 10, 10)), warmBulbMat);
    lampBulb.position.set(0.62, 1.44, -0.25);
    g.add(lampBase, lampStem, lampBulb);

    scene.add(g);

    interactables.push({
      id: opts.id,
      label: opts.label,
      sublabel: opts.sublabel,
      danger: opts.danger,
      position: new THREE.Vector3(opts.x, 1.0, opts.z),
      radius: opts.id === 'guard_desk' ? 4.4 : 4.0,
      mesh: g,
      activeEvents: opts.activeEvents,
    });
    return g;
  };

  // =========================================================================
  // 6. HELPER: BLOODSTAINED UNIFORMED GHOST (Teacher Photo 1 + Students Photos 2, 3, 4)
  // =========================================================================
  const ghostMaterials = {
    teacherShirt: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: textures.ghostTeacherUniform,
        roughness: 0.78,
        metalness: 0.05,
      }),
    ),
    teacherSleeve: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x998874,
        map: textures.ghostTeacherUniform,
        roughness: 0.8,
      }),
    ),
    teacherSkirt: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x8f7e6a,
        map: textures.ghostTeacherUniform,
        roughness: 0.82,
      }),
    ),
    goldEpaulette: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe2b94c,
        roughness: 0.35,
        metalness: 0.58,
      }),
    ),
    studentWhiteShirt: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: textures.ghostStudentWhiteUniform,
        roughness: 0.76,
      }),
    ),
    studentShopShirt: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: textures.ghostStudentShopUniform,
        roughness: 0.8,
      }),
    ),
    studentFemaleShirt: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: textures.ghostStudentFemaleUniform,
        roughness: 0.76,
      }),
    ),
    blackPants: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1c1f26,
        roughness: 0.86,
      }),
    ),
    navySkirt: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x182542,
        roughness: 0.82,
      }),
    ),
    bloodLimb: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: textures.ghostBloodLimb,
        roughness: 0.68,
      }),
    ),
    shadowFace: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: textures.ghostShadowFace,
        emissive: 0x100406,
        emissiveIntensity: 0.35,
        roughness: 0.88,
      }),
    ),
    faceShroud: trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x050408,
        transparent: true,
        opacity: 0.56,
        depthWrite: false,
      }),
    ),
    darkHair: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x0e0d12,
        roughness: 0.9,
      }),
    ),
    shoeBlack: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x121318,
        roughness: 0.42,
        metalness: 0.18,
      }),
    ),
    bloodPatch: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x6e080c,
        emissive: 0x260204,
        emissiveIntensity: 0.25,
        roughness: 0.32,
        metalness: 0.08,
      }),
    ),
  };

  const createUniformedGhost = (
    variant: GhostVariant,
    x: number,
    z: number,
    yaw: number,
    scale = 1,
  ): THREE.Group => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = yaw;
    g.scale.setScalar(scale);

    // Subtle dark shadow pool on floor beneath feet
    const cd = new THREE.Mesh(contactDiscGeo, contactShadowMat);
    cd.scale.setScalar(1.15);
    cd.position.y = 0.02;
    g.add(cd);

    const isFemale = variant === 'teacher' || variant === 'student_female';
    const isTeacher = variant === 'teacher';
    const isShop = variant === 'student_shop';

    // 1) Shoes & Lower Body (Skirt + Blood-Streaked Calves for Teacher & Female Student; Dark Trousers for Male Students)
    const shoeGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.07, 0.22));
    const lShoe = new THREE.Mesh(shoeGeo, ghostMaterials.shoeBlack);
    lShoe.position.set(-0.11, 0.035, 0.03);
    const rShoe = new THREE.Mesh(shoeGeo, ghostMaterials.shoeBlack);
    rShoe.position.set(0.11, 0.035, 0.03);
    g.add(lShoe, rShoe);

    if (isFemale) {
      // Bare blood-streaked lower legs below knee-length skirt
      const calfGeo = trackGeo(new THREE.CylinderGeometry(0.058, 0.048, 0.56, 8));
      const lCalf = new THREE.Mesh(calfGeo, ghostMaterials.bloodLimb);
      lCalf.position.set(-0.1, 0.31, 0);
      const rCalf = new THREE.Mesh(calfGeo, ghostMaterials.bloodLimb);
      rCalf.position.set(0.1, 0.31, 0);
      const skirt = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.175, 0.22, 0.58, 12)),
        isTeacher ? ghostMaterials.teacherSkirt : ghostMaterials.navySkirt,
      );
      skirt.position.y = 0.72;
      g.add(lCalf, rCalf, skirt);
    } else {
      // Full-length dark trousers (Photos 2 & 3)
      const legGeo = trackGeo(new THREE.CylinderGeometry(0.088, 0.068, 0.88, 8));
      const lLeg = new THREE.Mesh(legGeo, ghostMaterials.blackPants);
      lLeg.position.set(-0.115, 0.47, 0);
      const rLeg = new THREE.Mesh(legGeo, ghostMaterials.blackPants);
      rLeg.position.set(0.115, 0.47, 0);
      // Crimson blood smears on trouser thighs/knees
      const kneeBlood = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.11, 0.24, 0.14)),
        ghostMaterials.bloodPatch,
      );
      kneeBlood.position.set(-0.115, 0.52, 0.02);
      g.add(lLeg, rLeg, kneeBlood);
    }

    // 2) Upper Torso Shirt (matched to Photos 1, 2, 3, 4 with bloodstains)
    const torsoMat = isTeacher
      ? ghostMaterials.teacherShirt
      : variant === 'student_white'
        ? ghostMaterials.studentWhiteShirt
        : isShop
          ? ghostMaterials.studentShopShirt
          : ghostMaterials.studentFemaleShirt;
    const torsoTopR = isShop ? 0.245 : isFemale ? 0.195 : 0.22;
    const torsoBotR = isShop ? 0.225 : isFemale ? 0.165 : 0.185;
    const torso = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(torsoTopR, torsoBotR, 0.62, 12)),
      torsoMat,
    );
    torso.position.y = 1.24;
    // Align front of CylinderGeometry texture (u = 0.5) toward +Z facing direction
    torso.rotation.y = Math.PI;
    g.add(torso);

    // Teacher Gold Shoulder Epaulettes (Photo 1 — อินทรธนูสีทองบนบ่าสองข้าง)
    if (isTeacher) {
      const epGeo = trackGeo(new THREE.BoxGeometry(0.15, 0.032, 0.075));
      const lEp = new THREE.Mesh(epGeo, ghostMaterials.goldEpaulette);
      lEp.position.set(-0.22, 1.54, 0);
      lEp.rotation.z = 0.18;
      const rEp = new THREE.Mesh(epGeo, ghostMaterials.goldEpaulette);
      rEp.position.set(0.22, 1.54, 0);
      rEp.rotation.z = -0.18;
      g.add(lEp, rEp);
    }

    // 3) Sleeves & Bloodstained Arms/Hands
    const sleeveMat = isTeacher
      ? ghostMaterials.teacherSleeve
      : isShop
        ? ghostMaterials.studentShopShirt
        : ghostMaterials.studentWhiteShirt;
    const armX = isShop ? 0.305 : isFemale ? 0.245 : 0.275;

    if (isTeacher) {
      // Long-sleeved khaki blouse (Photo 1) + bloody hands
      const longSleeveGeo = trackGeo(new THREE.CylinderGeometry(0.062, 0.048, 0.56, 8));
      const lArm = new THREE.Mesh(longSleeveGeo, sleeveMat);
      lArm.position.set(-armX, 1.22, 0.03);
      lArm.rotation.z = 0.1;
      const rArm = new THREE.Mesh(longSleeveGeo, sleeveMat);
      rArm.position.set(armX, 1.22, 0.03);
      rArm.rotation.z = -0.1;
      const handGeo = trackGeo(new THREE.SphereGeometry(0.048, 8, 8));
      const lHand = new THREE.Mesh(handGeo, ghostMaterials.bloodLimb);
      lHand.position.set(-armX - 0.03, 0.91, 0.04);
      const rHand = new THREE.Mesh(handGeo, ghostMaterials.bloodLimb);
      rHand.position.set(armX + 0.03, 0.91, 0.04);
      g.add(lArm, rArm, lHand, rHand);
    } else {
      // Short-sleeve shirt + bare bloodstained forearms & hands (Photos 2, 3, 4)
      const shortSleeveGeo = trackGeo(new THREE.CylinderGeometry(0.068, 0.06, 0.24, 8));
      const forearmGeo = trackGeo(new THREE.CylinderGeometry(0.052, 0.04, 0.38, 8));
      [-1, 1].forEach((side) => {
        const sl = new THREE.Mesh(shortSleeveGeo, sleeveMat);
        sl.position.set(side * armX, 1.38, 0.02);
        sl.rotation.z = -side * 0.12;
        const fa = new THREE.Mesh(forearmGeo, ghostMaterials.bloodLimb);
        fa.position.set(side * (armX + 0.03), 1.09, 0.04);
        fa.rotation.z = -side * 0.06;
        g.add(sl, fa);
      });
    }

    // 4) Neck, Shadowy Obscured Face (หน้าเป็นเงาๆ), & Photo-Matched Hair Style
    const neck = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.056, 0.065, 0.12, 8)),
      ghostMaterials.bloodLimb,
    );
    neck.position.y = 1.58;

    const head = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.145, 14, 12)),
      ghostMaterials.shadowFace,
    );
    head.scale.set(0.92, 1.12, 0.96);
    head.position.y = 1.74;
    // SphereGeometry u = 0.5 points along +X; rotate -PI/2 so shadowy face aims forward (+Z)
    head.rotation.y = -Math.PI / 2;

    // Translucent dark shadow veil wrapping around the face so it always reads as a shadowy face even under flashlight!
    const faceVeil = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.162, 12, 10)),
      ghostMaterials.faceShroud,
    );
    faceVeil.scale.set(0.95, 1.14, 0.98);
    faceVeil.position.set(0, 1.74, 0.015);

    // Hair silhouette (tied back bun for Teacher & Female Student; short cropped hair for Male Students)
    const hairCap = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.154, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.6)),
      ghostMaterials.darkHair,
    );
    hairCap.position.set(0, 1.77, -0.015);
    g.add(neck, head, faceVeil, hairCap);

    if (isFemale) {
      const bun = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.08, 10, 8)),
        ghostMaterials.darkHair,
      );
      bun.position.set(0, 1.71, -0.155);
      g.add(bun);
    }

    scene.add(g);
    return g;
  };

  let shadowCycleIdx = 0;
  const studentVariants: GhostVariant[] = ['student_white', 'student_shop', 'student_female'];
  const createFacelessShadow = (x: number, z: number, yaw: number, scale = 1): THREE.Group => {
    const variant = studentVariants[shadowCycleIdx % studentVariants.length];
    shadowCycleIdx += 1;
    return createUniformedGhost(variant, x, z, yaw, scale);
  };

  // =========================================================================
  // 7. BUILD ALL 6 CAMPUS ZONES MATCHING USER'S SWTC SATELLITE LAYOUT DIAGRAM
  // =========================================================================

  // --- ZONE 01: GUARD HOUSE, PARKING DOME & MAIN EXIT GATE (West of Spine X = 92) ---
  addBuilding({
    id: 'guard_house',
    titleTh: 'ป้อมยาม',
    subtitleEn: 'GUARD HOUSE · SWTC 168 RAI',
    x: 68,
    z: 200,
    w: 14,
    h: 4.6,
    d: 14,
    signFace: 'east',
  });

  // Guard House Desk with Open Rulebook Notebook (Event 01 kit pickup + Event 12 ritual)
  addInteractiveDesk({
    id: 'guard_desk',
    label: 'โต๊ะป้อมยาม (สมุดกฎ / สมุดพิธี)',
    sublabel: 'เก็บสมุดกฎ ไฟฉาย วิทยุ แผนที่ หรือประทับตราทั้ง 4',
    x: 79.5,
    z: 200,
    coverColor: 0x8c2e26,
    activeEvents: [1, 12],
    notebookYaw: 0.4,
  });

  // Parking Dome (West of Spine Road — immediately north of Guard House, same side!)
  addDomePavilion({
    id: 'parking_dome',
    titleTh: 'โดมจอดรถ',
    subtitleEn: 'PARKING DOME',
    x: 54,
    z: 166,
    w: 44,
    d: 24,
    h: 5.8,
    signSide: 'east',
  });

  // Main Exit Gate (South boundary across 12m Entrance Spine Road at X = 92, Z = 230)
  const gateGroup = new THREE.Group();
  gateGroup.position.set(92, 0, 230);
  const pierGeo = trackGeo(new THREE.BoxGeometry(2.2, 6.2, 2.2));
  const leftPier = new THREE.Mesh(pierGeo, concreteMat);
  leftPier.position.set(-7.6, 3.1, 0);
  const rightPier = new THREE.Mesh(pierGeo, concreteMat);
  rightPier.position.set(7.6, 3.1, 0);
  const gateArch = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(18.0, 1.5, 1.1)), trimCrimsonMat);
  gateArch.position.set(0, 6.6, 0);
  const gateSignTex = createBuildingSignTexture(
    'วิทยาลัยเทคนิคสุวรรณภูมิ',
    'SUWANNAPHUM TECHNICAL COLLEGE · 168 RAI',
    maxAniso,
    textures.signCache,
  );
  const gateSignMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: gateSignTex,
      emissive: 0x2e1d19,
      emissiveMap: gateSignTex,
      emissiveIntensity: 0.36,
    }),
  );
  const gateSign = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11.4, 2.1, 0.2)), gateSignMat);
  gateSign.position.set(0, 7.6, -0.65);
  gateSign.rotation.y = Math.PI;
  gateGroup.add(leftPier, rightPier, gateArch, gateSign);

  const buildGateLeaf = (dir: number): THREE.Group => {
    const leaf = new THREE.Group();
    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.4, 3.2, 0.16)), darkSteelMat);
    frame.position.set(dir * 3.2, 1.7, 0);
    leaf.add(frame);
    const barGeo = trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 3.1, 6));
    for (let i = 0; i < 8; i++) {
      const b = new THREE.Mesh(barGeo, darkSteelMat);
      b.position.set(dir * (0.5 + i * 0.78), 1.7, 0);
      leaf.add(b);
    }
    return leaf;
  };
  const gateLeftDoor = buildGateLeaf(1);
  gateLeftDoor.position.set(-6.5, 0, 0);
  const gateRightDoor = buildGateLeaf(-1);
  gateRightDoor.position.set(6.5, 0, 0);
  gateGroup.add(gateLeftDoor, gateRightDoor);

  const falseSunriseMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffd5a6,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const falseSunriseGlow = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(80, 32)),
    falseSunriseMat,
  );
  falseSunriseGlow.position.set(0, 12, 14);
  gateGroup.add(falseSunriseGlow);
  scene.add(gateGroup);

  interactables.push({
    id: 'main_exit_gate',
    label: 'ประตูทางออกวิทยาลัย',
    sublabel: 'กฎข้อ 12: ออกได้เมื่อ 06:00 น. + ตราครบ 4 + SWTC-00 ยืนยัน',
    position: new THREE.Vector3(92, 1.5, 228),
    radius: 5.5,
    activeEvents: [],
  });

  // --- ZONE 02: WELFARE SHOP, LIBRARY, FLAGPOLE & FLAGPOLE DOME ---
  // Welfare Shop (ร้านสวัสดิการ — right beside Spine Road, east of Library)
  addBuilding({
    id: 'welfare_shop',
    titleTh: 'ร้านสวัสดิการ',
    subtitleEn: 'WELFARE SHOP',
    x: 72,
    z: 112,
    w: 14,
    h: 4.8,
    d: 26,
    signFace: 'east',
  });

  // =========================================================================
  // Library / Academic Resource Building (อาคารวิทยบริการ วิทยาลัยเทคนิคสุวรรณภูมิ)
  // Photo-matched bespoke model:
  //   - Elevated open walk-through ground floor (ใต้ถุนยกสูง 4.2m เดินผ่านได้รอบทิศ!)
  //   - Massive dark-brown tapered/battered buttress pillars w/ white stepped plinths
  //   - Vibrant orchid-purple upper hall w/ symmetric 5x5 glass-block square windows
  //   - Grand pitched gable roof + side wing roofs w/ crimson-red fascia & white diagonal brackets
  //   - Royal-blue ribbed upper gable sign ("อาคารวิทยบริการ วิทยาลัยเทคนิคสุวรรณภูมิ")
  //   - Projecting front entrance portico w/ blue radial sunburst pediment, terracotta stairs,
  //     left wheelchair ramp, dark charcoal half-open roller shutters, & flanking palm trees!
  // =========================================================================
  {
    const lx = 16;
    const lz = 116;
    const lw = 68;
    const ld = 28;
    const lhw = lw / 2; // 34
    const lhd = ld / 2; // 14
    const clearH = 4.2; // Generous 4.2m elevated walk-through clearance underneath!
    const upperWallH = 6.2; // Upper hall from y = 4.2 to y = 10.4
    const gablePeakY = 17.8;

    const libGroup = new THREE.Group();
    libGroup.position.set(lx, 0, lz);

    // Photo-matched bespoke material palette for อาคารวิทยบริการ
    const libPurpleMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xb567c9,
        map: textures.concrete,
        emissive: 0x2a1433,
        emissiveIntensity: 0.28,
        roughness: 0.78,
      }),
    );
    const libPurpleDarkMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x914ba6,
        map: textures.concrete,
        roughness: 0.82,
      }),
    );
    const libPinkLavenderMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xdcb8e2,
        map: textures.concrete,
        roughness: 0.8,
      }),
    );
    const libBrownPierMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x3f2d28,
        map: textures.concrete,
        roughness: 0.74,
      }),
    );
    const libCreamTrimMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xebe6de,
        map: textures.concrete,
        roughness: 0.68,
      }),
    );
    const libRedRoofMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xb63d46,
        map: textures.roofMetal,
        roughness: 0.62,
        metalness: 0.14,
      }),
    );
    const libBluePedimentMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x3569bc,
        roughness: 0.56,
        metalness: 0.12,
      }),
    );
    const libBlueRibMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x264f96,
        roughness: 0.58,
      }),
    );
    const libStairTerracottaMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x985b4c,
        map: textures.concrete,
        roughness: 0.76,
      }),
    );
    const libRampPeachMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xc9826a,
        map: textures.concrete,
        roughness: 0.78,
      }),
    );
    const libShutterMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x2b2d33,
        map: textures.roofMetal,
        roughness: 0.52,
        metalness: 0.35,
      }),
    );
    const libTubeGlowMat = trackMat(
      new THREE.MeshBasicMaterial({ color: 0xeaf4ff }),
    );
    const libPalmTrunkMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x625742, roughness: 0.92 }),
    );
    const libPalmFrondMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x2a4f26,
        roughness: 0.84,
        side: THREE.DoubleSide,
      }),
    );

    const glassBlockTex = createLibraryGlassBlockTexture(maxAniso, textures.signCache);
    const libGlassBlockMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: glassBlockTex,
        emissive: 0x222c3a,
        emissiveMap: glassBlockTex,
        emissiveIntensity: 0.28,
        roughness: 0.36,
      }),
    );

    const libGableSignTex = createLibraryGableSignTexture(maxAniso, textures.signCache);
    const libGableSignMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: libGableSignTex,
        emissive: 0x162d54,
        emissiveMap: libGableSignTex,
        emissiveIntensity: 0.42,
        roughness: 0.48,
      }),
    );

    // 1) Open Walk-Through Undercroft Plaza Floor & Elevated Soffit Ceiling (y = 0 .. 4.2m)
    const underFloor = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(lw + 2.4, 0.08, ld + 2.4)),
      concreteMat,
    );
    underFloor.position.y = 0.04;
    libGroup.add(underFloor);

    const elevatedSlab = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(lw + 0.8, 0.48, ld + 0.8)),
      libPinkLavenderMat,
    );
    elevatedSlab.position.y = clearH + 0.24;
    libGroup.add(elevatedSlab);

    // Underside structural ceiling beams & subtle fluorescent tubes so the walk-through undercroft reads clearly
    const beamGeoZ = trackGeo(new THREE.BoxGeometry(0.45, 0.36, ld - 1.2));
    const tubeGeo = trackGeo(new THREE.BoxGeometry(2.6, 0.07, 0.14));
    [-22, -11, 0, 11, 22].forEach((bx) => {
      const bm = new THREE.Mesh(beamGeoZ, libCreamTrimMat);
      bm.position.set(bx, clearH - 0.18, 0);
      libGroup.add(bm);
    });
    [-20, -6, 6, 20].forEach((tx) => {
      [-5.5, 5.5].forEach((tz) => {
        const tube = new THREE.Mesh(tubeGeo, libTubeGlowMat);
        tube.position.set(tx, clearH - 0.05, tz);
        libGroup.add(tube);
      });
    });

    // Helper: Massive Dark Chocolate-Brown Battered/Tapered Buttress Pillar w/ Stepped White Plinth
    const addTaperedButtress = (
      px: number,
      pz: number,
      topW: number,
      botW: number,
      topD: number,
      botD: number,
      height: number,
      colliderId: string,
    ) => {
      const pier = new THREE.Group();
      pier.position.set(px, 0, pz);

      // Stepped white plinth base (matching the photo's crisp cream/white skirt band)
      const plinth = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(botW + 0.28, 0.95, botD + 0.28)),
        libBrownPierMat,
      );
      plinth.position.y = 0.475;
      const plinthCap = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(botW + 0.36, 0.22, botD + 0.36)),
        libCreamTrimMat,
      );
      plinthCap.position.y = 1.02;

      // Tapered 4-sided frustum shaft (wider at base, narrower at top — iconic battered buttress silhouette!)
      const rTop = Math.max(topW, topD) * 0.68;
      const rBot = Math.max(botW, botD) * 0.68;
      const shaft = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(rTop, rBot, height - 1.0, 4)),
        libBrownPierMat,
      );
      shaft.rotation.y = Math.PI / 4;
      shaft.scale.set(
        botW / Math.max(botW, botD),
        1,
        botD / Math.max(botW, botD),
      );
      shaft.position.y = 1.0 + (height - 1.0) / 2;

      // Crisp white cornice cap at top of pier
      const topCap = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(topW + 0.24, 0.24, topD + 0.24)),
        libCreamTrimMat,
      );
      topCap.position.y = height + 0.12;

      pier.add(plinth, plinthCap, shaft, topCap);
      libGroup.add(pier);

      // Individual pillar-only collider so the wide spaces between piers stay 100% open to walk through!
      colliders.push({
        id: colliderId,
        minX: lx + px - botW / 2 - 0.18,
        maxX: lx + px + botW / 2 + 0.18,
        minZ: lz + pz - botD / 2 - 0.18,
        maxZ: lz + pz + botD / 2 + 0.18,
      });
    };

    // Perimeter dark-brown tapered buttress piers along North (front) and South (rear) faces
    // Wide open walk-through bays (10m–14m wide!) between every pier!
    const perimeterPierXs = [-32.4, -22.5, 22.5, 32.4];
    perimeterPierXs.forEach((px, idx) => {
      addTaperedButtress(px, -lhd + 0.5, 2.3, 3.2, 2.1, 2.8, 7.6, `lib_pier_n_${idx}`);
      addTaperedButtress(px, lhd - 0.5, 2.3, 3.2, 2.1, 2.8, 7.6, `lib_pier_s_${idx}`);
    });
    // Mid-side buttress piers on East & West ends (wide 10m open corridor North-South & East-West!)
    addTaperedButtress(-lhw + 0.5, 0, 2.1, 2.8, 2.2, 3.0, 7.6, 'lib_pier_w_mid');
    addTaperedButtress(lhw - 0.5, 0, 2.1, 2.8, 2.2, 3.0, 7.6, 'lib_pier_e_mid');

    // Interior undercroft structural columns supporting the raised hall (tight small colliders, easy to walk around!)
    const innerColGeo = trackGeo(new THREE.BoxGeometry(0.85, clearH, 0.85));
    const innerPlinthGeo = trackGeo(new THREE.BoxGeometry(1.05, 0.35, 1.05));
    [-16, -6, 6, 16].forEach((cx, ci) => {
      [-5.2, 5.2].forEach((cz, zi) => {
        const col = new THREE.Mesh(innerColGeo, libCreamTrimMat);
        col.position.set(cx, clearH / 2, cz);
        const cp = new THREE.Mesh(innerPlinthGeo, libBrownPierMat);
        cp.position.set(cx, 0.18, cz);
        libGroup.add(col, cp);
        colliders.push({
          id: `lib_inner_col_${ci}_${zi}`,
          minX: lx + cx - 0.55,
          maxX: lx + cx + 0.55,
          minZ: lz + cz - 0.55,
          maxZ: lz + cz + 0.55,
        });
      });
    });

    // 2) Elevated Upper Hall (y = 4.2m .. 10.4m) — Vibrant Orchid-Purple Facade
    const upperBox = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(lw - 1.2, upperWallH, ld - 1.2)),
      libPurpleMat,
    );
    upperBox.position.y = clearH + upperWallH / 2;
    libGroup.add(upperBox);

    // White architectural cornice & belt trim separating undercroft from upper hall
    const beltBand = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(lw + 0.4, 0.36, ld + 0.4)),
      libCreamTrimMat,
    );
    beltBand.position.y = clearH + 0.52;
    libGroup.add(beltBand);

    // Subtle recessed vertical purple pilasters on East/West/North/South walls
    const pilGeoNS = trackGeo(new THREE.BoxGeometry(1.2, upperWallH, 0.35));
    [-27, -15, 15, 27].forEach((px) => {
      const pN = new THREE.Mesh(pilGeoNS, libPurpleDarkMat);
      pN.position.set(px, clearH + upperWallH / 2, -lhd + 0.55);
      const pS = new THREE.Mesh(pilGeoNS, libPurpleDarkMat);
      pS.position.set(px, clearH + upperWallH / 2, lhd - 0.55);
      libGroup.add(pN, pS);
    });

    // Symmetric 5x5 Square Glass-Block Windows flanking the central front portico (exact photo placement!)
    const gbFrontGeo = trackGeo(new THREE.BoxGeometry(2.6, 2.8, 0.18));
    [-11.8, 11.8, -24.5, 24.5].forEach((wx) => {
      const wN = new THREE.Mesh(gbFrontGeo, libGlassBlockMat);
      wN.position.set(wx, 8.8, -lhd + 0.52);
      const wS = new THREE.Mesh(gbFrontGeo, libGlassBlockMat);
      wS.position.set(wx, 8.8, lhd - 0.52);
      libGroup.add(wN, wS);
    });
    // Side glass-block windows along East & West upper walls
    const gbSideGeo = trackGeo(new THREE.BoxGeometry(0.18, 2.8, 2.8));
    [-8, 0, 8].forEach((wz) => {
      const wW = new THREE.Mesh(gbSideGeo, libGlassBlockMat);
      wW.position.set(-lhw + 0.52, 8.4, wz);
      const wE = new THREE.Mesh(gbSideGeo, libGlassBlockMat);
      wE.position.set(lhw - 0.52, 8.4, wz);
      libGroup.add(wW, wE);
    });

    // 3) Grand Pitched Main Gable Pediment + Crimson-Red Roof + White Soffit Eaves + Diagonal Brackets
    const gableSpanW = lw - 1.2; // 66.8
    const gableRise = gablePeakY - (clearH + upperWallH); // 16.0 - 10.4 = 5.6
    const gableShape = new THREE.Shape();
    gableShape.moveTo(-gableSpanW / 2, 0);
    gableShape.lineTo(0, gableRise);
    gableShape.lineTo(gableSpanW / 2, 0);
    gableShape.closePath();

    const mainGableGeo = trackGeo(
      new THREE.ExtrudeGeometry(gableShape, {
        depth: ld - 1.2,
        bevelEnabled: false,
      }),
    );
    mainGableGeo.translate(0, clearH + upperWallH, -(ld - 1.2) / 2);
    const mainGableMesh = new THREE.Mesh(mainGableGeo, libPurpleMat);
    libGroup.add(mainGableMesh);

    // Pitched roof slopes (Left & Right halves meeting cleanly at center ridge X = 0!)
    const halfSpanRoof = gableSpanW / 2 + 2.4;
    const roofAngle = Math.atan2(gableRise, gableSpanW / 2);
    const slopeLen = Math.hypot(halfSpanRoof, halfSpanRoof * Math.tan(roofAngle));
    const roofDepth = ld + 3.4;

    [-1, 1].forEach((side) => {
      // Crimson-red roof deck
      const deck = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(slopeLen, 0.32, roofDepth)),
        libRedRoofMat,
      );
      const midX = (side * halfSpanRoof) / 2;
      const midY = gablePeakY - (halfSpanRoof / 2) * Math.tan(roofAngle) + 0.22;
      deck.position.set(midX, midY, 0);
      deck.rotation.z = -side * roofAngle;
      libGroup.add(deck);

      // Crisp white soffit underside eave
      const soffit = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(slopeLen - 0.2, 0.14, roofDepth - 0.25)),
        libCreamTrimMat,
      );
      soffit.position.set(midX, midY - 0.22, 0);
      soffit.rotation.z = -side * roofAngle;
      libGroup.add(soffit);
    });

    // Angled white diagonal eave brackets (ท้าวแขนสีขาวรับชายคาหน้าจั่ว) on North front facade
    const bracketGeo = trackGeo(new THREE.BoxGeometry(0.28, 2.3, 0.26));
    [-31, -24, 24, 31].forEach((bx) => {
      const side = bx < 0 ? -1 : 1;
      const eaveY = gablePeakY - Math.abs(bx) * Math.tan(roofAngle) - 1.05;
      const br = new THREE.Mesh(bracketGeo, libCreamTrimMat);
      br.position.set(bx, eaveY, -lhd - 0.2);
      br.rotation.z = side * 0.42;
      libGroup.add(br);
    });

    // Lower Side Wing Eave Projections (East & West wings visible at left & right of photo)
    [-1, 1].forEach((side) => {
      const wingRoof = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(5.6, 0.28, ld - 2.0)),
        libRedRoofMat,
      );
      wingRoof.position.set(side * (lhw + 1.8), 10.65, 0);
      wingRoof.rotation.z = -side * 0.22;
      const wingSoffit = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(5.3, 0.12, ld - 2.4)),
        libCreamTrimMat,
      );
      wingSoffit.position.set(side * (lhw + 1.8), 10.45, 0);
      wingSoffit.rotation.z = -side * 0.22;
      libGroup.add(wingRoof, wingSoffit);
    });

    // 4) Central Royal-Blue Ribbed Upper Gable Sign ("อาคารวิทยบริการ วิทยาลัยเทคนิคสุวรรณภูมิ")
    // Mounted high under the North gable peak so both lines are 100% unobstructed above the front portico roof!
    const gableSignPanel = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(14.8, 4.4, 0.22)),
      libGableSignMat,
    );
    gableSignPanel.position.set(0, 14.35, -lhd + 0.52);
    gableSignPanel.rotation.y = Math.PI;
    libGroup.add(gableSignPanel);

    // 5) Projecting Front Entrance Portico (North Face, centered at X = 0, Z = -lhd .. -lhd - 5.2)
    const portico = new THREE.Group();
    portico.position.set(0, 0, -lhd);

    // Twin massive dark chocolate-brown battered portico pillars w/ white slotted capitals
    const addPorticoPillar = (px: number, id: string) => {
      const pGroup = new THREE.Group();
      pGroup.position.set(px, 0, -3.4);

      const base = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(2.7, 0.95, 2.7)),
        libBrownPierMat,
      );
      base.position.y = 0.475;
      const baseTrim = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(2.85, 0.24, 2.85)),
        libCreamTrimMat,
      );
      baseTrim.position.y = 1.05;

      const shaft = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(1.38, 1.78, 6.4, 4)),
        libBrownPierMat,
      );
      shaft.rotation.y = Math.PI / 4;
      shaft.position.y = 4.3;

      // Distinctive white slotted decorative capital right under portico roof eaves
      const capital = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(2.25, 0.9, 2.25)),
        libCreamTrimMat,
      );
      capital.position.y = 7.85;
      pGroup.add(base, baseTrim, shaft, capital);
      portico.add(pGroup);

      colliders.push({
        id,
        minX: lx + px - 1.45,
        maxX: lx + px + 1.45,
        minZ: lz - lhd - 4.85,
        maxZ: lz - lhd - 1.95,
      });
    };
    addPorticoPillar(-5.8, 'lib_portico_pier_w');
    addPorticoPillar(5.8, 'lib_portico_pier_e');

    // Portico Upper Deck & Recessed Pink-Lavender Entry Porch (y = 4.2m)
    const porchFloor = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(11.4, 0.42, 4.4)),
      libPinkLavenderMat,
    );
    porchFloor.position.set(0, clearH - 0.1, -1.8);
    const porchCeiling = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(11.8, 0.3, 4.8)),
      libPinkLavenderMat,
    );
    porchCeiling.position.set(0, 7.65, -2.1);
    const porchLightL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.8, 0.08, 0.2)), libTubeGlowMat);
    porchLightL.position.set(-2.0, 7.46, -1.4);
    const porchLightR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.8, 0.08, 0.2)), libTubeGlowMat);
    porchLightR.position.set(2.0, 7.46, -1.4);
    portico.add(porchFloor, porchCeiling, porchLightL, porchLightR);

    // Dark charcoal roller shutter doors on upper porch (viewer-left closed, viewer-right half-open revealing dark glass entry!)
    const shutterLeft = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(4.1, 3.25, 0.22)),
      libShutterMat,
    );
    shutterLeft.position.set(2.15, clearH + 1.72, 0.45);
    const shutterRightTop = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(4.1, 1.35, 0.22)),
      libShutterMat,
    );
    shutterRightTop.position.set(-2.15, clearH + 2.68, 0.45);
    const glassDoorVoid = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(3.9, 2.0, 0.18)),
      darkGlassMat,
    );
    glassDoorVoid.position.set(-2.15, clearH + 1.05, 0.55);
    portico.add(shutterLeft, shutterRightTop, glassDoorVoid);

    // Projecting Front Portico Pitched Gable + Royal-Blue Sunburst Radial Pediment!
    const pGableW = 13.8;
    const pGableRise = 2.65;
    const pGableShape = new THREE.Shape();
    pGableShape.moveTo(-pGableW / 2, 0);
    pGableShape.lineTo(0, pGableRise);
    pGableShape.lineTo(pGableW / 2, 0);
    pGableShape.closePath();

    const pGableGeo = trackGeo(
      new THREE.ExtrudeGeometry(pGableShape, {
        depth: 5.2,
        bevelEnabled: false,
      }),
    );
    pGableGeo.translate(0, 7.65, -4.6);
    const pGableMesh = new THREE.Mesh(pGableGeo, libBluePedimentMat);
    portico.add(pGableMesh);

    // Sunburst / semicircular radial rib molding on the front blue portico gable (exact photo motif!)
    const sunArc = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(2.05, 0.09, 6, 18, Math.PI)),
      libBlueRibMat,
    );
    sunArc.position.set(0, 7.72, -4.66);
    portico.add(sunArc);
    [-1.15, -0.58, 0, 0.58, 1.15].forEach((ang) => {
      const spoke = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.09, 2.25, 0.09)),
        libBlueRibMat,
      );
      spoke.position.set(Math.sin(ang) * 1.08, 7.72 + Math.cos(ang) * 1.08, -4.66);
      spoke.rotation.z = -ang;
      portico.add(spoke);
    });

    // Crimson-red portico roof slopes + crisp white soffit eaves
    const pHalfRoof = pGableW / 2 + 1.2;
    const pAngle = Math.atan2(pGableRise, pGableW / 2);
    const pSlopeLen = Math.hypot(pHalfRoof, pHalfRoof * Math.tan(pAngle));
    [-1, 1].forEach((side) => {
      const pDeck = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(pSlopeLen, 0.26, 6.2)),
        libRedRoofMat,
      );
      const midX = (side * pHalfRoof) / 2;
      const midY = 7.65 + pGableRise - (pHalfRoof / 2) * Math.tan(pAngle) + 0.16;
      pDeck.position.set(midX, midY, -2.0);
      pDeck.rotation.z = -side * pAngle;
      const pSoffit = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(pSlopeLen - 0.15, 0.12, 6.0)),
        libCreamTrimMat,
      );
      pSoffit.position.set(midX, midY - 0.18, -2.0);
      pSoffit.rotation.z = -side * pAngle;
      portico.add(pDeck, pSoffit);
    });

    // Broad Terracotta-Brown Stepped Front Staircase (10 steps) + Viewer-Left Peachy Wheelchair Ramp + Grey Apron
    const numSteps = 10;
    const stairW = 6.2;
    const stairRun = 4.2;
    const stepH = clearH / numSteps;
    const stepD = stairRun / numSteps;
    for (let s = 0; s < numSteps; s++) {
      const curH = (s + 1) * stepH;
      const stepMesh = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(stairW, curH, stepD + 0.06)),
        libStairTerracottaMat,
      );
      stepMesh.position.set(-0.95, curH / 2, -4.2 + s * stepD);
      portico.add(stepMesh);
    }
    // Steel handrails flanking the staircase (negative X-rotation pitches +Z upward toward porch!)
    const railLen = Math.hypot(stairRun, clearH);
    const railPitch = Math.atan2(clearH, stairRun);
    [-3.95, 2.05].forEach((rx) => {
      const rail = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.08, 0.08, railLen)),
        darkSteelMat,
      );
      rail.position.set(rx, clearH / 2 + 0.85, -2.1);
      rail.rotation.x = -railPitch;
      portico.add(rail);
    });

    // Sloped Peachy-Terracotta Wheelchair Ramp on viewer-left (+X) side of the stairs (exact photo layout!)
    const rampSlab = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.1, 0.24, railLen)),
      libRampPeachMat,
    );
    rampSlab.position.set(3.35, clearH / 2 - 0.08, -2.1);
    rampSlab.rotation.x = -railPitch;
    const rampWall = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.0, clearH * 0.48, stairRun * 0.86)),
      libRampPeachMat,
    );
    rampWall.position.set(3.35, clearH * 0.24, -1.8);
    portico.add(rampSlab, rampWall);

    // Wide 3-step grey concrete apron at the foot of the stairs
    for (let a = 0; a < 3; a++) {
      const apron = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(13.6 - a * 0.5, 0.16, 1.5 - a * 0.35)),
        concreteMat,
      );
      apron.position.set(0, 0.08 + a * 0.14, -5.0 + a * 0.28);
      portico.add(apron);
    }

    // Staircase/ramp footprint collider (leaves both outer undercroft bays wide open to walk straight through!)
    colliders.push({
      id: 'lib_front_stairs',
      minX: lx - 4.3,
      maxX: lx + 4.5,
      minZ: lz - lhd - 4.6,
      maxZ: lz - lhd + 0.2,
    });

    // 6) Twin Lush Ornamental Palm Clusters tightly flanking the front portico pillars (matching photo!)
    const addPalmCluster = (px: number, pz: number) => {
      const cluster = new THREE.Group();
      cluster.position.set(px, 0, pz);
      const trunks = [
        { ox: 0, oz: 0, h: 4.8, leanX: 0.08, leanZ: -0.06 },
        { ox: -0.55, oz: 0.35, h: 3.9, leanX: -0.14, leanZ: 0.05 },
        { ox: 0.5, oz: -0.25, h: 4.3, leanX: 0.13, leanZ: -0.09 },
      ];
      trunks.forEach((tr) => {
        const stem = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.11, 0.17, tr.h, 7)),
          libPalmTrunkMat,
        );
        stem.position.set(tr.ox, tr.h / 2, tr.oz);
        stem.rotation.z = tr.leanX;
        stem.rotation.x = tr.leanZ;
        cluster.add(stem);

        const crownX = tr.ox - Math.sin(tr.leanX) * tr.h * 0.5;
        const crownY = tr.h;
        const crownZ = tr.oz + Math.sin(tr.leanZ) * tr.h * 0.5;
        for (let f = 0; f < 7; f++) {
          const ang = (f / 7) * Math.PI * 2 + tr.ox;
          const frond = new THREE.Mesh(
            trackGeo(new THREE.ConeGeometry(0.55, 2.2, 5)),
            libPalmFrondMat,
          );
          frond.scale.set(0.55, 1.0, 0.16);
          frond.position.set(
            crownX + Math.cos(ang) * 0.85,
            crownY + 0.18,
            crownZ + Math.sin(ang) * 0.85,
          );
          frond.rotation.z = -Math.cos(ang) * 1.15;
          frond.rotation.x = Math.sin(ang) * 1.15;
          cluster.add(frond);
        }
      });
      portico.add(cluster);
    };
    addPalmCluster(-8.9, -2.5);
    addPalmCluster(8.9, -2.5);

    libGroup.add(portico);
    scene.add(libGroup);
  }

  addInteractiveDesk({
    id: 'event03_library_desk',
    label: 'สมุดของผู้สูญหาย (ตึกวิทยบริการ)',
    sublabel: 'เปิดสมุดและไขรหัสสันหนังสือ 3 เล่ม',
    x: 16,
    z: 94.0,
    coverColor: 0x355c7d,
    activeEvents: [3],
  });

  // Flagpole Dome (โดมหน้าเสาธง — west of Library, directly south of Flagpole)
  addDomePavilion({
    id: 'flagpole_dome',
    titleTh: 'โดมหน้าเสาธง',
    subtitleEn: 'FLAGPOLE DOME',
    x: -96,
    z: 120,
    w: 64,
    d: 28,
    h: 6.8,
    signSide: 'north',
  });

  // Towering 22m Campus Flagpole (เสาธง — directly north of Flagpole Dome, facing Admin!)
  const flagGroup = new THREE.Group();
  flagGroup.position.set(-96, 0, 90);
  const fpBase1 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.8, 3.4, 0.7, 8)), concreteMat);
  fpBase1.position.y = 0.35;
  const fpBase2 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.7, 2.2, 0.9, 8)), trimCrimsonMat);
  fpBase2.position.y = 1.15;
  const fpPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.26, 21.0, 10)), darkSteelMat);
  fpPole.position.y = 12.1;
  const fpFinial = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.36, 10, 10)), warmBulbMat);
  fpFinial.position.y = 22.8;
  const fpFlag = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 2.1, 0.06)), trimCrimsonMat);
  fpFlag.position.set(1.95, 20.4, 0);
  flagGroup.add(fpBase1, fpBase2, fpPole, fpFinial, fpFlag);
  scene.add(flagGroup);

  // Event 02: Assembly Line of Faceless Shadows inside Flagpole Dome (with 1 empty trap slot!)
  const assemblyCoords = [
    [-108, 116],
    [-102, 116],
    [-96, 116],
    [-90, 116],
    [-84, 116],
    [-108, 123],
    [-102, 123],
    // (-94, 123) is EMPTY SLOT -> Rule 02 trap!
    [-84, 123],
  ];
  assemblyCoords.forEach(([sx, sz]) => {
    assemblyShadows.push(createFacelessShadow(sx, sz, Math.PI, 1.05));
  });

  hazards.push({
    id: 'hazard_assembly_line',
    ruleId: 2,
    eventId: 2,
    centerX: -94,
    centerZ: 123,
    halfW: 3.2,
    halfD: 2.8,
    safePushX: -96,
    safePushZ: 74,
    message: 'ฝ่าฝืนกฎข้อ 02! คุณเผลอก้าวเข้าแถวของคนตาย ทุกเงาหันมาจ้องคุณพร้อมกัน!',
  });

  // Event 02 Clue Notebook on outer edge of Flagpole Dome
  addInteractiveDesk({
    id: 'event02_clue_paper',
    label: 'สมุดเบาะแสขอบโดมหน้าเสาธง',
    sublabel: 'เก็บเบาะแสโดยเดินอ้อมแถววิญญาณ',
    x: -68,
    z: 102,
    coverColor: 0x9b7a44,
    activeEvents: [2],
  });

  // --- ZONE 03: BESPOKE PHOTO-MATCHED ADMIN (PHOTO 3) & COMMERCE (PHOTO 2) + FACULTY PARKING ---
  // 1) Administration Building (ตึกอำนวยการ — Photo 3: 3-Story Golden-Yellow + Central Gabled Portico + Arched X-Truss Porch)
  {
    const ax = -101;
    const az = 24;
    const aw = 78;
    const ah = 13.5;
    const ad = 66;
    const ahw = aw / 2;
    const ahd = ad / 2;
    const adminGroup = new THREE.Group();
    adminGroup.position.set(ax, 0, az);

    // Plinth + Main 3-Story Golden-Yellow Wings
    const aPlinth = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(aw + 1.4, 0.65, ad + 1.4)),
      concreteMat,
    );
    aPlinth.position.y = 0.325;
    adminGroup.add(aPlinth);

    const aBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(aw, ah, ad)), admin3FFacadeMat);
    aBody.position.y = 0.65 + ah / 2;
    aBody.castShadow = !isSoftwareGl;
    aBody.receiveShadow = !isSoftwareGl;
    adminGroup.add(aBody);

    // Crisp protruding golden-yellow horizontal floor bands & roof parapet across all 3 stories
    const aBandGeo = trackGeo(new THREE.BoxGeometry(aw + 0.75, 0.72, ad + 0.75));
    [0.65 + ah * 0.33, 0.65 + ah * 0.66, 0.65 + ah + 0.25].forEach((by) => {
      const band = new THREE.Mesh(aBandGeo, adminGoldYellowMat);
      band.position.y = by;
      adminGroup.add(band);
    });
    // Tall golden-yellow corner columns
    const aCornerGeo = trackGeo(new THREE.BoxGeometry(1.15, ah + 1.0, 1.15));
    [
      [-ahw, -ahd],
      [ahw, -ahd],
      [-ahw, ahd],
      [ahw, ahd],
    ].forEach(([cx, cz]) => {
      const col = new THREE.Mesh(aCornerGeo, adminGoldYellowMat);
      col.position.set(cx, 0.65 + ah / 2, cz);
      adminGroup.add(col);
    });
    // Terracotta hipped roof behind golden parapet
    const aRoof = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(aw * 0.88, 1.85, ad * 0.84)),
      adminTerracottaRoofMat,
    );
    aRoof.position.y = 0.65 + ah + 1.5;
    adminGroup.add(aRoof);

    // Signature Central Projecting Golden-Yellow Gabled Portico Pavilion (facing South toward Flagpole)
    const portico = new THREE.Group();
    portico.position.set(0, 0, ahd + 0.9);
    // Outer golden-yellow tall framing piers & recessed dark brown terracotta lobby wall
    const pBackWall = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(20.6, 9.2, 1.8)),
      adminDarkBrownWallMat,
    );
    pBackWall.position.set(0, 4.9, -0.5);
    portico.add(pBackWall);

    const pUpperBlock = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(22.4, 5.4, 2.4)),
      adminGoldYellowMat,
    );
    pUpperBlock.position.set(0, 11.75, 0.1);
    portico.add(pUpperBlock);

    [-10.4, 10.4].forEach((px) => {
      const outerPier = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.75, 14.3, 2.55)),
        adminGoldYellowMat,
      );
      outerPier.position.set(px, 7.15, 0.12);
      portico.add(outerPier);
    });

    // Triangular Golden-Yellow Gable Pediment (หน้าจั่วสามเหลี่ยมสีเหลืองทอง + วงกลมตรงกลาง)
    const gableShape = new THREE.Shape();
    gableShape.moveTo(-11.6, 0);
    gableShape.lineTo(11.6, 0);
    gableShape.lineTo(0, 4.4);
    gableShape.closePath();
    const gableGeo = trackGeo(
      new THREE.ExtrudeGeometry(gableShape, { depth: 2.5, bevelEnabled: false }),
    );
    const gableMesh = new THREE.Mesh(gableGeo, adminGoldYellowMat);
    gableMesh.position.set(0, 14.4, -1.12);
    portico.add(gableMesh);

    // Circular decorative medallion ring in the center of the golden pediment
    const medallion = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.95, 0.14, 10, 24)),
      adminGoldYellowMat,
    );
    medallion.position.set(0, 16.45, 1.44);
    portico.add(medallion);

    // 3rd-Floor Textured Brown Relief Mural Plaque flanked by 3 tall dark windows on each side
    const reliefMesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(9.4, 2.75, 0.28)),
      adminReliefMat,
    );
    reliefMesh.position.set(0, 12.1, 1.32);
    portico.add(reliefMesh);

    const tallWinGeo = trackGeo(new THREE.BoxGeometry(1.15, 2.7, 0.18));
    [-8.6, -7.2, -5.8, 5.8, 7.2, 8.6].forEach((wx) => {
      const win = new THREE.Mesh(tallWinGeo, darkGlassMat);
      win.position.set(wx, 12.1, 1.32);
      portico.add(win);
    });

    // Grand Golden Entrance Porch Canopy with Stepped Columns & Arched Criss-Cross Lattice Truss (ซุ้มโค้งไขว้)
    [-4.6, 4.6].forEach((px) => {
      const pCol = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.25, 7.6, 1.25)),
        adminGoldYellowMat,
      );
      pCol.position.set(px, 3.9, 1.75);
      const pCap = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.65, 0.5, 1.65)),
        adminGoldYellowMat,
      );
      pCap.position.set(px, 7.8, 1.75);
      portico.add(pCol, pCap);
    });
    const porchBeam = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(11.4, 0.72, 2.4)),
      adminGoldYellowMat,
    );
    porchBeam.position.set(0, 8.0, 1.2);
    const porchMidBeam = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(9.2, 0.42, 0.48)),
      adminGoldYellowMat,
    );
    porchMidBeam.position.set(0, 4.55, 1.75);
    portico.add(porchBeam, porchMidBeam);

    // Signature yellow criss-cross arched lattice bars inside porch header
    const diagBarGeo = trackGeo(new THREE.BoxGeometry(4.9, 0.26, 0.34));
    const diag1 = new THREE.Mesh(diagBarGeo, adminGoldYellowMat);
    diag1.position.set(-2.0, 6.1, 1.75);
    diag1.rotation.z = 0.62;
    const diag2 = new THREE.Mesh(diagBarGeo, adminGoldYellowMat);
    diag2.position.set(2.0, 6.1, 1.75);
    diag2.rotation.z = -0.62;
    const diag3 = new THREE.Mesh(diagBarGeo, adminGoldYellowMat);
    diag3.position.set(-1.6, 6.1, 1.75);
    diag3.rotation.z = -0.62;
    const diag4 = new THREE.Mesh(diagBarGeo, adminGoldYellowMat);
    diag4.position.set(1.6, 6.1, 1.75);
    diag4.rotation.z = 0.62;
    const vCenterBar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.32, 3.2, 0.36)),
      adminGoldYellowMat,
    );
    vCenterBar.position.set(0, 6.15, 1.75);
    const archCurve = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(4.1, 0.16, 8, 20, Math.PI)),
      adminGoldYellowMat,
    );
    archCurve.position.set(0, 4.55, 1.75);
    portico.add(diag1, diag2, diag3, diag4, vCenterBar, archCurve);

    // Concrete entry steps & dark glass double lobby doors
    const step1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.2, 0.28, 1.8)), concreteMat);
    step1.position.set(0, 0.14, 1.8);
    const step2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.6, 0.28, 1.3)), concreteMat);
    step2.position.set(0, 0.42, 1.25);
    const lobbyDoors = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(4.4, 3.4, 0.2)),
      darkGlassMat,
    );
    lobbyDoors.position.set(0, 2.25, 0.45);
    portico.add(step1, step2, lobbyDoors);

    // Readable Thai Sign "อาคารอำนวยการ" on the golden fascia beam
    const adminSignTex = createBuildingSignTexture(
      'อาคารอำนวยการ',
      'ADMINISTRATION BUILDING',
      maxAniso,
      textures.signCache,
    );
    const adminSignMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: adminSignTex,
        emissive: 0x3b2c12,
        emissiveMap: adminSignTex,
        emissiveIntensity: 0.34,
        roughness: 0.48,
      }),
    );
    const adminSign = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(8.8, 1.65, 0.18)),
      adminSignMat,
    );
    adminSign.position.set(0, 9.55, 1.38);
    portico.add(adminSign);

    adminGroup.add(portico);
    scene.add(adminGroup);
    colliders.push({
      id: 'admin_bldg',
      minX: ax - ahw - 0.5,
      maxX: ax + ahw + 0.5,
      minZ: az - ahd - 0.5,
      maxZ: az + ahd + 0.5,
    });
    colliders.push({
      id: 'admin_portico',
      minX: ax - 11.5,
      maxX: ax + 11.5,
      minZ: az + ahd,
      maxZ: az + ahd + 2.7,
    });
  }

  addInteractiveDesk({
    id: 'event04_admin_cabinet',
    label: 'สมุดทะเบียนและบอร์ดวิทยาลัย (ตึกอำนวยการ)',
    sublabel: 'ใช้รหัสเปิดทะเบียนเพื่อรับตรา DISCIPLINE',
    x: -101,
    z: 62.2,
    coverColor: 0xa67c37,
    activeEvents: [4],
  });

  // Event 04 Trap: Black Handprint Side Door (flush against Admin Building South wall!)
  const cursedDoorFrame = new THREE.Group();
  cursedDoorFrame.position.set(-84, 0, 57.2);
  const doorMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.7, 3.0, 0.24)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: textures.handprintDoor,
        roughness: 0.72,
      }),
    ),
  );
  doorMesh.position.y = 1.5;
  cursedDoorFrame.add(doorMesh);
  scene.add(cursedDoorFrame);

  interactables.push({
    id: 'trap_handprint_door',
    label: 'ประตูข้างห้อง (มีรอยมือสีดำ!)',
    sublabel: 'เสียงข้างใน: "นักเรียน เปิดให้ครูหน่อย..."',
    danger: true,
    position: new THREE.Vector3(-84, 1.5, 58.6),
    radius: 3.8,
    activeEvents: [4],
  });

  // 2) Commerce Building (ตึกพาณิชยกรรม — Photo 2: 4F Butter-Yellow & Cream + Maroon Roof Parapet + Twin Maroon Stairwell Columns w/ 3 Slit Windows)
  {
    const cx = 18;
    const cz = 24;
    const cw = 96;
    const ch = 17.6;
    const cd = 66;
    const chw = cw / 2;
    const chd = cd / 2;
    const commGroup = new THREE.Group();
    commGroup.position.set(cx, 0, cz);

    // Concrete plinth + 4-Story Butter-Yellow & Blush-Cream main facade
    const cPlinth = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(cw + 1.4, 0.65, cd + 1.4)),
      concreteMat,
    );
    cPlinth.position.y = 0.325;
    commGroup.add(cPlinth);

    const cBody = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(cw, ch, cd)),
      commerceMaroon4FMat,
    );
    cBody.position.y = 0.65 + ch / 2;
    cBody.castShadow = !isSoftwareGl;
    cBody.receiveShadow = !isSoftwareGl;
    commGroup.add(cBody);

    // Protruding 3D Butter-Yellow horizontal floor balcony bands (Floors 1, 2, 3, 4)
    const yellowBandGeo = trackGeo(new THREE.BoxGeometry(cw + 0.9, 0.78, cd + 0.9));
    for (let fl = 1; fl <= 3; fl++) {
      const yBand = new THREE.Mesh(yellowBandGeo, commerceYellowBandMat);
      yBand.position.y = 0.65 + (ch / 4) * fl;
      commGroup.add(yBand);
    }

    // Bold Deep Maroon Roof Fascia Parapet wrapping all 4 sides (exact Photo 2 roofline)
    const cFascia = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(cw + 1.1, 1.35, cd + 1.1)),
      commerceMaroonTrimMat,
    );
    cFascia.position.y = 0.65 + ch + 0.45;
    commGroup.add(cFascia);

    const cRoofSlab = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(cw + 0.6, 0.4, cd + 0.6)),
      roofMat,
    );
    cRoofSlab.position.y = 0.65 + ch + 1.2;
    commGroup.add(cRoofSlab);

    // Maroon corner pilasters + ground-floor maroon piers
    const cCornerGeo = trackGeo(new THREE.BoxGeometry(1.4, ch + 1.1, 1.4));
    [
      [-chw, -chd],
      [chw, -chd],
      [-chw, chd],
      [chw, chd],
    ].forEach(([px, pz]) => {
      const p = new THREE.Mesh(cCornerGeo, commerceMaroonTrimMat);
      p.position.set(px, 0.65 + ch / 2, pz);
      commGroup.add(p);
    });

    // Helper: Iconic Twin Maroon-Terracotta Stairwell Tower w/ Pale Cream Center Panel & 3 Vertical Slit Windows (Photo 2 centerpiece!)
    const buildCommerceTower = (tx: number, tz: number, rotY: number) => {
      const tower = new THREE.Group();
      tower.position.set(tx, 0, tz);
      tower.rotation.y = rotY;
      // Twin thick full-height maroon-terracotta columns
      [-3.1, 3.1].forEach((ox) => {
        const col = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(1.75, ch + 1.5, 2.2)),
          commerceTerracottaPillarMat,
        );
        col.position.set(ox, 0.65 + ch / 2 + 0.25, 0.85);
        tower.add(col);
      });
      // Raised maroon crown cap above twin columns
      const crown = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(8.4, 1.55, 2.45)),
        commerceMaroonTrimMat,
      );
      crown.position.set(0, 0.65 + ch + 0.58, 0.9);
      tower.add(crown);
      // Pale blush-cream upper center tower face with 3 narrow vertical dark slit windows
      const creamPanel = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(4.5, 9.4, 1.4)),
        commerceCreamWallMat,
      );
      creamPanel.position.set(0, 12.6, 0.65);
      tower.add(creamPanel);
      [-1.15, 0, 1.15].forEach((sx) => {
        const slit = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.32, 2.2, 0.16)),
          darkGlassMat,
        );
        slit.position.set(sx, 12.9, 1.38);
        tower.add(slit);
      });
      // Butter-yellow mid balcony deck bridging between the two maroon columns
      const midDeck = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(4.8, 1.05, 1.85)),
        commerceYellowBandMat,
      );
      midDeck.position.set(0, 5.2, 0.82);
      tower.add(midDeck);
      commGroup.add(tower);
    };
    // Mount Photo 2 iconic maroon stairwell tower on East face (facing main spine road) & South face!
    buildCommerceTower(chw + 0.1, -12, Math.PI / 2);
    buildCommerceTower(12, chd + 0.1, 0);

    // Pitched terracotta entrance awnings along ground floor (East & South sides, matching Photo 2)
    const awningSouthGeo = trackGeo(new THREE.BoxGeometry(6.2, 0.22, 2.6));
    const awningEastGeo = trackGeo(new THREE.BoxGeometry(2.6, 0.22, 6.2));
    [-22, 6, 20].forEach((ez) => {
      const awnE = new THREE.Mesh(awningEastGeo, commerceTerracottaPillarMat);
      awnE.position.set(chw + 1.2, 3.15, ez);
      awnE.rotation.z = -0.24;
      commGroup.add(awnE);
    });
    [-32, -16, 28].forEach((sx) => {
      const awnS = new THREE.Mesh(awningSouthGeo, commerceTerracottaPillarMat);
      awnS.position.set(sx, 3.15, chd + 1.2);
      awnS.rotation.x = 0.24;
      commGroup.add(awnS);
    });

    // Readable Thai Sign "ตึกพาณิชยกรรม" on East facade facing the main road
    const commSignTex = createBuildingSignTexture(
      'ตึกพาณิชยกรรม',
      'COMMERCE & DIGITAL · 4F',
      maxAniso,
      textures.signCache,
    );
    const commSignMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: commSignTex,
        emissive: 0x35191c,
        emissiveMap: commSignTex,
        emissiveIntensity: 0.34,
        roughness: 0.48,
      }),
    );
    const commSign = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(9.2, 2.1, 0.18)),
      commSignMat,
    );
    commSign.position.set(chw + 0.58, 7.3, 4);
    commSign.rotation.y = Math.PI / 2;
    commGroup.add(commSign);

    scene.add(commGroup);
    colliders.push({
      id: 'commerce_bldg',
      minX: cx - chw - 0.5,
      maxX: cx + chw + 0.8,
      minZ: cz - chd - 0.5,
      maxZ: cz + chd + 0.8,
    });
  }

  addInteractiveDesk({
    id: 'event05_terminal_desk',
    label: 'สมุดควบคุมห้องคอมพิวเตอร์ Terminal 00',
    sublabel: 'เลือกเครื่องที่เวลาตรงกับนาฬิกาของคุณเท่านั้น',
    x: 70,
    z: 24,
    coverColor: 0x2f698a,
    activeEvents: [5],
  });

  // Faculty Parking Dome (โรงจอดรถคณะครู — North of Central Road, South of Chompoo Dome)
  addDomePavilion({
    id: 'faculty_parking',
    titleTh: 'โรงจอดรถคณะครู',
    subtitleEn: 'FACULTY PARKING',
    x: -54,
    z: -42,
    w: 48,
    d: 16,
    h: 4.8,
    signSide: 'south',
  });

  // --- ZONE 04: INDUSTRIAL TECH (PHOTO 1: 4F White + Sky-Blue Bands + Deep-Blue Metal Roof Skirt + 1 Grand Door Facing Football Field) ---
  {
    const ix = 162;
    const iz = 4;
    const iw = 94;
    const ih = 17.6;
    const id = 42;
    const ihw = iw / 2;
    const ihd = id / 2;
    const indGroup = new THREE.Group();
    indGroup.position.set(ix, 0, iz);

    // Concrete plinth + 4-Story white/sky-blue strip-window body
    const iPlinth = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(iw + 1.4, 0.55, id + 1.4)),
      concreteMat,
    );
    iPlinth.position.y = 0.275;
    indGroup.add(iPlinth);

    const iBody = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(iw, ih, id)),
      industrialBlue4FMat,
    );
    iBody.position.y = 0.55 + ih / 2;
    iBody.castShadow = !isSoftwareGl;
    iBody.receiveShadow = !isSoftwareGl;
    indGroup.add(iBody);

    // Signature Photo 1: Protruding Bright Sky-Cobalt Blue Horizontal Spandrel / Sunshade Bands (Floors 1, 2, 3)
    const blueBandFullGeo = trackGeo(new THREE.BoxGeometry(iw + 0.9, 1.35, id + 0.95));
    const blueBandStepGeo = trackGeo(new THREE.BoxGeometry(iw * 0.72, 1.42, id + 1.45));
    [4.75, 9.15, 13.55].forEach((by, idx) => {
      const band = new THREE.Mesh(blueBandFullGeo, industrialSkyBlueMat);
      band.position.y = by;
      indGroup.add(band);
      // Stepped projecting central blue sunshade slab on upper floors (just like Photo 1!)
      if (idx >= 1) {
        const stepBand = new THREE.Mesh(blueBandStepGeo, industrialSkyBlueMat);
        stepBand.position.y = by + 0.05;
        indGroup.add(stepBand);
      }
    });

    // Signature Photo 1: Crisp White Side Fin Walls at West & East ends (ผนังปีกข้างสีขาว)
    [-ihw - 0.15, ihw + 0.15].forEach((ex) => {
      const endFin = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.85, ih + 0.7, id + 1.8)),
        industrialWhiteWallMat,
      );
      endFin.position.set(ex, 0.55 + ih / 2, 0);
      indGroup.add(endFin);
    });

    // Signature Photo 1: Overhanging Deep Royal-Navy Corrugated Metal Roof Fascia Skirt across top 4th floor
    const navySkirt = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(iw + 2.8, 2.35, id + 2.8)),
      industrialNavyRoofMat,
    );
    navySkirt.position.y = 0.55 + ih + 0.75;
    indGroup.add(navySkirt);

    const iRoofCap = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(iw + 1.2, 0.45, id + 1.2)),
      roofMat,
    );
    iRoofCap.position.y = 0.55 + ih + 2.05;
    indGroup.add(iRoofCap);

    // Outdoor white AC condenser units mounted neatly along the South facade (Photo 1 detail)
    const acGeo = trackGeo(new THREE.BoxGeometry(0.95, 0.65, 0.42));
    [-34, -22, 18, 30, 38].forEach((axPos) => {
      const ac1 = new THREE.Mesh(acGeo, industrialWhiteWallMat);
      ac1.position.set(axPos, 5.8, ihd + 0.28);
      const ac2 = new THREE.Mesh(acGeo, industrialWhiteWallMat);
      ac2.position.set(axPos + 1.5, 10.2, ihd + 0.28);
      indGroup.add(ac1, ac2);
    });

    // MANDATORY USER SPEC: ONE Grand Main Entrance Door Facing the Football Field (ประตูใหญ่ 1 บาน ฝั่งสนามบอล — South face +Z!)
    const grandPortal = new THREE.Group();
    grandPortal.position.set(0, 0, ihd);
    // Concrete approach driveway apron extending toward the football field
    const apron = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(11.6, 0.18, 6.2)),
      concreteMat,
    );
    apron.position.set(0, 0.09, 3.1);
    grandPortal.add(apron);
    // White concrete portal side jambs framing ONE single wide grand entrance bay
    [-4.35, 4.35].forEach((jx) => {
      const jamb = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.1, 4.4, 1.3)),
        industrialWhiteWallMat,
      );
      jamb.position.set(jx, 2.2, 0.55);
      grandPortal.add(jamb);
    });
    // Bold protruding sky-blue portal overhang lintel right over the grand doorway
    const portalCanopy = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(11.8, 1.55, 2.6)),
      industrialSkyBlueMat,
    );
    portalCanopy.position.set(0, 4.85, 1.15);
    grandPortal.add(portalCanopy);
    // ONE Grand Oversized Main Entrance Door (ประตูใหญ่ 1 บาน) — dark steel industrial frame + recessed dark-glass panel
    const grandDoorFrame = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(7.6, 4.0, 0.35)),
      darkSteelMat,
    );
    grandDoorFrame.position.set(0, 2.15, 0.25);
    const grandDoorLeaf = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(6.9, 3.65, 0.18)),
      darkGlassMat,
    );
    grandDoorLeaf.position.set(0, 2.1, 0.42);
    // Single wide horizontal handle bar across the grand door
    const grandHandle = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.6, 0.1, 0.22)),
      industrialWhiteWallMat,
    );
    grandHandle.position.set(0, 1.45, 0.58);
    grandPortal.add(grandDoorFrame, grandDoorLeaf, grandHandle);
    indGroup.add(grandPortal);

    // Readable Thai Signs "ตึกอุตสาหกรรม" on BOTH South (Football Field grand entrance) & West (Main Spine Road)
    const indSignTex = createBuildingSignTexture(
      'ตึกอุตสาหกรรม',
      'INDUSTRIAL TECH · 4F',
      maxAniso,
      textures.signCache,
    );
    const indSignMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: indSignTex,
        emissive: 0x162d47,
        emissiveMap: indSignTex,
        emissiveIntensity: 0.36,
        roughness: 0.48,
      }),
    );
    const indSignS = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(9.2, 2.0, 0.18)),
      indSignMat,
    );
    indSignS.position.set(0, 7.0, ihd + 0.72);
    const indSignW = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(9.2, 2.0, 0.18)),
      indSignMat,
    );
    indSignW.position.set(-ihw - 0.65, 7.0, 0);
    indSignW.rotation.y = -Math.PI / 2;
    indGroup.add(indSignS, indSignW);

    scene.add(indGroup);
    colliders.push({
      id: 'industrial_bldg',
      minX: ix - ihw - 0.6,
      maxX: ix + ihw + 0.6,
      minZ: iz - ihd - 0.5,
      maxZ: iz + ihd + 0.9,
    });
  }

  addInteractiveDesk({
    id: 'event06_breaker_panel',
    label: 'สมุดคู่มือแผงไฟฉุกเฉิน (ตึกอุตสาหกรรม)',
    sublabel: 'เรียงสัญลักษณ์เพื่อคืนแสงสว่างกลุ่มแผนกช่าง',
    x: 111,
    z: 4,
    coverColor: 0xb0722c,
    activeEvents: [6],
  });

  // Self-running forbidden industrial lathe machine (Rule 07 trap!)
  const machineGroup = new THREE.Group();
  machineGroup.position.set(111.5, 0, 16);
  const mBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 1.0, 1.3)), darkSteelMat);
  mBase.position.y = 0.5;
  const mHead = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.8, 0.9, 1.05)), trimCrimsonMat);
  mHead.position.set(-0.65, 1.45, 0);
  const mSpindle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 1.2, 10)), roofMat);
  mSpindle.rotation.z = Math.PI / 2;
  mSpindle.position.set(0.3, 1.45, 0);
  machineGroup.add(mBase, mHead, mSpindle);
  scene.add(machineGroup);

  interactables.push({
    id: 'trap_running_machine',
    label: 'เครื่องกลึงที่ทำงานเอง (ห้ามสัมผัส!)',
    sublabel: 'เครื่องจักรหมุนเองโดยไม่มีคนควบคุม',
    danger: true,
    position: new THREE.Vector3(111.5, 1.2, 16),
    radius: 3.6,
    activeEvents: [6, 7],
  });

  // Construction Dept (แผนกวิชาก่อสร้าง — ตึกแถวชั้นเดียว)
  addBuilding({
    id: 'construction_dept',
    titleTh: 'แผนกวิชาก่อสร้าง',
    subtitleEn: 'CONSTRUCTION WORKSHOP · 1F',
    x: 148,
    z: -164,
    w: 96,
    h: 4.6,
    d: 24,
    signFace: 'south',
    floors: 1,
    facadeMatOverride: workshopRow1FMat,
    rowBays: 8,
  });

  // Metallurgy & Welding Dept (แผนกช่างเชื่อมโลหะ / โลหะการ — ตึกแถวชั้นเดียว)
  addBuilding({
    id: 'metallurgy_dept',
    titleTh: 'แผนกโลหะการ',
    subtitleEn: 'WELDING & METALLURGY · 1F',
    x: 118,
    z: -121,
    w: 42,
    h: 4.6,
    d: 26,
    signFace: 'south',
    floors: 1,
    facadeMatOverride: workshopRow1FMat,
    rowBays: 4,
  });

  // Machine Shop Dept (แผนกช่างกลโรงงาน — ตึกแถวชั้นเดียว)
  addBuilding({
    id: 'machining_dept',
    titleTh: 'แผนกช่างกลโรงงาน',
    subtitleEn: 'MACHINE SHOP DEPT. · 1F',
    x: 172,
    z: -121,
    w: 54,
    h: 4.6,
    d: 26,
    signFace: 'south',
    floors: 1,
    facadeMatOverride: workshopRow1FMat,
    rowBays: 5,
  });

  addInteractiveDesk({
    id: 'event07_station_construction',
    label: 'สมุดแบบแปลน 1: แผนกวิชาก่อสร้าง',
    sublabel: 'ประกอบขั้นตอนแบบแปลนอาคาร',
    x: 148,
    z: -149,
    coverColor: 0xa64d38,
    activeEvents: [7],
  });
  addInteractiveDesk({
    id: 'event07_station_welding',
    label: 'สมุดงานเชื่อม 2: แผนกโลหะการ',
    sublabel: 'จับคู่อุปกรณ์ความปลอดภัยงานเชื่อม',
    x: 118,
    z: -105,
    coverColor: 0xa64d38,
    activeEvents: [7],
  });
  addInteractiveDesk({
    id: 'event07_station_machining',
    label: 'สมุดช่างกล 3: แผนกช่างกลโรงงาน',
    sublabel: 'จับคู่ชิ้นงานกับเครื่องมือกล',
    x: 172,
    z: -105,
    coverColor: 0xa64d38,
    activeEvents: [7],
  });

  // --- ZONE 05: CANTEEN DOME (STAGE + DINING ROWS) + FOOD STALLS + JAY SRI + CHOMPOO + ORG + SUPPLY ---
  // 1) Open-Air Canteen Dome Pavilion (โรงอาหาร — same vaulted steel dome style as Parking Dome!)
  addDomePavilion({
    id: 'canteen_pavilion',
    titleTh: 'โรงอาหาร',
    subtitleEn: 'SWTC CANTEEN DOME',
    x: 148,
    z: -84,
    w: 96,
    d: 20,
    h: 6.2,
    signSide: 'west',
  });

  // Front Stage at the front (West end) of the Canteen Dome (Rule 06 trap!)
  const stageGroup = new THREE.Group();
  stageGroup.position.set(107, 0, -84);
  const stageDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.0, 0.82, 14.0)), woodMat);
  stageDeck.position.y = 0.41;
  const stageStep = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.38, 6.0)), concreteMat);
  stageStep.position.set(5.05, 0.19, 0);
  const stageBackdrop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.35, 3.6, 13.4)), trimCrimsonMat);
  stageBackdrop.position.set(-4.2, 2.6, 0);
  const micStand = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.05, 1.75, 8)), darkSteelMat);
  micStand.position.set(2.4, 1.65, 0);
  const micHead = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 8, 8)), warmBulbMat);
  micHead.position.set(2.4, 2.57, 0);
  stageGroup.add(stageDeck, stageStep, stageBackdrop, micStand, micHead);
  scene.add(stageGroup);

  hazards.push({
    id: 'hazard_canteen_stage',
    ruleId: 6,
    eventId: 8,
    centerX: 107,
    centerZ: -84,
    halfW: 4.8,
    halfD: 7.4,
    safePushX: 118,
    safePushZ: -84,
    message: 'ฝ่าฝืนกฎข้อ 06! คุณก้าวขึ้นบนเวทีหน้าโรงอาหาร เงาไร้หน้าทุกโต๊ะหันควับมาจ้องคุณ!',
  });

  // Rows of Canteen Dining Tables & Attached Benches lined cleanly across the open courtyard
  const cTableTopGeo = trackGeo(new THREE.BoxGeometry(3.8, 0.08, 1.15));
  const cBenchGeo = trackGeo(new THREE.BoxGeometry(3.8, 0.07, 0.36));
  const cLegGeo = trackGeo(new THREE.BoxGeometry(0.1, 0.78, 1.8));
  const cBenchLegGeo = trackGeo(new THREE.BoxGeometry(0.09, 0.44, 0.32));
  const tableXs = [122, 134, 146, 158, 170, 182];
  const tableZs = [-90, -84, -78];

  tableXs.forEach((tx, xi) => {
    tableZs.forEach((tz, zi) => {
      const diningSet = new THREE.Group();
      diningSet.position.set(tx, 0, tz);

      const top = new THREE.Mesh(cTableTopGeo, woodMat);
      top.position.y = 0.78;
      const legL = new THREE.Mesh(cLegGeo, darkSteelMat);
      legL.position.set(-1.35, 0.39, 0);
      const legR = new THREE.Mesh(cLegGeo, darkSteelMat);
      legR.position.set(1.35, 0.39, 0);

      const benchN = new THREE.Mesh(cBenchGeo, woodMat);
      benchN.position.set(0, 0.44, -0.84);
      const benchS = new THREE.Mesh(cBenchGeo, woodMat);
      benchS.position.set(0, 0.44, 0.84);
      const bLegNL = new THREE.Mesh(cBenchLegGeo, darkSteelMat);
      bLegNL.position.set(-1.35, 0.22, -0.84);
      const bLegNR = new THREE.Mesh(cBenchLegGeo, darkSteelMat);
      bLegNR.position.set(1.35, 0.22, -0.84);
      const bLegSL = new THREE.Mesh(cBenchLegGeo, darkSteelMat);
      bLegSL.position.set(-1.35, 0.22, 0.84);
      const bLegSR = new THREE.Mesh(cBenchLegGeo, darkSteelMat);
      bLegSR.position.set(1.35, 0.22, 0.84);

      diningSet.add(top, legL, legR, benchN, benchS, bLegNL, bLegNR, bLegSL, bLegSR);
      scene.add(diningSet);

      // Place silent faceless diners on selected tables facing the front stage
      if ((xi + zi) % 3 === 0) {
        canteenShadows.push(createFacelessShadow(tx - 0.6, tz - 0.9, -Math.PI / 2, 0.95));
      }
    });
  });

  // 3 Collectible Activity Pass Booklets placed across the Canteen Dining Tables (Event 08)
  const cardSpots = [
    { idx: 1, x: 134, z: -90, label: 'บัตรกิจกรรม 1/3: จิตอาสา' },
    { idx: 2, x: 158, z: -78, label: 'บัตรกิจกรรม 2/3: แข่งขันทักษะ' },
    { idx: 3, x: 182, z: -84, label: 'บัตรกิจกรรม 3/3: อีสปอร์ต RoV' },
  ];
  cardSpots.forEach((spot) => {
    const cg = createMissionNotebook(0x467a62);
    cg.position.set(spot.x, 0.84, spot.z);
    cg.scale.setScalar(0.95);
    scene.add(cg);
    canteenCardMeshes.set(spot.idx, cg);
    interactables.push({
      id: `event08_card_${spot.idx}`,
      label: spot.label,
      sublabel: 'เก็บให้ครบ 3 ใบโดยไม่ขึ้นเวทีด้านหน้า',
      position: new THREE.Vector3(spot.x, 0.95, spot.z),
      radius: 3.8,
      mesh: cg,
      activeEvents: [8],
    });
  });

  // 2) Long Food Stalls Row with Front Serving Counter (ร้านขายอาหาร — South of Canteen Inner Lane)
  addBuilding({
    id: 'food_stalls_row',
    titleTh: 'ร้านขายอาหาร',
    subtitleEn: 'FOOD STALLS ROW',
    x: 132,
    z: -54,
    w: 52,
    h: 4.6,
    d: 14,
    signFace: 'north',
  });

  const counterStoneMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xbcb5a8, roughness: 0.45, metalness: 0.12 }),
  );
  const foodCounterGroup = new THREE.Group();
  foodCounterGroup.position.set(132, 0, -62.1);
  // Long continuous tiled counter base & serving top across all stalls
  const fcBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(49.5, 0.96, 1.1)), concreteMat);
  fcBase.position.y = 0.48;
  const fcTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(50.2, 0.12, 1.42)), counterStoneMat);
  fcTop.position.y = 1.02;
  foodCounterGroup.add(fcBase, fcTop);
  // Stall partition pillars & stainless food display trays along the long counter
  const stallColGeo = trackGeo(new THREE.BoxGeometry(0.22, 2.2, 0.9));
  const trayGeo = trackGeo(new THREE.BoxGeometry(1.8, 0.14, 0.65));
  const trayMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9aa3ad, roughness: 0.3, metalness: 0.72 }),
  );
  for (let s = 0; s <= 6; s++) {
    const sx = -24 + s * 8;
    const div = new THREE.Mesh(stallColGeo, darkSteelMat);
    div.position.set(sx, 1.95, 0.25);
    foodCounterGroup.add(div);
    if (s < 6) {
      const tray1 = new THREE.Mesh(trayGeo, trayMat);
      tray1.position.set(sx + 2.6, 1.15, 0);
      const tray2 = new THREE.Mesh(trayGeo, trayMat);
      tray2.position.set(sx + 5.2, 1.15, 0);
      foodCounterGroup.add(tray1, tray2);
    }
  }
  scene.add(foodCounterGroup);

  // 3) Separate Short Jay Sri Sweet Drinks Shop (ร้านเจ๊ศรี — standalone kiosk East of Food Stalls)
  addBuilding({
    id: 'jaysri_drinks_shop',
    titleTh: 'ร้านเจ๊ศรี',
    subtitleEn: 'SWEET DRINKS · ขายน้ำหวาน',
    x: 184,
    z: -54,
    w: 22,
    h: 4.4,
    d: 14,
    signFace: 'north',
  });

  const jaySriCounter = new THREE.Group();
  jaySriCounter.position.set(184, 0, -62.1);
  const jsBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(19.0, 0.96, 1.1)), concreteMat);
  jsBase.position.y = 0.48;
  const jsTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(19.6, 0.12, 1.42)), counterStoneMat);
  jsTop.position.y = 1.02;
  jaySriCounter.add(jsBase, jsTop);

  // Colorful Thai Sweet-Drink Dispenser Jars (โหลน้ำหวาน: น้ำแดง น้ำเขียว น้ำส้ม ชาเย็น นมเย็น บลูฮาวาย)
  const jarGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.22, 0.56, 10));
  const lidGeo = trackGeo(new THREE.CylinderGeometry(0.26, 0.26, 0.08, 10));
  const drinkColors = [0xd93838, 0x2ea653, 0xe8832a, 0xc97428, 0xe87aa8, 0x3895d9];
  drinkColors.forEach((hex, idx) => {
    const jx = -5.5 + idx * 2.2;
    const drinkMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: hex,
        emissive: hex,
        emissiveIntensity: 0.24,
        roughness: 0.22,
        metalness: 0.1,
      }),
    );
    const jar = new THREE.Mesh(jarGeo, drinkMat);
    jar.position.set(jx, 1.36, 0);
    const lid = new THREE.Mesh(lidGeo, darkSteelMat);
    lid.position.set(jx, 1.68, 0);
    jaySriCounter.add(jar, lid);
  });
  scene.add(jaySriCounter);

  // 4) Chompoo Phantip Dome (โดมชมพูพันธุ์ทิพย์ — West of Upper Spine, North of Faculty Parking)
  addDomePavilion({
    id: 'chompoo_dome',
    titleTh: 'โดมชมพูพันธุ์ทิพย์',
    subtitleEn: 'FUTSAL & SCOUT DOME',
    x: -24,
    z: -88,
    w: 108,
    d: 54,
    h: 7.4,
    signSide: 'east',
  });

  // Event 10: Central Scout Rope Circle + Faceless Scout Shadows (Rule 09 trap!)
  const ropeRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(11.5, 0.12, 8, 44)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xc29e68, roughness: 0.9 })),
  );
  ropeRing.rotation.x = Math.PI / 2;
  ropeRing.position.set(-24, 0.16, -88);
  scene.add(ropeRing);

  for (let i = 0; i < 9; i++) {
    const angle = ((i + 1) / 10) * Math.PI * 2;
    const sx = -24 + Math.cos(angle) * 12.3;
    const sz = -88 + Math.sin(angle) * 12.3;
    scoutShadows.push(createFacelessShadow(sx, sz, Math.atan2(-24 - sx, -88 - sz), 1.05));
  }

  hazards.push({
    id: 'hazard_scout_circle',
    ruleId: 9,
    eventId: 10,
    centerX: -24,
    centerZ: -88,
    halfW: 10.6,
    halfD: 10.6,
    safePushX: 38,
    safePushZ: -88,
    message: 'ฝ่าฝืนกฎข้อ 09! คุณก้าวข้ามวงเชือกลูกเสือหลังเสียงนกหวีดสามครั้ง วิญญาณล้อมรอบตัวคุณ!',
  });

  // Event 10: Clue Notebook & Video Archive on outer East edge of Chompoo Dome
  addInteractiveDesk({
    id: 'event10_video_player',
    label: 'สมุดบันทึกและเทปคืนก่อน (ขอบโดมชมพูฯ)',
    sublabel: 'เปิดดูความจริงของคำสาปเพื่อรับเบาะแสลับ 3',
    x: 33,
    z: -88,
    coverColor: 0x9c3f34,
    activeEvents: [10],
  });

  // 5) Student Organization Building (ตึกองค์การ — West of Upper Spine, North-East of Chompoo Dome)
  addBuilding({
    id: 'student_org_bldg',
    titleTh: 'ตึกองค์การ',
    subtitleEn: 'STUDENT ORGANIZATION',
    x: 16,
    z: -138,
    w: 68,
    h: 9.5,
    d: 22,
    signFace: 'south',
  });

  // 6) Supply Building (อาคารพัสดุ — West of Student Org, North-West of Chompoo Dome)
  addBuilding({
    id: 'supply_bldg',
    titleTh: 'อาคารพัสดุ',
    subtitleEn: 'SUPPLY & LOCKERS',
    x: -96,
    z: -134,
    w: 78,
    h: 9.5,
    d: 24,
    signFace: 'south',
  });

  addInteractiveDesk({
    id: 'event09_supply_lockers',
    label: 'สมุดตรวจพัสดุและตู้กิจกรรม (อาคารพัสดุ)',
    sublabel: 'จับคู่บัตร 3 ใบกับกล่องปลอดภัย (ห้ามเปิดตู้ที่มีเสียงเคาะ 3 ครั้ง)',
    x: -96,
    z: -119,
    coverColor: 0x45735d,
    activeEvents: [9],
  });

  // --- ZONE 06: REGULATION-SCALE FOOTBALL FIELD (สนามบอล — East of Entrance Spine, South of Industrial!) ---
  const pitch = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(96, 142)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: textures.footballPitch,
        roughness: 0.92,
      }),
    ),
  );
  pitch.rotation.x = -Math.PI / 2;
  pitch.position.set(162, 0.04, 124);
  scene.add(pitch);

  // Football Goalposts (North & South)
  const addGoalpost = (gx: number, gz: number) => {
    const g = new THREE.Group();
    g.position.set(gx, 0, gz);
    const whiteMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xe6e6e6, roughness: 0.4, metalness: 0.3 }),
    );
    const postGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 2.8, 8));
    const lp = new THREE.Mesh(postGeo, whiteMat);
    lp.position.set(-4.0, 1.4, 0);
    const rp = new THREE.Mesh(postGeo, whiteMat);
    rp.position.set(4.0, 1.4, 0);
    const bar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 8.1, 8)), whiteMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.y = 2.8;
    g.add(lp, rp, bar);
    scene.add(g);
  };
  addGoalpost(162, 58);
  addGoalpost(162, 190);

  // 4 Tall 19m Unlit Stadium Floodlight Towers (pitch-dark football field at night)
  const unlitFloodMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x22262e, roughness: 0.5, metalness: 0.35 }),
  );
  [
    [110, 56],
    [214, 56],
    [110, 192],
    [214, 192],
  ].forEach(([fx, fz]) => {
    const tower = new THREE.Group();
    tower.position.set(fx, 0, fz);
    const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.42, 19, 8)), darkSteelMat);
    pole.position.y = 9.5;
    const head = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 1.1, 0.55)), darkSteelMat);
    head.position.y = 19.2;
    const lamp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.7, 0.72, 0.16)), unlitFloodMat);
    lamp.position.set(0, 19.1, fx < 162 ? 0.32 : -0.32);
    tower.add(pole, head, lamp);
    scene.add(tower);
  });

  // Event 11: Unowned Soccer Ball (Rule 10 trap!)
  const soccerBall = new THREE.Group();
  soccerBall.position.set(128, 0.28, 124);
  const ballSphere = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.28, 14, 12)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xeee9dc, roughness: 0.45 })),
  );
  const ballStripe = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.275, 0.032, 6, 16)),
    shadowBodyMat,
  );
  soccerBall.add(ballSphere, ballStripe);
  scene.add(soccerBall);

  interactables.push({
    id: 'trap_soccer_ball',
    label: 'ลูกบอลที่กลิ้งมาหยุดตรงหน้า',
    sublabel: 'เสียงเด็ก: "พี่ครับ... เตะบอลคืนให้ผมหน่อย" (กฎข้อ 10!)',
    danger: true,
    position: new THREE.Vector3(128, 0.4, 124),
    radius: 4.0,
    mesh: soccerBall,
    activeEvents: [11],
  });

  // =========================================================================
  // 8 & 9. WORKING SAFE STREETLAMPS (18 Lit Sodium Lamps + Light Pools + 5 Pooled PointLights)
  //        Replaces magic circles: players shelter directly under working streetlamps!
  // =========================================================================
  const lightPoolMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.lightPool,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  const lightPoolGeo = trackGeo(new THREE.PlaneGeometry(9.6, 9.6));
  lightPoolGeo.rotateX(-Math.PI / 2);

  const lightConeMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffc472,
      transparent: true,
      opacity: 0.09,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const lightConeGeo = trackGeo(new THREE.ConeGeometry(4.3, 7.6, 18, 1, true));

  const lampBaseGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.36, 0.65, 8));
  const lampPoleGeo = trackGeo(new THREE.CylinderGeometry(0.1, 0.15, 7.6, 8));
  const lampArmGeo = trackGeo(new THREE.BoxGeometry(3.5, 0.11, 0.11));
  const lampHeadGeo = trackGeo(new THREE.BoxGeometry(0.68, 0.16, 0.34));
  const lampBulbGeo = trackGeo(new THREE.BoxGeometry(0.54, 0.11, 0.24));

  CHALK_CIRCLES.forEach((spot) => {
    // Ground illumination pool directly under the overhanging lamp head
    const poolMesh = new THREE.Mesh(lightPoolGeo, lightPoolMat);
    poolMesh.position.set(spot.x, 0.09, spot.z);
    scene.add(poolMesh);
    chalkRingMeshes.push(poolMesh);

    // Volumetric warm downward shaft of light from the sodium fixture
    const coneMesh = new THREE.Mesh(lightConeGeo, lightConeMat);
    coneMesh.position.set(spot.x, 3.85, spot.z);
    scene.add(coneMesh);
    lightConeMeshes.push(coneMesh);

    // Streetlamp pole stands 3.4m to the curb side so player walks freely into the light pool
    const poleOffsetX = 3.4;
    const lg = new THREE.Group();
    lg.position.set(spot.x + poleOffsetX, 0, spot.z);

    const base = new THREE.Mesh(lampBaseGeo, concreteMat);
    base.position.y = 0.325;
    const pole = new THREE.Mesh(lampPoleGeo, darkSteelMat);
    pole.position.y = 4.1;
    // Arm reaches back (-X) directly over (spot.x, spot.z)
    const arm = new THREE.Mesh(lampArmGeo, darkSteelMat);
    arm.position.set(-poleOffsetX / 2, 7.85, 0);
    const head = new THREE.Mesh(lampHeadGeo, darkSteelMat);
    head.position.set(-poleOffsetX, 7.85, 0);
    const bulb = new THREE.Mesh(lampBulbGeo, warmBulbMat);
    bulb.position.set(-poleOffsetX, 7.73, 0);

    lg.add(base, pole, arm, head, bulb);
    scene.add(lg);
  });

  // 5 Dynamic Pooled PointLights (engine assigns them each frame to the 5 nearest safe streetlamps!)
  for (let i = 0; i < 5; i++) {
    const spot = CHALK_CIRCLES[i % CHALK_CIRCLES.length];
    const pl = new THREE.PointLight(0xffb45c, 52, 34, 1.75);
    pl.position.set(spot.x, 7.2, spot.z);
    scene.add(pl);
    streetLights.push(pl);
  }

  // =========================================================================
  // 10. 168-RAI PERIMETER FENCE & TROPICAL TREE GROVES (Clear on Football Field side!)
  // =========================================================================
  const northFence = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(466, 2.2, 0.22)), darkSteelMat);
  northFence.position.set(5, 1.1, -256);
  scene.add(northFence);

  const sideFenceGeo = trackGeo(new THREE.BoxGeometry(0.22, 2.2, 512));
  const westFence = new THREE.Mesh(sideFenceGeo, darkSteelMat);
  westFence.position.set(-226, 1.1, -2);
  const eastFence = new THREE.Mesh(sideFenceGeo, darkSteelMat);
  eastFence.position.set(236, 1.1, -2);
  scene.add(westFence, eastFence);

  // South fence left and right of Main Gate (X = 92, Z = 230)
  const sFenceL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(309, 2.2, 0.22)), darkSteelMat);
  sFenceL.position.set(-71.5, 1.1, 230);
  const sFenceR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(135, 2.2, 0.22)), darkSteelMat);
  sFenceR.position.set(168.5, 1.1, 230);
  scene.add(sFenceL, sFenceR);

  // Instanced Tropical Trees framing West & North campus only (ZERO trees on the Football Field side!)
  const treePositions: [number, number, number][] = [];
  let seed = 42168;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 144; i++) {
    const side = i % 4;
    let tx = 0;
    let tz = 0;
    if (side === 0) {
      tx = -238 - rand() * 55;
      tz = -270 + rand() * 520;
    } else if (side === 1) {
      tx = 248 + rand() * 55;
      tz = -270 + rand() * 520;
      if (tz > 20) continue; // Keep entire Football Field east perimeter completely clear of trees
    } else if (side === 2) {
      tx = -260 + rand() * 530;
      tz = -268 - rand() * 55;
    } else {
      tx = -260 + rand() * 530;
      if (tx > 70) continue; // Keep Entrance & Football Field south-east side clear of trees
      tz = 276 + rand() * 48;
    }
    treePositions.push([tx, tz, 1.15 + rand() * 0.75]);
  }
  // West & North campus courtyard trees (100% clear of all buildings, roads & Football Field!)
  [
    [-186, 160, 1.3],
    [-186, 80, 1.35],
    [-186, -40, 1.3],
    [-186, -120, 1.25],
    [-160, 196, 1.3],
    [-100, 196, 1.35],
    [-40, 196, 1.25],
    [16, 196, 1.2],
    [-150, -180, 1.3],
    [-80, -188, 1.35],
    [0, -188, 1.25],
    [42, -196, 1.2],
    [148, -206, 1.35],
    [214, -150, 1.3],
    [214, -90, 1.25],
  ].forEach((t) => treePositions.push(t as [number, number, number]));

  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.44, 4.2, 7));
  const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2d231c, roughness: 0.92 }));
  const canopyGeo = trackGeo(new THREE.DodecahedronGeometry(2.8, 0));
  const canopyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88 }));

  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
  const canopyInst = new THREE.InstancedMesh(canopyGeo, canopyMat, treePositions.length);
  const dummy = new THREE.Object3D();
  const tintColor = new THREE.Color();

  treePositions.forEach(([tx, tz, sc], idx) => {
    dummy.position.set(tx, 2.1 * sc, tz);
    dummy.scale.set(sc, sc, sc);
    dummy.rotation.y = rand() * Math.PI * 2;
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(tx, 5.4 * sc, tz);
    dummy.scale.set(sc * 1.18, sc * 0.88, sc * 1.18);
    dummy.updateMatrix();
    canopyInst.setMatrixAt(idx, dummy.matrix);

    tintColor.setHSL(0.36 + (rand() - 0.5) * 0.05, 0.25, 0.11 + rand() * 0.05);
    canopyInst.setColorAt(idx, tintColor);
  });
  trunkInst.instanceMatrix.needsUpdate = true;
  canopyInst.instanceMatrix.needsUpdate = true;
  if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;
  trunkInst.computeBoundingSphere();
  canopyInst.computeBoundingSphere();
  scene.add(trunkInst, canopyInst);

  // =========================================================================
  // 11. THE WATCHER — TALL FACELESS ENTITY (Composite 9-part THREE.Group)
  // =========================================================================
  const watcherGroup = new THREE.Group();
  watcherGroup.position.set(24, 0, 152);

  const wMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x09090d,
      emissive: 0x1e0707,
      emissiveIntensity: 0.5,
      roughness: 0.72,
      metalness: 0.18,
    }),
  );
  const wHeadMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1d1a1f,
      emissive: 0x3a1010,
      emissiveIntensity: 0.45,
      roughness: 0.4,
      metalness: 0.2,
    }),
  );

  const wShadow = new THREE.Mesh(contactDiscGeo, contactShadowMat);
  wShadow.scale.setScalar(1.8);
  wShadow.position.y = 0.025;
  watcherGroup.add(wShadow);

  const wLegGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.07, 1.55, 8));
  const wLLeg = new THREE.Mesh(wLegGeo, wMat);
  wLLeg.position.set(-0.19, 0.77, 0);
  const wRLeg = new THREE.Mesh(wLegGeo, wMat);
  wRLeg.position.set(0.19, 0.77, 0);

  const wTorso = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.38, 0.22, 1.25, 10)), wMat);
  wTorso.position.y = 2.08;

  const wShoulders = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.02, 0.26, 0.34)), wMat);
  wShoulders.position.y = 2.66;

  const wArmGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.048, 1.45, 8));
  const wLArm = new THREE.Mesh(wArmGeo, wMat);
  wLArm.position.set(-0.52, 1.95, 0.05);
  wLArm.rotation.z = 0.1;
  const wRArm = new THREE.Mesh(wArmGeo, wMat);
  wRArm.position.set(0.52, 1.95, 0.05);
  wRArm.rotation.z = -0.1;

  const wNeck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.085, 0.105, 0.26, 8)), wMat);
  wNeck.position.y = 2.86;

  const wHead = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.26, 14, 12)), wHeadMat);
  wHead.scale.set(0.86, 1.24, 0.92);
  wHead.position.y = 3.18;

  const wHalo = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(1.1, 2.8, 24)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xa63c32,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    ),
  );
  wHalo.position.set(0, 1.95, -0.35);

  watcherGroup.add(wLLeg, wRLeg, wTorso, wShoulders, wLArm, wRArm, wNeck, wHead, wHalo);
  scene.add(watcherGroup);

  // =========================================================================
  // 11A. POOLED ROAMING UNIFORMED GHOSTS (Teacher Photo 1 + 3 Students Photos 2, 3, 4)
  // =========================================================================
  const roamingGhosts: Record<GhostVariant, THREE.Group> = {
    teacher: createUniformedGhost('teacher', 92, 184, 0, 1.12),
    student_white: createUniformedGhost('student_white', 92, 184, 0, 1.08),
    student_shop: createUniformedGhost('student_shop', 92, 184, 0, 1.12),
    student_female: createUniformedGhost('student_female', 92, 184, 0, 1.05),
  };
  (Object.keys(roamingGhosts) as GhostVariant[]).forEach((k) => {
    roamingGhosts[k].visible = false;
  });

  // =========================================================================
  // 11B. NIGHT SKY MOON & STARFIELD (scaled for 480m view distance)
  // =========================================================================
  const moonMesh = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(10.5, 24)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xe6dec8,
        fog: false,
        transparent: true,
        opacity: 0.72,
      }),
    ),
  );
  moonMesh.position.set(-85, 120, -320);
  scene.add(moonMesh);

  const starPositions = new Float32Array(200 * 3);
  for (let i = 0; i < 200; i++) {
    const theta = rand() * Math.PI * 2;
    const phi = 0.22 + rand() * 0.92;
    const r = 380;
    starPositions[i * 3] = Math.cos(theta) * Math.sin(phi) * r;
    starPositions[i * 3 + 1] = Math.cos(phi) * r + 35;
    starPositions[i * 3 + 2] = Math.sin(theta) * Math.sin(phi) * r;
  }
  const starGeo = trackGeo(new THREE.BufferGeometry());
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const starMat = trackMat(
    new THREE.PointsMaterial({
      color: 0xd8dce8,
      size: 1.3,
      transparent: true,
      opacity: 0.55,
      fog: false,
    }),
  );
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  // =========================================================================
  // 12. DIEGETIC WAYFINDING OBJECTIVE BEACON (visible across 168 rai!)
  // =========================================================================
  const beaconMesh = new THREE.Group();
  const beaconMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xe69f5c,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const beaconRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xf4c27a,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    }),
  );
  const beaconPillar = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.28, 0.72, 24, 12, 1, true)),
    beaconMat,
  );
  beaconPillar.position.y = 12;
  const beaconRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.95, 0.06, 8, 24)), beaconRingMat);
  beaconRing.rotation.x = Math.PI / 2;
  beaconRing.position.y = 0.16;
  beaconMesh.add(beaconPillar, beaconRing);
  scene.add(beaconMesh);

  return {
    colliders,
    interactables,
    hazards,
    watcherGroup,
    roamingGhosts,
    assemblyShadows,
    canteenShadows,
    scoutShadows,
    soccerBall,
    canteenCardMeshes,
    gateLeftDoor,
    gateRightDoor,
    falseSunriseGlow,
    beaconMesh,
    streetLights,
    spinningMachinePart: mSpindle,
    chalkRingMeshes,
    lightConeMeshes,
    disposables: { geometries, materials },
  };
}
