import * as THREE from 'three';
import type { BoardThemeSpec } from '../game/themes';
import type { BoardThemeTextureSet, SurroundThemeTextureSet } from './textures';

export const CELL_SPACING = 1.48;

export function getCellWorldPosition(cellIndex: number): { x: number; z: number } {
  const col = cellIndex % 3;
  const row = Math.floor(cellIndex / 3);
  return {
    x: (col - 1) * CELL_SPACING,
    z: (row - 1) * CELL_SPACING,
  };
}

export interface MaterialLibrary {
  walnut: THREE.MeshStandardMaterial;
  slate: THREE.MeshStandardMaterial;
  brass: THREE.MeshPhysicalMaterial;
  graphite: THREE.MeshStandardMaterial;
  tealMetal: THREE.MeshPhysicalMaterial;
  amberBrass: THREE.MeshPhysicalMaterial;
  tealGhost: THREE.MeshStandardMaterial;
  amberGhost: THREE.MeshStandardMaterial;
  socketInlay: THREE.MeshStandardMaterial;
  hoverRing: THREE.MeshStandardMaterial;
  winBeam: THREE.MeshStandardMaterial;
  plinth: THREE.MeshStandardMaterial;
  shadowPlane: THREE.MeshBasicMaterial;
  applyBoardTheme: (spec: BoardThemeSpec, textures: BoardThemeTextureSet) => void;
  applySurroundTheme: (textures: SurroundThemeTextureSet) => void;
  dispose: () => void;
}

export function createMaterialLibrary(
  boardTextures: BoardThemeTextureSet,
  surroundTextures: SurroundThemeTextureSet,
  contactShadow: THREE.CanvasTexture,
  initialBoardSpec: BoardThemeSpec,
): MaterialLibrary {
  const walnut = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: boardTextures.frameColor,
    bumpMap: boardTextures.frameBump,
    bumpScale: 0.015,
    roughness: initialBoardSpec.frameRoughness,
    metalness: 0.06,
  });

  const slate = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: boardTextures.surfaceColor,
    bumpMap: boardTextures.surfaceBump,
    bumpScale: 0.012,
    roughness: initialBoardSpec.surfaceRoughness,
    metalness: 0.08,
  });

  const brass = new THREE.MeshPhysicalMaterial({
    color: initialBoardSpec.railHex,
    roughness: initialBoardSpec.railRoughness,
    metalness: initialBoardSpec.railMetalness,
    emissive: initialBoardSpec.railEmissive ?? 0x000000,
    emissiveIntensity: initialBoardSpec.railEmissiveIntensity ?? 0,
    clearcoat: 0.3,
    clearcoatRoughness: 0.2,
  });

  const graphite = new THREE.MeshStandardMaterial({
    color: 0x252c37,
    roughness: 0.72,
    metalness: 0.2,
  });

  const tealMetal = new THREE.MeshPhysicalMaterial({
    color: initialBoardSpec.xColor,
    emissive: initialBoardSpec.xColor,
    emissiveIntensity: initialBoardSpec.pieceEmissiveIntensity ?? 0,
    roughness: 0.26,
    metalness: 0.72,
    clearcoat: 0.45,
    clearcoatRoughness: 0.18,
  });

  const amberBrass = new THREE.MeshPhysicalMaterial({
    color: initialBoardSpec.oColor,
    emissive: initialBoardSpec.oColor,
    emissiveIntensity: initialBoardSpec.pieceEmissiveIntensity ?? 0,
    roughness: 0.2,
    metalness: 0.88,
    clearcoat: 0.4,
    clearcoatRoughness: 0.16,
  });

  const tealGhost = new THREE.MeshStandardMaterial({
    color: initialBoardSpec.xColor,
    roughness: 0.4,
    metalness: 0.3,
    transparent: true,
    opacity: 0.32,
  });

  const amberGhost = new THREE.MeshStandardMaterial({
    color: initialBoardSpec.oColor,
    roughness: 0.4,
    metalness: 0.3,
    transparent: true,
    opacity: 0.32,
  });

  const socketInlay = new THREE.MeshStandardMaterial({
    color: initialBoardSpec.socketColor,
    roughness: 0.88,
    metalness: 0.1,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const hoverRing = new THREE.MeshStandardMaterial({
    color: initialBoardSpec.hoverColor,
    emissive: initialBoardSpec.hoverColor,
    emissiveIntensity: 0.8,
    roughness: 0.3,
    metalness: 0.5,
    transparent: true,
    opacity: 0.9,
  });

  const winBeam = new THREE.MeshStandardMaterial({
    color: initialBoardSpec.winBeamColor,
    emissive: initialBoardSpec.oColor,
    emissiveIntensity: 0.95,
    roughness: 0.2,
    metalness: 0.85,
  });

  const plinth = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: surroundTextures.plinthMap,
    bumpMap: surroundTextures.plinthBump,
    bumpScale: 0.018,
    roughness: 0.9,
    metalness: 0.05,
  });

  const shadowPlane = new THREE.MeshBasicMaterial({
    map: contactShadow,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  });

  const all = [
    walnut,
    slate,
    brass,
    graphite,
    tealMetal,
    amberBrass,
    tealGhost,
    amberGhost,
    socketInlay,
    hoverRing,
    winBeam,
    plinth,
    shadowPlane,
  ];

  return {
    walnut,
    slate,
    brass,
    graphite,
    tealMetal,
    amberBrass,
    tealGhost,
    amberGhost,
    socketInlay,
    hoverRing,
    winBeam,
    plinth,
    shadowPlane,
    applyBoardTheme: (spec, textures) => {
      walnut.map = textures.frameColor;
      walnut.bumpMap = textures.frameBump;
      walnut.roughness = spec.frameRoughness;
      walnut.needsUpdate = true;

      slate.map = textures.surfaceColor;
      slate.bumpMap = textures.surfaceBump;
      slate.roughness = spec.surfaceRoughness;
      slate.needsUpdate = true;

      brass.color.set(spec.railHex);
      brass.roughness = spec.railRoughness;
      brass.metalness = spec.railMetalness;
      brass.emissive.setHex(spec.railEmissive ?? 0x000000);
      brass.emissiveIntensity = spec.railEmissiveIntensity ?? 0;

      const pieceGlow = spec.pieceEmissiveIntensity ?? 0;
      tealMetal.color.setHex(spec.xColor);
      tealMetal.emissive.setHex(spec.xColor);
      tealMetal.emissiveIntensity = pieceGlow;

      amberBrass.color.setHex(spec.oColor);
      amberBrass.emissive.setHex(spec.oColor);
      amberBrass.emissiveIntensity = pieceGlow;

      tealGhost.color.setHex(spec.xColor);
      amberGhost.color.setHex(spec.oColor);

      socketInlay.color.setHex(spec.socketColor);
      hoverRing.color.setHex(spec.hoverColor);
      hoverRing.emissive.setHex(spec.hoverColor);
      winBeam.color.setHex(spec.winBeamColor);
      winBeam.emissive.setHex(spec.oColor);
    },
    applySurroundTheme: (textures) => {
      plinth.map = textures.plinthMap;
      plinth.bumpMap = textures.plinthBump;
      plinth.needsUpdate = true;
    },
    dispose: () => {
      all.forEach((m) => m.dispose());
    },
  };
}

function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const s = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  s.moveTo(x + radius, y);
  s.lineTo(x + width - radius, y);
  s.quadraticCurveTo(x + width, y, x + width, y + radius);
  s.lineTo(x + width, y + height - radius);
  s.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  s.lineTo(x + radius, y + height);
  s.quadraticCurveTo(x, y + height, x, y + height - radius);
  s.lineTo(x, y + radius);
  s.quadraticCurveTo(x, y, x + radius, y);
  return s;
}

export interface SharedGeometries {
  pedestalOctGeo: THREE.CylinderGeometry;
  pedestalCylGeo: THREE.CylinderGeometry;
  collarLatheGeo: THREE.LatheGeometry;
  xArmGeo: THREE.ExtrudeGeometry;
  xPinGeo: THREE.CylinderGeometry;
  oCrownLatheGeo: THREE.LatheGeometry;
  oInnerAccentGeo: THREE.TorusGeometry;
  oTopRimGeo: THREE.TorusGeometry;
  pieceShadowGeo: THREE.CircleGeometry;
  dispose: () => void;
}

export function createSharedGeometries(): SharedGeometries {
  const pedestalOctGeo = new THREE.CylinderGeometry(0.41, 0.45, 0.08, 8);
  pedestalOctGeo.translate(0, 0.04, 0);

  const pedestalCylGeo = new THREE.CylinderGeometry(0.41, 0.45, 0.08, 32);
  pedestalCylGeo.translate(0, 0.04, 0);

  const collarLatheGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.18, 0.08),
      new THREE.Vector2(0.36, 0.08),
      new THREE.Vector2(0.38, 0.12),
      new THREE.Vector2(0.3, 0.16),
      new THREE.Vector2(0.16, 0.16),
    ],
    28,
  );

  // Sculpted beveled X bar
  const barShape = createRoundedRectShape(0.82, 0.17, 0.05);
  const xArmGeo = new THREE.ExtrudeGeometry(barShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 3,
  });
  xArmGeo.rotateX(-Math.PI / 2);
  xArmGeo.translate(0, 0.16, 0);

  const xPinGeo = new THREE.CylinderGeometry(0.085, 0.095, 0.21, 20);
  xPinGeo.translate(0, 0.23, 0);

  // Lathe-turned sculpted O crown
  const oCrownLatheGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.21, 0.09),
      new THREE.Vector2(0.38, 0.09),
      new THREE.Vector2(0.41, 0.16),
      new THREE.Vector2(0.39, 0.27),
      new THREE.Vector2(0.31, 0.31),
      new THREE.Vector2(0.24, 0.27),
      new THREE.Vector2(0.21, 0.16),
      new THREE.Vector2(0.21, 0.09),
    ],
    36,
  );

  const oInnerAccentGeo = new THREE.TorusGeometry(0.22, 0.024, 12, 32);
  oInnerAccentGeo.rotateX(Math.PI / 2);
  oInnerAccentGeo.translate(0, 0.12, 0);

  const oTopRimGeo = new THREE.TorusGeometry(0.31, 0.022, 12, 36);
  oTopRimGeo.rotateX(Math.PI / 2);
  oTopRimGeo.translate(0, 0.31, 0);

  const pieceShadowGeo = new THREE.CircleGeometry(0.54, 24);
  pieceShadowGeo.rotateX(-Math.PI / 2);
  pieceShadowGeo.translate(0, 0.012, 0);

  const all = [
    pedestalOctGeo,
    pedestalCylGeo,
    collarLatheGeo,
    xArmGeo,
    xPinGeo,
    oCrownLatheGeo,
    oInnerAccentGeo,
    oTopRimGeo,
    pieceShadowGeo,
  ];

  return {
    pedestalOctGeo,
    pedestalCylGeo,
    collarLatheGeo,
    xArmGeo,
    xPinGeo,
    oCrownLatheGeo,
    oInnerAccentGeo,
    oTopRimGeo,
    pieceShadowGeo,
    dispose: () => {
      all.forEach((g) => g.dispose());
    },
  };
}

/**
 * 5-part composite procedural X piece (bottom-center pivot at y=0).
 */
export function buildXPiece(
  geos: SharedGeometries,
  mats: MaterialLibrary,
  isGhost = false,
): THREE.Group {
  const group = new THREE.Group();

  const shadow = new THREE.Mesh(geos.pieceShadowGeo, mats.shadowPlane);
  shadow.visible = !isGhost;
  group.add(shadow);

  const base = new THREE.Mesh(geos.pedestalOctGeo, mats.graphite);
  base.castShadow = !isGhost;
  base.receiveShadow = !isGhost;
  group.add(base);

  const collar = new THREE.Mesh(geos.collarLatheGeo, isGhost ? mats.tealGhost : mats.brass);
  collar.castShadow = !isGhost;
  group.add(collar);

  const armMat = isGhost ? mats.tealGhost : mats.tealMetal;
  const arm1 = new THREE.Mesh(geos.xArmGeo, armMat);
  arm1.rotation.y = Math.PI / 4;
  arm1.castShadow = !isGhost;
  arm1.receiveShadow = !isGhost;
  group.add(arm1);

  const arm2 = new THREE.Mesh(geos.xArmGeo, armMat);
  arm2.rotation.y = -Math.PI / 4;
  arm2.castShadow = !isGhost;
  arm2.receiveShadow = !isGhost;
  group.add(arm2);

  const pin = new THREE.Mesh(geos.xPinGeo, isGhost ? mats.tealGhost : mats.brass);
  pin.castShadow = !isGhost;
  group.add(pin);

  return group;
}

/**
 * 4-part composite procedural O piece (bottom-center pivot at y=0).
 */
export function buildOPiece(
  geos: SharedGeometries,
  mats: MaterialLibrary,
  isGhost = false,
): THREE.Group {
  const group = new THREE.Group();

  const shadow = new THREE.Mesh(geos.pieceShadowGeo, mats.shadowPlane);
  shadow.visible = !isGhost;
  group.add(shadow);

  const base = new THREE.Mesh(geos.pedestalCylGeo, mats.graphite);
  base.castShadow = !isGhost;
  base.receiveShadow = !isGhost;
  group.add(base);

  const innerRing = new THREE.Mesh(
    geos.oInnerAccentGeo,
    isGhost ? mats.amberGhost : mats.tealMetal,
  );
  group.add(innerRing);

  const crown = new THREE.Mesh(
    geos.oCrownLatheGeo,
    isGhost ? mats.amberGhost : mats.amberBrass,
  );
  crown.castShadow = !isGhost;
  crown.receiveShadow = !isGhost;
  group.add(crown);

  const topRim = new THREE.Mesh(geos.oTopRimGeo, isGhost ? mats.amberGhost : mats.brass);
  group.add(topRim);

  return group;
}

export interface BoardAssembly {
  root: THREE.Group;
  hitMeshes: THREE.Mesh[];
  hoverRingMesh: THREE.Mesh;
  winBeamMesh: THREE.Mesh;
  dispose: () => void;
}

export const BOARD_SURFACE_Y = 0.02;

export function buildBoardAssembly(mats: MaterialLibrary): BoardAssembly {
  const root = new THREE.Group();
  const disposables: THREE.BufferGeometry[] = [];

  // 1. Wide studio tabletop plinth slab fading into horizon fog
  const plinthGeo = new THREE.CylinderGeometry(13.5, 14.0, 0.32, 64);
  plinthGeo.translate(0, -0.58, 0);
  disposables.push(plinthGeo);
  const plinthMesh = new THREE.Mesh(plinthGeo, mats.plinth);
  plinthMesh.receiveShadow = true;
  root.add(plinthMesh);

  // 2. Soft radial contact shadow under the board frame
  const boardShadowGeo = new THREE.PlaneGeometry(6.6, 6.6);
  boardShadowGeo.rotateX(-Math.PI / 2);
  boardShadowGeo.translate(0, -0.405, 0);
  disposables.push(boardShadowGeo);
  const boardShadow = new THREE.Mesh(boardShadowGeo, mats.shadowPlane);
  root.add(boardShadow);

  // 3. Chamfered walnut outer tray with a hollow inner cutout so slate never Z-fights
  const frameShape = createRoundedRectShape(5.24, 5.24, 0.34);
  const innerHole = createRoundedRectShape(4.54, 4.54, 0.14);
  frameShape.holes.push(innerHole);

  const rimGeo = new THREE.ExtrudeGeometry(frameShape, {
    depth: 0.36,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.035,
    bevelSegments: 3,
  });
  rimGeo.rotateX(-Math.PI / 2);
  rimGeo.translate(0, -0.34, 0); // Spans y = -0.375 to +0.055
  disposables.push(rimGeo);
  const rimMesh = new THREE.Mesh(rimGeo, mats.walnut);
  rimMesh.castShadow = true;
  rimMesh.receiveShadow = true;
  root.add(rimMesh);

  // Solid walnut under-plinth beneath the slate slab
  const underBaseGeo = new THREE.BoxGeometry(4.8, 0.34, 4.8);
  underBaseGeo.translate(0, -0.22, 0); // Spans y = -0.39 to -0.05
  disposables.push(underBaseGeo);
  const underBaseMesh = new THREE.Mesh(underBaseGeo, mats.walnut);
  underBaseMesh.receiveShadow = true;
  root.add(underBaseMesh);

  // 4. Recessed slate playing surface (top cleanly at y = +0.02)
  const slateGeo = new THREE.BoxGeometry(4.56, 0.08, 4.56);
  slateGeo.translate(0, -0.02, 0); // Spans y = -0.06 to +0.02
  disposables.push(slateGeo);
  const slateMesh = new THREE.Mesh(slateGeo, mats.slate);
  slateMesh.receiveShadow = true;
  root.add(slateMesh);

  // 5. 4 Mortised brushed-brass divider rails sitting flush on slate (y = +0.02..+0.064)
  const railGeo = new THREE.BoxGeometry(4.32, 0.044, 0.065);
  disposables.push(railGeo);
  const railOffsets = [-CELL_SPACING / 2, CELL_SPACING / 2];
  for (const offset of railOffsets) {
    const hRail = new THREE.Mesh(railGeo, mats.brass);
    hRail.position.set(0, 0.042, offset);
    hRail.castShadow = true;
    root.add(hRail);

    const vRail = new THREE.Mesh(railGeo, mats.brass);
    vRail.rotation.y = Math.PI / 2;
    vRail.position.set(offset, 0.042, 0);
    vRail.castShadow = true;
    root.add(vRail);
  }

  // 6. 4 Corner brass miter pins flush on the walnut rim (y = +0.055)
  const cornerPinGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.025, 16);
  disposables.push(cornerPinGeo);
  const cOff = 2.42;
  for (const [cx, cz] of [
    [-cOff, -cOff],
    [cOff, -cOff],
    [-cOff, cOff],
    [cOff, cOff],
  ]) {
    const pin = new THREE.Mesh(cornerPinGeo, mats.brass);
    pin.position.set(cx, 0.065, cz);
    root.add(pin);
  }

  // 7. 9 Recessed circular tile sockets + invisible raycast hit proxies (layer 1)
  const socketRimGeo = new THREE.RingGeometry(0.46, 0.515, 36);
  socketRimGeo.rotateX(-Math.PI / 2);
  disposables.push(socketRimGeo);

  const socketDiscGeo = new THREE.CircleGeometry(0.46, 36);
  socketDiscGeo.rotateX(-Math.PI / 2);
  disposables.push(socketDiscGeo);

  const hitBoxGeo = new THREE.BoxGeometry(1.36, 0.25, 1.36);
  disposables.push(hitBoxGeo);
  const invisibleMat = new THREE.MeshBasicMaterial({ visible: false });

  const hitMeshes: THREE.Mesh[] = [];
  for (let i = 0; i < 9; i++) {
    const { x, z } = getCellWorldPosition(i);

    const disc = new THREE.Mesh(socketDiscGeo, mats.socketInlay);
    disc.position.set(x, 0.024, z);
    disc.receiveShadow = true;
    root.add(disc);

    const rim = new THREE.Mesh(socketRimGeo, mats.brass);
    rim.position.set(x, 0.027, z);
    root.add(rim);

    const hitMesh = new THREE.Mesh(hitBoxGeo, invisibleMat);
    hitMesh.position.set(x, 0.1, z);
    hitMesh.userData.cellIndex = i;
    hitMesh.layers.set(1);
    root.add(hitMesh);
    hitMeshes.push(hitMesh);
  }

  // 8. Hover selector ring cleanly above sockets
  const hoverRingGeo = new THREE.RingGeometry(0.49, 0.57, 36);
  hoverRingGeo.rotateX(-Math.PI / 2);
  disposables.push(hoverRingGeo);
  const hoverRingMesh = new THREE.Mesh(hoverRingGeo, mats.hoverRing);
  hoverRingMesh.position.set(0, 0.038, 0);
  hoverRingMesh.visible = false;
  root.add(hoverRingMesh);

  // 9. Winning-line brass beam
  const winBeamGeo = new THREE.CylinderGeometry(0.048, 0.048, 1, 16);
  winBeamGeo.rotateZ(Math.PI / 2);
  disposables.push(winBeamGeo);
  const winBeamMesh = new THREE.Mesh(winBeamGeo, mats.winBeam);
  winBeamMesh.visible = false;
  root.add(winBeamMesh);

  return {
    root,
    hitMeshes,
    hoverRingMesh,
    winBeamMesh,
    dispose: () => {
      disposables.forEach((g) => g.dispose());
      invisibleMat.dispose();
    },
  };
}
