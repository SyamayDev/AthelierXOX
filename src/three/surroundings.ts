import * as THREE from 'three';
import type { SurroundThemeId } from '../game/themes';

export const PLINTH_TOP_Y = -0.42;

export interface SurroundPropGroup {
  group: THREE.Group;
  dispose: () => void;
}

function addContactShadow(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  x: number,
  z: number,
  scale = 1,
): void {
  const s = new THREE.Mesh(geo, mat);
  s.position.set(x, PLINTH_TOP_Y + 0.004, z);
  s.scale.set(scale, 1, scale);
  parent.add(s);
}

export function buildSurroundEnvironmentProps(
  themeId: SurroundThemeId,
  shadowMat: THREE.Material,
): SurroundPropGroup {
  const group = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  const propShadowGeo = trackGeo(new THREE.CircleGeometry(0.7, 24));
  propShadowGeo.rotateX(-Math.PI / 2);

  if (themeId === 'volcano') {
    const basaltMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x261a17, roughness: 0.92, metalness: 0.08, flatShading: true }),
    );
    const charMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x160e0d, roughness: 0.96, metalness: 0.04, flatShading: true }),
    );
    const lavaMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffb703,
        emissive: 0xff4d00,
        emissiveIntensity: 1.85,
        roughness: 0.25,
      }),
    );
    const smokeMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x3b2c2a,
        roughness: 0.98,
        transparent: true,
        opacity: 0.65,
      }),
    );

    // 1. Hero Mount Merapi Volcano Cone (back-left) with visible glowing crater & front lava rivers
    const volcano = new THREE.Group();
    volcano.position.set(-4.3, PLINTH_TOP_Y, -3.65);
    addContactShadow(group, propShadowGeo, shadowMat, -4.3, -3.65, 2.7);

    const coneGeo = trackGeo(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(1.75, 0.0),
          new THREE.Vector2(1.36, 0.45),
          new THREE.Vector2(0.98, 1.02),
          new THREE.Vector2(0.68, 1.56),
          new THREE.Vector2(0.56, 1.66),
          new THREE.Vector2(0.36, 1.42),
          new THREE.Vector2(0.0, 1.42),
        ],
        16,
      ),
    );
    const cone = new THREE.Mesh(coneGeo, basaltMat);
    cone.castShadow = true;
    cone.receiveShadow = true;
    volcano.add(cone);

    // Glowing molten lava lake inside wide crater
    const lavaPool = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.46, 18)), lavaMat);
    lavaPool.rotation.x = -Math.PI / 2;
    lavaPool.position.y = 1.54;
    volcano.add(lavaPool);

    // 3 Glowing lava rivers cascading down the front-facing slopes toward camera/board
    for (const [ang, thick] of [
      [0.18, 0.068],
      [0.82, 0.085],
      [1.48, 0.064],
    ]) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(ang) * 0.56, 1.62, Math.sin(ang) * 0.56),
        new THREE.Vector3(Math.cos(ang + 0.06) * 0.94, 1.18, Math.sin(ang + 0.06) * 0.94),
        new THREE.Vector3(Math.cos(ang - 0.06) * 1.36, 0.54, Math.sin(ang - 0.06) * 1.36),
        new THREE.Vector3(Math.cos(ang + 0.03) * 1.82, 0.05, Math.sin(ang + 0.03) * 1.82),
      ]);
      const stream = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(curve, 20, thick, 8, false)), lavaMat);
      volcano.add(stream);
    }

    // Volcanic ash plume above crater
    for (const [py, pr, px, pz] of [
      [1.92, 0.25, 0.0, 0.0],
      [2.24, 0.34, -0.08, 0.06],
      [2.58, 0.42, -0.18, 0.12],
    ]) {
      const puff = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(pr, 1)), smokeMat);
      puff.position.set(px, py, pz);
      volcano.add(puff);
    }
    group.add(volcano);

    // 2. Jagged Basalt Pillar Cluster (back-right & front-left)
    const pillarGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.22, 1.0, 6));
    const pillarSpecs: [number, number, number, number][] = [
      [4.35, -3.7, 1.35, 0.08],
      [4.75, -3.4, 0.92, -0.06],
      [4.05, -4.05, 0.75, 0.12],
      [-4.55, 3.65, 1.05, -0.1],
      [-4.15, 3.95, 0.68, 0.07],
      [4.45, 3.75, 0.88, -0.08],
    ];
    const pillars = new THREE.InstancedMesh(pillarGeo, charMat, pillarSpecs.length);
    pillars.castShadow = true;
    pillars.receiveShadow = true;
    const dummy = new THREE.Object3D();
    pillarSpecs.forEach(([x, z, h, tilt], i) => {
      dummy.position.set(x, PLINTH_TOP_Y + h * 0.45, z);
      dummy.rotation.set(tilt, i * 0.8, tilt * 0.7);
      dummy.scale.set(1 + (i % 2) * 0.2, h, 1 + (i % 2) * 0.2);
      dummy.updateMatrix();
      pillars.setMatrixAt(i, dummy.matrix);
      addContactShadow(group, propShadowGeo, shadowMat, x, z, 0.75);
    });
    pillars.instanceMatrix.needsUpdate = true;
    pillars.computeBoundingSphere();
    group.add(pillars);

    // 3. Distant Volcanic Perimeter Crags + Floating Glowing Embers
    const cragGeo = trackGeo(new THREE.ConeGeometry(0.95, 2.2, 5));
    const cragCount = 12;
    const crags = new THREE.InstancedMesh(cragGeo, charMat, cragCount);
    for (let i = 0; i < cragCount; i++) {
      const ang = (i / cragCount) * Math.PI * 2 + 0.2;
      const rad = 8.4 + (i % 3) * 1.15;
      const h = 0.75 + (i % 4) * 0.35;
      dummy.position.set(Math.cos(ang) * rad, PLINTH_TOP_Y + h * 0.8, Math.sin(ang) * rad);
      dummy.rotation.set(0, ang, (i % 2 === 0 ? 1 : -1) * 0.08);
      dummy.scale.set(1.1, h, 1.0);
      dummy.updateMatrix();
      crags.setMatrixAt(i, dummy.matrix);
    }
    crags.instanceMatrix.needsUpdate = true;
    crags.computeBoundingSphere();
    group.add(crags);

    const emberGeo = trackGeo(new THREE.OctahedronGeometry(0.055, 0));
    const embers = new THREE.InstancedMesh(emberGeo, lavaMat, 36);
    for (let i = 0; i < 36; i++) {
      const theta = ((i * 137.5) % 360) * (Math.PI / 180);
      const rad = 4.2 + (i % 6) * 1.1;
      const h = 0.25 + ((i * 0.67) % 3.6);
      dummy.position.set(Math.cos(theta) * rad, PLINTH_TOP_Y + h, Math.sin(theta) * rad);
      dummy.rotation.set(i, i * 0.7, 0);
      dummy.scale.setScalar(0.55 + (i % 4) * 0.25);
      dummy.updateMatrix();
      embers.setMatrixAt(i, dummy.matrix);
    }
    embers.instanceMatrix.needsUpdate = true;
    embers.computeBoundingSphere();
    group.add(embers);
  } else if (themeId === 'underwater') {
    const ruinStoneMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x628086, roughness: 0.88, metalness: 0.05 }),
    );
    const coralPinkMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.62, metalness: 0.04 }),
    );
    const coralAmberMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfb923c, roughness: 0.58, metalness: 0.05 }),
    );
    const pearlMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xe0f2fe,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.85,
        roughness: 0.12,
        clearcoat: 1.0,
      }),
    );
    const kelpMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.62, side: THREE.DoubleSide }),
    );
    const bubbleMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xbaf3ff,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.35,
        roughness: 0.08,
        transparent: true,
        opacity: 0.55,
      }),
    );

    // 1. Sunken Temple Ruin Pillar & Giant Pearl Clam (back-left)
    const ruin = new THREE.Group();
    ruin.position.set(-4.2, PLINTH_TOP_Y, -3.55);
    addContactShadow(group, propShadowGeo, shadowMat, -4.2, -3.55, 1.85);

    const step1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.45, 0.16, 1.35)), ruinStoneMat);
    step1.position.y = 0.08;
    step1.receiveShadow = true;
    ruin.add(step1);

    const col1 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.2, 0.24, 1.35, 12)), ruinStoneMat);
    col1.position.set(-0.32, 0.82, -0.2);
    col1.rotation.z = 0.06;
    col1.castShadow = true;
    ruin.add(col1);

    const col2 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.2, 0.24, 0.92, 12)), ruinStoneMat);
    col2.position.set(0.36, 0.6, -0.25);
    col2.rotation.z = -0.09;
    col2.castShadow = true;
    ruin.add(col2);

    // Giant Clam Shell + Luminous Pearl on front of temple step
    const shellGeo = trackGeo(new THREE.SphereGeometry(0.36, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.48));
    const lowerShell = new THREE.Mesh(shellGeo, ruinStoneMat);
    lowerShell.position.set(0.05, 0.26, 0.28);
    lowerShell.rotation.x = Math.PI;
    lowerShell.scale.set(1.2, 0.55, 1.0);
    ruin.add(lowerShell);

    const upperShell = new THREE.Mesh(shellGeo, ruinStoneMat);
    upperShell.position.set(0.05, 0.34, 0.08);
    upperShell.rotation.x = -0.85;
    upperShell.scale.set(1.2, 0.55, 1.0);
    ruin.add(upperShell);

    const pearl = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.13, 18, 16)), pearlMat);
    pearl.position.set(0.05, 0.32, 0.26);
    ruin.add(pearl);
    group.add(ruin);

    // 2. Branching Staghorn & Brain Coral Reef Clusters
    const brainCoralMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xa855f7, roughness: 0.7, metalness: 0.04 }),
    );
    const addCoralCluster = (cx: number, cz: number, mat: THREE.Material, scale: number) => {
      const cGroup = new THREE.Group();
      cGroup.position.set(cx, PLINTH_TOP_Y, cz);
      cGroup.scale.setScalar(scale);
      addContactShadow(group, propShadowGeo, shadowMat, cx, cz, 1.35 * scale);

      const baseRock = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.45, 1)), ruinStoneMat);
      baseRock.scale.set(1.3, 0.52, 1.1);
      baseRock.position.y = 0.14;
      cGroup.add(baseRock);

      const brain = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(0.24, 1)), brainCoralMat);
      brain.position.set(0.26, 0.28, 0.18);
      brain.scale.set(1.1, 0.75, 1.1);
      cGroup.add(brain);

      for (let b = 0; b < 5; b++) {
        const ang = (b / 5) * Math.PI * 2;
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0.2, 0),
          new THREE.Vector3(Math.cos(ang) * 0.22, 0.65, Math.sin(ang) * 0.22),
          new THREE.Vector3(Math.cos(ang + 0.25) * 0.38, 1.08 + (b % 2) * 0.25, Math.sin(ang + 0.25) * 0.38),
        ]);
        const branch = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(curve, 12, 0.072, 8, false)), mat);
        branch.castShadow = true;
        cGroup.add(branch);
      }
      group.add(cGroup);
    };

    addCoralCluster(3.65, -3.55, coralPinkMat, 1.05);
    addCoralCluster(-3.8, 3.35, coralAmberMat, 0.96);
    addCoralCluster(3.85, 3.45, coralPinkMat, 0.85);

    // 3. Wavy Kelp Seaweed Grove (InstancedMesh)
    const kelpShape = new THREE.Shape();
    kelpShape.moveTo(-0.1, 0);
    kelpShape.bezierCurveTo(-0.24, 0.6, 0.2, 1.2, -0.08, 1.85);
    kelpShape.quadraticCurveTo(0.02, 2.35, 0.08, 2.55);
    kelpShape.bezierCurveTo(0.26, 1.4, -0.06, 0.75, 0.1, 0);
    const kelpGeo = trackGeo(new THREE.ExtrudeGeometry(kelpShape, { depth: 0.025, bevelEnabled: false }));
    const kelpCount = 20;
    const kelps = new THREE.InstancedMesh(kelpGeo, kelpMat, kelpCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < kelpCount; i++) {
      const ang = (i / kelpCount) * Math.PI * 2 + 0.15;
      const rad = 5.1 + (i % 4) * 1.15;
      dummy.position.set(Math.cos(ang) * rad, PLINTH_TOP_Y, Math.sin(ang) * rad);
      dummy.rotation.set(0.06 * (i % 3), ang, 0.08);
      dummy.scale.setScalar(0.75 + (i % 4) * 0.22);
      dummy.updateMatrix();
      kelps.setMatrixAt(i, dummy.matrix);
    }
    kelps.instanceMatrix.needsUpdate = true;
    kelps.computeBoundingSphere();
    group.add(kelps);

    // 4. School of Swimming Tropical Reef Fish (InstancedMesh)
    const fishGeo = trackGeo(new THREE.ConeGeometry(0.095, 0.34, 6));
    fishGeo.rotateX(Math.PI / 2);
    const fishMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.35, metalness: 0.15 }),
    );
    const fishCount = 9;
    const fishes = new THREE.InstancedMesh(fishGeo, fishMat, fishCount);
    const fishTint = new THREE.Color();
    for (let i = 0; i < fishCount; i++) {
      const ang = 0.6 + i * 0.55;
      const rad = 4.1 + (i % 3) * 0.75;
      const fy = 0.75 + (i % 3) * 0.42;
      dummy.position.set(Math.cos(ang) * rad, PLINTH_TOP_Y + fy, Math.sin(ang) * rad);
      dummy.rotation.set(0, -ang, 0);
      dummy.scale.set(0.85, 1.15, 1.0);
      dummy.updateMatrix();
      fishes.setMatrixAt(i, dummy.matrix);
      fishTint.setHex(i % 2 === 0 ? 0xfbbf24 : 0xf472b6);
      fishes.setColorAt(i, fishTint);
    }
    fishes.instanceMatrix.needsUpdate = true;
    if (fishes.instanceColor) fishes.instanceColor.needsUpdate = true;
    fishes.computeBoundingSphere();
    group.add(fishes);

    // 5. Floating Air Bubbles (InstancedMesh)
    const bubbleGeo = trackGeo(new THREE.SphereGeometry(0.075, 10, 10));
    const bubbles = new THREE.InstancedMesh(bubbleGeo, bubbleMat, 40);
    for (let i = 0; i < 40; i++) {
      const theta = ((i * 137.5) % 360) * (Math.PI / 180);
      const rad = 3.9 + (i % 6) * 1.15;
      const h = 0.35 + ((i * 0.83) % 3.8);
      dummy.position.set(Math.cos(theta) * rad, PLINTH_TOP_Y + h, Math.sin(theta) * rad);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(0.55 + (i % 4) * 0.35);
      dummy.updateMatrix();
      bubbles.setMatrixAt(i, dummy.matrix);
    }
    bubbles.instanceMatrix.needsUpdate = true;
    bubbles.computeBoundingSphere();
    group.add(bubbles);
  } else if (themeId === 'future') {
    const titaniumMat = trackMat(
      new THREE.MeshPhysicalMaterial({ color: 0x161d30, roughness: 0.28, metalness: 0.86, clearcoat: 0.3 }),
    );
    const cyanNeonMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x22d3ee,
        emissive: 0x06b6d4,
        emissiveIntensity: 1.05,
        roughness: 0.18,
      }),
    );
    const magentaNeonMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe879f9,
        emissive: 0xc026d3,
        emissiveIntensity: 1.05,
        roughness: 0.18,
      }),
    );
    const skylineMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x0b1020, roughness: 0.45, metalness: 0.65 }),
    );

    // 1. Hero Holographic Quantum Core & Gyro Rings (back-left)
    const reactor = new THREE.Group();
    reactor.position.set(-4.2, PLINTH_TOP_Y, -3.55);
    addContactShadow(group, propShadowGeo, shadowMat, -4.2, -3.55, 1.55);

    const pad = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.62, 0.78, 0.16, 8)), titaniumMat);
    pad.position.y = 0.08;
    pad.castShadow = true;
    reactor.add(pad);

    const beam = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 1.45, 16)), cyanNeonMat);
    beam.position.y = 0.85;
    reactor.add(beam);

    const ring1 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.64, 0.026, 10, 36)), cyanNeonMat);
    ring1.position.y = 1.28;
    ring1.rotation.set(0.55, 0.35, 0.15);
    reactor.add(ring1);

    const ring2 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.48, 0.022, 10, 32)), magentaNeonMat);
    ring2.position.y = 1.28;
    ring2.rotation.set(-0.7, 0.8, 0.25);
    reactor.add(ring2);

    const core = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.22, 0)), magentaNeonMat);
    core.position.y = 1.28;
    reactor.add(core);
    group.add(reactor);

    // 2. Corner Cyber Beacon Pylons
    const pylonBodyGeo = trackGeo(new THREE.BoxGeometry(0.22, 0.95, 0.22));
    const pylonStripGeo = trackGeo(new THREE.BoxGeometry(0.25, 0.16, 0.25));
    for (const [px, pz, useMagenta] of [
      [4.4, -3.7, true],
      [-4.45, 3.65, false],
      [4.45, 3.65, true],
    ] as const) {
      const pylon = new THREE.Group();
      pylon.position.set(px, PLINTH_TOP_Y, pz);
      addContactShadow(group, propShadowGeo, shadowMat, px, pz, 0.85);

      const b = new THREE.Mesh(pylonBodyGeo, titaniumMat);
      b.position.y = 0.48;
      b.castShadow = true;
      pylon.add(b);

      const s = new THREE.Mesh(pylonStripGeo, useMagenta ? magentaNeonMat : cyanNeonMat);
      s.position.y = 0.82;
      pylon.add(s);
      group.add(pylon);
    }

    // 3. Distant Cyberpunk Skyline Towers & Neon Roof Caps (InstancedMesh)
    const towerGeo = trackGeo(new THREE.BoxGeometry(0.9, 1.0, 0.9));
    const capGeo = trackGeo(new THREE.BoxGeometry(0.94, 0.08, 0.94));
    const towerCount = 20;
    const towers = new THREE.InstancedMesh(towerGeo, skylineMat, towerCount);
    const caps = new THREE.InstancedMesh(capGeo, cyanNeonMat, towerCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < towerCount; i++) {
      const ang = (i / towerCount) * Math.PI * 2 + 0.1;
      const rad = 9.0 + (i % 3) * 1.2;
      const h = 2.0 + (i % 5) * 0.95;
      const tx = Math.cos(ang) * rad;
      const tz = Math.sin(ang) * rad;
      dummy.position.set(tx, PLINTH_TOP_Y + h * 0.5, tz);
      dummy.rotation.set(0, ang, 0);
      dummy.scale.set(0.8 + (i % 2) * 0.45, h, 0.8 + (i % 3) * 0.35);
      dummy.updateMatrix();
      towers.setMatrixAt(i, dummy.matrix);

      dummy.position.set(tx, PLINTH_TOP_Y + h, tz);
      dummy.scale.set(0.8 + (i % 2) * 0.45, 1, 0.8 + (i % 3) * 0.35);
      dummy.updateMatrix();
      caps.setMatrixAt(i, dummy.matrix);
    }
    towers.instanceMatrix.needsUpdate = true;
    towers.computeBoundingSphere();
    caps.instanceMatrix.needsUpdate = true;
    caps.computeBoundingSphere();
    group.add(towers);
    group.add(caps);

    // 4. Floating Holo Data Voxels
    const voxelGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.11, 0.11));
    const voxels = new THREE.InstancedMesh(voxelGeo, cyanNeonMat, 28);
    for (let i = 0; i < 28; i++) {
      const theta = ((i * 137.5) % 360) * (Math.PI / 180);
      const rad = 4.2 + (i % 5) * 1.1;
      const h = 0.55 + ((i * 0.77) % 3.1);
      dummy.position.set(Math.cos(theta) * rad, PLINTH_TOP_Y + h, Math.sin(theta) * rad);
      dummy.rotation.set(i * 0.4, i * 0.7, 0);
      dummy.scale.setScalar(0.65 + (i % 3) * 0.3);
      dummy.updateMatrix();
      voxels.setMatrixAt(i, dummy.matrix);
    }
    voxels.instanceMatrix.needsUpdate = true;
    voxels.computeBoundingSphere();
    group.add(voxels);
  } else if (themeId === 'prehistoric') {
    const fossilBoneMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xddd2ba, roughness: 0.78, metalness: 0.04 }),
    );
    const limestoneMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x6a614d, roughness: 0.92, metalness: 0.04, flatShading: true }),
    );
    const trunkMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x5c432b, roughness: 0.9, metalness: 0.03 }),
    );
    const frondMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x4d7c34, roughness: 0.62, metalness: 0.04, side: THREE.DoubleSide }),
    );
    const amberMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xf59e0b,
        emissive: 0xd97706,
        emissiveIntensity: 0.55,
        roughness: 0.18,
        clearcoat: 0.9,
      }),
    );

    // 1. Hero Ammonite Fossil & Prehistoric Ribcage Arch + Amber Crystal (back-left)
    const fossilSite = new THREE.Group();
    fossilSite.position.set(-4.25, PLINTH_TOP_Y, -3.55);
    addContactShadow(group, propShadowGeo, shadowMat, -4.25, -3.55, 2.0);

    const rockMound = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.78, 1)), limestoneMat);
    rockMound.scale.set(1.3, 0.45, 1.15);
    rockMound.position.y = 0.14;
    rockMound.receiveShadow = true;
    fossilSite.add(rockMound);

    // Coiled spiral Ammonite shell
    const spiralPts: THREE.Vector3[] = [];
    for (let s = 0; s <= 36; s++) {
      const t = s / 36;
      const a = t * Math.PI * 4.2;
      const r = 0.08 + t * 0.44;
      spiralPts.push(new THREE.Vector3(Math.cos(a) * r, 0.62 + Math.sin(a) * r, -0.18));
    }
    const spiralCurve = new THREE.CatmullRomCurve3(spiralPts);
    const ammonite = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(spiralCurve, 44, 0.095, 10, false)),
      fossilBoneMat,
    );
    ammonite.castShadow = true;
    fossilSite.add(ammonite);

    // 3 Arching Dinosaur Fossil Ribs beside ammonite
    for (let r = 0; r < 3; r++) {
      const ribCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.32 + r * 0.24, 0.12, -0.35),
        new THREE.Vector3(0.42 + r * 0.24, 0.88 - r * 0.1, -0.05),
        new THREE.Vector3(0.28 + r * 0.22, 0.65 - r * 0.08, 0.42),
      ]);
      const rib = new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(ribCurve, 14, 0.048, 8, false)),
        fossilBoneMat,
      );
      rib.castShadow = true;
      fossilSite.add(rib);
    }

    // Glowing prehistoric Amber Crystal
    const amber = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.22, 0)), amberMat);
    amber.position.set(-0.55, 0.42, 0.32);
    amber.scale.set(0.85, 1.45, 0.85);
    amber.rotation.z = 0.22;
    fossilSite.add(amber);
    group.add(fossilSite);

    // 2. Prehistoric Cycad Palm Trees (back-right & front-left)
    const frondShape = new THREE.Shape();
    frondShape.moveTo(0, 0);
    frondShape.quadraticCurveTo(0.22, 0.35, 0.08, 0.92);
    frondShape.quadraticCurveTo(0, 1.15, -0.08, 0.92);
    frondShape.quadraticCurveTo(-0.22, 0.35, 0, 0);
    const frondGeo = trackGeo(
      new THREE.ExtrudeGeometry(frondShape, { depth: 0.015, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008 }),
    );

    const addCycadPalm = (px: number, pz: number, height: number, scale: number) => {
      const palm = new THREE.Group();
      palm.position.set(px, PLINTH_TOP_Y, pz);
      palm.scale.setScalar(scale);
      addContactShadow(group, propShadowGeo, shadowMat, px, pz, 1.35 * scale);

      const trunk = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.14, 0.24, height, 10)),
        trunkMat,
      );
      trunk.position.y = height * 0.5;
      trunk.castShadow = true;
      palm.add(trunk);

      for (let f = 0; f < 8; f++) {
        const ang = (f / 8) * Math.PI * 2;
        const frond = new THREE.Mesh(frondGeo, frondMat);
        frond.position.set(Math.cos(ang) * 0.08, height - 0.04, Math.sin(ang) * 0.08);
        frond.rotation.order = 'YXZ';
        frond.rotation.y = -ang + Math.PI / 2;
        frond.rotation.x = 0.85 + (f % 2) * 0.24;
        frond.castShadow = true;
        palm.add(frond);
      }
      group.add(palm);
    };

    addCycadPalm(3.65, -3.45, 1.48, 1.05);
    addCycadPalm(-3.65, 3.45, 1.25, 0.94);

    // 3. Primeval Perimeter Boulders & Fern Bushes (InstancedMesh)
    const boulderGeo = trackGeo(new THREE.DodecahedronGeometry(0.55, 1));
    const boulders = new THREE.InstancedMesh(boulderGeo, limestoneMat, 14);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2 + 0.3;
      const rad = 5.4 + (i % 4) * 1.1;
      dummy.position.set(Math.cos(ang) * rad, PLINTH_TOP_Y + 0.2, Math.sin(ang) * rad);
      dummy.rotation.set(0.2 * i, ang, 0.15 * (i % 3));
      dummy.scale.set(1.2 + (i % 3) * 0.25, 0.65 + (i % 2) * 0.25, 1.0);
      dummy.updateMatrix();
      boulders.setMatrixAt(i, dummy.matrix);
    }
    boulders.instanceMatrix.needsUpdate = true;
    boulders.computeBoundingSphere();
    group.add(boulders);

    const fernCount = 24;
    const ferns = new THREE.InstancedMesh(frondGeo, frondMat, fernCount);
    for (let i = 0; i < fernCount; i++) {
      const clusterAng = ((i / 4) | 0) * (Math.PI / 3) + 0.4;
      const rad = 4.65 + (i % 2) * 0.45;
      const fanAng = clusterAng + (i % 4) * 1.5;
      dummy.position.set(Math.cos(clusterAng) * rad, PLINTH_TOP_Y + 0.04, Math.sin(clusterAng) * rad);
      dummy.rotation.set(0.75, fanAng, 0);
      dummy.scale.setScalar(0.52);
      dummy.updateMatrix();
      ferns.setMatrixAt(i, dummy.matrix);
    }
    ferns.instanceMatrix.needsUpdate = true;
    ferns.computeBoundingSphere();
    group.add(ferns);
  } else if (themeId === 'arctic') {
    const iceCrystalMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xbae6fd,
        emissive: 0x0284c7,
        emissiveIntensity: 0.28,
        roughness: 0.14,
        metalness: 0.1,
        clearcoat: 1.0,
        flatShading: true,
      }),
    );
    const snowMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xeef6fc, roughness: 0.82, metalness: 0.02 }),
    );
    const auroraMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x6ee7b7,
        emissive: 0x10b981,
        emissiveIntensity: 1.4,
        transparent: true,
        opacity: 0.58,
        roughness: 0.3,
      }),
    );

    // 1. Hero Faceted Iceberg Crystal Spire Cluster (back-left & back-right)
    const addIceCluster = (ix: number, iz: number, scale: number) => {
      const cluster = new THREE.Group();
      cluster.position.set(ix, PLINTH_TOP_Y, iz);
      cluster.scale.setScalar(scale);
      addContactShadow(group, propShadowGeo, shadowMat, ix, iz, 1.7 * scale);

      const snowDrift = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.85, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2)),
        snowMat,
      );
      snowDrift.scale.set(1.25, 0.32, 1.15);
      cluster.add(snowDrift);

      for (const [sx, sz, h, r, tilt] of [
        [0, 0, 1.95, 0.36, 0.06],
        [-0.38, 0.22, 1.25, 0.24, -0.14],
        [0.42, -0.18, 1.42, 0.28, 0.15],
        [0.18, 0.34, 0.88, 0.2, 0.2],
      ]) {
        const spire = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(r, h, 5)), iceCrystalMat);
        spire.position.set(sx, h * 0.45, sz);
        spire.rotation.set(tilt * 0.6, sx * 2, tilt);
        spire.castShadow = true;
        cluster.add(spire);
      }
      group.add(cluster);
    };

    addIceCluster(-4.3, -3.65, 1.05);
    addIceCluster(4.45, -3.75, 0.85);
    addIceCluster(-4.5, 3.65, 0.72);

    // 2. Polar Aurora Borealis Ribbon Arcs in the night sky
    for (const [yOff, zOff, amp] of [
      [3.6, -7.8, 0.55],
      [4.2, -9.2, -0.45],
    ]) {
      const arc = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-7.5, yOff, zOff + 1.5),
        new THREE.Vector3(-2.5, yOff + amp, zOff),
        new THREE.Vector3(2.8, yOff - amp * 0.7, zOff - 0.6),
        new THREE.Vector3(7.5, yOff + 0.3, zOff + 1.2),
      ]);
      const ribbon = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(arc, 32, 0.18, 8, false)), auroraMat);
      ribbon.scale.set(1, 2.2, 0.3);
      group.add(ribbon);
    }

    // 3. Suspended Crystalline Snowflakes (InstancedMesh)
    const flakeGeo = trackGeo(new THREE.OctahedronGeometry(0.055, 0));
    const flakes = new THREE.InstancedMesh(flakeGeo, snowMat, 44);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 44; i++) {
      const theta = ((i * 137.5) % 360) * (Math.PI / 180);
      const rad = 3.8 + (i % 6) * 1.15;
      const h = 0.4 + ((i * 0.79) % 3.9);
      dummy.position.set(Math.cos(theta) * rad, PLINTH_TOP_Y + h, Math.sin(theta) * rad);
      dummy.rotation.set(i, i * 0.6, 0);
      dummy.scale.setScalar(0.55 + (i % 4) * 0.25);
      dummy.updateMatrix();
      flakes.setMatrixAt(i, dummy.matrix);
    }
    flakes.instanceMatrix.needsUpdate = true;
    flakes.computeBoundingSphere();
    group.add(flakes);
  } else {
    // Default: Atelier Studio Drafting Tools (Architect's Brass Compass, Inkwell & Specimen Folio)
    const brassMat = trackMat(
      new THREE.MeshPhysicalMaterial({ color: 0xd4a853, roughness: 0.22, metalness: 0.92, clearcoat: 0.3 }),
    );
    const darkLeatherMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x26211e, roughness: 0.78, metalness: 0.05 }),
    );
    const glassMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x1e293b,
        roughness: 0.14,
        metalness: 0.1,
        clearcoat: 1.0,
      }),
    );

    const folio = new THREE.Group();
    folio.position.set(-4.15, PLINTH_TOP_Y, -3.45);
    folio.rotation.y = 0.45;
    addContactShadow(group, propShadowGeo, shadowMat, -4.15, -3.45, 1.35);

    const pad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 0.08, 0.85)), darkLeatherMat);
    pad.position.y = 0.04;
    pad.receiveShadow = true;
    pad.castShadow = true;
    folio.add(pad);

    const legGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.012, 0.72, 10));
    const leg1 = new THREE.Mesh(legGeo, brassMat);
    leg1.position.set(-0.08, 0.1, 0);
    leg1.rotation.set(Math.PI / 2, 0, 0.24);
    folio.add(leg1);

    const leg2 = new THREE.Mesh(legGeo, brassMat);
    leg2.position.set(0.08, 0.1, 0);
    leg2.rotation.set(Math.PI / 2, 0, -0.24);
    folio.add(leg2);

    const pivotHead = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 16)), brassMat);
    pivotHead.position.set(0, 0.11, -0.32);
    folio.add(pivotHead);
    group.add(folio);

    const inkwell = new THREE.Group();
    inkwell.position.set(-4.15, PLINTH_TOP_Y, 3.65);
    addContactShadow(group, propShadowGeo, shadowMat, -4.15, 3.65, 0.85);

    const jar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.28, 0.34, 8)), glassMat);
    jar.position.y = 0.17;
    jar.castShadow = true;
    inkwell.add(jar);

    const cap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.16, 0.11, 20)), brassMat);
    cap.position.y = 0.39;
    cap.castShadow = true;
    inkwell.add(cap);
    group.add(inkwell);
  }

  return {
    group,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
