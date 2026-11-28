import * as THREE from 'three';
import type { BoardThemeId, SurroundThemeId } from '../game/themes';

export interface BoardThemeTextureSet {
  surfaceColor: THREE.CanvasTexture;
  surfaceBump: THREE.CanvasTexture;
  frameColor: THREE.CanvasTexture;
  frameBump: THREE.CanvasTexture;
  dispose: () => void;
}

export interface SurroundThemeTextureSet {
  plinthMap: THREE.CanvasTexture;
  plinthBump: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function configureColorTex(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeat = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if (repeat !== 1) tex.repeat.set(repeat, repeat);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function configureBumpTex(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeat = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if (repeat !== 1) tex.repeat.set(repeat, repeat);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function drawWoodGrain(
  ctx: CanvasRenderingContext2D,
  bCtx: CanvasRenderingContext2D,
  baseHex: string,
  rBase: number,
  gBase: number,
  bBase: number,
  contrast: number,
): void {
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 2) {
    const wave = Math.sin(y * 0.08) * 7 + Math.sin(y * 0.23) * 3.5;
    const delta = Math.sin(y * 0.14 + wave * 0.1) * contrast;
    const r = Math.max(0, Math.min(255, Math.round(rBase + delta)));
    const g = Math.max(0, Math.min(255, Math.round(gBase + delta * 0.8)));
    const b = Math.max(0, Math.min(255, Math.round(bBase + delta * 0.6)));
    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.58)`;
    ctx.fillRect(0, y, 512, 2);

    const bumpVal = Math.max(60, Math.min(200, Math.round(128 + Math.sin(y * 0.21) * 26)));
    bCtx.fillStyle = `rgb(${bumpVal},${bumpVal},${bumpVal})`;
    bCtx.fillRect(0, y, 512, 2);
  }
}

function drawSpeckleStone(
  sCtx: CanvasRenderingContext2D,
  sbCtx: CanvasRenderingContext2D,
  baseHex: string,
  rTint: number,
  gTint: number,
  bTint: number,
  count: number,
): void {
  sCtx.fillStyle = baseHex;
  sCtx.fillRect(0, 0, 512, 512);
  sbCtx.fillStyle = '#808080';
  sbCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < count; i++) {
    const px = Math.abs((Math.sin(i * 14.31) * 43758.5453) % 1) * 512;
    const py = Math.abs((Math.sin(i * 81.19) * 43758.5453) % 1) * 512;
    const v = Math.floor(Math.abs(Math.sin(i * 33.4)) * 26);
    sCtx.fillStyle = `rgba(${rTint + v}, ${gTint + v}, ${bTint + v}, 0.34)`;
    sCtx.fillRect(px, py, 2 + (i % 3), 2);
    const b = 96 + Math.floor(Math.abs(Math.sin(i * 11.1)) * 64);
    sbCtx.fillStyle = `rgb(${b},${b},${b})`;
    sbCtx.fillRect(px, py, 2, 2);
  }
}

export function createBoardThemeTextures(
  themeId: BoardThemeId,
  maxAnisotropy: number,
): BoardThemeTextureSet {
  const [surfCanvas, sCtx] = makeCanvas(512);
  const [surfBumpCanvas, sbCtx] = makeCanvas(512);
  const [frameCanvas, wCtx] = makeCanvas(512);
  const [frameBumpCanvas, wbCtx] = makeCanvas(512);

  if (themeId === 'magma-obsidian') {
    drawSpeckleStone(sCtx, sbCtx, '#1c120f', 36, 20, 16, 4000);
    // Glowing lava veins across the basalt playing board
    for (let v = 0; v < 18; v++) {
      const startX = (v * 97) % 512;
      const startY = (v * 53) % 512;
      sCtx.beginPath();
      sCtx.moveTo(startX, startY);
      sbCtx.beginPath();
      sbCtx.moveTo(startX, startY);
      let cx = startX;
      let cy = startY;
      for (let seg = 0; seg < 6; seg++) {
        cx += Math.cos(v * 1.7 + seg * 0.9) * 42;
        cy += Math.sin(v * 2.3 + seg * 1.1) * 42;
        sCtx.lineTo(cx, cy);
        sbCtx.lineTo(cx, cy);
      }
      sCtx.strokeStyle = 'rgba(255, 92, 24, 0.48)';
      sCtx.lineWidth = 4;
      sCtx.stroke();
      sCtx.strokeStyle = 'rgba(255, 200, 72, 0.72)';
      sCtx.lineWidth = 1.4;
      sCtx.stroke();

      sbCtx.strokeStyle = '#383838';
      sbCtx.lineWidth = 5;
      sbCtx.stroke();
    }
    drawSpeckleStone(wCtx, wbCtx, '#191314', 34, 24, 24, 3200);
  } else if (themeId === 'coral-abyss') {
    drawSpeckleStone(sCtx, sbCtx, '#0c2b3d', 12, 48, 72, 3400);
    // Shimmering ocean caustics on abyssal stone
    for (let c = 0; c < 26; c++) {
      const cx = Math.abs((Math.sin(c * 18.7) * 43758.5453) % 1) * 512;
      const cy = Math.abs((Math.sin(c * 43.3) * 43758.5453) % 1) * 512;
      const r = 34 + (c % 5) * 16;
      sCtx.beginPath();
      sCtx.arc(cx, cy, r, 0, Math.PI * 2);
      sCtx.strokeStyle = 'rgba(103, 232, 249, 0.16)';
      sCtx.lineWidth = 2.2;
      sCtx.stroke();
    }
    // Pearlescent shell frame
    drawWoodGrain(wCtx, wbCtx, '#d5e2e1', 214, 226, 224, 14);
  } else if (themeId === 'cyber-neon') {
    sCtx.fillStyle = '#091020';
    sCtx.fillRect(0, 0, 512, 512);
    sbCtx.fillStyle = '#808080';
    sbCtx.fillRect(0, 0, 512, 512);
    // Micro-circuit board grid & traces
    sCtx.strokeStyle = 'rgba(34, 211, 238, 0.14)';
    sCtx.lineWidth = 1.2;
    for (let p = 0; p <= 512; p += 32) {
      sCtx.beginPath();
      sCtx.moveTo(p, 0);
      sCtx.lineTo(p, 512);
      sCtx.stroke();
      sCtx.beginPath();
      sCtx.moveTo(0, p);
      sCtx.lineTo(512, p);
      sCtx.stroke();
    }
    for (let t = 0; t < 24; t++) {
      const y = (t * 21 + 16) % 512;
      sCtx.beginPath();
      sCtx.moveTo(0, y);
      sCtx.lineTo(140 + (t % 4) * 40, y);
      sCtx.lineTo(180 + (t % 4) * 40, y + 24);
      sCtx.lineTo(512, y + 24);
      sCtx.strokeStyle = t % 2 === 0 ? 'rgba(56, 189, 248, 0.36)' : 'rgba(232, 121, 249, 0.32)';
      sCtx.lineWidth = 1.8;
      sCtx.stroke();
    }
    // Carbon titanium weave frame
    wCtx.fillStyle = '#141a26';
    wCtx.fillRect(0, 0, 512, 512);
    wbCtx.fillStyle = '#808080';
    wbCtx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 8) {
      for (let x = 0; x < 512; x += 8) {
        const alt = ((x + y) / 8) % 2 === 0;
        wCtx.fillStyle = alt ? 'rgba(40, 52, 74, 0.45)' : 'rgba(14, 18, 28, 0.45)';
        wCtx.fillRect(x, y, 8, 8);
        wbCtx.fillStyle = alt ? '#969696' : '#6c6c6c';
        wbCtx.fillRect(x, y, 8, 8);
      }
    }
  } else if (themeId === 'fossil-stone') {
    // Sandstone tablet with ancient mineral pitting & carved motifs
    drawSpeckleStone(sCtx, sbCtx, '#917d5c', 120, 102, 72, 4600);
    sCtx.strokeStyle = 'rgba(72, 56, 36, 0.34)';
    sCtx.lineWidth = 2.5;
    sbCtx.strokeStyle = '#585858';
    sbCtx.lineWidth = 3;
    for (let g = 64; g <= 448; g += 128) {
      sCtx.strokeRect(g - 38, g - 38, 76, 76);
      sbCtx.strokeRect(g - 38, g - 38, 76, 76);
    }
    // Weathered limestone / ancient timber frame
    drawSpeckleStone(wCtx, wbCtx, '#5a513e', 76, 68, 50, 3600);
  } else if (themeId === 'glacier-crystal') {
    // Deep sapphire ice surface with white frost fractures
    drawSpeckleStone(sCtx, sbCtx, '#1c3959', 26, 62, 96, 3200);
    for (let f = 0; f < 22; f++) {
      const sx = (f * 89) % 512;
      const sy = (f * 61) % 512;
      sCtx.beginPath();
      sCtx.moveTo(sx, sy);
      sCtx.lineTo(sx + Math.cos(f) * 90, sy + Math.sin(f * 1.4) * 90);
      sCtx.strokeStyle = 'rgba(224, 242, 254, 0.34)';
      sCtx.lineWidth = 1.6;
      sCtx.stroke();
    }
    drawWoodGrain(wCtx, wbCtx, '#d9e7f2', 216, 231, 242, 10);
  } else {
    // Default walnut-slate
    drawSpeckleStone(sCtx, sbCtx, '#1f2630', 26, 34, 46, 3600);
    drawWoodGrain(wCtx, wbCtx, '#332319', 56, 42, 34, 12);
  }

  const surfaceColor = configureColorTex(surfCanvas, maxAnisotropy);
  const surfaceBump = configureBumpTex(surfBumpCanvas, maxAnisotropy);
  const frameColor = configureColorTex(frameCanvas, maxAnisotropy);
  const frameBump = configureBumpTex(frameBumpCanvas, maxAnisotropy);

  return {
    surfaceColor,
    surfaceBump,
    frameColor,
    frameBump,
    dispose: () => {
      surfaceColor.dispose();
      surfaceBump.dispose();
      frameColor.dispose();
      frameBump.dispose();
    },
  };
}

export function createSurroundThemeTextures(
  themeId: SurroundThemeId,
  maxAnisotropy: number,
): SurroundThemeTextureSet {
  const [canvas, ctx] = makeCanvas(1024);
  const [bumpCanvas, bCtx] = makeCanvas(1024);

  if (themeId === 'volcano') {
    // Cracked black volcanic basalt crust with glowing molten lava fissures
    ctx.fillStyle = '#1b110f';
    ctx.fillRect(0, 0, 1024, 1024);
    bCtx.fillStyle = '#909090';
    bCtx.fillRect(0, 0, 1024, 1024);

    // Basalt grain
    for (let i = 0; i < 6500; i++) {
      const px = Math.abs((Math.sin(i * 15.73) * 43758.5453) % 1) * 1024;
      const py = Math.abs((Math.sin(i * 91.13) * 43758.5453) % 1) * 1024;
      const v = 20 + Math.floor(Math.abs(Math.sin(i * 9.3)) * 24);
      ctx.fillStyle = `rgba(${v + 12}, ${v + 4}, ${v}, 0.4)`;
      ctx.fillRect(px, py, 3, 3);
      const b = 110 + Math.floor(Math.abs(Math.sin(i * 5.7)) * 75);
      bCtx.fillStyle = `rgb(${b},${b},${b})`;
      bCtx.fillRect(px, py, 3, 3);
    }

    // Radiating molten lava rivers & cracks
    for (let k = 0; k < 28; k++) {
      const angle = (k / 28) * Math.PI * 2 + (k % 3) * 0.08;
      let cx = 512 + Math.cos(angle) * 115;
      let cy = 512 + Math.sin(angle) * 115;

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      bCtx.beginPath();
      bCtx.moveTo(cx, cy);

      for (let step = 0; step < 8; step++) {
        const wobble = Math.sin(k * 3.1 + step * 1.4) * 0.28;
        const r = 135 + step * 48;
        cx = 512 + Math.cos(angle + wobble) * r;
        cy = 512 + Math.sin(angle + wobble) * r;
        ctx.lineTo(cx, cy);
        bCtx.lineTo(cx, cy);
      }

      // Outer red magma glow
      ctx.strokeStyle = 'rgba(220, 48, 12, 0.58)';
      ctx.lineWidth = k % 2 === 0 ? 11 : 6;
      ctx.stroke();

      // Inner bright orange-yellow molten core
      ctx.strokeStyle = k % 2 === 0 ? 'rgba(255, 175, 45, 0.92)' : 'rgba(255, 110, 28, 0.78)';
      ctx.lineWidth = k % 2 === 0 ? 3.8 : 2;
      ctx.stroke();

      bCtx.strokeStyle = '#303030';
      bCtx.lineWidth = 10;
      bCtx.stroke();
    }

    const plinthMap = configureColorTex(canvas, maxAnisotropy, 1);
    const plinthBump = configureBumpTex(bumpCanvas, maxAnisotropy, 1);
    return {
      plinthMap,
      plinthBump,
      dispose: () => {
        plinthMap.dispose();
        plinthBump.dispose();
      },
    };
  }

  if (themeId === 'underwater') {
    // Ocean seabed sand ripples with organic turquoise caustic light webs
    const grad = ctx.createRadialGradient(512, 512, 90, 512, 512, 520);
    grad.addColorStop(0, '#277a90');
    grad.addColorStop(0.55, '#155068');
    grad.addColorStop(1, '#07273b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 1024);

    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, 1024, 1024);

    // Sand ripple bands
    for (let y = 0; y < 1024; y += 5) {
      const wave = Math.sin(y * 0.065) * 18;
      ctx.fillStyle = wave > 0 ? 'rgba(165, 243, 252, 0.09)' : 'rgba(7, 36, 56, 0.14)';
      ctx.fillRect(0, y, 1024, 4);
      const b = Math.round(128 + wave * 2.2);
      bCtx.fillStyle = `rgb(${b},${b},${b})`;
      bCtx.fillRect(0, y, 1024, 5);
    }

    // Soft organic caustic light webs
    for (let c = 0; c < 42; c++) {
      const cx = Math.abs((Math.sin(c * 21.37) * 43758.5453) % 1) * 1024;
      const cy = Math.abs((Math.sin(c * 67.19) * 43758.5453) % 1) * 1024;
      const rad = 46 + (c % 5) * 18;
      ctx.beginPath();
      for (let a = 0; a <= 24; a++) {
        const ang = (a / 24) * Math.PI * 2;
        const wob = 1 + Math.sin(ang * 3 + c) * 0.16 + Math.cos(ang * 2 - c) * 0.1;
        const px = cx + Math.cos(ang) * rad * wob;
        const py = cy + Math.sin(ang) * rad * wob;
        if (a === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.strokeStyle = 'rgba(165, 243, 252, 0.14)';
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(224, 247, 255, 0.18)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    const plinthMap = configureColorTex(canvas, maxAnisotropy, 1);
    const plinthBump = configureBumpTex(bumpCanvas, maxAnisotropy, 1);
    return {
      plinthMap,
      plinthBump,
      dispose: () => {
        plinthMap.dispose();
        plinthBump.dispose();
      },
    };
  }

  if (themeId === 'future') {
    // Neon cyber grid + glowing radial energy rings & circuit traces
    ctx.fillStyle = '#090f22';
    ctx.fillRect(0, 0, 1024, 1024);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, 1024, 1024);

    // Subtle square deck plates
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
    ctx.lineWidth = 2;
    bCtx.strokeStyle = '#626262';
    bCtx.lineWidth = 3;
    for (let p = 0; p <= 1024; p += 64) {
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, 1024);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(1024, p);
      ctx.stroke();

      bCtx.beginPath();
      bCtx.moveTo(p, 0);
      bCtx.lineTo(p, 1024);
      bCtx.stroke();
      bCtx.beginPath();
      bCtx.moveTo(0, p);
      bCtx.lineTo(1024, p);
      bCtx.stroke();
    }

    // Concentric neon rings around the game arena
    for (const [r, col, w] of [
      [215, 'rgba(34, 211, 238, 0.55)', 4],
      [290, 'rgba(232, 121, 249, 0.42)', 2.5],
      [385, 'rgba(56, 189, 248, 0.48)', 3.5],
      [460, 'rgba(232, 121, 249, 0.3)', 2],
    ] as const) {
      ctx.beginPath();
      ctx.arc(512, 512, r, 0, Math.PI * 2);
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.stroke();
    }

    // 8 Radial data bus conduits
    for (let a = 0; a < 8; a++) {
      const ang = (a / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(512 + Math.cos(ang) * 180, 512 + Math.sin(ang) * 180);
      ctx.lineTo(512 + Math.cos(ang) * 485, 512 + Math.sin(ang) * 485);
      ctx.strokeStyle = a % 2 === 0 ? 'rgba(34, 211, 238, 0.45)' : 'rgba(232, 121, 249, 0.38)';
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    const plinthMap = configureColorTex(canvas, maxAnisotropy, 1);
    const plinthBump = configureBumpTex(bumpCanvas, maxAnisotropy, 1);
    return {
      plinthMap,
      plinthBump,
      dispose: () => {
        plinthMap.dispose();
        plinthBump.dispose();
      },
    };
  }

  if (themeId === 'prehistoric') {
    // Rich mossy primeval soil with stone patches & fern humus
    ctx.fillStyle = '#47432f';
    ctx.fillRect(0, 0, 1024, 1024);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, 1024, 1024);

    // Organic mossy patches & warm dirt patches
    for (let p = 0; p < 55; p++) {
      const px = Math.abs((Math.sin(p * 17.3) * 43758.5453) % 1) * 1024;
      const py = Math.abs((Math.sin(p * 51.9) * 43758.5453) % 1) * 1024;
      const rad = 45 + (p % 6) * 24;
      const g = ctx.createRadialGradient(px, py, 8, px, py, rad);
      if (p % 2 === 0) {
        g.addColorStop(0, 'rgba(72, 104, 52, 0.55)');
        g.addColorStop(1, 'rgba(72, 104, 52, 0)');
      } else {
        g.addColorStop(0, 'rgba(108, 86, 56, 0.45)');
        g.addColorStop(1, 'rgba(108, 86, 56, 0)');
      }
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    // Coarse earthy pebbles
    for (let i = 0; i < 6000; i++) {
      const px = Math.abs((Math.sin(i * 19.3) * 43758.5453) % 1) * 1024;
      const py = Math.abs((Math.sin(i * 83.7) * 43758.5453) % 1) * 1024;
      const shade = 40 + (i % 45);
      ctx.fillStyle = `rgba(${shade + 22}, ${shade + 18}, ${shade}, 0.35)`;
      ctx.fillRect(px, py, 3, 3);
      const b = 95 + Math.floor(Math.abs(Math.sin(i * 9.7)) * 75);
      bCtx.fillStyle = `rgb(${b},${b},${b})`;
      bCtx.fillRect(px, py, 3, 3);
    }

    const plinthMap = configureColorTex(canvas, maxAnisotropy, 1);
    const plinthBump = configureBumpTex(bumpCanvas, maxAnisotropy, 1);
    return {
      plinthMap,
      plinthBump,
      dispose: () => {
        plinthMap.dispose();
        plinthBump.dispose();
      },
    };
  }

  if (themeId === 'arctic') {
    // Fractured glacial sapphire ice & snow sheet
    const grad = ctx.createRadialGradient(512, 512, 100, 512, 512, 520);
    grad.addColorStop(0, '#c6e4f5');
    grad.addColorStop(0.55, '#89bede');
    grad.addColorStop(1, '#3b6d96');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 1024);

    bCtx.fillStyle = '#868686';
    bCtx.fillRect(0, 0, 1024, 1024);

    // Glacial fracture cracks
    for (let c = 0; c < 36; c++) {
      const x1 = Math.abs((Math.sin(c * 14.1) * 43758.5453) % 1) * 1024;
      const y1 = Math.abs((Math.sin(c * 49.7) * 43758.5453) % 1) * 1024;
      const ang = (c * 1.3) % (Math.PI * 2);
      const len = 120 + (c % 5) * 48;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x1 + Math.cos(ang) * len, y1 + Math.sin(ang) * len);
      ctx.strokeStyle = c % 2 === 0 ? 'rgba(240, 249, 255, 0.55)' : 'rgba(24, 72, 118, 0.36)';
      ctx.lineWidth = c % 2 === 0 ? 2.5 : 3;
      ctx.stroke();

      bCtx.beginPath();
      bCtx.moveTo(x1, y1);
      bCtx.lineTo(x1 + Math.cos(ang) * len, y1 + Math.sin(ang) * len);
      bCtx.strokeStyle = '#484848';
      bCtx.lineWidth = 3.5;
      bCtx.stroke();
    }

    const plinthMap = configureColorTex(canvas, maxAnisotropy, 1);
    const plinthBump = configureBumpTex(bumpCanvas, maxAnisotropy, 1);
    return {
      plinthMap,
      plinthBump,
      dispose: () => {
        plinthMap.dispose();
        plinthBump.dispose();
      },
    };
  }

  // Default: Studio architectural drafting grid
  ctx.fillStyle = '#171d26';
  ctx.fillRect(0, 0, 1024, 1024);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 1024, 1024);

  ctx.strokeStyle = 'rgba(226, 219, 204, 0.065)';
  ctx.lineWidth = 2;
  const step = 128;
  for (let p = 0; p <= 1024; p += step) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 1024);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(1024, p);
    ctx.stroke();
  }

  const plinthMap = configureColorTex(canvas, maxAnisotropy, 4);
  const plinthBump = configureBumpTex(bumpCanvas, maxAnisotropy, 4);
  return {
    plinthMap,
    plinthBump,
    dispose: () => {
      plinthMap.dispose();
      plinthBump.dispose();
    },
  };
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const [shadowCanvas, shCtx] = makeCanvas(256);
  const grad = shCtx.createRadialGradient(128, 128, 14, 128, 128, 124);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.35)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  shCtx.fillStyle = grad;
  shCtx.fillRect(0, 0, 256, 256);
  const contactShadow = new THREE.CanvasTexture(shadowCanvas);
  contactShadow.colorSpace = THREE.SRGBColorSpace;
  return contactShadow;
}
