import * as THREE from "three";
import { disposeObject3D } from "./threeUtils";

export interface HyperDevkitBuild {
  root: THREE.Group;
  setExplosion: (explode: number, elapsed: number) => void;
  setWireframe: (wireframe: boolean) => void;
  dispose: () => void;
}

interface RectHoleSpec {
  x: number;
  z: number;
  w: number;
  d: number;
  r?: number;
}

interface CircleHoleSpec {
  x: number;
  z: number;
  r: number;
}

function addRoundedRect<T extends THREE.Shape | THREE.Path>(
  target: T,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): T {
  const cr = Math.min(r, w * 0.45, h * 0.45);
  target.moveTo(x + cr, y);
  target.lineTo(x + w - cr, y);
  target.quadraticCurveTo(x + w, y, x + w, y + cr);
  target.lineTo(x + w, y + h - cr);
  target.quadraticCurveTo(x + w, y + h, x + w - cr, y + h);
  target.lineTo(x + cr, y + h);
  target.quadraticCurveTo(x, y + h, x, y + h - cr);
  target.lineTo(x, y + cr);
  target.quadraticCurveTo(x, y, x + cr, y);
  return target;
}

/**
 * Extrudes a horizontal plate lying in XZ (depth goes upward from y=0 to y=depth).
 * Maps world (x, z) directly to Shape (sx = x, sy = -z) prior to rotateX(-Math.PI / 2).
 */
function extrudeHorizontalPlate(options: {
  w: number;
  d: number;
  r: number;
  depth: number;
  bevel?: boolean;
  bevelSize?: number;
  bevelThickness?: number;
  rectHoles?: RectHoleSpec[];
  circleHoles?: CircleHoleSpec[];
}): THREE.ExtrudeGeometry {
  const {
    w,
    d,
    r,
    depth,
    bevel = true,
    bevelSize = 0.012,
    bevelThickness = 0.012,
    rectHoles = [],
    circleHoles = [],
  } = options;

  const shape = addRoundedRect(new THREE.Shape(), -w / 2, -d / 2, w, d, r);

  rectHoles.forEach((hole) => {
    const p = addRoundedRect(
      new THREE.Path(),
      hole.x - hole.w / 2,
      -hole.z - hole.d / 2,
      hole.w,
      hole.d,
      hole.r ?? 0.04
    );
    shape.holes.push(p);
  });

  circleHoles.forEach((hole) => {
    const p = new THREE.Path();
    p.absarc(hole.x, -hole.z, hole.r, 0, Math.PI * 2, true);
    shape.holes.push(p);
  });

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel,
    bevelSegments: bevel ? 2 : 0,
    bevelSize: bevel ? bevelSize : 0,
    bevelThickness: bevel ? bevelThickness : 0,
    curveSegments: 16,
  });
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Procedural high-density matte-black 4-layer PCB silkscreen & copper-trace texture.
 */
function createMainboardPcbTexture(label: string): THREE.CanvasTexture {
  const w = 1024;
  const h = 680;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    // Rich matte obsidian solder mask
    ctx.fillStyle = "#111419";
    ctx.fillRect(0, 0, w, h);

    // Subtle woven FR4 glass-epoxy micro-pattern
    ctx.fillStyle = "rgba(255,255,255,0.018)";
    for (let y = 0; y < h; y += 6) {
      ctx.fillRect(0, y, w, 1);
    }

    // Fine copper traces beneath solder mask
    ctx.strokeStyle = "rgba(38, 92, 255, 0.55)";
    ctx.lineWidth = 2.4;
    const busY = [120, 148, 176, 204, 240, 272, 304, 340, 380, 412, 444, 480, 520, 552];
    busY.forEach((y, i) => {
      ctx.beginPath();
      ctx.moveTo(96, y);
      ctx.lineTo(310 + (i % 4) * 28, y);
      ctx.lineTo(360 + (i % 3) * 22, y + (i % 2 === 0 ? 18 : -18));
      ctx.lineTo(740, y + (i % 2 === 0 ? 18 : -18));
      ctx.lineTo(820, y);
      ctx.lineTo(940, y);
      ctx.stroke();
    });

    // Vertical differential trace bundles
    ctx.strokeStyle = "rgba(86, 134, 255, 0.42)";
    ctx.lineWidth = 1.8;
    for (let x = 220; x < 840; x += 38) {
      ctx.beginPath();
      ctx.moveTo(x, 66);
      ctx.lineTo(x, 190 + (x % 90));
      ctx.lineTo(x + 22, 220 + (x % 90));
      ctx.lineTo(x + 22, h - 66);
      ctx.stroke();
    }

    // Gold plated via stitching matrix
    ctx.fillStyle = "#e2b24e";
    for (let x = 68; x < w - 60; x += 52) {
      [40, h - 40].forEach((y) => {
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#111419";
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#e2b24e";
      });
    }

    // Gold annular mounting pads at 4 corners
    const corners: [number, number][] = [
      [58, 58],
      [w - 58, 58],
      [w - 58, h - 58],
      [58, h - 58],
    ];
    corners.forEach(([cx, cy]) => {
      ctx.fillStyle = "#e4b34b";
      ctx.beginPath();
      ctx.arc(cx, cy, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#0b0d11";
      ctx.beginPath();
      ctx.arc(cx, cy, 12, 0, Math.PI * 2);
      ctx.fill();
    });

    // Crisp silkscreen borders & part designators
    ctx.strokeStyle = "rgba(235, 240, 248, 0.7)";
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, w - 48, h - 48);

    ctx.fillStyle = "rgba(235, 240, 248, 0.85)";
    ctx.font = "700 18px monospace";
    ctx.fillText(label, 96, 62);
    ctx.font = "600 14px monospace";
    ctx.fillText("U1 · BGA-484", 460, 250);
    ctx.fillText("RF-FE / 2.4-5G", 720, 148);
    ctx.fillText("CLK", 150, 152);
    ctx.fillText("J1", 920, 340);
    ctx.fillText("REV 2.7 · AGH / KRK", 96, h - 48);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Procedural amber Kapton FPC flex ribbon cable texture with parallel copper traces.
 */
function createKaptonRibbonTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#d9921e";
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = "#b56a0e";
    for (let y = 10; y < 120; y += 8) {
      ctx.fillRect(0, y, 256, 3);
    }
    ctx.fillStyle = "#f7cf6a";
    for (let y = 10; y < 120; y += 8) {
      ctx.fillRect(0, y, 22, 3);
      ctx.fillRect(234, y, 22, 3);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Procedural 1024×768 OLED display screen texture (clean hardware OS aesthetic).
 */
function createOledScreenTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 768;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#080a0f";
    ctx.fillRect(0, 0, w, h);

    // Subtle cobalt grid
    ctx.strokeStyle = "rgba(0, 51, 255, 0.22)";
    ctx.lineWidth = 1.5;
    for (let x = 0; x < w; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 48) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Header chrome
    ctx.fillStyle = "#0033ff";
    ctx.fillRect(0, 0, w, 64);
    ctx.fillStyle = "#f4f1e8";
    ctx.font = "700 26px monospace";
    ctx.fillText("MW-DEVKIT // OS v2.7", 40, 42);
    ctx.fillText("RF OK · 3.9V", w - 248, 42);

    // Telemetry spectrum bars
    const barCount = 34;
    for (let i = 0; i < barCount; i++) {
      const u = i / (barCount - 1);
      const env = Math.sin(u * Math.PI);
      const barH = Math.max(24, (0.25 + 0.75 * Math.abs(Math.sin(i * 0.54) * Math.cos(i * 0.21))) * 260 * env);
      const bx = 56 + i * 27;
      ctx.fillStyle = i % 6 === 0 ? "#ff4d00" : "#3a6bff";
      ctx.fillRect(bx, 470 - barH, 16, barH);
    }

    // Clean UI tiles below
    const cards = [
      { title: "NEXT.JS / TS", val: "WEB" },
      { title: "PHP / WP", val: "CMS" },
      { title: "C# / ANDROID", val: "APP" },
    ];
    cards.forEach((c, idx) => {
      const cx = 56 + idx * 310;
      ctx.fillStyle = "#121622";
      ctx.fillRect(cx, 540, 290, 148);
      ctx.strokeStyle = idx === 0 ? "#0033ff" : "rgba(255,255,255,0.22)";
      ctx.lineWidth = 3;
      ctx.strokeRect(cx, 540, 290, 148);
      ctx.fillStyle = "#93b4ff";
      ctx.font = "600 18px monospace";
      ctx.fillText(c.val, cx + 24, 588);
      ctx.fillStyle = "#f2f2f2";
      ctx.font = "700 28px monospace";
      ctx.fillText(c.title, cx + 24, 646);
    });
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Builds a high-detail 7-layer Exploded Pocket Engineering DevKit (neoconda.com tier):
 * 1. Floating tactile controls (cobalt thumbstick/encoder + return button)
 * 2. Deep hollowed satin-charcoal CNC top shell with screen, button & slot cutouts
 * 3. 3" OLED display assembly with silver EMI plate, blue optical rim & amber Kapton FPC ribbon
 * 4. Dense upper mainboard PCB (14-fin BGA heatsink, RF shield can, 3 hex brass SMA antennas, coin module, QFP ICs, InstancedMesh SMDs)
 * 5. Lower expansion I/O PCB (routing cutout, stainless USB-C, 20-pin gold GPIO header, M.2 socket, SMDs)
 * 6. Pearl-white prismatic Li-Po battery pack with Kapton tape tab
 * 7. Hollowed CNC bottom tub + 4 floating anodized corner standoffs with threaded M2 tips
 */
export function buildHyperDevkitAssembly(): HyperDevkitBuild {
  const root = new THREE.Group();
  const texturesToDispose: THREE.Texture[] = [];

  // Shared PBR Materials
  const shellMat = new THREE.MeshStandardMaterial({
    color: 0x1a1d24,
    metalness: 0.68,
    roughness: 0.34,
    envMapIntensity: 1.25,
  });
  const shellInnerMat = new THREE.MeshStandardMaterial({
    color: 0x262a33,
    metalness: 0.58,
    roughness: 0.42,
  });
  const cobaltMat = new THREE.MeshStandardMaterial({
    color: 0x0033ff,
    metalness: 0.28,
    roughness: 0.32,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xdce2ea,
    metalness: 0.92,
    roughness: 0.18,
    envMapIntensity: 1.4,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xe3af49,
    metalness: 0.94,
    roughness: 0.18,
    envMapIntensity: 1.5,
  });
  const darkSiliconMat = new THREE.MeshStandardMaterial({
    color: 0x101216,
    metalness: 0.42,
    roughness: 0.52,
  });
  const heatsinkMat = new THREE.MeshStandardMaterial({
    color: 0x15181e,
    metalness: 0.84,
    roughness: 0.28,
  });
  const antennaMat = new THREE.MeshStandardMaterial({
    color: 0x14161a,
    metalness: 0.28,
    roughness: 0.58,
  });
  const ceramicWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf2f1ec,
    metalness: 0.06,
    roughness: 0.3,
  });
  const gpioGrayMat = new THREE.MeshStandardMaterial({
    color: 0x9ca3af,
    metalness: 0.18,
    roughness: 0.55,
  });
  const smdTanMat = new THREE.MeshStandardMaterial({
    color: 0xb68b56,
    metalness: 0.35,
    roughness: 0.45,
  });
  const pcbEdgeMat = new THREE.MeshStandardMaterial({
    color: 0x0b0e14,
    metalness: 0.22,
    roughness: 0.55,
  });

  const cornerCoords: [number, number][] = [
    [-0.98, -0.58],
    [0.98, -0.58],
    [0.98, 0.58],
    [-0.98, 0.58],
  ];

  // ------------------------------------------------------------------
  // 1. FLOATING TACTILE CONTROLS (Joystick / Encoder + Return Button)
  // ------------------------------------------------------------------
  const layerControls = new THREE.Group();

  const joystick = new THREE.Group();
  joystick.position.set(-0.8, 0, 0.36);
  const joyCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.155, 0.14, 0.048, 24),
    cobaltMat
  );
  joyCap.position.y = 0.09;
  joystick.add(joyCap);
  const joyRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.115, 0.011, 8, 24),
    steelMat
  );
  joyRing.rotation.x = Math.PI / 2;
  joyRing.position.y = 0.116;
  joystick.add(joyRing);
  const joyStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.078, 0.2, 18),
    cobaltMat
  );
  joyStem.position.y = -0.025;
  joystick.add(joyStem);
  layerControls.add(joystick);

  const returnBtn = new THREE.Group();
  returnBtn.position.set(-0.8, 0, -0.26);
  const btnBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.112, 0.112, 0.21, 24),
    shellMat
  );
  btnBody.position.y = 0.0;
  returnBtn.add(btnBody);
  const btnAccent = new THREE.Mesh(
    new THREE.TorusGeometry(0.072, 0.012, 8, 24),
    cobaltMat
  );
  btnAccent.rotation.x = Math.PI / 2;
  btnAccent.position.y = 0.107;
  returnBtn.add(btnAccent);
  layerControls.add(returnBtn);

  root.add(layerControls);

  // ------------------------------------------------------------------
  // 2. DEEP HOLLOWED CNC UPPER ENCLOSURE SHELL
  // ------------------------------------------------------------------
  const layerTopShell = new THREE.Group();
  const topPlateGeo = extrudeHorizontalPlate({
    w: 2.42,
    d: 1.66,
    r: 0.18,
    depth: 0.055,
    bevel: true,
    bevelSize: 0.014,
    bevelThickness: 0.014,
    rectHoles: [{ x: 0.22, z: 0.0, w: 1.44, d: 1.12, r: 0.06 }],
    circleHoles: [
      { x: -0.8, z: 0.36, r: 0.1 },
      { x: -0.8, z: -0.26, r: 0.125 },
    ],
  });
  const topPlate = new THREE.Mesh(topPlateGeo, shellMat);
  topPlate.position.y = 0.0;
  layerTopShell.add(topPlate);

  const topSkirtGeo = extrudeHorizontalPlate({
    w: 2.42,
    d: 1.66,
    r: 0.18,
    depth: 0.2,
    bevel: true,
    bevelSize: 0.008,
    bevelThickness: 0.008,
    rectHoles: [{ x: 0, z: 0, w: 2.24, d: 1.48, r: 0.11 }],
  });
  const topSkirt = new THREE.Mesh(topSkirtGeo, shellMat);
  topSkirt.position.y = -0.2;
  layerTopShell.add(topSkirt);

  // Subtle side slot / SD-card recess accents
  const slotAccent = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.04, 0.02),
    darkSiliconMat
  );
  slotAccent.position.set(0.42, -0.09, 0.835);
  layerTopShell.add(slotAccent);
  const frontPortLip = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.05, 0.025),
    darkSiliconMat
  );
  frontPortLip.position.set(-0.64, -0.1, 0.835);
  layerTopShell.add(frontPortLip);

  root.add(layerTopShell);

  // ------------------------------------------------------------------
  // 3. 3" OLED DISPLAY ASSEMBLY + AMBER KAPTON FPC FLEX RIBBON
  // ------------------------------------------------------------------
  const layerDisplay = new THREE.Group();
  const displayGroup = new THREE.Group();
  displayGroup.position.set(0.22, 0, 0.0);

  const emiBackPlate = new THREE.Mesh(
    new THREE.BoxGeometry(1.48, 0.026, 1.16),
    steelMat
  );
  emiBackPlate.position.y = -0.015;
  displayGroup.add(emiBackPlate);

  const polarizerRim = new THREE.Mesh(
    new THREE.BoxGeometry(1.44, 0.016, 1.12),
    new THREE.MeshStandardMaterial({
      color: 0x255bff,
      metalness: 0.45,
      roughness: 0.25,
    })
  );
  polarizerRim.position.y = 0.006;
  displayGroup.add(polarizerRim);

  const oledTex = createOledScreenTexture();
  texturesToDispose.push(oledTex);
  const oledMat = new THREE.MeshStandardMaterial({
    map: oledTex,
    roughness: 0.14,
    metalness: 0.12,
    emissive: 0x0a1638,
    emissiveIntensity: 0.35,
  });
  const oledScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.06), oledMat);
  oledScreen.rotation.x = -Math.PI / 2;
  oledScreen.position.y = 0.016;
  displayGroup.add(oledScreen);

  // Amber/Gold Kapton FPC flex ribbon extending from bottom-left underside
  const kaptonTex = createKaptonRibbonTexture();
  texturesToDispose.push(kaptonTex);
  const kaptonMat = new THREE.MeshStandardMaterial({
    map: kaptonTex,
    roughness: 0.28,
    metalness: 0.42,
  });
  const ribbonMain = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.008, 0.28), kaptonMat);
  ribbonMain.position.set(-0.84, -0.022, 0.26);
  displayGroup.add(ribbonMain);
  const ribbonFold = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.008, 0.16), kaptonMat);
  ribbonFold.position.set(-1.04, -0.032, 0.26);
  ribbonFold.rotation.z = 0.28;
  displayGroup.add(ribbonFold);
  const zifTip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.014, 0.18), darkSiliconMat);
  zifTip.position.set(-1.12, -0.056, 0.26);
  displayGroup.add(zifTip);

  layerDisplay.add(displayGroup);
  root.add(layerDisplay);

  // ------------------------------------------------------------------
  // 4. DENSE UPPER MAINBOARD PCB + HEATSINK + RF SHIELD + 3 SMA ANTENNAS
  // ------------------------------------------------------------------
  const layerUpperPcb = new THREE.Group();
  const mainPcbTex = createMainboardPcbTexture("MW-MAIN // 4-LAYER RF");
  texturesToDispose.push(mainPcbTex);
  const mainPcbTopMat = new THREE.MeshStandardMaterial({
    map: mainPcbTex,
    roughness: 0.42,
    metalness: 0.24,
  });
  const upperPcbMesh = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.044, 1.46), [
    pcbEdgeMat,
    pcbEdgeMat,
    mainPcbTopMat,
    pcbEdgeMat,
    pcbEdgeMat,
    pcbEdgeMat,
  ]);
  layerUpperPcb.add(upperPcbMesh);

  // 14-Fin Anodized BGA Heatsink
  const bgaSubstrate = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.022, 0.46), cobaltMat);
  bgaSubstrate.position.set(0.04, 0.032, 0.02);
  layerUpperPcb.add(bgaSubstrate);
  const finBase = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.022, 0.4), heatsinkMat);
  finBase.position.set(0.04, 0.05, 0.02);
  layerUpperPcb.add(finBase);
  const finGeo = new THREE.BoxGeometry(0.4, 0.095, 0.013);
  for (let i = 0; i < 14; i++) {
    const fin = new THREE.Mesh(finGeo, heatsinkMat);
    fin.position.set(0.04, 0.1, -0.17 + i * 0.029);
    layerUpperPcb.add(fin);
  }

  // Brushed Stainless RF Shield Can
  const rfShield = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.082, 0.4), steelMat);
  rfShield.position.set(0.6, 0.062, -0.18);
  layerUpperPcb.add(rfShield);
  const rfCapTrim = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.006, 0.32), new THREE.MeshStandardMaterial({
    color: 0xbac3d0,
    metalness: 0.9,
    roughness: 0.28,
  }));
  rfCapTrim.position.set(0.6, 0.105, -0.18);
  layerUpperPcb.add(rfCapTrim);

  // 3 Rear/Right Interchangeable Cylindrical Antennas with Hexagonal Brass SMA Connectors
  const antZ = [-0.44, -0.06, 0.32];
  const smaBaseGeo = new THREE.BoxGeometry(0.09, 0.1, 0.11);
  const smaHexGeo = new THREE.CylinderGeometry(0.072, 0.072, 0.075, 6);
  smaHexGeo.rotateZ(Math.PI / 2);
  const smaBarrelGeo = new THREE.CylinderGeometry(0.046, 0.046, 0.12, 16);
  smaBarrelGeo.rotateZ(Math.PI / 2);
  const antCollarGeo = new THREE.CylinderGeometry(0.068, 0.068, 0.09, 18);
  antCollarGeo.rotateZ(Math.PI / 2);
  const antWhipGeo = new THREE.CylinderGeometry(0.052, 0.066, 0.62, 20);
  antWhipGeo.rotateZ(Math.PI / 2);

  antZ.forEach((az) => {
    const ant = new THREE.Group();
    ant.position.set(1.1, 0.05, az);

    const launch = new THREE.Mesh(smaBaseGeo, brassMat);
    launch.position.set(-0.02, 0, 0);
    ant.add(launch);

    const hexNut = new THREE.Mesh(smaHexGeo, brassMat);
    hexNut.position.set(0.075, 0, 0);
    ant.add(hexNut);

    const barrel = new THREE.Mesh(smaBarrelGeo, brassMat);
    barrel.position.set(0.145, 0, 0);
    ant.add(barrel);

    const collar = new THREE.Mesh(antCollarGeo, shellInnerMat);
    collar.position.set(0.22, 0, 0);
    ant.add(collar);

    const whip = new THREE.Mesh(antWhipGeo, antennaMat);
    whip.position.set(0.55, 0, 0);
    ant.add(whip);

    layerUpperPcb.add(ant);
  });

  // White ceramic RTC coin module (left side)
  const rtcModule = new THREE.Mesh(
    new THREE.CylinderGeometry(0.155, 0.155, 0.048, 22),
    ceramicWhiteMat
  );
  rtcModule.position.set(-0.74, 0.045, -0.24);
  layerUpperPcb.add(rtcModule);
  const rtcClip = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.056, 0.12), steelMat);
  rtcClip.position.set(-0.62, 0.048, -0.24);
  layerUpperPcb.add(rtcClip);

  // Secondary cobalt-trimmed QFP co-processor + silicon IC
  const coProcBase = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.018, 0.3), cobaltMat);
  coProcBase.position.set(-0.46, 0.03, 0.2);
  layerUpperPcb.add(coProcBase);
  const coProcIc = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.036, 0.22), darkSiliconMat);
  coProcIc.position.set(-0.46, 0.048, 0.2);
  layerUpperPcb.add(coProcIc);

  const auxIc = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.032, 0.26), darkSiliconMat);
  auxIc.position.set(0.56, 0.038, 0.28);
  layerUpperPcb.add(auxIc);

  // InstancedMesh: 10 silver electrolytic SMD capacitors
  const capGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.068, 12);
  const capInst = new THREE.InstancedMesh(capGeo, steelMat, 10);
  const dummy = new THREE.Object3D();
  const capCoords: [number, number][] = [
    [-0.86, 0.18], [-0.74, 0.18], [-0.86, 0.36],
    [-0.3, -0.44], [-0.18, -0.44], [-0.06, -0.44],
    [0.14, -0.44], [0.26, -0.44],
    [0.24, 0.44], [0.36, 0.44],
  ];
  capCoords.forEach(([cx, cz], idx) => {
    dummy.position.set(cx, 0.056, cz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    capInst.setMatrixAt(idx, dummy.matrix);
  });
  capInst.instanceMatrix.needsUpdate = true;
  layerUpperPcb.add(capInst);

  // InstancedMesh: 44 miniature ceramic 0603 SMD passives across the mainboard
  const smdGeo = new THREE.BoxGeometry(0.044, 0.022, 0.024);
  const smdInst = new THREE.InstancedMesh(smdGeo, smdTanMat, 44);
  let sIdx = 0;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 11; col++) {
      const sx = -0.9 + col * 0.165;
      const sz = -0.58 + row * 0.38;
      // Avoid clipping directly into heatsink or shield centers
      const inHeatsink = Math.abs(sx - 0.04) < 0.28 && Math.abs(sz - 0.02) < 0.28;
      const inShield = Math.abs(sx - 0.6) < 0.26 && Math.abs(sz + 0.18) < 0.24;
      dummy.position.set(inHeatsink ? sx - 0.34 : inShield ? sx + 0.3 : sx, 0.032, sz);
      dummy.rotation.set(0, col % 2 === 0 ? 0 : Math.PI / 2, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      smdInst.setMatrixAt(sIdx++, dummy.matrix);
    }
  }
  smdInst.instanceMatrix.needsUpdate = true;
  layerUpperPcb.add(smdInst);

  // 4 Tiny glowing LED status beads on front edge
  const ledGeo = new THREE.SphereGeometry(0.022, 10, 10);
  const ledMeshes: THREE.Mesh[] = [];
  [0x4ade80, 0x0033ff, 0xff4d00, 0xffffff].forEach((hex, idx) => {
    const led = new THREE.Mesh(ledGeo, new THREE.MeshBasicMaterial({ color: hex }));
    led.position.set(-0.96 + idx * 0.09, 0.038, 0.64);
    layerUpperPcb.add(led);
    ledMeshes.push(led);
  });

  root.add(layerUpperPcb);

  // ------------------------------------------------------------------
  // 5. LOWER EXPANSION I/O PCB (USB-C, 20-Pin Gold GPIO, M.2 Socket)
  // ------------------------------------------------------------------
  const layerLowerPcb = new THREE.Group();
  const lowerPcbGeo = extrudeHorizontalPlate({
    w: 2.18,
    d: 1.44,
    r: 0.06,
    depth: 0.042,
    bevel: false,
    rectHoles: [{ x: 0.06, z: -0.1, w: 0.96, d: 0.54, r: 0.04 }],
  });
  const lowerPcbTex = createMainboardPcbTexture("MW-IO // GPIO + M.2");
  texturesToDispose.push(lowerPcbTex);
  const lowerPcbMat = new THREE.MeshStandardMaterial({
    color: 0x1a1e25,
    metalness: 0.25,
    roughness: 0.48,
  });
  const lowerPcb = new THREE.Mesh(lowerPcbGeo, lowerPcbMat);
  lowerPcb.position.y = -0.021;
  layerLowerPcb.add(lowerPcb);

  // Cobalt-edged daughterboard trace strip underneath
  const daughterStrip = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.022, 0.28), cobaltMat);
  daughterStrip.position.set(-0.34, -0.042, 0.46);
  layerLowerPcb.add(daughterStrip);

  // Protruding Stainless-Steel USB-C Port Receptacle
  const usbShell = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.088, 0.2), steelMat);
  usbShell.position.set(-0.64, 0.062, 0.72);
  layerLowerPcb.add(usbShell);
  const usbCavity = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.046, 0.03), darkSiliconMat);
  usbCavity.position.set(-0.64, 0.062, 0.81);
  layerLowerPcb.add(usbCavity);

  // 2×10-Pin (20-Pin) Light-Gray GPIO Header Block + 20 Bent Gold L-Pins
  const gpioHousing = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.135, 0.145), gpioGrayMat);
  gpioHousing.position.set(0.5, 0.088, 0.56);
  layerLowerPcb.add(gpioHousing);

  const pinGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.16, 8);
  const pinsInst = new THREE.InstancedMesh(pinGeo, brassMat, 20);
  let pIdx = 0;
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 10; col++) {
      dummy.position.set(0.21 + col * 0.064, 0.095, 0.44 + row * 0.055);
      dummy.rotation.set(Math.PI / 2, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      pinsInst.setMatrixAt(pIdx++, dummy.matrix);
    }
  }
  pinsInst.instanceMatrix.needsUpdate = true;
  layerLowerPcb.add(pinsInst);

  // High-Speed M.2 Slotted Connector Socket
  const m2Body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.095, 0.125), darkSiliconMat);
  m2Body.position.set(-0.14, 0.068, 0.56);
  layerLowerPcb.add(m2Body);
  const m2Contacts = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.025, 0.045), brassMat);
  m2Contacts.position.set(-0.14, 0.036, 0.49);
  layerLowerPcb.add(m2Contacts);

  // Lower PCB SMD cluster
  const lowSmdInst = new THREE.InstancedMesh(smdGeo, smdTanMat, 18);
  for (let i = 0; i < 18; i++) {
    const col = i % 6;
    const row = Math.floor(i / 6);
    dummy.position.set(-0.92 + col * 0.12, 0.032, -0.45 + row * 0.25);
    dummy.rotation.set(0, row % 2 === 0 ? 0 : Math.PI / 2, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    lowSmdInst.setMatrixAt(i, dummy.matrix);
  }
  lowSmdInst.instanceMatrix.needsUpdate = true;
  layerLowerPcb.add(lowSmdInst);

  root.add(layerLowerPcb);

  // ------------------------------------------------------------------
  // 6. HIGH-CAPACITY PRISMATIC LI-PO BATTERY PACK
  // ------------------------------------------------------------------
  const layerBattery = new THREE.Group();
  const batGeo = extrudeHorizontalPlate({
    w: 1.42,
    d: 0.92,
    r: 0.09,
    depth: 0.105,
    bevel: true,
    bevelSize: 0.015,
    bevelThickness: 0.015,
  });
  const batteryCell = new THREE.Mesh(batGeo, ceramicWhiteMat);
  batteryCell.position.set(0.14, -0.052, 0.04);
  layerBattery.add(batteryCell);

  // Amber Kapton protection tape on battery terminal edge
  const batTape = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.122, 0.62), kaptonMat);
  batTape.position.set(-0.56, 0.0, 0.04);
  layerBattery.add(batTape);

  root.add(layerBattery);

  // ------------------------------------------------------------------
  // 7. HOLLOWED CNC BOTTOM CHASSIS TUB + 4 FLOATING CORNER STANDOFFS
  // ------------------------------------------------------------------
  const layerBottomShell = new THREE.Group();
  const botFloorGeo = extrudeHorizontalPlate({
    w: 2.42,
    d: 1.66,
    r: 0.18,
    depth: 0.048,
    bevel: true,
    bevelSize: 0.014,
    bevelThickness: 0.014,
  });
  const botFloor = new THREE.Mesh(botFloorGeo, shellMat);
  botFloor.position.y = -0.048;
  layerBottomShell.add(botFloor);

  const botWallGeo = extrudeHorizontalPlate({
    w: 2.42,
    d: 1.66,
    r: 0.18,
    depth: 0.18,
    bevel: true,
    bevelSize: 0.008,
    bevelThickness: 0.008,
    rectHoles: [{ x: 0, z: 0, w: 2.24, d: 1.48, r: 0.11 }],
  });
  const botWall = new THREE.Mesh(botWallGeo, shellMat);
  botWall.position.y = 0.0;
  layerBottomShell.add(botWall);

  // Internal screw bosses
  const bossGeo = new THREE.CylinderGeometry(0.068, 0.068, 0.12, 16);
  cornerCoords.forEach(([bx, bz]) => {
    const boss = new THREE.Mesh(bossGeo, shellInnerMat);
    boss.position.set(bx, 0.06, bz);
    layerBottomShell.add(boss);
  });
  root.add(layerBottomShell);

  // 4 Floating Corner Standoffs with shiny silver threaded M2 studs
  const layerStandoffs = new THREE.Group();
  const standoffBodyGeo = new THREE.CylinderGeometry(0.052, 0.052, 0.2, 16);
  const studGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.065, 12);
  cornerCoords.forEach(([sx, sz]) => {
    const body = new THREE.Mesh(standoffBodyGeo, shellInnerMat);
    body.position.set(sx, 0, sz);
    layerStandoffs.add(body);

    const studTop = new THREE.Mesh(studGeo, steelMat);
    studTop.position.set(sx, 0.12, sz);
    layerStandoffs.add(studTop);
  });
  root.add(layerStandoffs);

  // Vertical corner assembly guide lines (very subtle CAD datum hairlines)
  const datumMat = new THREE.LineDashedMaterial({
    color: 0x0e0e0e,
    dashSize: 0.06,
    gapSize: 0.06,
    transparent: true,
    opacity: 0.22,
  });
  const datumLines: THREE.Line[] = [];
  cornerCoords.forEach(([dx, dz]) => {
    const geo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(dx, -1.2, dz),
      new THREE.Vector3(dx, 1.2, dz),
    ]);
    const line = new THREE.Line(geo, datumMat);
    line.computeLineDistances();
    root.add(line);
    datumLines.push(line);
  });

  const wireMaterials: THREE.MeshStandardMaterial[] = [
    shellMat,
    cobaltMat,
    steelMat,
    brassMat,
    ceramicWhiteMat,
    heatsinkMat,
  ];

  const setExplosion = (rawExplode: number, elapsed: number) => {
    const e = THREE.MathUtils.clamp(rawExplode, 0, 1.05);
    layerControls.position.y = 0.2 + 1.28 * e;
    layerTopShell.position.y = 0.12 + 0.86 * e;
    layerDisplay.position.y = 0.05 + 0.46 * e;
    layerUpperPcb.position.y = 0.02 * e;
    layerLowerPcb.position.y = -0.05 - 0.42 * e;
    layerBattery.position.y = -0.11 - 0.82 * e;
    layerStandoffs.position.y = -0.14 - 0.98 * e;
    layerBottomShell.position.y = -0.19 - 1.28 * e;

    datumLines.forEach((line, i) => {
      const [dx, dz] = cornerCoords[i];
      const posAttr = line.geometry.getAttribute("position") as THREE.BufferAttribute;
      posAttr.setXYZ(0, dx, layerBottomShell.position.y + 0.1, dz);
      posAttr.setXYZ(1, dx, layerTopShell.position.y - 0.1, dz);
      posAttr.needsUpdate = true;
      line.computeLineDistances();
    });
    datumMat.opacity = e * 0.22;

    ledMeshes.forEach((m, idx) => {
      const pulse = 0.72 + 0.28 * Math.sin(elapsed * (2.6 + idx * 0.8) + idx);
      m.scale.setScalar(0.85 + pulse * 0.3);
    });
  };

  setExplosion(0.76, 0);

  return {
    root,
    setExplosion,
    setWireframe: (wf: boolean) => {
      wireMaterials.forEach((m) => {
        m.wireframe = wf;
      });
    },
    dispose: () => {
      texturesToDispose.forEach((t) => t.dispose());
      disposeObject3D(root);
    },
  };
}
