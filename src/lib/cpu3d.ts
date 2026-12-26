import * as THREE from "three";
import { disposeObject3D } from "./threeUtils";

export interface HyperCpuBuild {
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
    shape.holes.push(
      addRoundedRect(
        new THREE.Path(),
        hole.x - hole.w / 2,
        -hole.z - hole.d / 2,
        hole.w,
        hole.d,
        hole.r ?? 0.03
      )
    );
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
    curveSegments: 14,
  });
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * High-res 1024×1024 Stealth Matte-Black / DLC Gunmetal IHS laser-etched markings texture.
 */
function createIhsTexture(): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    // Dark satin brushed DLC gunmetal base
    ctx.fillStyle = "#1b2029";
    ctx.fillRect(0, 0, size, size);

    // Subtle directional CNC brushing grain
    for (let y = 0; y < size; y += 2) {
      const shade = 25 + ((y * 13) % 12) - 6;
      ctx.fillStyle = `rgb(${shade}, ${shade + 5}, ${shade + 13})`;
      ctx.fillRect(0, y, size, 1.5);
    }

    // Crisp cobalt-tinted chamfer inlay border
    ctx.strokeStyle = "rgba(110, 152, 255, 0.28)";
    ctx.lineWidth = 5;
    ctx.strokeRect(36, 36, size - 72, size - 72);

    // Gold Pin-1 laser triangle indicator (bottom-left corner)
    ctx.fillStyle = "#f2c55a";
    ctx.beginPath();
    ctx.moveTo(92, size - 92);
    ctx.lineTo(150, size - 92);
    ctx.lineTo(92, size - 150);
    ctx.closePath();
    ctx.fill();

    // High-contrast silver-white laser-etched typography
    ctx.fillStyle = "#e6edf7";
    ctx.font = "900 108px sans-serif";
    ctx.fillText("MW-X9", 118, 250);

    ctx.fillStyle = "#9fb0c9";
    ctx.font = "700 38px monospace";
    ctx.fillText("64-CORE COMPUTE", 122, 318);

    ctx.strokeStyle = "rgba(159, 176, 201, 0.42)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(122, 356);
    ctx.lineTo(740, 356);
    ctx.stroke();

    ctx.fillStyle = "#b8c6db";
    ctx.font = "600 28px monospace";
    ctx.fillText("5nm CHIPLET ARCH", 122, 412);
    ctx.fillText("2.5D CoWoS INTERPOSER", 122, 456);
    ctx.fillText("DIFFUSED IN EU · KRK 2026", 122, 500);

    ctx.fillStyle = "#8798b2";
    ctx.font = "600 24px monospace";
    ctx.fillText("SN: MW2612-AGH-0094X", 122, 608);
    ctx.fillText("LGA-2048 · REV 2.7", 122, 646);

    // Bright laser-etched 2D DataMatrix square (bottom-right)
    const dmX = 720;
    const dmY = 720;
    const cell = 14;
    ctx.fillStyle = "#dce4f2";
    for (let r = 0; r < 14; r++) {
      for (let c = 0; c < 14; c++) {
        const border = r === 0 || c === 0 || (r === 13 && c % 2 === 0) || (c === 13 && r % 2 === 0);
        const hash = Math.sin(r * 12.9898 + c * 78.233) * 43758.5453;
        const bit = hash - Math.floor(hash) > 0.48;
        if (border || bit) {
          ctx.fillRect(dmX + c * cell, dmY + r * cell, cell - 1, cell - 1);
        }
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Custom GLSL iridescent thin-film diffraction shader for bare silicon chiplets
 * (mimics microscopic 5nm lithography grating shifting from deep indigo -> cyan -> emerald -> gold).
 */
function createSiliconDieShaderMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;

      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;

      vec3 thinFilmSpectrum(float t) {
        vec3 a = vec3(0.08, 0.14, 0.28);
        vec3 b = vec3(0.24, 0.48, 0.72);
        vec3 c = vec3(1.0, 1.0, 1.0);
        vec3 d = vec3(0.00, 0.25, 0.58);
        return a + b * cos(6.28318 * (c * t + d));
      }

      void main() {
        vec3 N = normalize(vNormalView);
        vec3 V = normalize(vViewPos);
        float ndv = clamp(dot(N, V), 0.0, 1.0);
        float fresnel = pow(1.0 - ndv, 2.2);

        // Microscopic core execution array + SRAM bank grid
        vec2 coarseGrid = abs(fract(vUv * vec2(4.0, 2.0) - 0.5) - 0.5);
        float coreBorder = 1.0 - smoothstep(0.02, 0.06, min(coarseGrid.x, coarseGrid.y));

        vec2 microGrid = abs(fract(vUv * vec2(48.0, 32.0) - 0.5) - 0.5);
        float microLines = 1.0 - smoothstep(0.05, 0.16, min(microGrid.x, microGrid.y));

        // Central cache bus divider
        float bus = 1.0 - smoothstep(0.015, 0.032, abs(vUv.y - 0.5));

        // Angle-dependent diffraction iridescence
        float phase = ndv * 1.65 + (vUv.x * 0.45 + vUv.y * 0.35) + uTime * 0.04;
        vec3 irid = thinFilmSpectrum(phase);

        vec3 baseSilicon = vec3(0.05, 0.075, 0.14);
        vec3 col = mix(baseSilicon, irid, 0.42 + fresnel * 0.52);

        // Etch metallic micro-lithography lines & gold cache bus
        col += vec3(0.18, 0.52, 0.95) * microLines * 0.32;
        col += vec3(0.88, 0.72, 0.32) * (coreBorder * 0.35 + bus * 0.45);

        // Crisp mirror specular highlight
        vec3 L = normalize(vec3(0.45, 0.85, 0.55));
        vec3 H = normalize(L + V);
        float spec = pow(max(dot(N, H), 0.0), 64.0) * 0.85;
        col += vec3(spec);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

/**
 * 2.5D CoWoS Silicon Interposer redistribution-layer routing texture.
 */
function createInterposerTexture(): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#161a24";
    ctx.fillRect(0, 0, size, size);

    // Subtle orthogonal redistribution traces linking 4 CCDs to center I/O die
    ctx.strokeStyle = "rgba(226, 178, 78, 0.62)";
    ctx.lineWidth = 2.5;
    const cx = size / 2;
    const cy = size / 2;

    const ccdCenters: [number, number][] = [
      [cx - 260, cy - 230],
      [cx + 260, cy - 230],
      [cx - 260, cy + 230],
      [cx + 260, cy + 230],
    ];

    ccdCenters.forEach(([px, py]) => {
      for (let i = -4; i <= 4; i++) {
        ctx.beginPath();
        ctx.moveTo(px + i * 16, py);
        ctx.lineTo(px + i * 16, cy + i * 12);
        ctx.lineTo(cx, cy + i * 12);
        ctx.stroke();
      }
      ctx.fillStyle = "rgba(0, 51, 255, 0.25)";
      ctx.fillRect(px - 140, py - 98, 280, 196);
      ctx.strokeStyle = "#5c8bff";
      ctx.lineWidth = 3;
      ctx.strokeRect(px - 140, py - 98, 280, 196);
      ctx.strokeStyle = "rgba(226, 178, 78, 0.62)";
      ctx.lineWidth = 2.5;
    });

    // Central I/O die footprint
    ctx.fillStyle = "rgba(0, 51, 255, 0.32)";
    ctx.fillRect(cx - 210, cy - 150, 420, 300);
    ctx.strokeStyle = "#e8bc5e";
    ctx.lineWidth = 4;
    ctx.strokeRect(cx - 210, cy - 150, 420, 300);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * 12-Layer organic CPU substrate PCB texture (midnight emerald-slate + copper micro-vias + gold fingers).
 */
function createSubstrateTexture(): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    // Deep matte-obsidian 12-layer substrate PCB
    ctx.fillStyle = "#0b0e15";
    ctx.fillRect(0, 0, size, size);

    // Subtle fiberglass weave
    ctx.fillStyle = "rgba(120,160,255,0.025)";
    for (let i = 0; i < size; i += 8) {
      ctx.fillRect(i, 0, 2, size);
      ctx.fillRect(0, i, size, 2);
    }

    // Radial cobalt-blue copper escape routing from center die field
    ctx.strokeStyle = "rgba(59, 130, 246, 0.52)";
    ctx.lineWidth = 2;
    const cx = size / 2;
    const cy = size / 2;
    for (let a = 0; a < 64; a++) {
      const ang = (a / 64) * Math.PI * 2;
      const r0 = 190;
      const r1 = 440;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
      ctx.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
      ctx.stroke();
    }

    // Recessed gold bonding ring
    ctx.strokeStyle = "#e0b14d";
    ctx.lineWidth = 6;
    ctx.strokeRect(180, 180, size - 360, size - 360);

    // Outer perimeter test pads
    ctx.fillStyle = "#e3b551";
    for (let i = 88; i < size - 80; i += 36) {
      ctx.fillRect(i, 28, 16, 12);
      ctx.fillRect(i, size - 40, 16, 12);
      ctx.fillRect(28, i, 12, 16);
      ctx.fillRect(size - 40, i, 12, 16);
    }

    // Pin-1 Gold Corner Triangle
    ctx.fillStyle = "#f2c55a";
    ctx.beginPath();
    ctx.moveTo(46, size - 46);
    ctx.lineTo(108, size - 46);
    ctx.lineTo(46, size - 108);
    ctx.closePath();
    ctx.fill();

    // Inner die well stencil
    ctx.fillStyle = "#10161b";
    ctx.fillRect(230, 230, size - 460, size - 460);
    ctx.strokeStyle = "rgba(0, 51, 255, 0.72)";
    ctx.lineWidth = 3;
    ctx.strokeRect(230, 230, size - 460, size - 460);

    // Crisp silkscreen markings
    ctx.fillStyle = "rgba(240, 244, 248, 0.78)";
    ctx.font = "700 22px monospace";
    ctx.fillText("MW-SUBSTRATE // 12L ABF", 94, 88);
    ctx.font = "600 18px monospace";
    ctx.fillText("LGA-2048", size - 186, size - 68);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Builds a hyper-detailed 7-layer Multi-Chiplet Processor Assembly:
 * - At explode = 0.0: 100% solid, sealed, flush CPU seated cleanly inside its anodized CNC socket.
 * - At explode = 1.0: dramatic 7-layer exploded hardware breakdown (neoconda.com tier):
 *   1. Brushed Nickel-Plated Copper IHS (laser-etched MW-X9)
 *   2. Indium-Gold Solder TIM Preforms & Black RTV Perimeter Seal Gasket
 *   3. 5-Die Multi-Chiplet Silicon Layer (1× I/O + 4× CCD w/ iridescent GLSL lithography shader)
 *   4. 2.5D CoWoS Silicon Interposer + 100 Gold C4 Micro-Bumps
 *   5. 12-Layer Organic CPU Package Substrate + 76 Perimeter 3D MLCC Capacitors
 *   6. 4-Quadrant Gold LGA Contact Matrix (320 gold pads + 24 backside caps)
 *   7. Precision CNC Anodized Socket Housing + Retention Load Lever + 4 Corner Bolts
 */
export function buildHyperCpuAssembly(): HyperCpuBuild {
  const root = new THREE.Group();
  const texturesToDispose: THREE.Texture[] = [];
  const dummy = new THREE.Object3D();

  // Shared PBR Materials — Stealth Matte-Black / DLC Gunmetal finish
  const nickelMat = new THREE.MeshStandardMaterial({
    color: 0x222733,
    metalness: 0.78,
    roughness: 0.28,
    envMapIntensity: 1.45,
  });
  const ihsTopTex = createIhsTexture();
  texturesToDispose.push(ihsTopTex);
  const ihsTopMat = new THREE.MeshStandardMaterial({
    map: ihsTopTex,
    metalness: 0.62,
    roughness: 0.34,
    envMapIntensity: 1.35,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xe6b44a,
    metalness: 0.96,
    roughness: 0.16,
    envMapIntensity: 1.5,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xdce2ea,
    metalness: 0.92,
    roughness: 0.18,
    envMapIntensity: 1.4,
  });
  const rtvMat = new THREE.MeshStandardMaterial({
    color: 0x121316,
    metalness: 0.08,
    roughness: 0.86,
  });
  const socketMat = new THREE.MeshStandardMaterial({
    color: 0x12151c,
    metalness: 0.68,
    roughness: 0.34,
    envMapIntensity: 1.25,
  });
  const socketInnerMat = new THREE.MeshStandardMaterial({
    color: 0x262b35,
    metalness: 0.55,
    roughness: 0.42,
  });
  const mlccBodyMat = new THREE.MeshStandardMaterial({
    color: 0xb68a52,
    metalness: 0.2,
    roughness: 0.48,
  });
  const cobaltMat = new THREE.MeshStandardMaterial({
    color: 0x0033ff,
    metalness: 0.35,
    roughness: 0.28,
  });
  const dieShaderMat = createSiliconDieShaderMaterial();

  const ccdPositions: [number, number][] = [
    [-0.44, -0.39],
    [0.44, -0.39],
    [-0.44, 0.39],
    [0.44, 0.39],
  ];

  // ------------------------------------------------------------------
  // LAYER 1: Machined Nickel-Plated Copper IHS (Integrated Heat Spreader)
  // ------------------------------------------------------------------
  const layerIhs = new THREE.Group();

  // Hollowed stepped flange base (rests flush on substrate top at explode = 0)
  const ihsFlangeGeo = extrudeHorizontalPlate({
    w: 1.84,
    d: 1.84,
    r: 0.1,
    depth: 0.055,
    bevel: true,
    bevelSize: 0.012,
    bevelThickness: 0.01,
    rectHoles: [{ x: 0, z: 0, w: 1.54, d: 1.54, r: 0.05 }],
  });
  const ihsFlange = new THREE.Mesh(ihsFlangeGeo, nickelMat);
  ihsFlange.position.y = 0.032;
  layerIhs.add(ihsFlange);

  // Raised chamfered top IHS plateau
  const ihsPlateauGeo = extrudeHorizontalPlate({
    w: 1.62,
    d: 1.62,
    r: 0.11,
    depth: 0.082,
    bevel: true,
    bevelSize: 0.018,
    bevelThickness: 0.016,
  });
  const ihsPlateau = new THREE.Mesh(ihsPlateauGeo, nickelMat);
  ihsPlateau.position.y = 0.068;
  layerIhs.add(ihsPlateau);

  // Laser-etched nickel top plate
  const ihsFace = new THREE.Mesh(new THREE.PlaneGeometry(1.56, 1.56), ihsTopMat);
  ihsFace.rotation.x = -Math.PI / 2;
  ihsFace.position.y = 0.168;
  layerIhs.add(ihsFace);

  // Wing retention tabs on left/right sides (like modern LGA1700 / Xeon IHS)
  const tabGeo = new THREE.BoxGeometry(0.14, 0.048, 0.48);
  [-0.95, 0.95].forEach((tx) => {
    const tab = new THREE.Mesh(tabGeo, nickelMat);
    tab.position.set(tx, 0.068, 0);
    layerIhs.add(tab);
  });

  root.add(layerIhs);

  // ------------------------------------------------------------------
  // LAYER 2: Indium-Gold Solder TIM Preforms & RTV Perimeter Seal Gasket
  // ------------------------------------------------------------------
  const layerTim = new THREE.Group();

  const sealGeo = extrudeHorizontalPlate({
    w: 1.8,
    d: 1.8,
    r: 0.09,
    depth: 0.028,
    bevel: false,
    rectHoles: [{ x: 0, z: 0, w: 1.56, d: 1.56, r: 0.05 }],
  });
  const sealGasket = new THREE.Mesh(sealGeo, rtvMat);
  sealGasket.position.y = -0.014;
  layerTim.add(sealGasket);

  // Central I/O TIM preform
  const ioTim = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.018, 0.48), goldMat);
  layerTim.add(ioTim);

  // 4 Compute CCD TIM preforms
  const ccdTimGeo = new THREE.BoxGeometry(0.42, 0.018, 0.3);
  ccdPositions.forEach(([cx, cz]) => {
    const t = new THREE.Mesh(ccdTimGeo, goldMat);
    t.position.set(cx, 0, cz);
    layerTim.add(t);
  });

  root.add(layerTim);

  // ------------------------------------------------------------------
  // LAYER 3: 5-Die Multi-Chiplet Lithographic Silicon (1× I/O + 4× CCD)
  // ------------------------------------------------------------------
  const layerDies = new THREE.Group();

  // Central I/O & Memory Controller Die
  const ioDie = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.032, 0.5), [
    socketMat,
    socketMat,
    dieShaderMat,
    socketMat,
    socketMat,
    socketMat,
  ]);
  layerDies.add(ioDie);

  // 4 Compute CCD Chiplets topped with subtle 3D V-Cache structural silicon rims
  const ccdDieGeo = new THREE.BoxGeometry(0.44, 0.03, 0.32);
  const vcacheGeo = new THREE.BoxGeometry(0.28, 0.014, 0.22);
  ccdPositions.forEach(([cx, cz]) => {
    const ccd = new THREE.Mesh(ccdDieGeo, [
      cobaltMat,
      cobaltMat,
      dieShaderMat,
      socketMat,
      cobaltMat,
      cobaltMat,
    ]);
    ccd.position.set(cx, 0, cz);
    layerDies.add(ccd);

    const vcache = new THREE.Mesh(vcacheGeo, dieShaderMat);
    vcache.position.set(cx, 0.022, cz);
    layerDies.add(vcache);
  });

  // 48 Miniature 0201 die-side decoupling capacitors flanking the chiplets
  const microCapGeo = new THREE.BoxGeometry(0.036, 0.018, 0.02);
  const dieCaps = new THREE.InstancedMesh(microCapGeo, mlccBodyMat, 48);
  let dcIdx = 0;
  for (let i = 0; i < 12; i++) {
    const x = -0.66 + i * 0.12;
    [-0.64, 0.64].forEach((z) => {
      dummy.position.set(x, -0.004, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      dieCaps.setMatrixAt(dcIdx++, dummy.matrix);
    });
  }
  for (let i = 0; i < 12; i++) {
    const z = -0.55 + i * 0.1;
    [-0.76, 0.76].forEach((x) => {
      dummy.position.set(x, -0.004, z);
      dummy.rotation.set(0, Math.PI / 2, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      dieCaps.setMatrixAt(dcIdx++, dummy.matrix);
    });
  }
  dieCaps.instanceMatrix.needsUpdate = true;
  layerDies.add(dieCaps);

  root.add(layerDies);

  // ------------------------------------------------------------------
  // LAYER 4: 2.5D CoWoS Silicon Interposer + 100 Gold C4 Micro-Bumps
  // ------------------------------------------------------------------
  const layerInterposer = new THREE.Group();
  const interposerTex = createInterposerTexture();
  texturesToDispose.push(interposerTex);
  const interposerTopMat = new THREE.MeshStandardMaterial({
    map: interposerTex,
    metalness: 0.72,
    roughness: 0.24,
  });
  const interposerPlate = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.022, 1.5), [
    socketInnerMat,
    socketInnerMat,
    interposerTopMat,
    socketInnerMat,
    socketInnerMat,
    socketInnerMat,
  ]);
  layerInterposer.add(interposerPlate);

  // 100 gleaming gold C4 micro-bumps arrayed underneath the interposer
  const bumpGeo = new THREE.SphereGeometry(0.018, 8, 8);
  const c4Bumps = new THREE.InstancedMesh(bumpGeo, goldMat, 100);
  let bIdx = 0;
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 10; c++) {
      dummy.position.set(-0.63 + c * 0.14, -0.018, -0.585 + r * 0.13);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      c4Bumps.setMatrixAt(bIdx++, dummy.matrix);
    }
  }
  c4Bumps.instanceMatrix.needsUpdate = true;
  layerInterposer.add(c4Bumps);

  root.add(layerInterposer);

  // ------------------------------------------------------------------
  // LAYER 5: 12-Layer Organic CPU Package Substrate + 76 MLCC Capacitors
  // ------------------------------------------------------------------
  const layerSubstrate = new THREE.Group();
  const subTex = createSubstrateTexture();
  texturesToDispose.push(subTex);
  const subTopMat = new THREE.MeshStandardMaterial({
    map: subTex,
    roughness: 0.42,
    metalness: 0.22,
  });
  const subEdgeMat = new THREE.MeshStandardMaterial({
    color: 0x0b0e15,
    roughness: 0.55,
    metalness: 0.2,
  });
  const substrateMesh = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.064, 2.22), [
    subEdgeMat,
    subEdgeMat,
    subTopMat,
    subEdgeMat,
    subEdgeMat,
    subEdgeMat,
  ]);
  layerSubstrate.add(substrateMesh);

  // Semicircular alignment key notches on left/right edges (metallic rim accent)
  const keyRimGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.068, 16);
  [-1.11, 1.11].forEach((kx) => {
    const k = new THREE.Mesh(keyRimGeo, goldMat);
    k.position.set(kx, 0, -0.34);
    layerSubstrate.add(k);
  });

  // 76 3D perimeter MLCC capacitors ringing the substrate outside the IHS footprint
  const mlccGeo = new THREE.BoxGeometry(0.056, 0.028, 0.03);
  const mlccTerminalsGeo = new THREE.BoxGeometry(0.064, 0.026, 0.028);
  const mlccBodies = new THREE.InstancedMesh(mlccGeo, mlccBodyMat, 76);
  const mlccCaps = new THREE.InstancedMesh(mlccTerminalsGeo, steelMat, 76);
  let mIdx = 0;
  for (let i = 0; i < 19; i++) {
    const offset = -0.9 + i * 0.1;
    // Top & Bottom rows
    [-1.01, 1.01].forEach((z) => {
      if (mIdx >= 76) return;
      dummy.position.set(offset, 0.044, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      mlccBodies.setMatrixAt(mIdx, dummy.matrix);
      dummy.scale.set(0.32, 1.02, 1.05);
      dummy.updateMatrix();
      mlccCaps.setMatrixAt(mIdx, dummy.matrix);
      mIdx++;
    });
  }
  for (let i = 0; i < 19; i++) {
    const offset = -0.9 + i * 0.1;
    [-1.01, 1.01].forEach((x) => {
      if (mIdx >= 76) return;
      dummy.position.set(x, 0.044, offset);
      dummy.rotation.set(0, Math.PI / 2, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      mlccBodies.setMatrixAt(mIdx, dummy.matrix);
      dummy.scale.set(0.32, 1.02, 1.05);
      dummy.updateMatrix();
      mlccCaps.setMatrixAt(mIdx, dummy.matrix);
      mIdx++;
    });
  }
  mlccBodies.instanceMatrix.needsUpdate = true;
  mlccCaps.instanceMatrix.needsUpdate = true;
  layerSubstrate.add(mlccBodies);
  layerSubstrate.add(mlccCaps);

  root.add(layerSubstrate);

  // ------------------------------------------------------------------
  // LAYER 6: 4-Quadrant Gold LGA Contact Matrix (320 Gold Pads + Backside Caps)
  // ------------------------------------------------------------------
  const layerLgaPads = new THREE.Group();
  const lgaCarrier = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.02, 2.1),
    new THREE.MeshStandardMaterial({ color: 0x0b0e15, roughness: 0.55, metalness: 0.22 })
  );
  layerLgaPads.add(lgaCarrier);

  const padGeo = new THREE.BoxGeometry(0.056, 0.014, 0.056);
  const padCoords: [number, number][] = [];
  for (let r = -9; r <= 9; r++) {
    for (let c = -9; c <= 9; c++) {
      // Leave central cavity open for backside decoupling MLCC bank
      if (Math.abs(r) <= 2 && Math.abs(c) <= 2) continue;
      // Realistic cross-aisle divider
      if (r === 0 || c === 0) continue;
      if (padCoords.length < 320) {
        padCoords.push([c * 0.102, r * 0.102]);
      }
    }
  }
  const lgaPadsInst = new THREE.InstancedMesh(padGeo, goldMat, padCoords.length);
  padCoords.forEach(([px, pz], idx) => {
    dummy.position.set(px, -0.014, pz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    lgaPadsInst.setMatrixAt(idx, dummy.matrix);
  });
  lgaPadsInst.instanceMatrix.needsUpdate = true;
  layerLgaPads.add(lgaPadsInst);

  // 24 Backside cavity decoupling capacitors
  const backCapsInst = new THREE.InstancedMesh(mlccGeo, mlccBodyMat, 24);
  let bkIdx = 0;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 6; c++) {
      dummy.position.set(-0.2 + c * 0.08, -0.02, -0.15 + r * 0.1);
      dummy.rotation.set(0, Math.PI / 2, 0);
      dummy.scale.setScalar(0.8);
      dummy.updateMatrix();
      backCapsInst.setMatrixAt(bkIdx++, dummy.matrix);
    }
  }
  backCapsInst.instanceMatrix.needsUpdate = true;
  layerLgaPads.add(backCapsInst);

  root.add(layerLgaPads);

  // ------------------------------------------------------------------
  // LAYER 7: CNC Anodized LGA Socket Housing, Load Lever & 4 Corner Bolts
  // ------------------------------------------------------------------
  const layerSocket = new THREE.Group();

  // Base floor plate
  const socketFloorGeo = extrudeHorizontalPlate({
    w: 2.48,
    d: 2.48,
    r: 0.14,
    depth: 0.044,
    bevel: true,
    bevelSize: 0.012,
    bevelThickness: 0.01,
  });
  const socketFloor = new THREE.Mesh(socketFloorGeo, socketMat);
  socketFloor.position.y = -0.095;
  layerSocket.add(socketFloor);

  // Outer raised CNC cavity lip (seats the 2.22 × 2.22 CPU substrate flush at explode = 0!)
  const socketWallGeo = extrudeHorizontalPlate({
    w: 2.48,
    d: 2.48,
    r: 0.14,
    depth: 0.09,
    bevel: true,
    bevelSize: 0.01,
    bevelThickness: 0.008,
    rectHoles: [{ x: 0, z: 0, w: 2.26, d: 2.26, r: 0.05 }],
  });
  const socketWall = new THREE.Mesh(socketWallGeo, socketMat);
  socketWall.position.y = -0.055;
  layerSocket.add(socketWall);

  // Dual gold spring-pin contact beds inside cavity
  const pinBedGeo = new THREE.BoxGeometry(0.92, 0.016, 1.9);
  [-0.52, 0.52].forEach((bx) => {
    const bed = new THREE.Mesh(pinBedGeo, new THREE.MeshStandardMaterial({
      color: 0xc2983b,
      metalness: 0.85,
      roughness: 0.32,
    }));
    bed.position.set(bx, -0.048, 0);
    layerSocket.add(bed);
  });

  // Brushed stainless-steel side retention load-lever arm
  const leverArm = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 2.08, 12), steelMat);
  leverArm.rotation.x = Math.PI / 2;
  leverArm.position.set(1.33, -0.02, 0.05);
  layerSocket.add(leverArm);
  const leverHandle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.042, 0.048), steelMat);
  leverHandle.position.set(1.4, -0.02, 1.07);
  layerSocket.add(leverHandle);
  const leverHinge = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.24, 14), steelMat);
  leverHinge.rotation.x = Math.PI / 2;
  leverHinge.position.set(1.31, -0.02, -1.0);
  layerSocket.add(leverHinge);

  // 4 Stainless-steel flanged Torx corner bolts
  const boltCoords: [number, number][] = [
    [-1.12, -1.12],
    [1.12, -1.12],
    [1.12, 1.12],
    [-1.12, 1.12],
  ];
  const boltGeo = new THREE.CylinderGeometry(0.068, 0.068, 0.036, 16);
  const boltHexGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.042, 6);
  boltCoords.forEach(([bx, bz]) => {
    const flange = new THREE.Mesh(boltGeo, steelMat);
    flange.position.set(bx, 0.04, bz);
    layerSocket.add(flange);
    const hex = new THREE.Mesh(boltHexGeo, socketInnerMat);
    hex.position.set(bx, 0.044, bz);
    layerSocket.add(hex);
  });

  root.add(layerSocket);

  // Subtle vertical corner CAD alignment hairlines (visible only while exploded)
  const datumMat = new THREE.LineDashedMaterial({
    color: 0x5c8bff,
    dashSize: 0.05,
    gapSize: 0.06,
    transparent: true,
    opacity: 0,
  });
  const datumCoords: [number, number][] = [
    [-0.92, -0.92],
    [0.92, -0.92],
    [0.92, 0.92],
    [-0.92, 0.92],
  ];
  const datumLines: THREE.Line[] = [];
  datumCoords.forEach(([dx, dz]) => {
    const geo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(dx, -0.05, dz),
      new THREE.Vector3(dx, 0.08, dz),
    ]);
    const line = new THREE.Line(geo, datumMat);
    line.computeLineDistances();
    root.add(line);
    datumLines.push(line);
  });

  const wireMaterials: THREE.MeshStandardMaterial[] = [
    nickelMat,
    goldMat,
    steelMat,
    socketMat,
    cobaltMat,
  ];

  const setExplosion = (rawExplode: number, elapsed: number) => {
    const e = THREE.MathUtils.clamp(rawExplode, 0, 1.0);
    dieShaderMat.uniforms.uTime.value = elapsed;

    // Smooth vertical travel from 100% solid sealed package (0.0) to full 7-layer breakdown (1.0)
    layerIhs.position.y = 0.0 + 1.56 * e;
    layerTim.position.y = 0.042 + 1.06 * e;
    layerDies.position.y = 0.028 + 0.56 * e;
    layerInterposer.position.y = 0.014 + 0.08 * e;
    layerSubstrate.position.y = 0.0 - 0.42 * e;
    layerLgaPads.position.y = -0.028 - 0.94 * e;
    layerSocket.position.y = 0.0 - 1.48 * e;

    // Hide enclosed semiconductor/TIM/LGA layers when completely closed to eliminate any Z-fighting
    const showInternals = e > 0.018;
    layerTim.visible = showInternals;
    layerDies.visible = showInternals;
    layerInterposer.visible = showInternals;
    layerLgaPads.visible = showInternals;

    datumLines.forEach((line, i) => {
      const [dx, dz] = datumCoords[i];
      const posAttr = line.geometry.getAttribute("position") as THREE.BufferAttribute;
      posAttr.setXYZ(0, dx, layerSocket.position.y + 0.04, dz);
      posAttr.setXYZ(1, dx, layerIhs.position.y + 0.06, dz);
      posAttr.needsUpdate = true;
      line.computeLineDistances();
    });
    datumMat.opacity = Math.max(0, (e - 0.08) * 0.34);
  };

  // Start completely closed & solid (0.0)
  setExplosion(0.0, 0);

  return {
    root,
    setExplosion,
    setWireframe: (wf: boolean) => {
      wireMaterials.forEach((m) => {
        m.wireframe = wf;
      });
      dieShaderMat.wireframe = wf;
    },
    dispose: () => {
      texturesToDispose.forEach((t) => t.dispose());
      dieShaderMat.dispose();
      disposeObject3D(root);
    },
  };
}
