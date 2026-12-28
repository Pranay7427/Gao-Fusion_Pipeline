import * as THREE from 'three';
import type { AntennaId, ToteRecord } from '../types/telemetry';
import { ANTENNA_COORDS } from '../engine/telemetryStore';

export interface AntennaRig {
  id: AntennaId;
  group: THREE.Group;
  cone: THREE.Mesh;
  coneMat: THREE.MeshBasicMaterial;
  ledMat: THREE.MeshStandardMaterial;
  worldPos: THREE.Vector3;
}

export interface ToteMeshEntry {
  toteId: string;
  group: THREE.Group;
  bodyMat: THREE.MeshStandardMaterial;
  highlightMesh: THREE.Mesh;
  beaconLedMat: THREE.MeshStandardMaterial;
  baseRotationY: number;
  location: 'Moving Cart' | 'Steel Rack';
}

export interface BuiltPortalScene {
  cartGroup: THREE.Group;
  cartWheels: THREE.Mesh[];
  antennas: Record<AntennaId, AntennaRig>;
  irBeamA: THREE.Mesh;
  irBeamAMat: THREE.MeshBasicMaterial;
  irBeamB: THREE.Mesh;
  irBeamBMat: THREE.MeshBasicMaterial;
  bleGatewayLedMat: THREE.MeshStandardMaterial;
  portalLedBarMat: THREE.MeshStandardMaterial;
  toteMap: Map<string, ToteMeshEntry>;
  clickableObjects: THREE.Object3D[];
  pulseLinesGroup: THREE.Group;
  disposables: Array<{ dispose: () => void }>;
}

function createLabelTexture(
  text: string,
  bgColor: string,
  textColor: string,
  width = 256,
  height = 128,
  fontSize = 64
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.14)';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, width - 6, height - 6);
    ctx.fillStyle = textColor;
    ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, width / 2, height / 2 + 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Clean polished light-industrial warehouse concrete
    ctx.fillStyle = '#E5EAF0';
    ctx.fillRect(0, 0, 1024, 1024);

    // Subtle concrete aggregate noise
    for (let i = 0; i < 6500; i++) {
      const x = Math.random() * 1024;
      const y = Math.random() * 1024;
      const shade = 216 + Math.floor(Math.random() * 24);
      ctx.fillStyle = `rgba(${shade}, ${shade + 4}, ${shade + 10}, 0.35)`;
      ctx.fillRect(x, y, 2, 2);
    }

    // Concrete slab expansion joints (grid)
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
    ctx.lineWidth = 2;
    const step = 128;
    for (let i = 0; i <= 1024; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 1024);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(1024, i);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3.5, 3.5);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
    grad.addColorStop(0, 'rgba(15, 23, 42, 0.32)');
    grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.12)');
    grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

function createToteAssembly(
  tote: ToteRecord,
  isSoftwareGl: boolean,
  disposables: Array<{ dispose: () => void }>
): ToteMeshEntry {
  const group = new THREE.Group();
  group.userData = { type: 'tote', toteId: tote.toteId };

  const baseColor = tote.location === 'Moving Cart' ? 0x1d5bd6 : 0x2563eb;
  const bodyMat = new THREE.MeshStandardMaterial({
    color: baseColor,
    roughness: 0.36,
    metalness: 0.06,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0x1e40af,
    roughness: 0.32,
    metalness: 0.08,
  });
  const tagMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.55,
    metalness: 0.02,
  });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.28,
    metalness: 0.15,
  });
  const beaconLedMat = new THREE.MeshStandardMaterial({
    color: 0x16a34a,
    emissive: 0x16a34a,
    emissiveIntensity: 0.6,
    roughness: 0.2,
  });

  // Tote dimensions: ~0.44m wide x 0.28m tall x 0.32m deep, pivoted at bottom-center
  const mainGeo = new THREE.BoxGeometry(0.44, 0.26, 0.31);
  const mainMesh = new THREE.Mesh(mainGeo, bodyMat);
  mainMesh.position.y = 0.13;
  mainMesh.castShadow = !isSoftwareGl;
  mainMesh.receiveShadow = !isSoftwareGl;
  mainMesh.userData = { type: 'tote', toteId: tote.toteId };
  group.add(mainMesh);

  // Top molded lip rim
  const rimGeo = new THREE.BoxGeometry(0.47, 0.032, 0.34);
  const rimMesh = new THREE.Mesh(rimGeo, rimMat);
  rimMesh.position.y = 0.265;
  rimMesh.castShadow = !isSoftwareGl;
  rimMesh.userData = { type: 'tote', toteId: tote.toteId };
  group.add(rimMesh);

  // Molded reinforcement ribs (2 front/back)
  const ribGeo = new THREE.BoxGeometry(0.024, 0.22, 0.326);
  [-0.13, 0.13].forEach((rx) => {
    const rib = new THREE.Mesh(ribGeo, rimMat);
    rib.position.set(rx, 0.13, 0);
    group.add(rib);
  });

  // Passive UHF EPC Gen2 label tag (front face)
  const tagGeo = new THREE.BoxGeometry(0.11, 0.055, 0.006);
  const tagMesh = new THREE.Mesh(tagGeo, tagMat);
  tagMesh.position.set(-0.07, 0.155, 0.158);
  group.add(tagMesh);

  // BLE IMU Beacon housing + status LED
  const beaconGeo = new THREE.BoxGeometry(0.068, 0.068, 0.022);
  const beaconMesh = new THREE.Mesh(beaconGeo, beaconMat);
  beaconMesh.position.set(0.09, 0.155, 0.162);
  group.add(beaconMesh);

  const ledGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.008, 10);
  ledGeo.rotateX(Math.PI / 2);
  const ledMesh = new THREE.Mesh(ledGeo, beaconLedMat);
  ledMesh.position.set(0.09, 0.172, 0.174);
  group.add(ledMesh);

  // Selection wireframe halo
  const highlightGeo = new THREE.BoxGeometry(0.51, 0.33, 0.38);
  const highlightMat = new THREE.MeshBasicMaterial({
    color: 0x0ea5e9,
    wireframe: true,
    transparent: true,
    opacity: 0.9,
  });
  const highlightMesh = new THREE.Mesh(highlightGeo, highlightMat);
  highlightMesh.position.y = 0.145;
  highlightMesh.visible = false;
  group.add(highlightMesh);

  disposables.push(
    mainGeo,
    rimGeo,
    ribGeo,
    tagGeo,
    beaconGeo,
    ledGeo,
    highlightGeo,
    bodyMat,
    rimMat,
    tagMat,
    beaconMat,
    beaconLedMat,
    highlightMat
  );

  return {
    toteId: tote.toteId,
    group,
    bodyMat,
    highlightMesh,
    beaconLedMat,
    baseRotationY: 0,
    location: tote.location,
  };
}

export function buildPortalScene(
  scene: THREE.Scene,
  totes: ToteRecord[],
  isSoftwareGl: boolean,
  maxAnisotropy: number
): BuiltPortalScene {
  const disposables: Array<{ dispose: () => void }> = [];
  const clickableObjects: THREE.Object3D[] = [];
  const toteMap = new Map<string, ToteMeshEntry>();

  // 1. Warehouse Floor & Safety Lane Stripes
  const floorTex = createFloorTexture(maxAnisotropy);
  const floorGeo = new THREE.PlaneGeometry(36, 36);
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.86,
    metalness: 0.04,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = !isSoftwareGl;
  scene.add(floor);
  disposables.push(floorTex, floorGeo, floorMat);

  // Yellow safety corridor lanes flanking portal
  const laneGeo = new THREE.PlaneGeometry(0.11, 8.2);
  const laneMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    roughness: 0.62,
    metalness: 0.05,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  [-1.18, 1.18].forEach((lx) => {
    const stripe = new THREE.Mesh(laneGeo, laneMat);
    stripe.rotation.x = -Math.PI / 2;
    stripe.position.set(lx, 0.008, 0);
    stripe.receiveShadow = !isSoftwareGl;
    scene.add(stripe);
  });

  // Portal threshold floor zone mat
  const zoneGeo = new THREE.PlaneGeometry(2.1, 1.15);
  const zoneMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    roughness: 0.78,
    metalness: 0.02,
    transparent: true,
    opacity: 0.55,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const zoneMesh = new THREE.Mesh(zoneGeo, zoneMat);
  zoneMesh.rotation.x = -Math.PI / 2;
  zoneMesh.position.set(0, 0.01, 0);
  scene.add(zoneMesh);

  // Subtle floor directional arrow painted in corridor
  const arrowShape = new THREE.Shape();
  arrowShape.moveTo(0, 0.45);
  arrowShape.lineTo(0.24, 0.1);
  arrowShape.lineTo(0.09, 0.1);
  arrowShape.lineTo(0.09, -0.35);
  arrowShape.lineTo(-0.09, -0.35);
  arrowShape.lineTo(-0.09, 0.1);
  arrowShape.lineTo(-0.24, 0.1);
  arrowShape.closePath();
  const arrowGeo = new THREE.ShapeGeometry(arrowShape);
  const arrowMat = new THREE.MeshBasicMaterial({
    color: 0x94a3b8,
    transparent: true,
    opacity: 0.35,
  });
  const floorArrow = new THREE.Mesh(arrowGeo, arrowMat);
  floorArrow.rotation.x = -Math.PI / 2;
  floorArrow.rotation.z = Math.PI; // points +Z (inbound)
  floorArrow.position.set(0, 0.012, -1.65);
  scene.add(floorArrow);
  disposables.push(laneGeo, laneMat, zoneGeo, zoneMat, arrowGeo, arrowMat);

  // Contact shadow helper
  const shadowTex = createContactShadowTexture();
  const contactShadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.45,
  });
  disposables.push(shadowTex, contactShadowMat);

  // 2. Modular Aluminum Portal Arch (2.0 m wide x 2.4 m high)
  const portalGroup = new THREE.Group();
  const aluminumMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.3,
    metalness: 0.78,
  });
  const darkTrimMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.52,
    metalness: 0.45,
  });
  const steelBaseMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.45,
    metalness: 0.65,
  });

  // Left & Right dual extruded pillars (X = ±1.06m so clear inner width ~2.0m)
  const pillarGeo = new THREE.BoxGeometry(0.11, 2.44, 0.16);
  const grooveGeo = new THREE.BoxGeometry(0.025, 2.42, 0.17);
  const basePlateGeo = new THREE.BoxGeometry(0.36, 0.035, 0.58);

  [-1.08, 1.08].forEach((px) => {
    const pillar = new THREE.Mesh(pillarGeo, aluminumMat);
    pillar.position.set(px, 1.22, 0);
    pillar.castShadow = !isSoftwareGl;
    pillar.receiveShadow = !isSoftwareGl;
    portalGroup.add(pillar);

    const groove = new THREE.Mesh(grooveGeo, darkTrimMat);
    groove.position.set(px, 1.22, 0);
    portalGroup.add(groove);

    const base = new THREE.Mesh(basePlateGeo, steelBaseMat);
    base.position.set(px, 0.018, 0);
    base.castShadow = !isSoftwareGl;
    base.receiveShadow = !isSoftwareGl;
    portalGroup.add(base);

    const footShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.65, 0.85),
      contactShadowMat
    );
    footShadow.rotation.x = -Math.PI / 2;
    footShadow.position.set(px, 0.005, 0);
    portalGroup.add(footShadow);
  });

  // Top gantry crossbar (Y = 2.42m)
  const topBeamGeo = new THREE.BoxGeometry(2.36, 0.14, 0.2);
  const topBeam = new THREE.Mesh(topBeamGeo, aluminumMat);
  topBeam.position.set(0, 2.44, 0);
  topBeam.castShadow = !isSoftwareGl;
  topBeam.receiveShadow = !isSoftwareGl;
  portalGroup.add(topBeam);

  // Corner structural gussets
  const gussetGeo = new THREE.BoxGeometry(0.22, 0.22, 0.06);
  [-0.94, 0.94].forEach((gx) => {
    const g = new THREE.Mesh(gussetGeo, darkTrimMat);
    g.position.set(gx, 2.28, 0);
    g.rotation.z = Math.PI / 4;
    portalGroup.add(g);
  });

  // Top status LED bar
  const ledBarGeo = new THREE.BoxGeometry(1.5, 0.035, 0.03);
  const portalLedBarMat = new THREE.MeshStandardMaterial({
    color: 0x2563eb,
    emissive: 0x2563eb,
    emissiveIntensity: 0.7,
    roughness: 0.2,
  });
  const ledBarFront = new THREE.Mesh(ledBarGeo, portalLedBarMat);
  ledBarFront.position.set(0, 2.44, 0.105);
  portalGroup.add(ledBarFront);
  const ledBarBack = new THREE.Mesh(ledBarGeo, portalLedBarMat);
  ledBarBack.position.set(0, 2.44, -0.105);
  portalGroup.add(ledBarBack);

  scene.add(portalGroup);
  disposables.push(
    aluminumMat,
    darkTrimMat,
    steelBaseMat,
    pillarGeo,
    grooveGeo,
    basePlateGeo,
    topBeamGeo,
    gussetGeo,
    ledBarGeo,
    portalLedBarMat
  );

  // 3. Two Circularly Polarized UHF Panel Antennas / AO Allocators (P1–P2) + Coax Cable Runs
  const antennas = {} as Record<AntennaId, AntennaRig>;
  const radomeMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.38,
    metalness: 0.05,
  });
  const backplateMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.5,
    metalness: 0.55,
  });
  const coaxMat = new THREE.MeshStandardMaterial({
    color: 0xea580c,
    roughness: 0.48,
    metalness: 0.12,
  });

  const antennaIds: AntennaId[] = ['P1', 'P2'];
  antennaIds.forEach((id) => {
    const [ax, ay, az] = ANTENNA_COORDS[id];
    const isLeft = ax < 0;
    const antGroup = new THREE.Group();
    antGroup.position.set(ax, ay, az);
    antGroup.userData = { type: 'antenna', antennaId: id };

    // Aim panels slightly inward toward portal center
    antGroup.rotation.y = isLeft ? Math.PI / 2 - 0.18 : -Math.PI / 2 + 0.18;

    const panelGeo = new THREE.BoxGeometry(0.28, 0.28, 0.055);
    const panel = new THREE.Mesh(panelGeo, radomeMat);
    panel.castShadow = !isSoftwareGl;
    panel.userData = { type: 'antenna', antennaId: id };
    antGroup.add(panel);

    const backGeo = new THREE.BoxGeometry(0.29, 0.29, 0.025);
    const back = new THREE.Mesh(backGeo, backplateMat);
    back.position.z = -0.032;
    antGroup.add(back);

    // Label decal on radome face
    const labelTex = createLabelTexture(id, '#EFF6FF', '#1D4ED8', 128, 128, 62);
    const labelGeo = new THREE.PlaneGeometry(0.16, 0.16);
    const labelMat = new THREE.MeshBasicMaterial({ map: labelTex });
    const labelMesh = new THREE.Mesh(labelGeo, labelMat);
    labelMesh.position.z = 0.029;
    labelMesh.userData = { type: 'antenna', antennaId: id };
    antGroup.add(labelMesh);

    // Status LED ring on antenna top edge
    const antLedMat = new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      emissive: 0x2563eb,
      emissiveIntensity: 0.35,
      roughness: 0.2,
    });
    const antLedGeo = new THREE.BoxGeometry(0.16, 0.022, 0.02);
    const antLed = new THREE.Mesh(antLedGeo, antLedMat);
    antLed.position.set(0, 0.15, 0.018);
    antGroup.add(antLed);

    // Translucent directional RF emission cone
    const coneGeo = new THREE.ConeGeometry(0.58, 1.28, 24, 1, true);
    coneGeo.translate(0, -0.64, 0);
    coneGeo.rotateX(-Math.PI / 2);
    const coneMat = new THREE.MeshBasicMaterial({
      color: 0x3b82f6,
      transparent: true,
      opacity: 0.07,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const cone = new THREE.Mesh(coneGeo, coneMat);
    cone.position.z = 0.03;
    antGroup.add(cone);

    scene.add(antGroup);
    clickableObjects.push(panel, labelMesh);

    // Orange coaxial cable routed to 2-port reader at (-1.68, 1.38, 0.05)
    const curvePoints = isLeft
      ? [
          new THREE.Vector3(ax - 0.08, ay, az),
          new THREE.Vector3(-1.14, ay, -0.06),
          new THREE.Vector3(-1.45, Math.min(ay, 1.55), -0.04),
          new THREE.Vector3(-1.62, 1.35, 0.02),
        ]
      : [
          new THREE.Vector3(ax + 0.08, ay, az),
          new THREE.Vector3(1.14, 2.48, -0.05),
          new THREE.Vector3(-1.14, 2.48, -0.05),
          new THREE.Vector3(-1.58, 1.55, 0.0),
          new THREE.Vector3(-1.62, 1.35, 0.04),
        ];
    const coaxCurve = new THREE.CatmullRomCurve3(curvePoints);
    const coaxGeo = new THREE.TubeGeometry(coaxCurve, 22, 0.013, 6, false);
    const coaxMesh = new THREE.Mesh(coaxGeo, coaxMat);
    scene.add(coaxMesh);

    antennas[id] = {
      id,
      group: antGroup,
      cone,
      coneMat,
      ledMat: antLedMat,
      worldPos: new THREE.Vector3(ax, ay, az),
    };

    disposables.push(
      panelGeo,
      backGeo,
      labelTex,
      labelGeo,
      labelMat,
      antLedGeo,
      antLedMat,
      coneGeo,
      coneMat,
      coaxGeo
    );
  });
  disposables.push(radomeMat, backplateMat, coaxMat);

  // 4. 2-Port Fixed UHF RFID / AOA Reader on Left Stand
  const readerGroup = new THREE.Group();
  readerGroup.position.set(-1.72, 0, 0.04);
  const standPostGeo = new THREE.CylinderGeometry(0.035, 0.04, 1.45, 14);
  const standPost = new THREE.Mesh(standPostGeo, steelBaseMat);
  standPost.position.y = 0.725;
  standPost.castShadow = !isSoftwareGl;
  readerGroup.add(standPost);

  const standFootGeo = new THREE.BoxGeometry(0.42, 0.03, 0.42);
  const standFoot = new THREE.Mesh(standFootGeo, darkTrimMat);
  standFoot.position.y = 0.015;
  readerGroup.add(standFoot);

  const readerBoxGeo = new THREE.BoxGeometry(0.28, 0.34, 0.14);
  const readerBoxMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.34,
    metalness: 0.45,
  });
  const readerBox = new THREE.Mesh(readerBoxGeo, readerBoxMat);
  readerBox.position.y = 1.42;
  readerBox.castShadow = !isSoftwareGl;
  readerGroup.add(readerBox);

  const readerFaceTex = createLabelTexture('UHF 2P', '#0F172A', '#38BDF8', 256, 96, 48);
  const readerFaceGeo = new THREE.PlaneGeometry(0.22, 0.08);
  const readerFaceMat = new THREE.MeshBasicMaterial({ map: readerFaceTex });
  const readerFace = new THREE.Mesh(readerFaceGeo, readerFaceMat);
  readerFace.position.set(0, 1.48, 0.072);
  readerGroup.add(readerFace);
  scene.add(readerGroup);
  disposables.push(
    standPostGeo,
    standFootGeo,
    readerBoxGeo,
    readerBoxMat,
    readerFaceTex,
    readerFaceGeo,
    readerFaceMat
  );

  // 5. Two IR Optical Gate Sensors (Gate A at Z = -0.36m, Gate B at Z = +0.36m)
  const irHousingGeo = new THREE.BoxGeometry(0.08, 0.14, 0.08);
  const irBeamGeo = new THREE.CylinderGeometry(0.012, 0.012, 2.02, 10);
  irBeamGeo.rotateZ(Math.PI / 2);

  const irBeamAMat = new THREE.MeshBasicMaterial({
    color: 0x16a34a,
    transparent: true,
    opacity: 0.72,
  });
  const irBeamBMat = new THREE.MeshBasicMaterial({
    color: 0x16a34a,
    transparent: true,
    opacity: 0.72,
  });

  const irBeamA = new THREE.Mesh(irBeamGeo, irBeamAMat);
  irBeamA.position.set(0, 0.62, -0.36);
  scene.add(irBeamA);

  const irBeamB = new THREE.Mesh(irBeamGeo, irBeamBMat);
  irBeamB.position.set(0, 0.62, 0.36);
  scene.add(irBeamB);

  [-0.36, 0.36].forEach((iz) => {
    [-1.04, 1.04].forEach((ix) => {
      const pod = new THREE.Mesh(irHousingGeo, darkTrimMat);
      pod.position.set(ix, 0.62, iz);
      pod.castShadow = !isSoftwareGl;
      scene.add(pod);

      // Small mounting bollard from floor to IR height
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.022, 0.62, 10),
        steelBaseMat
      );
      post.position.set(ix, 0.31, iz);
      scene.add(post);
    });
  });
  disposables.push(irHousingGeo, irBeamGeo, irBeamAMat, irBeamBMat);

  // 6. BLE Gateway (Right Portal Mount) + Edge PC / PoE Switch Desk
  const bleGroup = new THREE.Group();
  bleGroup.position.set(1.26, 1.38, 0.16);
  const bleBodyGeo = new THREE.BoxGeometry(0.18, 0.24, 0.09);
  const bleBodyMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.35,
    metalness: 0.22,
  });
  const bleBody = new THREE.Mesh(bleBodyGeo, bleBodyMat);
  bleBody.castShadow = !isSoftwareGl;
  bleGroup.add(bleBody);

  const bleAntGeo = new THREE.CylinderGeometry(0.008, 0.01, 0.16, 8);
  [-0.05, 0.05].forEach((bx) => {
    const whip = new THREE.Mesh(bleAntGeo, darkTrimMat);
    whip.position.set(bx, 0.19, 0);
    bleGroup.add(whip);
  });

  const bleGatewayLedMat = new THREE.MeshStandardMaterial({
    color: 0x16a34a,
    emissive: 0x16a34a,
    emissiveIntensity: 0.85,
    roughness: 0.2,
  });
  const bleLed = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.025, 0.015), bleGatewayLedMat);
  bleLed.position.set(0, 0.06, 0.048);
  bleGroup.add(bleLed);
  scene.add(bleGroup);

  // Compact Edge PC + PoE Switch workstation at front-right
  const deskGroup = new THREE.Group();
  deskGroup.position.set(2.35, 0, 1.85);
  const deskTopGeo = new THREE.BoxGeometry(1.15, 0.045, 0.65);
  const deskTopMat = new THREE.MeshStandardMaterial({
    color: 0xdbe2ea,
    roughness: 0.55,
    metalness: 0.1,
  });
  const deskTop = new THREE.Mesh(deskTopGeo, deskTopMat);
  deskTop.position.y = 0.78;
  deskTop.castShadow = !isSoftwareGl;
  deskTop.receiveShadow = !isSoftwareGl;
  deskGroup.add(deskTop);

  const legGeo = new THREE.BoxGeometry(0.045, 0.78, 0.045);
  [
    [-0.52, -0.27],
    [0.52, -0.27],
    [-0.52, 0.27],
    [0.52, 0.27],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, darkTrimMat);
    leg.position.set(lx, 0.39, lz);
    deskGroup.add(leg);
  });

  // PoE Switch box
  const switchBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.065, 0.22),
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.4,
      metalness: 0.6,
    })
  );
  switchBox.position.set(-0.26, 0.835, 0.05);
  switchBox.castShadow = !isSoftwareGl;
  deskGroup.add(switchBox);

  // Edge PC finned industrial enclosure
  const edgePc = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.12, 0.24),
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.32,
      metalness: 0.72,
    })
  );
  edgePc.position.set(0.24, 0.86, 0.04);
  edgePc.castShadow = !isSoftwareGl;
  deskGroup.add(edgePc);
  scene.add(deskGroup);

  disposables.push(
    bleBodyGeo,
    bleBodyMat,
    bleAntGeo,
    bleGatewayLedMat,
    deskTopGeo,
    deskTopMat,
    legGeo
  );

  // 7. Rolling Cart + 6 Moving Dual-Tagged Totes
  const cartGroup = new THREE.Group();
  const cartDeckMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.44,
    metalness: 0.58,
  });
  const cartTubeMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.34,
    metalness: 0.76,
  });
  const wheelMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.82,
    metalness: 0.08,
  });

  // Cart platform deck (1.02m wide x 1.18m long, bottom at Y = 0.20m)
  const deckGeo = new THREE.BoxGeometry(1.04, 0.055, 1.16);
  const deckMesh = new THREE.Mesh(deckGeo, cartDeckMat);
  deckMesh.position.y = 0.21;
  deckMesh.castShadow = !isSoftwareGl;
  deckMesh.receiveShadow = !isSoftwareGl;
  cartGroup.add(deckMesh);

  // Rubber bumper trim around deck
  const bumperGeo = new THREE.BoxGeometry(1.08, 0.035, 1.2);
  const bumperMesh = new THREE.Mesh(bumperGeo, wheelMat);
  bumperMesh.position.y = 0.21;
  cartGroup.add(bumperMesh);

  // Push handle frame at rear (-Z end of cart)
  const postGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.86, 12);
  [-0.46, 0.46].forEach((hx) => {
    const hPost = new THREE.Mesh(postGeo, cartTubeMat);
    hPost.position.set(hx, 0.65, -0.54);
    hPost.castShadow = !isSoftwareGl;
    cartGroup.add(hPost);
  });
  const barGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.96, 12);
  barGeo.rotateZ(Math.PI / 2);
  const hBar = new THREE.Mesh(barGeo, cartTubeMat);
  hBar.position.set(0, 1.07, -0.54);
  cartGroup.add(hBar);

  // 4 Swivel caster wheels grounded cleanly on Y = 0
  const wheelGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.045, 18);
  wheelGeo.rotateZ(Math.PI / 2);
  const forkGeo = new THREE.BoxGeometry(0.065, 0.11, 0.08);
  const cartWheels: THREE.Mesh[] = [];
  [
    [-0.41, -0.44],
    [0.41, -0.44],
    [-0.41, 0.44],
    [0.41, 0.44],
  ].forEach(([wx, wz]) => {
    const fork = new THREE.Mesh(forkGeo, cartTubeMat);
    fork.position.set(wx, 0.135, wz);
    cartGroup.add(fork);

    const wheel = new THREE.Mesh(wheelGeo, wheelMat);
    wheel.position.set(wx, 0.08, wz);
    wheel.castShadow = !isSoftwareGl;
    cartGroup.add(wheel);
    cartWheels.push(wheel);
  });

  // Cart contact shadow
  const cartShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.45, 1.55),
    contactShadowMat
  );
  cartShadow.rotation.x = -Math.PI / 2;
  cartShadow.position.y = 0.006;
  cartGroup.add(cartShadow);

  // Place up to 6 moving totes in a clean 2 columns x 3 rows/stacked layout
  const movingTotes = totes.filter((t) => t.location === 'Moving Cart').slice(0, 6);
  const cartSlots: Array<[number, number, number]> = [
    [-0.25, 0.24, 0.34],
    [0.25, 0.24, 0.34],
    [-0.25, 0.24, -0.02],
    [0.25, 0.24, -0.02],
    [-0.25, 0.53, 0.16],
    [0.25, 0.53, 0.16],
  ];
  movingTotes.forEach((tote, idx) => {
    const entry = createToteAssembly(tote, isSoftwareGl, disposables);
    const [tx, ty, tz] = cartSlots[idx] ?? [0, 0.24, 0];
    entry.group.position.set(tx, ty, tz);
    cartGroup.add(entry.group);
    toteMap.set(tote.toteId, entry);
    clickableObjects.push(entry.group);
  });

  cartGroup.position.set(0, 0, -2.9);
  scene.add(cartGroup);
  disposables.push(
    cartDeckMat,
    cartTubeMat,
    wheelMat,
    deckGeo,
    bumperGeo,
    postGeo,
    barGeo,
    wheelGeo,
    forkGeo
  );

  // 8. Steel Storage Rack (~2.5 m offset from portal, at X = +2.88m) + 9 Stationary Totes
  const rackGroup = new THREE.Group();
  rackGroup.position.set(2.88, 0, -0.15);
  rackGroup.rotation.y = -Math.PI / 2; // Faces toward portal so totes & tags are clearly visible!

  const rackPostMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.45,
    metalness: 0.62,
  });
  const rackBeamMat = new THREE.MeshStandardMaterial({
    color: 0xea580c, // Industrial safety-orange crossbeams
    roughness: 0.42,
    metalness: 0.35,
  });
  const shelfDeckMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.52,
    metalness: 0.48,
  });

  // 4 Vertical rack uprights (1.82m wide x 2.15m tall x 0.62m deep)
  const rackUprightGeo = new THREE.BoxGeometry(0.065, 2.16, 0.065);
  [
    [-0.88, -0.28],
    [0.88, -0.28],
    [-0.88, 0.28],
    [0.88, 0.28],
  ].forEach(([rx, rz]) => {
    const up = new THREE.Mesh(rackUprightGeo, rackPostMat);
    up.position.set(rx, 1.08, rz);
    up.castShadow = !isSoftwareGl;
    rackGroup.add(up);
  });

  // 3 Shelf tiers
  const shelfHeights = [0.28, 0.92, 1.56];
  const beamGeo = new THREE.BoxGeometry(1.82, 0.075, 0.045);
  const deckShelfGeo = new THREE.BoxGeometry(1.74, 0.025, 0.56);
  shelfHeights.forEach((sy) => {
    [-0.28, 0.28].forEach((bz) => {
      const beam = new THREE.Mesh(beamGeo, rackBeamMat);
      beam.position.set(0, sy, bz);
      beam.castShadow = !isSoftwareGl;
      rackGroup.add(beam);
    });
    const shelf = new THREE.Mesh(deckShelfGeo, shelfDeckMat);
    shelf.position.set(0, sy + 0.032, 0);
    shelf.receiveShadow = !isSoftwareGl;
    rackGroup.add(shelf);
  });

  // Rack contact shadow
  const rackShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.15, 0.95),
    contactShadowMat
  );
  rackShadow.rotation.x = -Math.PI / 2;
  rackShadow.position.y = 0.006;
  rackGroup.add(rackShadow);

  // Place 9 stationary totes (3 per shelf)
  const rackTotes = totes.filter((t) => t.location === 'Steel Rack').slice(0, 9);
  rackTotes.forEach((tote, idx) => {
    const tier = Math.floor(idx / 3);
    const col = idx % 3;
    const entry = createToteAssembly(tote, isSoftwareGl, disposables);
    const tx = (col - 1) * 0.54;
    const ty = shelfHeights[tier] + 0.045;
    entry.group.position.set(tx, ty, 0);
    rackGroup.add(entry.group);
    toteMap.set(tote.toteId, entry);
    clickableObjects.push(entry.group);
  });

  scene.add(rackGroup);
  disposables.push(
    rackPostMat,
    rackBeamMat,
    shelfDeckMat,
    rackUprightGeo,
    beamGeo,
    deckShelfGeo
  );

  // 9. Dynamic RF Detection Pulse Lines Group
  const pulseLinesGroup = new THREE.Group();
  scene.add(pulseLinesGroup);

  return {
    cartGroup,
    cartWheels,
    antennas,
    irBeamA,
    irBeamAMat,
    irBeamB,
    irBeamBMat,
    bleGatewayLedMat,
    portalLedBarMat,
    toteMap,
    clickableObjects,
    pulseLinesGroup,
    disposables,
  };
}
