import gsap from 'gsap';
import * as THREE from 'three';
import { MUSIC_TRACKS } from '../data/music';
import {
  BOOK_CHAPTER_LIST,
  DRAWER_DOCUMENT_LIST,
  PROFILE_DATA,
  type BookChapterId,
  type DrawerDocumentId,
} from '../data/profile';
import { PORTFOLIO_WORKS, WALL_POSTER_IDS } from '../data/works';
import { InteractionRaycaster } from './InteractionRaycaster';

interface RainParticle {
  mesh: THREE.Mesh;
  speed: number;
}

interface PosterInstance {
  workId: string;
  group: THREE.Group;
  restPos: THREE.Vector3;
  restQuat: THREE.Quaternion;
  restScale: THREE.Vector3;
}

interface BookInstance {
  chapterId: BookChapterId;
  root: THREE.Group;
  leftWing: THREE.Group;
  rightWing: THREE.Group;
  leftPageMat: THREE.MeshStandardMaterial;
  rightPageMat: THREE.MeshStandardMaterial;
  restPos: THREE.Vector3;
  restQuat: THREE.Quaternion;
  restScale: THREE.Vector3;
}

interface DocumentInstance {
  docId: DrawerDocumentId;
  group: THREE.Group;
  restPos: THREE.Vector3;
  restQuat: THREE.Quaternion;
  restScale: THREE.Vector3;
}

export interface ViewportRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface MonitorScreenSnapshot {
  category: string;
  selectedWorkId: string | null;
  explorerOpen: boolean;
  readmeOpen: boolean;
  cipherOpen?: boolean;
  cipherUnlocked?: boolean;
}

interface MaterialTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap?: THREE.CanvasTexture;
}

function makeFloorTextures(): MaterialTextureSet {
  const w = 512;
  const h = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bCtx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = w;
  roughCanvas.height = h;
  const rCtx = roughCanvas.getContext('2d')!;

  cCtx.fillStyle = '#1f1f24';
  cCtx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#8a8a8a';
  bCtx.fillRect(0, 0, w, h);
  rCtx.fillStyle = '#c4c4c4';
  rCtx.fillRect(0, 0, w, h);

  const plankH = 32;
  const tones = ['#26262c', '#222228', '#2a2930', '#202025'];
  for (let row = 0; row < h / plankH; row++) {
    const y = row * plankH;
    const baseColor = tones[(row * 7) % tones.length];
    cCtx.fillStyle = baseColor;
    cCtx.fillRect(0, y + 2, w, plankH - 2);

    // Subtle board-to-board sheen variance
    const roughShade = 175 + ((row * 19) % 42);
    rCtx.fillStyle = `rgb(${roughShade},${roughShade},${roughShade})`;
    rCtx.fillRect(0, y + 2, w, plankH - 2);

    // Fine wood grain streaks along X
    for (let g = 0; g < 18; g++) {
      const gy = y + 3 + ((g * 17 + row * 11) % (plankH - 5));
      cCtx.fillStyle = g % 2 === 0 ? 'rgba(255,255,255,0.028)' : 'rgba(0,0,0,0.14)';
      cCtx.fillRect(0, gy, w, 1);
      bCtx.fillStyle = g % 2 === 0 ? '#9c9c9c' : '#6c6c6c';
      bCtx.fillRect(0, gy, w, 1);
    }

    // Recessed plank gap
    cCtx.fillStyle = '#111114';
    cCtx.fillRect(0, y, w, 2);
    bCtx.fillStyle = '#181818';
    bCtx.fillRect(0, y, w, 2);
    rCtx.fillStyle = '#f2f2f2';
    rCtx.fillRect(0, y, w, 2);

    // Staggered cross seams
    const offset = row % 2 === 0 ? 48 : 136;
    for (let sx = offset; sx < w; sx += 170) {
      cCtx.fillStyle = '#121216';
      cCtx.fillRect(sx, y + 2, 2, plankH - 2);
      bCtx.fillStyle = '#202020';
      bCtx.fillRect(sx, y + 2, 2, plankH - 2);
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  [map, bumpMap, roughnessMap].forEach((t) => {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(4, 4);
    t.anisotropy = 4;
  });
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, bumpMap, roughnessMap };
}

function makeConcretePlasterTextures(): MaterialTextureSet {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  cCtx.fillStyle = '#26262c';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Soft cloudy architectural plaster patches (avoids periodic polka-dot striping)
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 160; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 24 + rand() * 56;
    const light = rand() > 0.5;
    const grad = cCtx.createRadialGradient(x, y, 2, x, y, r);
    grad.addColorStop(0, light ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.055)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    cCtx.fillStyle = grad;
    cCtx.fillRect(x - r, y - r, r * 2, r * 2);

    const bGrad = bCtx.createRadialGradient(x, y, 2, x, y, r);
    bGrad.addColorStop(0, light ? 'rgba(220,220,220,0.08)' : 'rgba(40,40,40,0.08)');
    bGrad.addColorStop(1, 'rgba(128,128,128,0)');
    bCtx.fillStyle = bGrad;
    bCtx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Fine mineral plaster micro-speckle
  for (let i = 0; i < 6500; i++) {
    const x = Math.floor(rand() * size);
    const y = Math.floor(rand() * size);
    const bright = rand() > 0.5;
    cCtx.fillStyle = bright ? 'rgba(255,255,255,0.018)' : 'rgba(0,0,0,0.032)';
    cCtx.fillRect(x, y, 2, 2);
    bCtx.fillStyle = bright ? '#989898' : '#6a6a6a';
    bCtx.fillRect(x, y, 1, 1);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  [map, bumpMap].forEach((t) => {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(3, 2);
    t.anisotropy = 4;
  });
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, bumpMap };
}

function makeWoodGrainTextures(baseHex = '#232327', streakDark = 'rgba(0,0,0,0.16)', streakLight = 'rgba(255,255,255,0.03)'): MaterialTextureSet {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  cCtx.fillStyle = baseHex;
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  let seed = 4242;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 240; i++) {
    const y = rand() * size;
    const thickness = 1 + rand() * 3;
    const isLight = rand() > 0.58;
    cCtx.fillStyle = isLight ? streakLight : streakDark;
    cCtx.fillRect(0, y, size, thickness);
    bCtx.fillStyle = isLight ? '#929292' : '#6b6b6b';
    bCtx.fillRect(0, y, size, thickness);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  [map, bumpMap].forEach((t) => {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
  });
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, bumpMap };
}

function makeFabricTextures(baseHex = '#1c1c21', withRugBorder = false): MaterialTextureSet {
  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  cCtx.fillStyle = baseHex;
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#7c7c7c';
  bCtx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 4) {
    cCtx.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.032)' : 'rgba(0,0,0,0.12)';
    cCtx.fillRect(0, y, size, 2);
    bCtx.fillStyle = y % 8 === 0 ? '#969696' : '#646464';
    bCtx.fillRect(0, y, size, 2);
  }
  for (let x = 0; x < size; x += 4) {
    cCtx.fillStyle = x % 8 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.08)';
    cCtx.fillRect(x, 0, 2, size);
    bCtx.fillStyle = x % 8 === 0 ? '#909090' : '#6e6e6e';
    bCtx.fillRect(x, 0, 2, size);
  }

  if (withRugBorder) {
    cCtx.strokeStyle = 'rgba(216, 216, 224, 0.16)';
    cCtx.lineWidth = 4;
    cCtx.strokeRect(12, 12, size - 24, size - 24);
    cCtx.strokeStyle = 'rgba(149, 32, 250, 0.28)';
    cCtx.lineWidth = 2;
    cCtx.strokeRect(20, 20, size - 40, size - 40);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  if (!withRugBorder) {
    [map, bumpMap].forEach((t) => {
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(3, 3);
    });
  }
  map.anisotropy = 4;
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, bumpMap };
}

function makeBrushedMetalTexture(baseHex = '#232328'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 2) {
    const shade = (y * 17) % 10 < 5 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.1)';
    ctx.fillStyle = shade;
    ctx.fillRect(0, y, 256, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeFillerBookSpineTexture(baseHex: string, bandHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 128, 512);

  // Subtle cloth weave
  for (let y = 0; y < 512; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.09)';
    ctx.fillRect(0, y, 128, 2);
  }

  // Embossed bands + minimalist spine lines
  ctx.fillStyle = bandHex;
  ctx.fillRect(10, 54, 108, 12);
  ctx.fillRect(10, 444, 108, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.fillRect(58, 130, 12, 160);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeStickyNoteTexture(
  primaryText: string,
  subText: string,
  paperColor: string,
  usePurpleAccent = false
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const draw = () => {
    ctx.fillStyle = paperColor;
    ctx.fillRect(0, 0, 256, 256);

    // Subtle paper top adhesive shadow & bottom edge curl shade
    ctx.fillStyle = 'rgba(0,0,0,0.06)';
    ctx.fillRect(0, 0, 256, 36);
    const botGrad = ctx.createLinearGradient(0, 210, 0, 256);
    botGrad.addColorStop(0, 'rgba(0,0,0,0)');
    botGrad.addColorStop(1, 'rgba(0,0,0,0.09)');
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, 210, 256, 46);

    // Small matte tape or violet dot at top center
    if (usePurpleAccent) {
      ctx.fillStyle = '#9520FA';
      ctx.fillRect(114, 10, 28, 8);
    } else {
      ctx.fillStyle = 'rgba(40,40,48,0.24)';
      ctx.fillRect(104, 10, 48, 10);
    }

    // Subtle ruled hairline
    ctx.strokeStyle = 'rgba(20,20,28,0.1)';
    ctx.lineWidth = 2;
    for (let y = 78; y <= 216; y += 34) {
      ctx.beginPath();
      ctx.moveTo(18, y);
      ctx.lineTo(238, y);
      ctx.stroke();
    }

    ctx.fillStyle = '#15151a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Handle CJK vs English sizing cleanly
    const hasCjk = /[\u4e00-\u9fff]/.test(primaryText);
    ctx.font = hasCjk
      ? '700 48px "Noto Sans SC", "Microsoft YaHei", sans-serif'
      : '700 40px "Caveat", "Segoe Script", sans-serif';
    ctx.fillText(primaryText, 128, 122);

    if (usePurpleAccent) {
      ctx.strokeStyle = '#9520FA';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(34, 158);
      ctx.lineTo(222, 154);
      ctx.stroke();
    }

    ctx.fillStyle = '#525260';
    ctx.font = '600 18px monospace';
    ctx.fillText(subText, 128, 198);
  };

  draw();
  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  document.fonts?.ready.then(() => {
    draw();
    tex.needsUpdate = true;
  });
  return tex;
}

function drawMonitorDesktopToCanvas(
  ctx: CanvasRenderingContext2D,
  snap: MonitorScreenSnapshot,
  onAsyncRedraw?: () => void
) {
  ctx.fillStyle = '#141418';
  ctx.fillRect(0, 0, 1024, 576);

  // Subtle desktop wallpaper border
  ctx.strokeStyle = '#282832';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, 976, 480);

  // Desktop shortcut icons on left
  const labels = ['ARCHIVE_001', 'Graphic', 'Motion', 'AE_VFX', 'Video', 'README.txt', 'エーテルへの道標'];
  for (let i = 0; i < labels.length; i++) {
    const y = 34 + i * 65;
    const isCipher = i === labels.length - 1;
    ctx.fillStyle = isCipher ? '#2d1c3d' : i === 0 ? '#3f344c' : '#2a2a33';
    ctx.fillRect(36, y, 40, 28);
    ctx.strokeStyle = isCipher || i === 0 ? '#9520FA' : '#70707c';
    ctx.strokeRect(36, y, 40, 28);
    ctx.fillStyle = '#d8d8de';
    ctx.font = '12px monospace';
    ctx.fillText(labels[i], 28, y + 44);
  }

  // Open File Explorer Window
  if (snap.explorerOpen) {
    ctx.fillStyle = '#1b1b20';
    ctx.fillRect(156, 36, 790, 444);
    ctx.strokeStyle = '#555560';
    ctx.lineWidth = 2;
    ctx.strokeRect(156, 36, 790, 444);

    ctx.fillStyle = '#282830';
    ctx.fillRect(156, 36, 790, 34);
    ctx.fillStyle = '#f5f5f5';
    ctx.font = '600 15px monospace';
    ctx.fillText(`FILE EXPLORER — C:\\YASASHI\\${snap.category}`, 172, 58);

    // Sidebar + Grid preview
    ctx.fillStyle = '#15151a';
    ctx.fillRect(158, 72, 168, 406);
    const items = PORTFOLIO_WORKS.filter(
      (w) => snap.category === 'ALL' || w.category === snap.category
    ).slice(0, 8);
    items.forEach((w, idx) => {
      const col = idx % 4;
      const row = Math.floor(idx / 4);
      const tx = 344 + col * 148;
      const ty = 92 + row * 124;
      ctx.fillStyle = snap.selectedWorkId === w.id ? '#2e2142' : '#23232a';
      ctx.fillRect(tx, ty, 132, 98);
      ctx.strokeStyle = snap.selectedWorkId === w.id ? '#9520FA' : '#3a3a44';
      ctx.strokeRect(tx, ty, 132, 98);
      ctx.fillStyle = '#d8d8dc';
      ctx.font = '11px monospace';
      ctx.fillText(w.title.slice(0, 14), tx + 8, ty + 114);
    });
  }

  // Active Media Viewer Window
  const activeWork = snap.selectedWorkId
    ? PORTFOLIO_WORKS.find((w) => w.id === snap.selectedWorkId)
    : undefined;
  if (activeWork) {
    ctx.fillStyle = '#18181e';
    ctx.fillRect(210, 60, 740, 412);
    ctx.strokeStyle = '#9520FA';
    ctx.lineWidth = 2;
    ctx.strokeRect(210, 60, 740, 412);
    ctx.fillStyle = '#282830';
    ctx.fillRect(210, 60, 740, 32);
    ctx.fillStyle = '#f5f5f5';
    ctx.font = '600 15px monospace';
    ctx.fillText(
      `${activeWork.mediaType === 'video' ? 'MEDIA PLAYER' : 'IMAGE VIEWER'} — ${activeWork.title}`,
      226,
      81
    );

    ctx.fillStyle = '#0d0d10';
    ctx.fillRect(228, 108, 430, 340);
    if (activeWork.mediaType === 'image') {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        ctx.drawImage(img, 240, 118, 406, 320);
        onAsyncRedraw?.();
      };
      img.src = activeWork.mediaSrc;
    } else {
      ctx.strokeStyle = '#9520FA';
      ctx.strokeRect(380, 236, 126, 76);
      ctx.fillStyle = '#f5f5f5';
      ctx.font = '600 22px monospace';
      ctx.fillText('▶ MP4', 410, 282);
    }

    ctx.fillStyle = '#9520FA';
    ctx.font = '13px monospace';
    ctx.fillText(activeWork.category, 678, 130);
    ctx.fillStyle = '#d8d8de';
    ctx.font = '14px sans-serif';
    ctx.fillText(`${activeWork.typeLabel} (${activeWork.year})`, 678, 160);
    ctx.fillStyle = '#8a8a95';
    ctx.font = '12px monospace';
    ctx.fillText(activeWork.tools.join(', '), 678, 196);
  }

  // Notepad README
  if (snap.readmeOpen) {
    ctx.fillStyle = '#1b1b22';
    ctx.fillRect(260, 96, 460, 260);
    ctx.strokeStyle = '#686875';
    ctx.strokeRect(260, 96, 460, 260);
    ctx.fillStyle = '#282832';
    ctx.fillRect(260, 96, 460, 30);
    ctx.fillStyle = '#f5f5f5';
    ctx.font = '14px monospace';
    ctx.fillText('README.txt — Notepad', 274, 116);
    ctx.fillStyle = '#d8d8dc';
    ctx.font = '13px monospace';
    ctx.fillText('ROOM_001 // WORKSTATION ARCHIVE', 280, 160);
    ctx.fillText('Press ESC or click EXIT SCREEN to return.', 280, 192);
  }

  // Encrypted File Dialog ("エーテルへの道標")
  if (snap.cipherOpen) {
    ctx.fillStyle = '#181820';
    ctx.fillRect(280, 118, 464, 244);
    ctx.strokeStyle = '#9520FA';
    ctx.lineWidth = 2;
    ctx.strokeRect(280, 118, 464, 244);
    ctx.fillStyle = '#282834';
    ctx.fillRect(280, 118, 464, 30);
    ctx.fillStyle = '#f5f5f5';
    ctx.font = '600 14px monospace';
    ctx.fillText('ENCRYPTED — エーテルへの道標', 296, 138);
    ctx.fillStyle = snap.cipherUnlocked ? '#9520FA' : '#d8d8dc';
    ctx.font = '600 16px monospace';
    ctx.fillText(
      snap.cipherUnlocked ? 'ACCESS GRANTED // DECRYPTED' : 'ENTER PASSKEY TO DECRYPT',
      308,
      204
    );
  }

  // Bottom Taskbar
  ctx.fillStyle = '#101014';
  ctx.fillRect(0, 524, 1024, 52);
  ctx.strokeStyle = '#383842';
  ctx.strokeRect(0, 524, 1024, 1);
  ctx.fillStyle = '#24242c';
  ctx.fillRect(12, 533, 96, 34);
  ctx.strokeStyle = '#555562';
  ctx.strokeRect(12, 533, 96, 34);
  ctx.fillStyle = '#f5f5f5';
  ctx.font = '600 14px monospace';
  ctx.fillText('START', 38, 555);

  if (snap.explorerOpen) {
    ctx.fillStyle = '#191920';
    ctx.fillRect(120, 533, 150, 34);
    ctx.strokeStyle = !activeWork ? '#9520FA' : '#383842';
    ctx.strokeRect(120, 533, 150, 34);
    ctx.fillStyle = '#d8d8dc';
    ctx.font = '13px monospace';
    ctx.fillText('ARCHIVE_001', 142, 555);
  }
  if (activeWork) {
    ctx.fillStyle = '#221d2c';
    ctx.fillRect(280, 533, 180, 34);
    ctx.strokeStyle = '#9520FA';
    ctx.strokeRect(280, 533, 180, 34);
    ctx.fillStyle = '#f5f5f5';
    ctx.font = '13px monospace';
    ctx.fillText(activeWork.title.slice(0, 16), 296, 555);
  }

  ctx.fillStyle = '#888894';
  ctx.font = '14px monospace';
  ctx.fillText('02:14', 950, 555);
}

function makeMonitorScreenTexture(
  snap: MonitorScreenSnapshot = {
    category: 'ALL',
    selectedWorkId: null,
    explorerOpen: true,
    readmeOpen: false,
  }
): { canvas: HTMLCanvasElement; tex: THREE.CanvasTexture } {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 576;
  const ctx = canvas.getContext('2d')!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  drawMonitorDesktopToCanvas(ctx, snap, () => {
    tex.needsUpdate = true;
  });
  tex.needsUpdate = true;
  return { canvas, tex };
}

function makePosterBackSignatureTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  const draw = () => {
    // Dark museum-grade walnut/matte charcoal backing board
    ctx.fillStyle = '#1b1a1d';
    ctx.fillRect(0, 0, 768, 1024);

    // Subtle wood/cardboard backing grain
    for (let i = 0; i < 4200; i++) {
      const x = (i * 89) % 768;
      const y = (i * 197) % 1024;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.12)';
      ctx.fillRect(x, y, 2, 10);
    }

    // Recessed gallery frame cleats & braided hanging wire
    ctx.strokeStyle = '#323138';
    ctx.lineWidth = 18;
    ctx.strokeRect(32, 32, 704, 960);

    ctx.strokeStyle = '#5a5863';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(110, 290);
    ctx.quadraticCurveTo(384, 150, 658, 290);
    ctx.stroke();

    // Brass/steel D-ring anchors
    ctx.fillStyle = '#6c6a74';
    ctx.fillRect(96, 282, 24, 24);
    ctx.fillRect(648, 282, 24, 24);

    // Artistic calligraphic handwritten signature: "takagiouo made"
    ctx.save();
    ctx.translate(384, 575);
    ctx.rotate(-0.07);

    // Soft ink bleed / shadow understroke
    ctx.fillStyle = 'rgba(149, 32, 250, 0.22)';
    ctx.font = '700 84px "Caveat", "Brush Script MT", "Segoe Script", cursive';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('takagiouo made', 3, 4);

    // Primary silver-ivory archival ink brush signature
    ctx.fillStyle = '#e4e2dc';
    ctx.fillText('takagiouo made', 0, 0);

    // Expressive brush flourish stroke beneath signature
    ctx.strokeStyle = '#d8d5ce';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-210, 52);
    ctx.bezierCurveTo(-90, 32, 110, 68, 224, 34);
    ctx.stroke();

    // Accent ink dot + tiny studio seal stamp
    ctx.fillStyle = '#9520FA';
    ctx.beginPath();
    ctx.arc(244, 28, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(149, 32, 250, 0.72)';
    ctx.lineWidth = 2;
    ctx.strokeRect(-62, 86, 124, 34);
    ctx.fillStyle = 'rgba(216, 216, 222, 0.75)';
    ctx.font = '500 15px monospace';
    ctx.fillText('EDITION // 01', 0, 104);
    ctx.restore();
  };

  draw();
  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  document.fonts?.ready.then(() => {
    draw();
    tex.needsUpdate = true;
  });
  return tex;
}

function loadMattePosterTexture(url: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 680;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#242428';
  ctx.fillRect(0, 0, 512, 680);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    // Charcoal mat board background
    ctx.fillStyle = '#1b1b1f';
    ctx.fillRect(0, 0, 512, 680);

    // Draw artwork slightly toned down with matte print integration
    const pad = 18;
    ctx.save();
    ctx.globalAlpha = 0.86;
    ctx.drawImage(img, pad, pad, 512 - pad * 2, 680 - pad * 2);
    ctx.restore();

    // Darkroom shadow wash so whites aren't harsh neon in dim studio
    ctx.fillStyle = 'rgba(18, 18, 22, 0.18)';
    ctx.fillRect(pad, pad, 512 - pad * 2, 680 - pad * 2);

    // Subtle paper fiber grain
    for (let i = 0; i < 3600; i++) {
      const gx = (i * 97) % 512;
      const gy = (i * 193) % 680;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.05)';
      ctx.fillRect(gx, gy, 2, 2);
    }

    // Subtle diagonal glass glare reflection
    const grad = ctx.createLinearGradient(0, 0, 512, 680);
    grad.addColorStop(0, 'rgba(255,255,255,0.06)');
    grad.addColorStop(0.35, 'rgba(255,255,255,0.0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.14)');
    ctx.fillStyle = grad;
    ctx.fillRect(pad, pad, 512 - pad * 2, 680 - pad * 2);

    tex.needsUpdate = true;
  };
  img.src = url;
  return tex;
}

function makeBookSpineTexture(label: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#242428';
  ctx.fillRect(0, 0, 128, 512);
  ctx.fillStyle = '#9520FA';
  ctx.fillRect(0, 46, 128, 14);
  ctx.fillStyle = '#4a4a52';
  ctx.fillRect(0, 448, 128, 6);

  ctx.save();
  ctx.translate(64, 265);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = '#F5F5F5';
  ctx.font = '600 28px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 0, 0);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBookSpreadTexture(
  title: string,
  eyebrow: string,
  lines: string[],
  side: 'left' | 'right',
  pageNum: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1280;
  const ctx = canvas.getContext('2d')!;

  // Clean archival ivory paper base for high legibility
  ctx.fillStyle = '#eceae4';
  ctx.fillRect(0, 0, 1024, 1280);

  // Subtle spine gutter shading toward center crease
  const gutter =
    side === 'left'
      ? ctx.createLinearGradient(890, 0, 1024, 0)
      : ctx.createLinearGradient(0, 0, 134, 0);
  if (side === 'left') {
    gutter.addColorStop(0, 'rgba(0,0,0,0)');
    gutter.addColorStop(1, 'rgba(17,17,20,0.28)');
    ctx.fillStyle = gutter;
    ctx.fillRect(890, 0, 134, 1280);
  } else {
    gutter.addColorStop(0, 'rgba(17,17,20,0.28)');
    gutter.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gutter;
    ctx.fillRect(0, 0, 134, 1280);
  }

  ctx.strokeStyle = 'rgba(20, 20, 24, 0.24)';
  ctx.lineWidth = 3;
  ctx.strokeRect(64, 64, 896, 1152);

  ctx.fillStyle = '#7e18d6';
  ctx.font = '700 30px monospace';
  ctx.fillText(eyebrow, 104, 146);

  ctx.fillStyle = '#101013';
  ctx.font = '700 66px sans-serif';
  ctx.fillText(title, 104, 232);

  ctx.fillStyle = 'rgba(17, 17, 20, 0.28)';
  ctx.fillRect(104, 264, 816, 3);

  ctx.fillStyle = '#18181d';
  ctx.font = '500 42px sans-serif';
  let y = 342;
  for (const paragraph of lines) {
    const words = paragraph.split(' ');
    let line = '';
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > 800) {
        ctx.fillText(line, 104, y);
        line = word;
        y += 58;
      } else {
        line = test;
      }
      if (y > 1100) break;
    }
    if (line && y <= 1100) {
      ctx.fillText(line, 104, y);
      y += 78;
    }
  }

  ctx.fillStyle = '#484852';
  ctx.font = '600 28px monospace';
  ctx.fillText(pageNum, side === 'left' ? 104 : 864, 1178);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeFullDocumentCardTexture(docId: DrawerDocumentId): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1380;
  const ctx = canvas.getContext('2d')!;

  const isDarkSpec = docId === 'skills' || docId === 'experience_log';
  ctx.fillStyle = isDarkSpec ? '#17171c' : '#eceae4';
  ctx.fillRect(0, 0, 1024, 1380);

  // Header band
  ctx.fillStyle = '#111114';
  ctx.fillRect(0, 0, 1024, 140);
  ctx.fillStyle = '#9520FA';
  ctx.fillRect(54, 48, 22, 44);

  const filename =
    docId === 'cv' ? 'CV.pdf' : docId === 'skills' ? 'SKILLS.txt' : 'EXPERIENCE.log';
  const subtitle =
    docId === 'cv'
      ? 'CURRICULUM VITAE [PLACEHOLDER]'
      : docId === 'skills'
        ? 'TECHNICAL & CREATIVE SPECIFICATION'
        : 'CHRONOLOGICAL ARCHIVE LOG';

  ctx.fillStyle = '#F5F5F5';
  ctx.font = '700 48px monospace';
  ctx.fillText(filename, 98, 80);
  ctx.fillStyle = '#9f9fa8';
  ctx.font = '500 24px monospace';
  ctx.fillText(subtitle, 98, 116);

  const textColor = isDarkSpec ? '#e4e4ea' : '#16161b';
  const mutedColor = isDarkSpec ? '#9898a6' : '#4a4a55';
  const ruleColor = isDarkSpec ? 'rgba(255,255,255,0.16)' : 'rgba(17,17,20,0.18)';

  const drawWrapped = (text: string, x: number, startY: number, maxW: number, lh: number) => {
    const words = text.split(' ');
    let line = '';
    let cy = startY;
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > maxW) {
        ctx.fillText(line, x, cy);
        line = w;
        cy += lh;
      } else {
        line = test;
      }
    }
    if (line) {
      ctx.fillText(line, x, cy);
      cy += lh;
    }
    return cy;
  };

  let y = 216;

  if (docId === 'cv') {
    ctx.fillStyle = '#9520FA';
    ctx.font = '700 26px monospace';
    ctx.fillText('01 // SUBJECT', 64, y);
    y += 46;

    ctx.fillStyle = textColor;
    ctx.font = '700 38px sans-serif';
    ctx.fillText(PROFILE_DATA.fullName, 64, y);
    y += 48;

    ctx.fillStyle = mutedColor;
    ctx.font = '500 28px sans-serif';
    y = drawWrapped(PROFILE_DATA.tagline, 64, y, 890, 40) + 18;

    ctx.fillStyle = textColor;
    ctx.font = '400 30px sans-serif';
    y = drawWrapped(PROFILE_DATA.bio, 64, y, 890, 44) + 28;

    ctx.fillStyle = ruleColor;
    ctx.fillRect(64, y, 896, 2);
    y += 50;

    ctx.fillStyle = '#9520FA';
    ctx.font = '700 26px monospace';
    ctx.fillText('02 // CORE STACK', 64, y);
    y += 46;

    ctx.fillStyle = textColor;
    ctx.font = '500 28px monospace';
    for (const grp of PROFILE_DATA.skills) {
      y = drawWrapped(`${grp.group}: ${grp.items.join(' · ')}`, 64, y, 890, 40) + 16;
    }

    y += 16;
    ctx.fillStyle = ruleColor;
    ctx.fillRect(64, y, 896, 2);
    y += 50;

    ctx.fillStyle = '#9520FA';
    ctx.font = '700 26px monospace';
    ctx.fillText('03 // CONTACT', 64, y);
    y += 46;
    ctx.fillStyle = textColor;
    ctx.font = '500 28px monospace';
    for (const c of PROFILE_DATA.contact) {
      ctx.fillText(`${c.label}: ${c.value}`, 64, y);
      y += 42;
    }
  } else if (docId === 'skills') {
    for (const grp of PROFILE_DATA.skills) {
      ctx.fillStyle = '#9520FA';
      ctx.font = '700 28px monospace';
      ctx.fillText(`> ${grp.group.toUpperCase()}`, 64, y);
      y += 52;
      ctx.fillStyle = textColor;
      ctx.font = '500 32px monospace';
      for (const item of grp.items) {
        ctx.fillText(`[+] ${item}`, 84, y);
        y += 48;
      }
      y += 30;
    }
    ctx.fillStyle = ruleColor;
    ctx.fillRect(64, y, 896, 2);
    y += 54;
    ctx.fillStyle = mutedColor;
    ctx.font = '400 28px monospace';
    drawWrapped(`PIPELINE: ${PROFILE_DATA.tagline}`, 64, y, 890, 42);
  } else {
    for (const exp of PROFILE_DATA.experience) {
      ctx.fillStyle = '#9520FA';
      ctx.font = '700 26px monospace';
      ctx.fillText(exp.period, 64, y);
      y += 42;

      ctx.fillStyle = textColor;
      ctx.font = '700 34px sans-serif';
      y = drawWrapped(`${exp.role} // ${exp.organization}`, 64, y, 890, 44) + 6;

      ctx.fillStyle = mutedColor;
      ctx.font = '400 29px sans-serif';
      y = drawWrapped(exp.summary, 64, y, 890, 42) + 24;

      ctx.fillStyle = ruleColor;
      ctx.fillRect(64, y, 896, 2);
      y += 44;
    }
  }

  ctx.fillStyle = mutedColor;
  ctx.font = '500 22px monospace';
  ctx.fillText('ROOM_001 // ARCHIVE FILE — DRAG TO INSPECT IN 3D', 64, 1326);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCardBackSignatureTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 1040;
  const ctx = canvas.getContext('2d')!;

  const draw = () => {
    ctx.fillStyle = '#16161b';
    ctx.fillRect(0, 0, 768, 1040);

    // Subtle matte archival cardstock texture
    for (let i = 0; i < 3600; i++) {
      const x = (i * 83) % 768;
      const y = (i * 193) % 1040;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.12)';
      ctx.fillRect(x, y, 2, 6);
    }

    // Precision outer frame & corner registration ticks
    ctx.strokeStyle = 'rgba(216, 216, 224, 0.22)';
    ctx.lineWidth = 3;
    ctx.strokeRect(38, 38, 692, 964);

    ctx.strokeStyle = 'rgba(149, 32, 250, 0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(54, 54, 660, 932);

    ctx.fillStyle = 'rgba(216, 216, 224, 0.55)';
    ctx.font = '600 18px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('ROOM_001 // ARCHIVAL DOSSIER CARD', 384, 112);

    // Handwritten signature: "takagiouo made"
    ctx.save();
    ctx.translate(384, 520);
    ctx.rotate(-0.07);

    ctx.fillStyle = 'rgba(149, 32, 250, 0.24)';
    ctx.font = '700 84px "Caveat", "Brush Script MT", "Segoe Script", cursive';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('takagiouo made', 3, 4);

    ctx.fillStyle = '#e8e6e0';
    ctx.fillText('takagiouo made', 0, 0);

    ctx.strokeStyle = '#d8d5ce';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-210, 52);
    ctx.bezierCurveTo(-90, 32, 110, 68, 224, 34);
    ctx.stroke();

    ctx.fillStyle = '#9520FA';
    ctx.beginPath();
    ctx.arc(244, 28, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = 'rgba(216, 216, 224, 0.45)';
    ctx.font = '500 16px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('COLLECTOR CARD // YASASHI STUDIO', 384, 936);
  };

  draw();
  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  document.fonts?.ready.then(() => {
    draw();
    tex.needsUpdate = true;
  });
  return tex;
}

function drawCdLabelCanvas(
  ctx: CanvasRenderingContext2D,
  coverUrl: string,
  title: string,
  onLoaded: () => void
) {
  ctx.clearRect(0, 0, 512, 512);

  // Outer polycarbonate silver ring
  ctx.save();
  ctx.beginPath();
  ctx.arc(256, 256, 252, 0, Math.PI * 2);
  ctx.fillStyle = '#1b1b22';
  ctx.fill();
  ctx.clip();

  // Base fallback pattern while image loads
  ctx.fillStyle = '#25252e';
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = '#d8d8de';
  ctx.font = '600 22px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(title.slice(0, 20), 256, 150);

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    ctx.save();
    ctx.beginPath();
    ctx.arc(256, 256, 246, 0, Math.PI * 2);
    ctx.clip();
    const scale = Math.max(512 / img.width, 512 / img.height);
    const dw = img.width * scale;
    const dh = img.height * scale;
    ctx.drawImage(img, (512 - dw) / 2, (512 - dh) / 2, dw, dh);

    // Subtle matte protective sheen & track grooves
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(256, 256, 240, 0, Math.PI * 2);
    ctx.stroke();

    // Inner clear polycarbonate ring & center hole
    ctx.fillStyle = '#141418';
    ctx.beginPath();
    ctx.arc(256, 256, 54, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#70707c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(256, 256, 54, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#0a0a0c';
    ctx.beginPath();
    ctx.arc(256, 256, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    onLoaded();
  };
  img.src = coverUrl;

  ctx.fillStyle = '#141418';
  ctx.beginPath();
  ctx.arc(256, 256, 54, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCdOledCanvas(
  ctx: CanvasRenderingContext2D,
  trackIndex: number,
  isPlaying: boolean
) {
  const track = MUSIC_TRACKS[trackIndex] ?? MUSIC_TRACKS[0];
  ctx.fillStyle = '#09090d';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = isPlaying ? '#9520FA' : '#2f2f38';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 504, 120);

  ctx.fillStyle = isPlaying ? '#9520FA' : '#6c6c78';
  ctx.font = '700 22px monospace';
  ctx.fillText(isPlaying ? '▶ PLAYING' : '■ STANDBY', 22, 42);

  ctx.fillStyle = '#9a9aa8';
  ctx.textAlign = 'right';
  ctx.fillText(`0${trackIndex + 1} / 0${MUSIC_TRACKS.length}`, 486, 42);
  ctx.textAlign = 'left';

  ctx.fillStyle = isPlaying ? '#f2f2f6' : '#858592';
  ctx.font = '600 26px sans-serif';
  ctx.fillText(`${track.artist} — ${track.title}`.slice(0, 28), 22, 92);
}

export class StudioScene {
  public readonly scene: THREE.Scene;
  public readonly inspectScene: THREE.Scene;
  private readonly raycaster: InteractionRaycaster;

  private rainDrops: RainParticle[] = [];
  private monitorLight!: THREE.PointLight;
  private deskSpot!: THREE.SpotLight;
  private lampBulbMat!: THREE.MeshStandardMaterial;
  private deskLampOn = true;
  private bookReadingLight!: THREE.PointLight;
  private monitorScreenMat!: THREE.MeshStandardMaterial;
  private monitorScreenMesh!: THREE.Mesh;
  private monitorCanvas!: HTMLCanvasElement;
  private monitorTex!: THREE.CanvasTexture;
  private windowSpot!: THREE.SpotLight;
  private skyMat!: THREE.MeshBasicMaterial;
  private doorStripMat!: THREE.MeshBasicMaterial;
  private doorSlabGroup!: THREE.Group;

  private cdDiscGroup!: THREE.Group;
  private cdCoverCanvas!: HTMLCanvasElement;
  private cdCoverTex!: THREE.CanvasTexture;
  private cdOledCanvas!: HTMLCanvasElement;
  private cdOledTex!: THREE.CanvasTexture;
  private cdLedMat!: THREE.MeshStandardMaterial;
  private cdButtons?: { prev: THREE.Mesh; play: THREE.Mesh; next: THREE.Mesh };
  private cdPlaying = false;

  private isolatedEntry: { obj: THREE.Object3D; originalParent: THREE.Object3D } | null = null;

  private posters = new Map<string, PosterInstance>();
  private books = new Map<BookChapterId, BookInstance>();
  private documents = new Map<DrawerDocumentId, DocumentInstance>();
  private topDrawerGroup!: THREE.Group;

  private windowStormMode = false;
  private disposables: { dispose: () => void }[] = [];

  public readonly monitorFocusPoint = new THREE.Vector3(0, 1.06, -1.34);
  public readonly drawerCameraPos = new THREE.Vector3(1.18, 1.32, 0.72);
  public readonly drawerFocusPoint = new THREE.Vector3(1.68, 0.74, 0.72);
  public readonly cdCameraPos = new THREE.Vector3(1.76, 1.16, 0.72);
  public readonly cdFocusPoint = new THREE.Vector3(2.22, 0.89, 0.72);
  public readonly stoolCameraPos = new THREE.Vector3(1.36, 1.14, -1.38);
  public readonly coffeeBarFocusPoint = new THREE.Vector3(1.56, 0.92, -1.96);
  public readonly bookshelfFocusPoint = new THREE.Vector3(2.3, 1.24, -0.68);
  public readonly posterWallFocusPoint = new THREE.Vector3(-2.55, 1.48, 0.85);

  constructor(raycaster: InteractionRaycaster) {
    this.raycaster = raycaster;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x111114);
    this.scene.fog = new THREE.FogExp2(0x111114, 0.024);

    // Secondary foreground scene for razor-sharp popped-out objects above blurred background
    this.inspectScene = new THREE.Scene();
    this.inspectScene.add(new THREE.AmbientLight(0xffffff, 1.1));
    this.inspectScene.add(new THREE.HemisphereLight(0xf6f5f0, 0x3b3b44, 1.25));
    const inspectKeyFront = new THREE.DirectionalLight(0xf8f6f2, 1.45);
    inspectKeyFront.position.set(1.8, 2.4, 2.2);
    const inspectKeyBack = new THREE.DirectionalLight(0xd8dde8, 0.95);
    inspectKeyBack.position.set(-2.0, 1.8, -1.6);
    this.inspectScene.add(inspectKeyFront, inspectKeyBack);

    this.buildArchitecture();
    this.buildLighting();
    this.buildOfficeChair();
    this.buildDeskAndComputer();
    this.buildWindow();
    this.buildPosterWall();
    this.buildBookshelf();
    this.buildDrawerCabinet();
    this.buildCdPlayer();
    this.buildCoffeeBarAndWineCabinet();
    this.buildDoorAndMirror();
    this.buildLivedInStudioProps();
  }

  private track<T extends { dispose: () => void }>(item: T): T {
    this.disposables.push(item);
    return item;
  }

  private buildArchitecture(): void {
    const floorTex = makeFloorTextures();
    this.track(floorTex.map);
    this.track(floorTex.bumpMap);
    if (floorTex.roughnessMap) this.track(floorTex.roughnessMap);

    const wallTex = makeConcretePlasterTextures();
    this.track(wallTex.map);
    this.track(wallTex.bumpMap);

    const floorMat = this.track(
      new THREE.MeshStandardMaterial({
        map: floorTex.map,
        bumpMap: floorTex.bumpMap,
        bumpScale: 0.012,
        roughnessMap: floorTex.roughnessMap,
        roughness: 0.85,
        metalness: 0.08,
      })
    );
    const wallMat = this.track(
      new THREE.MeshStandardMaterial({
        map: wallTex.map,
        bumpMap: wallTex.bumpMap,
        bumpScale: 0.008,
        roughness: 0.93,
        metalness: 0.02,
      })
    );
    const ceilingMat = this.track(
      new THREE.MeshStandardMaterial({
        map: wallTex.map,
        color: 0x8a8a92,
        roughness: 0.95,
      })
    );
    const trimMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0x1a1a1f, roughness: 0.65, metalness: 0.12 })
    );

    const floor = new THREE.Mesh(this.track(new THREE.PlaneGeometry(5.2, 4.8)), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);

    const ceiling = new THREE.Mesh(this.track(new THREE.PlaneGeometry(5.2, 4.8)), ceilingMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = 3.1;
    this.scene.add(ceiling);

    const frontWall = new THREE.Mesh(this.track(new THREE.PlaneGeometry(5.2, 3.1)), wallMat);
    frontWall.position.set(0, 1.55, -2.4);
    frontWall.receiveShadow = true;
    this.scene.add(frontWall);

    const backWall = new THREE.Mesh(this.track(new THREE.PlaneGeometry(5.2, 3.1)), wallMat);
    backWall.rotation.y = Math.PI;
    backWall.position.set(0, 1.55, 2.4);
    backWall.receiveShadow = true;
    this.scene.add(backWall);

    const rightWall = new THREE.Mesh(this.track(new THREE.PlaneGeometry(4.8, 3.1)), wallMat);
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.position.set(2.6, 1.55, 0);
    rightWall.receiveShadow = true;
    this.scene.add(rightWall);

    const leftSegments: [number, number, number, number][] = [
      [0.78, 3.1, -2.01, 1.55],
      [2.68, 3.1, 1.06, 1.55],
      [1.34, 0.72, -0.95, 0.36],
      [1.34, 0.86, -0.95, 2.67],
    ];
    for (const [w, h, z, y] of leftSegments) {
      const seg = new THREE.Mesh(this.track(new THREE.PlaneGeometry(w, h)), wallMat);
      seg.rotation.y = Math.PI / 2;
      seg.position.set(-2.6, y, z);
      seg.receiveShadow = true;
      this.scene.add(seg);
    }

    const baseboardGeoFB = this.track(new THREE.BoxGeometry(5.2, 0.1, 0.03));
    const bbFront = new THREE.Mesh(baseboardGeoFB, trimMat);
    bbFront.position.set(0, 0.05, -2.385);
    const bbBack = new THREE.Mesh(baseboardGeoFB, trimMat);
    bbBack.position.set(0, 0.05, 2.385);
    const baseboardGeoLR = this.track(new THREE.BoxGeometry(0.03, 0.1, 4.8));
    const bbLeft = new THREE.Mesh(baseboardGeoLR, trimMat);
    bbLeft.position.set(-2.585, 0.05, 0);
    const bbRight = new THREE.Mesh(baseboardGeoLR, trimMat);
    bbRight.position.set(2.585, 0.05, 0);
    this.scene.add(bbFront, bbBack, bbLeft, bbRight);

    // Architectural ceiling gallery track rail & physical spotlight cans
    const trackMetalMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0x16161a, roughness: 0.4, metalness: 0.78 })
    );
    const trackRail = new THREE.Mesh(this.track(new THREE.BoxGeometry(2.6, 0.035, 0.05)), trackMetalMat);
    trackRail.position.set(-0.1, 3.07, 0.25);
    const trackCrossRail = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.05, 0.035, 2.4)), trackMetalMat);
    trackCrossRail.position.set(-0.1, 3.07, 0.25);
    this.scene.add(trackRail, trackCrossRail);

    const canGeo = this.track(new THREE.CylinderGeometry(0.042, 0.048, 0.13, 14));
    const fixtureSpecs: [number, number, number, number][] = [
      [-0.7, 2.98, 0.95, 0.55],
      [0.42, 2.98, 0.05, -0.58],
      [0.1, 2.98, 1.35, 0.3],
    ];
    for (const [cx, cy, cz, rz] of fixtureSpecs) {
      const can = new THREE.Mesh(canGeo, trackMetalMat);
      can.position.set(cx, cy, cz);
      can.rotation.z = rz;
      this.scene.add(can);
    }
  }

  private buildLighting(): void {
    // Grounded architectural contrast: cool rainy overcast + warm tungsten task desk + violet spill
    const ambient = new THREE.AmbientLight(0xb8c2d6, 0.28);
    this.scene.add(ambient);

    const hemi = new THREE.HemisphereLight(0xcdd6ea, 0x16161c, 0.88);
    this.scene.add(hemi);

    // Cool slate moon/rain spill from exterior window casting soft shadows across studio rug & chair
    this.windowSpot = new THREE.SpotLight(0xb5c9e8, 18, 9.5, Math.PI / 2.6, 0.7, 1.2);
    this.windowSpot.position.set(-3.2, 2.1, -0.95);
    this.windowSpot.target.position.set(0.35, 0.35, -0.25);
    this.windowSpot.castShadow = true;
    this.windowSpot.shadow.mapSize.set(1024, 1024);
    this.windowSpot.shadow.bias = -0.0006;
    this.scene.add(this.windowSpot, this.windowSpot.target);

    // Warm tungsten architectural desk task light creating a focal pool on desk, mug, notes & keyboard
    this.deskSpot = new THREE.SpotLight(0xffe0b8, 8.4, 4.4, Math.PI / 2.5, 0.72, 1.3);
    this.deskSpot.position.set(0.62, 1.24, -1.28);
    this.deskSpot.target.position.set(0.02, 0.74, -1.08);
    this.deskSpot.castShadow = true;
    this.deskSpot.shadow.mapSize.set(1024, 1024);
    this.deskSpot.shadow.bias = -0.0006;
    this.scene.add(this.deskSpot, this.deskSpot.target);

    // Warm neutral gallery wash for left poster wall
    const posterLight = new THREE.SpotLight(0xebe6dc, 5.4, 5.8, Math.PI / 2.3, 0.82, 1.15);
    posterLight.position.set(-0.7, 2.86, 0.95);
    posterLight.target.position.set(-2.58, 1.48, 0.95);
    this.scene.add(posterLight, posterLight.target);

    // Soft gallery track spot for right bookshelf, drawer cabinet & CD player
    const rightWallLight = new THREE.SpotLight(0xe4e6f0, 5.6, 6.2, Math.PI / 2.2, 0.75, 1.15);
    rightWallLight.position.set(0.42, 2.86, 0.05);
    rightWallLight.target.position.set(2.3, 1.05, 0.08);
    this.scene.add(rightWallLight, rightWallLight.target);

    // Soft rear studio fill for door, mirror & clock
    const backWallLight = new THREE.PointLight(0xd4dae6, 2.8, 5.8, 1.3);
    backWallLight.position.set(0.1, 2.35, 1.35);
    this.scene.add(backWallLight);

    const studioFill = new THREE.PointLight(0xd2d4dc, 1.8, 9.0, 1.3);
    studioFill.position.set(0, 2.8, 0.35);
    this.scene.add(studioFill);

    // Subtle #9520FA ambient bias halo behind monitor onto front plaster wall
    const monitorBiasGlow = new THREE.PointLight(0x9520fa, 0.65, 1.75, 1.7);
    monitorBiasGlow.position.set(0, 1.06, -1.52);
    this.scene.add(monitorBiasGlow);

    this.monitorLight = new THREE.PointLight(0xd8dde8, 0.75, 2.2, 1.6);
    this.monitorLight.position.set(0, 1.04, -1.16);
    this.scene.add(this.monitorLight);

    // Dedicated soft reading light that illuminates real 3D open book pages when pulled
    this.bookReadingLight = new THREE.PointLight(0xf6f3ea, 0, 2.0, 1.4);
    this.scene.add(this.bookReadingLight);
  }

  private buildOfficeChair(): void {
    const chair = new THREE.Group();
    chair.position.set(0, 0, 0.42);

    const metalTex = this.track(makeBrushedMetalTexture('#2a2a2f'));
    const fabricTex = makeFabricTextures('#1b1b20', false);
    this.track(fabricTex.map);
    this.track(fabricTex.bumpMap);

    const metalMat = this.track(
      new THREE.MeshStandardMaterial({ map: metalTex, roughness: 0.4, metalness: 0.72 })
    );
    const fabricMat = this.track(
      new THREE.MeshStandardMaterial({
        map: fabricTex.map,
        bumpMap: fabricTex.bumpMap,
        bumpScale: 0.008,
        roughness: 0.92,
        metalness: 0.04,
      })
    );

    const stem = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.032, 0.04, 0.42, 12)), metalMat);
    stem.position.y = 0.22;
    chair.add(stem);

    for (let i = 0; i < 5; i++) {
      const angle = (i * Math.PI * 2) / 5;
      const leg = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.035, 0.025, 0.3)), metalMat);
      leg.position.set(Math.sin(angle) * 0.16, 0.04, Math.cos(angle) * 0.16);
      leg.rotation.y = angle;
      chair.add(leg);
    }

    const seat = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.52, 0.07, 0.5)), fabricMat);
    seat.position.set(0, 0.46, 0);
    seat.castShadow = true;
    seat.receiveShadow = true;
    chair.add(seat);

    const armGeo = this.track(new THREE.BoxGeometry(0.055, 0.035, 0.28));
    const armL = new THREE.Mesh(armGeo, fabricMat);
    armL.position.set(-0.29, 0.65, -0.02);
    const armR = new THREE.Mesh(armGeo, fabricMat);
    armR.position.set(0.29, 0.65, -0.02);
    const postGeo = this.track(new THREE.BoxGeometry(0.03, 0.18, 0.035));
    const postL = new THREE.Mesh(postGeo, metalMat);
    postL.position.set(-0.29, 0.56, 0.02);
    const postR = new THREE.Mesh(postGeo, metalMat);
    postR.position.set(0.29, 0.56, 0.02);
    chair.add(armL, armR, postL, postR);

    const backSupport = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.06, 0.46, 0.035)), metalMat);
    backSupport.position.set(0, 0.66, 0.26);
    const backrest = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.46, 0.42, 0.055)), fabricMat);
    backrest.position.set(0, 0.88, 0.25);
    chair.add(backSupport, backrest);

    this.scene.add(chair);
  }

  private buildDeskAndComputer(): void {
    const deskGroup = new THREE.Group();

    const woodDeskTex = makeWoodGrainTextures('#222227', 'rgba(0,0,0,0.2)', 'rgba(255,255,255,0.035)');
    this.track(woodDeskTex.map);
    this.track(woodDeskTex.bumpMap);
    const brushedTex = this.track(makeBrushedMetalTexture('#1a1a1f'));
    const matFabricTex = makeFabricTextures('#151519', false);
    this.track(matFabricTex.map);
    this.track(matFabricTex.bumpMap);

    const deskTopMat = this.track(
      new THREE.MeshStandardMaterial({
        map: woodDeskTex.map,
        bumpMap: woodDeskTex.bumpMap,
        bumpScale: 0.006,
        roughness: 0.72,
        metalness: 0.08,
      })
    );
    const steelMat = this.track(
      new THREE.MeshStandardMaterial({ map: brushedTex, roughness: 0.44, metalness: 0.74 })
    );
    const matDark = this.track(
      new THREE.MeshStandardMaterial({
        map: matFabricTex.map,
        bumpMap: matFabricTex.bumpMap,
        bumpScale: 0.004,
        roughness: 0.9,
      })
    );
    const lightGrayMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0x62626c, roughness: 0.52, metalness: 0.3 })
    );

    const tabletop = new THREE.Mesh(this.track(new THREE.BoxGeometry(2.05, 0.04, 0.84)), deskTopMat);
    tabletop.position.set(0, 0.73, -1.18);
    tabletop.castShadow = true;
    tabletop.receiveShadow = true;
    deskGroup.add(tabletop);

    const legGeo = this.track(new THREE.BoxGeometry(0.045, 0.71, 0.72));
    const legL = new THREE.Mesh(legGeo, steelMat);
    legL.position.set(-0.96, 0.355, -1.18);
    legL.castShadow = true;
    const legR = new THREE.Mesh(legGeo, steelMat);
    legR.position.set(0.96, 0.355, -1.18);
    legR.castShadow = true;
    deskGroup.add(legL, legR);

    const deskMat = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.86, 0.005, 0.38)), matDark);
    deskMat.position.set(0.02, 0.753, -1.04);
    deskMat.receiveShadow = true;
    deskGroup.add(deskMat);

    // Detailed Mechanical Keyboard (angled aluminum chassis + sculpted 3D keycap rows + Escape accent + cable)
    const kbGroup = new THREE.Group();
    kbGroup.position.set(-0.06, 0.761, -1.01);
    kbGroup.rotation.x = 0.065;

    const kbFrame = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.36, 0.015, 0.126)),
      this.track(new THREE.MeshStandardMaterial({ color: 0x202026, roughness: 0.48, metalness: 0.55 }))
    );
    kbFrame.castShadow = true;
    kbGroup.add(kbFrame);

    const alphaKeyMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0x3b3b42, roughness: 0.55 })
    );
    const modKeyMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0x2b2b31, roughness: 0.58 })
    );
    const escKeyMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0x9520fa, roughness: 0.45 })
    );
    const keyGeo = this.track(new THREE.BoxGeometry(0.019, 0.009, 0.019));
    const spaceGeo = this.track(new THREE.BoxGeometry(0.125, 0.009, 0.019));

    for (let r = 0; r < 5; r++) {
      const z = -0.044 + r * 0.022;
      if (r === 4) {
        // Bottom modifier + spacebar row
        const leftMods = [-0.15, -0.122, -0.094];
        for (const lx of leftMods) {
          const k = new THREE.Mesh(keyGeo, modKeyMat);
          k.position.set(lx, 0.011, z);
          kbGroup.add(k);
        }
        const space = new THREE.Mesh(spaceGeo, alphaKeyMat);
        space.position.set(-0.006, 0.011, z);
        kbGroup.add(space);
        const rightMods = [0.082, 0.11, 0.138, 0.162];
        for (const rx of rightMods) {
          const k = new THREE.Mesh(keyGeo, modKeyMat);
          k.position.set(rx, 0.011, z);
          kbGroup.add(k);
        }
      } else {
        for (let c = 0; c < 14; c++) {
          const x = -0.152 + c * 0.0235;
          const isEsc = r === 0 && c === 0;
          const isEdge = c === 0 || c === 13;
          const k = new THREE.Mesh(keyGeo, isEsc ? escKeyMat : isEdge ? modKeyMat : alphaKeyMat);
          k.position.set(x, 0.011, z);
          kbGroup.add(k);
        }
      }
    }

    const kbCord = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.0025, 0.0025, 0.22, 8)),
      matDark
    );
    kbCord.rotation.x = Math.PI / 2;
    kbCord.position.set(-0.06, 0.758, -1.18);
    deskGroup.add(kbGroup, kbCord);

    // Sculpted Ergonomic 3D Mouse (contoured shell + split buttons + scroll wheel + cord)
    const mouseGroup = new THREE.Group();
    mouseGroup.position.set(0.25, 0.755, -1.01);

    const mouseShellMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0x36363d, roughness: 0.42, metalness: 0.15 })
    );
    const mouseBase = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.029, 0.031, 0.008, 16)),
      matDark
    );
    mouseBase.scale.set(1, 1, 1.65);
    mouseBase.position.y = 0.004;

    const mouseDome = new THREE.Mesh(
      this.track(new THREE.SphereGeometry(0.03, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55)),
      mouseShellMat
    );
    mouseDome.scale.set(0.95, 0.62, 1.65);
    mouseDome.position.set(0, 0.005, 0.004);
    mouseDome.castShadow = true;

    const wheel = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.006, 0.006, 0.005, 12)),
      this.track(new THREE.MeshStandardMaterial({ color: 0xd8d8d8, roughness: 0.3, metalness: 0.6 }))
    );
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(0, 0.019, -0.024);

    const mouseCord = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.002, 0.002, 0.22, 8)),
      matDark
    );
    mouseCord.rotation.x = Math.PI / 2;
    mouseCord.position.set(0, 0.003, -0.15);

    mouseGroup.add(mouseBase, mouseDome, wheel, mouseCord);
    deskGroup.add(mouseGroup);

    // Detailed Notebook + Paper Stack + Resting Pen
    const nbGroup = new THREE.Group();
    nbGroup.position.set(-0.62, 0.755, -1.03);
    nbGroup.rotation.y = 0.14;
    const nbCover = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.22, 0.018, 0.28)),
      this.track(new THREE.MeshStandardMaterial({ color: 0x333339, roughness: 0.82 }))
    );
    nbCover.position.y = 0.009;
    nbCover.castShadow = true;
    const nbPages = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.21, 0.013, 0.268)),
      this.track(new THREE.MeshStandardMaterial({ color: 0xc2c0b8, roughness: 0.9 }))
    );
    nbPages.position.set(0.004, 0.009, 0);
    const pen = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.0045, 0.0045, 0.14, 10)),
      lightGrayMat
    );
    pen.rotation.set(0, 0.25, Math.PI / 2);
    pen.position.set(0.02, 0.022, 0.01);
    nbGroup.add(nbCover, nbPages, pen);
    deskGroup.add(nbGroup);

    const ssd = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.1, 0.014, 0.065)), steelMat);
    ssd.position.set(-0.38, 0.758, -1.24);
    const ssdLed = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.012, 0.005, 0.005)),
      this.track(new THREE.MeshBasicMaterial({ color: 0x9520fa }))
    );
    ssdLed.position.set(-0.34, 0.766, -1.215);
    deskGroup.add(ssd, ssdLed);

    // Hollow Ceramic Mug with Side Handle
    const mugGroup = new THREE.Group();
    mugGroup.position.set(0.56, 0.752, -1.05);
    const mugMat = this.track(new THREE.MeshStandardMaterial({ color: 0xd0d0d4, roughness: 0.42 }));
    const mugWall = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.038, 0.035, 0.092, 18, 1, true)),
      mugMat
    );
    mugWall.position.y = 0.046;
    mugWall.castShadow = true;
    const mugBottom = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.035, 0.035, 0.01, 18)),
      mugMat
    );
    mugBottom.position.y = 0.005;
    const mugCoffee = new THREE.Mesh(
      this.track(new THREE.CircleGeometry(0.035, 18)),
      this.track(new THREE.MeshStandardMaterial({ color: 0x181312, roughness: 0.2 }))
    );
    mugCoffee.rotation.x = -Math.PI / 2;
    mugCoffee.position.y = 0.075;
    const mugHandle = new THREE.Mesh(
      this.track(new THREE.TorusGeometry(0.022, 0.005, 8, 16, Math.PI)),
      mugMat
    );
    mugHandle.rotation.z = -Math.PI / 2;
    mugHandle.position.set(0.036, 0.048, 0);
    mugGroup.add(mugWall, mugBottom, mugCoffee, mugHandle);
    deskGroup.add(mugGroup);

    const lampGroup = new THREE.Group();
    const lampBase = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.08, 0.09, 0.02, 16)), steelMat);
    lampBase.position.set(0.76, 0.76, -1.36);
    const lampArm = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.022, 0.48, 0.022)), steelMat);
    lampArm.position.set(0.72, 1.0, -1.33);
    lampArm.rotation.z = 0.24;
    const lampHead = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.04, 0.085, 0.1, 16)), steelMat);
    lampHead.position.set(0.62, 1.24, -1.28);
    lampHead.rotation.z = 0.35;
    this.lampBulbMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xf6efe0,
        emissive: new THREE.Color(0xfff1d4),
        emissiveIntensity: 0.95,
        roughness: 0.32,
      })
    );
    const lampBulb = new THREE.Mesh(
      this.track(new THREE.SphereGeometry(0.036, 16, 12)),
      this.lampBulbMat
    );
    lampBulb.position.set(0.605, 1.202, -1.28);
    lampGroup.add(lampBase, lampArm, lampHead, lampBulb);
    deskGroup.add(lampGroup);

    this.raycaster.register({
      id: 'lamp',
      meshes: [lampGroup],
      highlightMeshes: [lampHead, lampArm, lampBase],
    });

    // Computer Monitor (dedicated materials)
    const computerGroup = new THREE.Group();
    const monitorHousingMat = this.track(
      new THREE.MeshStandardMaterial({ map: brushedTex, roughness: 0.46, metalness: 0.72 })
    );
    const standBase = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.24, 0.016, 0.18)),
      monitorHousingMat
    );
    standBase.position.set(0, 0.758, -1.37);
    const standNeck = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.055, 0.24, 0.04)),
      monitorHousingMat
    );
    standNeck.position.set(0, 0.88, -1.4);

    const bezel = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.74, 0.43, 0.042)),
      monitorHousingMat
    );
    bezel.position.set(0, 1.06, -1.36);
    bezel.castShadow = true;

    const { canvas: monCanvas, tex: screenTex } = makeMonitorScreenTexture();
    this.monitorCanvas = monCanvas;
    this.monitorTex = this.track(screenTex);
    this.monitorScreenMat = this.track(
      new THREE.MeshStandardMaterial({
        map: this.monitorTex,
        emissiveMap: this.monitorTex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.85,
        roughness: 0.78,
        metalness: 0.02,
      })
    );
    this.monitorScreenMesh = new THREE.Mesh(
      this.track(new THREE.PlaneGeometry(0.69, 0.38)),
      this.monitorScreenMat
    );
    this.monitorScreenMesh.position.set(0, 1.06, -1.338);

    // Sticky notes along the bottom edge / lower bezel of the monitor (always clear of active screen)
    const noteGeo = this.track(new THREE.PlaneGeometry(0.072, 0.066, 1, 4));
    const notePosAttr = noteGeo.attributes.position;
    for (let i = 0; i < notePosAttr.count; i++) {
      // Gentle natural paper curl outward (+Z) toward bottom edge of the note
      const ny = (0.033 - notePosAttr.getY(i)) / 0.066;
      notePosAttr.setZ(i, ny * ny * 0.009);
    }
    noteGeo.computeVertexNormals();

    const stickyNoteSpecs: {
      text: string;
      sub: string;
      color: string;
      x: number;
      y: number;
      rz: number;
      purple: boolean;
    }[] = [
      {
        text: '無限進步',
        sub: 'KEEP CREATING',
        color: '#ebe6d6',
        x: -0.22,
        y: 0.831,
        rz: -0.055,
        purple: true,
      },
      {
        text: 'ONE FRAME',
        sub: 'AT A TIME',
        color: '#dcdad2',
        x: -0.105,
        y: 0.829,
        rz: 0.045,
        purple: false,
      },
      {
        text: 'LESS NOISE',
        sub: 'MORE SOUL.',
        color: '#ddd7e6',
        x: 0.115,
        y: 0.831,
        rz: -0.05,
        purple: false,
      },
      {
        text: 'STAY SHARP',
        sub: '02:14 // RENDER',
        color: '#e5e2d8',
        x: 0.23,
        y: 0.829,
        rz: 0.06,
        purple: false,
      },
    ];

    stickyNoteSpecs.forEach((spec) => {
      const tex = this.track(makeStickyNoteTexture(spec.text, spec.sub, spec.color, spec.purple));
      const mat = this.track(
        new THREE.MeshStandardMaterial({
          map: tex,
          emissiveMap: tex,
          emissive: new THREE.Color(0xffffff),
          emissiveIntensity: 0.22,
          roughness: 0.92,
          side: THREE.DoubleSide,
        })
      );
      const noteMesh = new THREE.Mesh(noteGeo, mat);
      noteMesh.position.set(spec.x, spec.y, -1.335);
      noteMesh.rotation.z = spec.rz;
      computerGroup.add(noteMesh);
    });

    computerGroup.add(standBase, standNeck, bezel, this.monitorScreenMesh);
    deskGroup.add(computerGroup);

    // Pair of near-field studio speakers flanking the monitor
    const speakerBoxGeo = this.track(new THREE.BoxGeometry(0.14, 0.21, 0.15));
    const wooferGeo = this.track(new THREE.CylinderGeometry(0.042, 0.042, 0.01, 20));
    const tweeterGeo = this.track(new THREE.CylinderGeometry(0.018, 0.018, 0.01, 16));
    const speakerConeMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0x35353d, roughness: 0.48, metalness: 0.35 })
    );
    const speakerLedMat = this.track(
      new THREE.MeshBasicMaterial({ color: 0x9520fa })
    );

    [-0.55, 0.47].forEach((sx, idx) => {
      const spk = new THREE.Group();
      spk.position.set(sx, 0.855, -1.29);
      spk.rotation.y = idx === 0 ? 0.24 : -0.24;

      const cab = new THREE.Mesh(speakerBoxGeo, steelMat);
      cab.castShadow = true;
      cab.receiveShadow = true;
      const woofer = new THREE.Mesh(wooferGeo, speakerConeMat);
      woofer.rotation.x = Math.PI / 2;
      woofer.position.set(0, -0.028, 0.073);
      const tweeter = new THREE.Mesh(tweeterGeo, speakerConeMat);
      tweeter.rotation.x = Math.PI / 2;
      tweeter.position.set(0, 0.052, 0.073);
      const spkLed = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.008, 0.005, 0.004)), speakerLedMat);
      spkLed.position.set(0, -0.088, 0.076);
      spk.add(cab, woofer, tweeter, spkLed);
      deskGroup.add(spk);
    });

    // Pen organizer cup near the desk lamp + resting studio headphones
    const penCup = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.032, 0.03, 0.095, 16)),
      steelMat
    );
    penCup.position.set(0.84, 0.798, -1.16);
    penCup.castShadow = true;
    deskGroup.add(penCup);

    const stylusAngles = [
      [0.832, -1.165, 0.14, -0.08],
      [0.848, -1.152, -0.16, 0.1],
      [0.84, -1.17, 0.04, 0.18],
    ];
    for (const [px, pz, rx, rz] of stylusAngles) {
      const stick = new THREE.Mesh(
        this.track(new THREE.CylinderGeometry(0.0035, 0.0035, 0.135, 8)),
        lightGrayMat
      );
      stick.position.set(px, 0.85, pz);
      stick.rotation.set(rx, 0, rz);
      deskGroup.add(stick);
    }

    const hpGroup = new THREE.Group();
    hpGroup.position.set(-0.46, 0.768, -0.9);
    hpGroup.rotation.set(Math.PI / 2, 0, -0.35);
    const hpBand = new THREE.Mesh(
      this.track(new THREE.TorusGeometry(0.075, 0.009, 10, 24, Math.PI * 1.15)),
      steelMat
    );
    const hpCupGeo = this.track(new THREE.CylinderGeometry(0.034, 0.034, 0.022, 16));
    const hpCupL = new THREE.Mesh(hpCupGeo, matDark);
    hpCupL.rotation.z = Math.PI / 2;
    hpCupL.position.set(-0.072, -0.015, 0);
    const hpCupR = new THREE.Mesh(hpCupGeo, matDark);
    hpCupR.rotation.z = Math.PI / 2;
    hpCupR.position.set(0.072, -0.015, 0);
    hpGroup.add(hpBand, hpCupL, hpCupR);
    deskGroup.add(hpGroup);

    this.scene.add(deskGroup);

    this.raycaster.register({
      id: 'computer',
      meshes: [computerGroup],
      highlightMeshes: [bezel, standBase, standNeck],
    });
  }

  private buildWindow(): void {
    const winGroup = new THREE.Group();
    const frameMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0x222226, roughness: 0.75 })
    );

    const topBar = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.18, 0.06, 1.38)), frameMat);
    topBar.position.set(-2.64, 2.24, -0.95);
    const sill = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.24, 0.06, 1.44)), frameMat);
    sill.position.set(-2.61, 0.72, -0.95);
    const leftPost = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.18, 1.52, 0.06)), frameMat);
    leftPost.position.set(-2.64, 1.48, -1.62);
    const rightPost = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.18, 1.52, 0.06)), frameMat);
    rightPost.position.set(-2.64, 1.48, -0.28);

    const vMullion = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.05, 1.5, 0.035)), frameMat);
    vMullion.position.set(-2.64, 1.48, -0.95);
    const hMullion = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.05, 0.035, 1.32)), frameMat);
    hMullion.position.set(-2.64, 1.52, -0.95);

    const glassMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xd8dde8,
        transparent: true,
        opacity: 0.1,
        roughness: 0.15,
        metalness: 0.1,
      })
    );
    const glass = new THREE.Mesh(this.track(new THREE.PlaneGeometry(1.32, 1.5)), glassMat);
    glass.rotation.y = Math.PI / 2;
    glass.position.set(-2.64, 1.48, -0.95);

    this.skyMat = this.track(new THREE.MeshBasicMaterial({ color: 0x0b0c10 }));
    const sky = new THREE.Mesh(this.track(new THREE.PlaneGeometry(2.4, 2.6)), this.skyMat);
    sky.rotation.y = Math.PI / 2;
    sky.position.set(-3.3, 1.5, -0.95);

    winGroup.add(topBar, sill, leftPost, rightPost, vMullion, hMullion, glass, sky);

    // Charcoal linen drapery & curtain rod framing the window
    const curtainFabric = makeFabricTextures('#18181d', false);
    this.track(curtainFabric.map);
    this.track(curtainFabric.bumpMap);
    const curtainMat = this.track(
      new THREE.MeshStandardMaterial({
        map: curtainFabric.map,
        bumpMap: curtainFabric.bumpMap,
        bumpScale: 0.01,
        roughness: 0.92,
      })
    );
    const rodMat = this.track(new THREE.MeshStandardMaterial({ color: 0x35353d, roughness: 0.38, metalness: 0.75 }));
    const curtainRod = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.012, 0.012, 1.72, 12)), rodMat);
    curtainRod.rotation.x = Math.PI / 2;
    curtainRod.position.set(-2.5, 2.38, -0.95);
    winGroup.add(curtainRod);

    [-1.68, -0.22].forEach((cz) => {
      for (let f = 0; f < 3; f++) {
        const pleat = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.032, 0.038, 1.98, 10)), curtainMat);
        pleat.position.set(-2.5 + (f % 2) * 0.015, 1.38, cz + (f - 1) * 0.05);
        pleat.castShadow = true;
        winGroup.add(pleat);
      }
    });

    const rainGeo = this.track(new THREE.BoxGeometry(0.006, 0.14, 0.006));
    const rainMat = this.track(
      new THREE.MeshBasicMaterial({ color: 0x8a909e, transparent: true, opacity: 0.45 })
    );
    for (let i = 0; i < 42; i++) {
      const drop = new THREE.Mesh(rainGeo, rainMat);
      drop.position.set(
        -2.78 - Math.random() * 0.35,
        0.75 + Math.random() * 1.55,
        -1.55 + Math.random() * 1.2
      );
      drop.rotation.x = 0.08;
      winGroup.add(drop);
      this.rainDrops.push({ mesh: drop, speed: 2.2 + Math.random() * 1.6 });
    }

    this.scene.add(winGroup);

    this.raycaster.register({
      id: 'window',
      meshes: [glass, sill, vMullion, hMullion],
      highlightMeshes: [sill, vMullion, hMullion],
    });
  }

  private buildPosterWall(): void {
    const placements: { z: number; y: number; w: number; h: number }[] = [
      { z: 0.18, y: 1.72, w: 0.42, h: 0.62 },
      { z: 0.76, y: 1.84, w: 0.44, h: 0.54 },
      { z: 1.34, y: 1.72, w: 0.42, h: 0.62 },
      { z: 1.9, y: 1.76, w: 0.44, h: 0.54 },
      { z: 0.46, y: 1.12, w: 0.44, h: 0.44 },
      { z: 1.32, y: 1.12, w: 0.68, h: 0.38 },
    ];

    const posterBackTex = this.track(makePosterBackSignatureTexture());
    const posterBackMat = this.track(
      new THREE.MeshStandardMaterial({
        map: posterBackTex,
        roughness: 0.82,
        metalness: 0.04,
      })
    );

    WALL_POSTER_IDS.forEach((workId, idx) => {
      const work = PORTFOLIO_WORKS.find((w) => w.id === workId);
      const slot = placements[idx];
      if (!work || !slot) return;

      const posterGroup = new THREE.Group();
      posterGroup.position.set(-2.57, slot.y, slot.z);
      posterGroup.rotation.y = Math.PI / 2;

      const frameMat = this.track(
        new THREE.MeshStandardMaterial({ color: 0x161618, roughness: 0.68 })
      );
      const backing = new THREE.Mesh(
        this.track(new THREE.BoxGeometry(slot.w + 0.04, slot.h + 0.04, 0.022)),
        frameMat
      );
      backing.castShadow = true;

      const tex = this.track(loadMattePosterTexture(work.mediaSrc));
      const artMat = this.track(
        new THREE.MeshStandardMaterial({
          map: tex,
          color: 0xd0d0d4,
          roughness: 0.88,
          metalness: 0.02,
        })
      );
      const artMesh = new THREE.Mesh(this.track(new THREE.PlaneGeometry(slot.w, slot.h)), artMat);
      artMesh.position.z = 0.013;

      const backArtMesh = new THREE.Mesh(
        this.track(new THREE.PlaneGeometry(slot.w + 0.016, slot.h + 0.016)),
        posterBackMat
      );
      backArtMesh.rotation.y = Math.PI;
      backArtMesh.position.z = -0.0125;

      posterGroup.add(backing, artMesh, backArtMesh);
      this.scene.add(posterGroup);

      this.posters.set(workId, {
        workId,
        group: posterGroup,
        restPos: posterGroup.position.clone(),
        restQuat: posterGroup.quaternion.clone(),
        restScale: posterGroup.scale.clone(),
      });

      this.raycaster.register({
        id: `poster:${workId}`,
        meshes: [posterGroup],
        highlightMeshes: [backing],
      });
    });
  }

  private buildBookshelf(): void {
    const shelfGroup = new THREE.Group();
    shelfGroup.position.set(2.36, 0, -0.68);

    const woodTex = makeWoodGrainTextures('#222227', 'rgba(0,0,0,0.22)', 'rgba(255,255,255,0.03)');
    this.track(woodTex.map);
    this.track(woodTex.bumpMap);
    const woodMat = this.track(
      new THREE.MeshStandardMaterial({
        map: woodTex.map,
        bumpMap: woodTex.bumpMap,
        bumpScale: 0.007,
        roughness: 0.78,
      })
    );
    const fillerBookMats = [
      ['#1c1c21', '#5c5c68'],
      ['#2d2d34', '#9520FA'],
      ['#3d3d46', '#c8c8d0'],
      ['#4d4d57', '#202026'],
    ].map(([base, band]) =>
      this.track(
        new THREE.MeshStandardMaterial({
          map: this.track(makeFillerBookSpineTexture(base, band)),
          roughness: 0.74,
        })
      )
    );

    const sideGeo = this.track(new THREE.BoxGeometry(0.42, 2.15, 0.04));
    const sideA = new THREE.Mesh(sideGeo, woodMat);
    sideA.position.set(0, 1.075, -0.6);
    const sideB = new THREE.Mesh(sideGeo, woodMat);
    sideB.position.set(0, 1.075, 0.6);
    const backPanel = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.025, 2.15, 1.24)), woodMat);
    backPanel.position.set(0.2, 1.075, 0);
    shelfGroup.add(sideA, sideB, backPanel);

    const shelfHeights = [0.08, 0.6, 1.12, 1.64, 2.12];
    const plankGeo = this.track(new THREE.BoxGeometry(0.4, 0.032, 1.2));
    for (const sy of shelfHeights) {
      const plank = new THREE.Mesh(plankGeo, woodMat);
      plank.position.set(0, sy, 0);
      plank.castShadow = true;
      plank.receiveShadow = true;
      shelfGroup.add(plank);
    }

    // Filler books on lower & upper shelves
    for (const rowY of [0.616, 1.656]) {
      let zCursor = -0.5;
      for (let b = 0; b < 9; b++) {
        const thickness = 0.045 + (b % 3) * 0.015;
        const height = 0.24 + ((b * 5) % 4) * 0.028;
        const book = new THREE.Mesh(
          this.track(new THREE.BoxGeometry(0.26, height, thickness)),
          fillerBookMats[b % fillerBookMats.length]
        );
        book.position.set(-0.02, rowY + height / 2, zCursor);
        book.castShadow = true;
        shelfGroup.add(book);
        zCursor += thickness + 0.014;
      }
    }

    // Bottom-shelf horizontal artbook stack + top-shelf camera lens & ceramic box props
    for (let s = 0; s < 3; s++) {
      const flatBook = new THREE.Mesh(
        this.track(new THREE.BoxGeometry(0.28, 0.034, 0.36)),
        fillerBookMats[(s + 1) % fillerBookMats.length]
      );
      flatBook.position.set(-0.02, 0.114 + s * 0.036, -0.25);
      flatBook.rotation.y = (s - 1) * 0.06;
      flatBook.castShadow = true;
      shelfGroup.add(flatBook);
    }

    const storageBox = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.26, 0.14, 0.32)),
      this.track(new THREE.MeshStandardMaterial({ color: 0x2c2c34, roughness: 0.82 }))
    );
    storageBox.position.set(-0.03, 0.166, 0.24);
    storageBox.castShadow = true;

    const topLens = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.042, 0.045, 0.11, 20)),
      this.track(new THREE.MeshStandardMaterial({ color: 0x18181d, roughness: 0.35, metalness: 0.75 }))
    );
    topLens.position.set(-0.04, 2.19, -0.22);
    const topTray = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.08, 0.068, 0.05, 16)),
      this.track(new THREE.MeshStandardMaterial({ color: 0x6c6c74, roughness: 0.45 }))
    );
    topTray.position.set(-0.03, 2.16, 0.22);
    shelfGroup.add(storageBox, topLens, topTray);

    this.scene.add(shelfGroup);

    // 4 Real Articulated Hardcover Books on the middle shelf (world Y = 1.136)
    const bookZPositions = [-0.36, -0.12, 0.12, 0.36];
    const curvedPageGeo = this.track(new THREE.PlaneGeometry(0.195, 0.278, 10, 1));
    const posAttr = curvedPageGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const u = (posAttr.getX(i) + 0.0975) / 0.195;
      // Subtle paper arch bowing outward toward reader
      const arch = Math.sin(u * Math.PI) * 0.008;
      posAttr.setZ(i, arch);
    }
    curvedPageGeo.computeVertexNormals();

    BOOK_CHAPTER_LIST.forEach((chapter, idx) => {
      const bookRoot = new THREE.Group();
      const worldX = 2.28;
      const worldY = 1.136 + 0.15;
      const worldZ = -0.68 + bookZPositions[idx];
      bookRoot.position.set(worldX, worldY, worldZ);
      bookRoot.rotation.y = Math.PI / 2;

      const spineTex = this.track(makeBookSpineTexture(chapter.spineLabel));
      const coverMat = this.track(
        new THREE.MeshStandardMaterial({ color: 0x25252b, roughness: 0.72 })
      );
      const spineMat = this.track(
        new THREE.MeshStandardMaterial({ map: spineTex, roughness: 0.65 })
      );
      const paperBlockMat = this.track(
        new THREE.MeshStandardMaterial({ color: 0xcbc8bf, roughness: 0.9 })
      );

      const pageTexL = this.track(
        makeBookSpreadTexture(
          chapter.title,
          chapter.eyebrow,
          chapter.body,
          'left',
          `0${idx * 2 + 1}`
        )
      );
      const pageTexR = this.track(
        makeBookSpreadTexture(
          'NOTES & INDEX',
          'ARCHIVE MARGINALIA',
          chapter.highlights,
          'right',
          `0${idx * 2 + 2}`
        )
      );
      const pageMatL = this.track(
        new THREE.MeshStandardMaterial({
          map: pageTexL,
          emissiveMap: pageTexL,
          emissive: new THREE.Color(0xffffff),
          emissiveIntensity: 0.25,
          roughness: 0.94,
        })
      );
      const pageMatR = this.track(
        new THREE.MeshStandardMaterial({
          map: pageTexR,
          emissiveMap: pageTexR,
          emissive: new THREE.Color(0xffffff),
          emissiveIntensity: 0.25,
          roughness: 0.94,
        })
      );

      // Cloth spine + subtle purple bookmark ribbon
      const spineMesh = new THREE.Mesh(
        this.track(new THREE.BoxGeometry(0.052, 0.304, 0.014)),
        spineMat
      );
      spineMesh.position.set(0, 0, -0.11);

      const ribbon = new THREE.Mesh(
        this.track(new THREE.BoxGeometry(0.007, 0.055, 0.002)),
        this.track(new THREE.MeshStandardMaterial({ color: 0x9520fa, roughness: 0.7 }))
      );
      ribbon.position.set(0, -0.165, -0.102);
      ribbon.rotation.z = 0.08;

      // Left hardcover + stepped paper block + curved inner page plane
      const leftWing = new THREE.Group();
      leftWing.position.set(-0.023, 0, -0.11);
      const leftCover = new THREE.Mesh(
        this.track(new THREE.BoxGeometry(0.008, 0.304, 0.222)),
        coverMat
      );
      leftCover.position.set(-0.002, 0, 0.111);
      const leftPaperBlock = new THREE.Mesh(
        this.track(new THREE.BoxGeometry(0.015, 0.288, 0.208)),
        paperBlockMat
      );
      leftPaperBlock.position.set(0.009, 0, 0.107);
      const leftPageSurface = new THREE.Mesh(curvedPageGeo, pageMatL);
      leftPageSurface.rotation.y = Math.PI / 2;
      leftPageSurface.position.set(0.0175, 0, 0.107);
      leftWing.add(leftCover, leftPaperBlock, leftPageSurface);

      // Right hardcover + stepped paper block + curved inner page plane
      const rightWing = new THREE.Group();
      rightWing.position.set(0.023, 0, -0.11);
      const rightCover = new THREE.Mesh(
        this.track(new THREE.BoxGeometry(0.008, 0.304, 0.222)),
        coverMat
      );
      rightCover.position.set(0.002, 0, 0.111);
      const rightPaperBlock = new THREE.Mesh(
        this.track(new THREE.BoxGeometry(0.015, 0.288, 0.208)),
        paperBlockMat
      );
      rightPaperBlock.position.set(-0.009, 0, 0.107);
      const rightPageSurface = new THREE.Mesh(curvedPageGeo, pageMatR);
      rightPageSurface.rotation.y = -Math.PI / 2;
      rightPageSurface.position.set(-0.0175, 0, 0.107);
      rightWing.add(rightCover, rightPaperBlock, rightPageSurface);

      bookRoot.add(spineMesh, ribbon, leftWing, rightWing);
      this.scene.add(bookRoot);

      this.books.set(chapter.id, {
        chapterId: chapter.id,
        root: bookRoot,
        leftWing,
        rightWing,
        leftPageMat: pageMatL,
        rightPageMat: pageMatR,
        restPos: bookRoot.position.clone(),
        restQuat: bookRoot.quaternion.clone(),
        restScale: bookRoot.scale.clone(),
      });

      this.raycaster.register({
        id: `book:${chapter.id}`,
        meshes: [bookRoot],
        highlightMeshes: [spineMesh, leftCover, rightCover],
      });
    });
  }

  private buildDrawerCabinet(): void {
    const cabinet = new THREE.Group();
    cabinet.position.set(2.26, 0, 0.72);

    const cabWood = makeWoodGrainTextures('#242429', 'rgba(0,0,0,0.2)', 'rgba(255,255,255,0.03)');
    this.track(cabWood.map);
    this.track(cabWood.bumpMap);
    const brushedPullTex = this.track(makeBrushedMetalTexture('#c4c4cc'));

    const bodyMat = this.track(
      new THREE.MeshStandardMaterial({
        map: cabWood.map,
        bumpMap: cabWood.bumpMap,
        bumpScale: 0.006,
        roughness: 0.65,
        metalness: 0.22,
      })
    );
    const faceMat = this.track(
      new THREE.MeshStandardMaterial({
        map: cabWood.map,
        bumpMap: cabWood.bumpMap,
        bumpScale: 0.005,
        color: 0xc2c2cc,
        roughness: 0.56,
        metalness: 0.26,
      })
    );
    const handleMat = this.track(
      new THREE.MeshStandardMaterial({ map: brushedPullTex, roughness: 0.32, metalness: 0.82 })
    );

    const carcass = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.58, 0.86, 0.78)), bodyMat);
    carcass.position.y = 0.43;
    carcass.castShadow = true;
    carcass.receiveShadow = true;
    cabinet.add(carcass);

    const staticHighlightMeshes: THREE.Mesh[] = [carcass];

    // Lower 3 static drawers
    for (let i = 0; i < 3; i++) {
      const y = 0.14 + i * 0.195;
      const front = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.03, 0.165, 0.72)), faceMat);
      front.position.set(-0.295, y, 0);
      const handle = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.025, 0.022, 0.2)), handleMat);
      handle.position.set(-0.32, y + 0.02, 0);
      cabinet.add(front, handle);
      staticHighlightMeshes.push(front);
    }

    // Top movable drawer + 3 interactive documents inside
    this.topDrawerGroup = new THREE.Group();
    const topY = 0.14 + 3 * 0.195;
    const topFaceMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0x34343a, roughness: 0.52, metalness: 0.32 })
    );
    const topFront = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.03, 0.165, 0.72)), topFaceMat);
    topFront.position.set(-0.295, topY, 0);
    const topHandle = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.025, 0.022, 0.2)), handleMat);
    topHandle.position.set(-0.32, topY + 0.02, 0);
    const drawerTray = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.54, 0.072, 0.68)),
      this.track(new THREE.MeshStandardMaterial({ color: 0x1a1a1d, roughness: 0.8 }))
    );
    drawerTray.position.set(-0.03, topY - 0.035, 0);
    this.topDrawerGroup.add(topFront, topHandle, drawerTray);
    staticHighlightMeshes.push(topFront);

    // 3 Thin Collector Cards sitting clearly inside topDrawerGroup (front text + "takagiouo made" back)
    const cardBackTex = this.track(makeCardBackSignatureTexture());
    const cardEdgeMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0x222228, roughness: 0.68, metalness: 0.18 })
    );
    const cardBackMat = this.track(
      new THREE.MeshStandardMaterial({
        map: cardBackTex,
        emissiveMap: cardBackTex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.14,
        roughness: 0.84,
      })
    );

    const cardGeoFront = this.track(new THREE.PlaneGeometry(0.138, 0.196));
    const cardGeoCore = this.track(new THREE.BoxGeometry(0.138, 0.0018, 0.196));

    const docOffsets = [-0.215, 0, 0.215];
    DRAWER_DOCUMENT_LIST.forEach((doc, idx) => {
      const tex = this.track(makeFullDocumentCardTexture(doc.id));
      const frontMat = this.track(
        new THREE.MeshStandardMaterial({
          map: tex,
          emissiveMap: tex,
          emissive: new THREE.Color(0xffffff),
          emissiveIntensity: 0.24,
          roughness: 0.82,
        })
      );

      const cardGroup = new THREE.Group();
      const cardCore = new THREE.Mesh(cardGeoCore, cardEdgeMat);
      const frontFace = new THREE.Mesh(cardGeoFront, frontMat);
      frontFace.rotation.x = -Math.PI / 2;
      frontFace.position.y = 0.0011;

      const backFace = new THREE.Mesh(cardGeoFront, cardBackMat);
      backFace.rotation.x = Math.PI / 2;
      backFace.position.y = -0.0011;

      cardGroup.add(cardCore, frontFace, backFace);
      // Positioned forward in the open tray, well clear of cabinet lip, facing overhead drawer camera
      cardGroup.position.set(
        -0.145 + (idx === 1 ? -0.015 : 0.01),
        topY + 0.012 + idx * 0.002,
        docOffsets[idx]
      );
      cardGroup.rotation.y = -Math.PI / 2 + (idx - 1) * 0.08;
      this.topDrawerGroup.add(cardGroup);

      this.documents.set(doc.id, {
        docId: doc.id,
        group: cardGroup,
        restPos: cardGroup.position.clone(),
        restQuat: cardGroup.quaternion.clone(),
        restScale: cardGroup.scale.clone(),
      });

      this.raycaster.register({
        id: `doc:${doc.id}`,
        meshes: [cardGroup],
        highlightMeshes: [cardCore, frontFace],
      });
    });

    cabinet.add(this.topDrawerGroup);
    this.scene.add(cabinet);

    this.raycaster.register({
      id: 'drawer',
      meshes: [carcass, topFront, topHandle, drawerTray],
      highlightMeshes: staticHighlightMeshes,
    });
  }

  private buildCdPlayer(): void {
    const cdGroup = new THREE.Group();
    // Resting on top of Drawer Cabinet (height 0.86m), facing toward seated visitor
    cdGroup.position.set(2.22, 0.86, 0.72);
    cdGroup.rotation.y = -Math.PI / 2;

    const chassisMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0x1b1b21, roughness: 0.42, metalness: 0.65 })
    );
    const brushedMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0x7a7a85, roughness: 0.3, metalness: 0.85 })
    );
    const wellMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0x0f0f13, roughness: 0.88 })
    );

    const chassis = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.28, 0.044, 0.23)), chassisMat);
    chassis.position.y = 0.026;
    chassis.castShadow = true;
    chassis.receiveShadow = true;

    const rim = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.284, 0.006, 0.234)), brushedMat);
    rim.position.y = 0.049;

    const footGeo = this.track(new THREE.CylinderGeometry(0.012, 0.014, 0.006, 12));
    [
      [-0.11, -0.09],
      [0.11, -0.09],
      [-0.11, 0.09],
      [0.11, 0.09],
    ].forEach(([fx, fz]) => {
      const foot = new THREE.Mesh(footGeo, wellMat);
      foot.position.set(fx, 0.003, fz);
      cdGroup.add(foot);
    });

    // Recessed disc platter & spindle
    const discWell = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.09, 0.09, 0.004, 36)),
      wellMat
    );
    discWell.position.set(0, 0.05, -0.01);

    const spindle = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.011, 0.011, 0.012, 20)),
      brushedMat
    );
    spindle.position.set(0, 0.054, -0.01);

    // Spinning 3D CD disc with album artwork texture from Source/Music
    this.cdCoverCanvas = document.createElement('canvas');
    this.cdCoverCanvas.width = 512;
    this.cdCoverCanvas.height = 512;
    this.cdCoverTex = this.track(new THREE.CanvasTexture(this.cdCoverCanvas));
    this.cdCoverTex.anisotropy = 8;
    this.cdCoverTex.colorSpace = THREE.SRGBColorSpace;

    const firstTrack = MUSIC_TRACKS[0];
    if (firstTrack) {
      drawCdLabelCanvas(
        this.cdCoverCanvas.getContext('2d')!,
        firstTrack.coverSrc,
        firstTrack.title,
        () => {
          this.cdCoverTex.needsUpdate = true;
        }
      );
      this.cdCoverTex.needsUpdate = true;
    }

    this.cdDiscGroup = new THREE.Group();
    this.cdDiscGroup.position.set(0, 0.055, -0.01);
    const cdRim = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.08, 0.08, 0.0022, 48)),
      brushedMat
    );
    const cdArtMesh = new THREE.Mesh(
      this.track(new THREE.CircleGeometry(0.078, 48)),
      this.track(
        new THREE.MeshStandardMaterial({
          map: this.cdCoverTex,
          emissiveMap: this.cdCoverTex,
          emissive: new THREE.Color(0xffffff),
          emissiveIntensity: 0.25,
          roughness: 0.35,
          metalness: 0.15,
        })
      )
    );
    cdArtMesh.rotation.x = -Math.PI / 2;
    cdArtMesh.position.y = 0.0014;
    this.cdDiscGroup.add(cdRim, cdArtMesh);

    // Smoked transparent dust cover resting lightly above platter
    const lidMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xc8ccd6,
        transparent: true,
        opacity: 0.18,
        roughness: 0.12,
        metalness: 0.1,
      })
    );
    const lid = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.205, 0.003, 0.185)), lidMat);
    lid.position.set(0, 0.062, -0.01);

    // Front Mini OLED track status readout
    this.cdOledCanvas = document.createElement('canvas');
    this.cdOledCanvas.width = 512;
    this.cdOledCanvas.height = 128;
    drawCdOledCanvas(this.cdOledCanvas.getContext('2d')!, 0, false);
    this.cdOledTex = this.track(new THREE.CanvasTexture(this.cdOledCanvas));
    this.cdOledTex.anisotropy = 4;
    this.cdOledTex.colorSpace = THREE.SRGBColorSpace;
    const oledMesh = new THREE.Mesh(
      this.track(new THREE.PlaneGeometry(0.12, 0.026)),
      this.track(
        new THREE.MeshStandardMaterial({
          map: this.cdOledTex,
          emissiveMap: this.cdOledTex,
          emissive: new THREE.Color(0xffffff),
          emissiveIntensity: 0.85,
          roughness: 0.4,
        })
      )
    );
    oledMesh.position.set(-0.054, 0.027, 0.116);

    // Status LED (off/standby vs playing violet glow)
    this.cdLedMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x3a2b4a,
        emissive: new THREE.Color(0x9520fa),
        emissiveIntensity: 0.06,
      })
    );
    const statusLed = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.008, 0.008, 0.004)), this.cdLedMat);
    statusLed.position.set(-0.126, 0.027, 0.116);

    // 3 tactile transport buttons along the front-right top edge
    const btnGeo = this.track(new THREE.BoxGeometry(0.028, 0.007, 0.018));
    const btnPrevMat = this.track(new THREE.MeshStandardMaterial({ color: 0x52525c, roughness: 0.35, metalness: 0.75 }));
    const btnPlayMat = this.track(new THREE.MeshStandardMaterial({ color: 0x8e8e9c, roughness: 0.3, metalness: 0.8 }));
    const btnNextMat = this.track(new THREE.MeshStandardMaterial({ color: 0x52525c, roughness: 0.35, metalness: 0.75 }));

    const btnPrev = new THREE.Mesh(btnGeo, btnPrevMat);
    btnPrev.position.set(0.042, 0.054, 0.098);
    const btnPlay = new THREE.Mesh(btnGeo, btnPlayMat);
    btnPlay.position.set(0.076, 0.054, 0.098);
    const btnNext = new THREE.Mesh(btnGeo, btnNextMat);
    btnNext.position.set(0.11, 0.054, 0.098);
    this.cdButtons = { prev: btnPrev, play: btnPlay, next: btnNext };

    cdGroup.add(chassis, rim, discWell, spindle, this.cdDiscGroup, lid, oledMesh, statusLed, btnPrev, btnPlay, btnNext);
    this.scene.add(cdGroup);

    this.raycaster.register({
      id: 'cd_player',
      meshes: [chassis, rim, discWell, lid, this.cdDiscGroup, oledMesh, statusLed],
      highlightMeshes: [chassis, rim],
    });
    this.raycaster.register({
      id: 'cd:prev',
      meshes: [btnPrev],
      highlightMeshes: [btnPrev],
    });
    this.raycaster.register({
      id: 'cd:play',
      meshes: [btnPlay],
      highlightMeshes: [btnPlay],
    });
    this.raycaster.register({
      id: 'cd:next',
      meshes: [btnNext],
      highlightMeshes: [btnNext],
    });
  }

  private buildCoffeeBarAndWineCabinet(): void {
    const woodDark = makeWoodGrainTextures('#221f23', 'rgba(0,0,0,0.22)', 'rgba(255,255,255,0.035)');
    this.track(woodDark.map);
    this.track(woodDark.bumpMap);
    const woodMat = this.track(
      new THREE.MeshStandardMaterial({
        map: woodDark.map,
        bumpMap: woodDark.bumpMap,
        bumpScale: 0.007,
        roughness: 0.72,
      })
    );
    const chromeTex = this.track(makeBrushedMetalTexture('#b8b8c2'));
    const chromeMat = this.track(
      new THREE.MeshStandardMaterial({ map: chromeTex, roughness: 0.28, metalness: 0.85 })
    );
    const darkMetalTex = this.track(makeBrushedMetalTexture('#1a1a20'));
    const darkMetalMat = this.track(
      new THREE.MeshStandardMaterial({ map: darkMetalTex, roughness: 0.42, metalness: 0.75 })
    );
    const ceramicMat = this.track(new THREE.MeshStandardMaterial({ color: 0xe6e4de, roughness: 0.38 }));

    // A) Low Studio Credenza + Backdrop Prints directly behind the Monitor (z = -2.14)
    const credenza = new THREE.Group();
    credenza.position.set(-0.04, 0, -2.14);
    const credBody = new THREE.Mesh(this.track(new THREE.BoxGeometry(1.76, 0.56, 0.4)), woodMat);
    credBody.position.y = 0.28;
    credBody.castShadow = true;
    credBody.receiveShadow = true;
    credenza.add(credBody);

    for (let i = -3; i <= 3; i++) {
      const slat = new THREE.Mesh(
        this.track(new THREE.BoxGeometry(0.018, 0.44, 0.014)),
        darkMetalMat
      );
      slat.position.set(i * 0.14, 0.28, 0.205);
      credenza.add(slat);
    }

    // Rolled poster/blueprint tubes + art monographs resting on credenza behind monitor
    const tubeMat = this.track(new THREE.MeshStandardMaterial({ color: 0xd4d2cc, roughness: 0.88 }));
    for (let t = 0; t < 3; t++) {
      const tube = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.024, 0.024, 0.36, 12)), tubeMat);
      tube.rotation.z = Math.PI / 2;
      tube.rotation.y = (t - 1) * 0.12;
      tube.position.set(-0.56, 0.585 + (t === 2 ? 0.036 : 0), t * 0.045 - 0.04);
      credenza.add(tube);
    }
    const vase = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.048, 0.062, 0.18, 16)), darkMetalMat);
    vase.position.set(0.58, 0.65, 0.04);
    credenza.add(vase);

    // Warm architectural LED uplight grazing the front wall behind monitor
    const credGlow = new THREE.PointLight(0xffdcb2, 1.35, 2.6, 1.5);
    credGlow.position.set(0, 0.72, -2.24);
    this.scene.add(credenza, credGlow);

    // B) Tall Glass-Door Wine & Spirits Cabinet (酒柜) in front-right corner (2.24, 0, -2.14)
    const wineCab = new THREE.Group();
    wineCab.position.set(2.24, 0, -2.14);

    const wcBack = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.56, 1.88, 0.025)), woodMat);
    wcBack.position.set(0, 0.94, -0.195);
    const wcSideL = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.03, 1.88, 0.42)), woodMat);
    wcSideL.position.set(-0.265, 0.94, 0);
    const wcSideR = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.03, 1.88, 0.42)), woodMat);
    wcSideR.position.set(0.265, 0.94, 0);
    const wcTop = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.56, 0.035, 0.42)), woodMat);
    wcTop.position.set(0, 1.862, 0);
    const wcBot = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.56, 0.14, 0.42)), woodMat);
    wcBot.position.set(0, 0.07, 0);
    wineCab.add(wcBack, wcSideL, wcSideR, wcTop, wcBot);

    const wcShelfHeights = [0.54, 0.98, 1.42];
    for (const sy of wcShelfHeights) {
      const sh = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.50, 0.022, 0.36)), woodMat);
      sh.position.set(0, sy, -0.01);
      sh.castShadow = true;
      wineCab.add(sh);
    }

    // Warm internal showcase light illuminating bottles & crystal glassware
    const wineGlow = new THREE.PointLight(0xffcb8c, 2.4, 2.4, 1.4);
    wineGlow.position.set(0, 1.72, 0.05);
    wineCab.add(wineGlow);

    // Bottles across shelves (emerald glass, amber whiskey, dark matte sake)
    const bottleMats = [
      this.track(new THREE.MeshStandardMaterial({ color: 0x1c3526, roughness: 0.18, metalness: 0.1 })),
      this.track(new THREE.MeshStandardMaterial({ color: 0x5c3618, roughness: 0.18, metalness: 0.1 })),
      this.track(new THREE.MeshStandardMaterial({ color: 0x191920, roughness: 0.25, metalness: 0.25 })),
    ];
    const bottleSlots: [number, number, number, number][] = [
      [-0.16, 1.43, -0.06, 0],
      [-0.06, 1.43, 0.04, 1],
      [0.05, 1.43, -0.05, 2],
      [0.16, 1.43, 0.03, 0],
      [-0.14, 0.99, -0.02, 1],
      [-0.02, 0.99, 0.05, 0],
      [0.12, 0.99, -0.04, 2],
      [-0.12, 0.55, 0.02, 2],
      [0.04, 0.55, -0.04, 1],
    ];
    for (const [bx, by, bz, mIdx] of bottleSlots) {
      const bBody = new THREE.Mesh(
        this.track(new THREE.CylinderGeometry(0.032, 0.034, 0.19, 14)),
        bottleMats[mIdx % bottleMats.length]
      );
      bBody.position.set(bx, by + 0.095, bz);
      const bNeck = new THREE.Mesh(
        this.track(new THREE.CylinderGeometry(0.011, 0.015, 0.08, 12)),
        bottleMats[mIdx % bottleMats.length]
      );
      bNeck.position.set(bx, by + 0.22, bz);
      const bLabel = new THREE.Mesh(
        this.track(new THREE.CylinderGeometry(0.033, 0.033, 0.065, 14)),
        ceramicMat
      );
      bLabel.position.set(bx, by + 0.095, bz);
      wineCab.add(bBody, bNeck, bLabel);
    }

    // Crystal stem wine glasses on lower/middle shelves
    const glassStemMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xe6ecf5,
        transparent: true,
        opacity: 0.42,
        roughness: 0.08,
        metalness: 0.2,
      })
    );
    for (const gx of [0.14, 0.05, -0.15]) {
      const gy = gx < 0 ? 0.145 : 0.555;
      const foot = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.022, 0.024, 0.004, 12)), glassStemMat);
      foot.position.set(gx, gy + 0.002, 0.08);
      const stem = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.003, 0.003, 0.065, 8)), glassStemMat);
      stem.position.set(gx, gy + 0.035, 0.08);
      const bowl = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.026, 0.012, 0.058, 14, 1, true)), glassStemMat);
      bowl.position.set(gx, gy + 0.088, 0.08);
      wineCab.add(foot, stem, bowl);
    }

    // Smoked glass doors with slim brushed handles
    const wcGlassDoor = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.50, 1.69, 0.008)),
      this.track(
        new THREE.MeshStandardMaterial({
          color: 0xaab2c0,
          transparent: true,
          opacity: 0.16,
          roughness: 0.08,
          metalness: 0.15,
        })
      )
    );
    wcGlassDoor.position.set(0, 0.99, 0.205);
    const wcHandle = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.012, 0.22, 0.022)), chromeMat);
    wcHandle.position.set(-0.21, 0.96, 0.218);
    wineCab.add(wcGlassDoor, wcHandle);
    this.scene.add(wineCab);

    // C) Coffee Bar Counter Table (咖啡吧台桌) at (1.42, 0, -2.10)
    const counter = new THREE.Group();
    counter.position.set(1.42, 0, -2.10);

    const counterTop = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.94, 0.038, 0.48)), woodMat);
    counterTop.position.set(0, 0.781, 0);
    counterTop.castShadow = true;
    counterTop.receiveShadow = true;

    const lowerShelf = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.88, 0.022, 0.42)), woodMat);
    lowerShelf.position.set(0, 0.24, 0);
    lowerShelf.receiveShadow = true;

    const legGeo = this.track(new THREE.BoxGeometry(0.032, 0.76, 0.032));
    [
      [-0.43, -0.20],
      [0.43, -0.20],
      [-0.43, 0.20],
      [0.43, 0.20],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, darkMetalMat);
      leg.position.set(lx, 0.38, lz);
      leg.castShadow = true;
      counter.add(leg);
    });

    // Lower shelf bean bag & spare ceramic plate stack
    const beanBag = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.14, 0.18, 0.08)),
      this.track(new THREE.MeshStandardMaterial({ color: 0x3b2d22, roughness: 0.88 }))
    );
    beanBag.position.set(-0.24, 0.34, 0.02);
    beanBag.rotation.y = 0.22;
    const spareStack = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.08, 0.08, 0.05, 16)),
      ceramicMat
    );
    spareStack.position.set(0.22, 0.276, 0);
    counter.add(counterTop, lowerShelf, beanBag, spareStack);
    this.scene.add(counter);

    // Countertop cups, bean canister, carafe & espresso bar accessories
    const cupStack1 = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.034, 0.030, 0.062, 16)), ceramicMat);
    cupStack1.position.set(1.12, 0.831, -2.06);
    const cupStack2 = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.034, 0.030, 0.062, 16)), ceramicMat);
    cupStack2.position.set(1.12, 0.892, -2.06);
    const canister = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.048, 0.048, 0.13, 18)), darkMetalMat);
    canister.position.set(1.76, 0.865, -2.14);
    const carafe = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.036, 0.052, 0.14, 16)),
      glassStemMat
    );
    carafe.position.set(1.76, 0.87, -1.96);
    const saucerRest = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.052, 0.044, 0.008, 18)), darkMetalMat);
    saucerRest.position.set(1.24, 0.804, -1.96);
    this.scene.add(cupStack1, cupStack2, canister, carafe, saucerRest);

    // D) 3D Espresso Coffee Machine (咖啡机, OBJ-10: coffee_machine) at (1.50, 0.80, -2.08)
    // Dedicated materials so raycast hover highlights ONLY the espresso machine
    const espBodyMat = this.track(
      new THREE.MeshStandardMaterial({ map: darkMetalTex, roughness: 0.42, metalness: 0.75 })
    );
    const espChromeMat = this.track(
      new THREE.MeshStandardMaterial({ map: chromeTex, roughness: 0.28, metalness: 0.85 })
    );
    const espressoGroup = new THREE.Group();
    espressoGroup.position.set(1.50, 0.80, -2.08);

    const espBody = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.26, 0.30, 0.25)), espBodyMat);
    espBody.position.set(0, 0.15, -0.02);
    espBody.castShadow = true;

    const espTopChrome = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.25, 0.018, 0.23)), espChromeMat);
    espTopChrome.position.set(0, 0.308, -0.02);

    const dripTray = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.24, 0.028, 0.14)), espChromeMat);
    dripTray.position.set(0, 0.014, 0.115);

    const groupHead = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.044, 0.04, 0.055, 18)), espChromeMat);
    groupHead.position.set(0, 0.21, 0.105);

    const pfBasket = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.034, 0.030, 0.028, 16)), espChromeMat);
    pfBasket.position.set(0, 0.175, 0.105);
    const pfHandle = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.011, 0.014, 0.12, 10)), woodMat);
    pfHandle.rotation.x = Math.PI / 2;
    pfHandle.position.set(0, 0.175, 0.175);

    const gauge = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.024, 0.024, 0.01, 16)), ceramicMat);
    gauge.rotation.x = Math.PI / 2;
    gauge.position.set(-0.072, 0.245, 0.108);

    const brewLedMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x3b2a4d,
        emissive: new THREE.Color(0x9520fa),
        emissiveIntensity: 0.22,
      })
    );
    const brewLed = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.018, 0.012, 0.008)), brewLedMat);
    brewLed.position.set(0.075, 0.248, 0.108);

    // Inverted warmer cup on top of espresso machine
    const warmerCup = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.028, 0.032, 0.054, 16)), ceramicMat);
    warmerCup.position.set(-0.05, 0.344, -0.02);

    espressoGroup.add(
      espBody,
      espTopChrome,
      dripTray,
      groupHead,
      pfBasket,
      pfHandle,
      gauge,
      brewLed,
      warmerCup
    );
    this.scene.add(espressoGroup);

    // E) Static Ceramic Espresso Cup resting peacefully on the Drinking Zone Bistro Coaster
    const bistroCupGroup = new THREE.Group();
    bistroCupGroup.position.set(1.74, 0.696, -1.48);

    const hCupWall = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.035, 0.028, 0.068, 18, 1, true)),
      ceramicMat
    );
    hCupWall.position.y = 0.034;
    hCupWall.castShadow = true;
    const hCupBot = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.028, 0.028, 0.008, 18)), ceramicMat);
    hCupBot.position.y = 0.004;
    const hCupHandle = new THREE.Mesh(
      this.track(new THREE.TorusGeometry(0.018, 0.0045, 8, 14, Math.PI)),
      ceramicMat
    );
    hCupHandle.rotation.z = -Math.PI / 2;
    hCupHandle.position.set(0.032, 0.036, 0);
    const brewedCoffee = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.031, 0.026, 0.044, 16)),
      this.track(new THREE.MeshStandardMaterial({ color: 0x3b2214, roughness: 0.28 }))
    );
    brewedCoffee.position.y = 0.028;

    bistroCupGroup.add(hCupWall, hCupBot, hCupHandle, brewedCoffee);
    this.scene.add(bistroCupGroup);

    // F) Drinking Zone Bistro Table + Coaster + Interactive Cafe Stool (OBJ-09: stool)
    const bistro = new THREE.Group();
    bistro.position.set(1.78, 0, -1.48);

    const bistroTop = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.22, 0.22, 0.028, 24)), woodMat);
    bistroTop.position.y = 0.676;
    bistroTop.castShadow = true;
    bistroTop.receiveShadow = true;
    const bistroStem = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.024, 0.028, 0.66, 14)), darkMetalMat);
    bistroStem.position.y = 0.335;
    bistroStem.castShadow = true;
    const bistroBase = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.16, 0.17, 0.016, 20)), darkMetalMat);
    bistroBase.position.y = 0.008;
    const bistroCoaster = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.052, 0.052, 0.006, 18)),
      this.track(new THREE.MeshStandardMaterial({ color: 0x16161b, roughness: 0.85 }))
    );
    bistroCoaster.position.set(-0.04, 0.693, 0);
    const waterGlass = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.028, 0.024, 0.088, 16)),
      glassStemMat
    );
    waterGlass.position.set(0.08, 0.734, -0.06);
    bistro.add(bistroTop, bistroStem, bistroBase, bistroCoaster, waterGlass);
    this.scene.add(bistro);

    // Interactive Cafe Stool (凳子) beside drinking bistro table
    const stoolGroup = new THREE.Group();
    stoolGroup.position.set(1.36, 0, -1.38);

    const stoolSeatFabric = makeFabricTextures('#202026', false);
    this.track(stoolSeatFabric.map);
    this.track(stoolSeatFabric.bumpMap);
    const stoolPad = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.175, 0.17, 0.055, 24)),
      this.track(
        new THREE.MeshStandardMaterial({
          map: stoolSeatFabric.map,
          bumpMap: stoolSeatFabric.bumpMap,
          bumpScale: 0.007,
          roughness: 0.88,
        })
      )
    );
    stoolPad.position.y = 0.535;
    stoolPad.castShadow = true;
    stoolPad.receiveShadow = true;

    const stoolCollarMat = this.track(
      new THREE.MeshStandardMaterial({
        map: woodDark.map,
        bumpMap: woodDark.bumpMap,
        bumpScale: 0.007,
        roughness: 0.72,
      })
    );
    const stoolCollar = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.165, 0.165, 0.02, 24)), stoolCollarMat);
    stoolCollar.position.y = 0.50;
    const stoolRing = new THREE.Mesh(this.track(new THREE.TorusGeometry(0.145, 0.009, 10, 24)), chromeMat);
    stoolRing.rotation.x = Math.PI / 2;
    stoolRing.position.y = 0.18;
    stoolGroup.add(stoolPad, stoolCollar, stoolRing);

    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2 + Math.PI / 4;
      const leg = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.013, 0.011, 0.50, 10)), darkMetalMat);
      leg.position.set(Math.cos(ang) * 0.135, 0.25, Math.sin(ang) * 0.135);
      leg.rotation.z = -Math.cos(ang) * 0.11;
      leg.rotation.x = Math.sin(ang) * 0.11;
      leg.castShadow = true;
      stoolGroup.add(leg);
    }
    this.scene.add(stoolGroup);

    this.raycaster.register({
      id: 'stool',
      meshes: [stoolGroup],
      highlightMeshes: [stoolPad, stoolCollar],
    });
  }

  private buildDoorAndMirror(): void {
    const doorGroup = new THREE.Group();
    doorGroup.position.set(0.86, 0, 2.38);

    const doorWood = makeWoodGrainTextures('#222227', 'rgba(0,0,0,0.2)', 'rgba(255,255,255,0.03)');
    this.track(doorWood.map);
    this.track(doorWood.bumpMap);
    const doorHandleTex = this.track(makeBrushedMetalTexture('#cfcfd8'));

    const frameMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0x16161a, roughness: 0.72 })
    );
    const slabMat = this.track(
      new THREE.MeshStandardMaterial({
        map: doorWood.map,
        bumpMap: doorWood.bumpMap,
        bumpScale: 0.006,
        roughness: 0.72,
      })
    );
    const handleMat = this.track(
      new THREE.MeshStandardMaterial({ map: doorHandleTex, roughness: 0.28, metalness: 0.85 })
    );

    const frameTop = new THREE.Mesh(this.track(new THREE.BoxGeometry(1.04, 0.06, 0.08)), frameMat);
    frameTop.position.set(0, 2.16, 0);
    const frameL = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.06, 2.16, 0.08)), frameMat);
    frameL.position.set(-0.49, 1.08, 0);
    const frameR = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.06, 2.16, 0.08)), frameMat);
    frameR.position.set(0.49, 1.08, 0);

    // Pivot door slab around right hinge
    this.doorSlabGroup = new THREE.Group();
    this.doorSlabGroup.position.set(0.46, 0, 0.01);
    const slab = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.92, 2.12, 0.045)), slabMat);
    slab.position.set(-0.46, 1.06, 0);
    slab.receiveShadow = true;

    const handle = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.12, 0.022, 0.055)), handleMat);
    handle.position.set(-0.8, 1.0, -0.04);
    this.doorSlabGroup.add(slab, handle);

    this.doorStripMat = this.track(
      new THREE.MeshBasicMaterial({ color: 0x9520fa, transparent: true, opacity: 0.55 })
    );
    const thresholdGlow = new THREE.Mesh(
      this.track(new THREE.PlaneGeometry(0.9, 0.015)),
      this.doorStripMat
    );
    thresholdGlow.rotation.y = Math.PI;
    thresholdGlow.position.set(0, 0.008, -0.02);

    doorGroup.add(frameTop, frameL, frameR, this.doorSlabGroup, thresholdGlow);
    this.scene.add(doorGroup);

    this.raycaster.register({
      id: 'door',
      meshes: [doorGroup],
      highlightMeshes: [slab, handle],
    });

    const mirrorGroup = new THREE.Group();
    mirrorGroup.position.set(-0.92, 1.44, 2.37);
    const mirrorFrame = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.84, 1.36, 0.035)),
      frameMat
    );
    const mirrorGlass = new THREE.Mesh(
      this.track(new THREE.PlaneGeometry(0.76, 1.28)),
      this.track(
        new THREE.MeshStandardMaterial({
          color: 0x15151a,
          roughness: 0.08,
          metalness: 0.92,
        })
      )
    );
    mirrorGlass.rotation.y = Math.PI;
    mirrorGlass.position.z = -0.02;
    mirrorGroup.add(mirrorFrame, mirrorGlass);
    this.scene.add(mirrorGroup);
  }

  private buildLivedInStudioProps(): void {
    const brushedTex = this.track(makeBrushedMetalTexture('#202026'));
    const woodShelfTex = makeWoodGrainTextures('#25252b', 'rgba(0,0,0,0.18)', 'rgba(255,255,255,0.035)');
    this.track(woodShelfTex.map);
    this.track(woodShelfTex.bumpMap);

    // 1. Woven charcoal area rug anchoring desk & chair
    const rugTex = makeFabricTextures('#1d1d23', true);
    this.track(rugTex.map);
    this.track(rugTex.bumpMap);
    const rug = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(2.02, 0.008, 1.62)),
      this.track(
        new THREE.MeshStandardMaterial({
          map: rugTex.map,
          bumpMap: rugTex.bumpMap,
          bumpScale: 0.009,
          roughness: 0.94,
        })
      )
    );
    rug.position.set(0, 0.004, -0.32);
    rug.receiveShadow = true;
    this.scene.add(rug);

    // 2. Matte Workstation PC Tower tucked beside left desk leg
    const pcGroup = new THREE.Group();
    pcGroup.position.set(-0.75, 0.24, -1.24);
    const pcChassis = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.21, 0.44, 0.42)),
      this.track(new THREE.MeshStandardMaterial({ map: brushedTex, roughness: 0.46, metalness: 0.62 }))
    );
    pcChassis.castShadow = true;
    pcChassis.receiveShadow = true;
    const pcFrontGrill = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.18, 0.38, 0.015)),
      this.track(new THREE.MeshStandardMaterial({ color: 0x111115, roughness: 0.85 }))
    );
    pcFrontGrill.position.set(0, -0.01, 0.212);
    const pcLedStrip = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.06, 0.006, 0.005)),
      this.track(new THREE.MeshBasicMaterial({ color: 0x9520fa }))
    );
    pcLedStrip.position.set(0, 0.19, 0.215);
    pcGroup.add(pcChassis, pcFrontGrill, pcLedStrip);
    this.scene.add(pcGroup);

    // 3. Cylindrical wastebasket & crumpled sketch paper balls
    const binGroup = new THREE.Group();
    binGroup.position.set(-1.22, 0, -0.94);
    const binShell = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.135, 0.11, 0.29, 18, 1, true)),
      this.track(new THREE.MeshStandardMaterial({ color: 0x1c1c22, roughness: 0.6, metalness: 0.45, side: THREE.DoubleSide }))
    );
    binShell.position.y = 0.145;
    binShell.castShadow = true;
    const binBottom = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.11, 0.11, 0.01, 18)),
      this.track(new THREE.MeshStandardMaterial({ color: 0x15151a, roughness: 0.8 }))
    );
    binBottom.position.y = 0.005;
    const paperMat = this.track(new THREE.MeshStandardMaterial({ color: 0xd0cec6, roughness: 0.92 }));
    const ball1 = new THREE.Mesh(this.track(new THREE.DodecahedronGeometry(0.032, 0)), paperMat);
    ball1.position.set(-0.025, 0.042, 0.02);
    const ball2 = new THREE.Mesh(this.track(new THREE.DodecahedronGeometry(0.028, 0)), paperMat);
    ball2.position.set(0.03, 0.038, -0.02);
    binGroup.add(binShell, binBottom, ball1, ball2);
    this.scene.add(binGroup);

    // 4. Sculptural monochrome corner planter + indoor broadleaf plant
    const plantGroup = new THREE.Group();
    plantGroup.position.set(-2.14, 0, -1.96);
    const planter = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.17, 0.135, 0.34, 20)),
      this.track(new THREE.MeshStandardMaterial({ color: 0x2d2d34, roughness: 0.72 }))
    );
    planter.position.y = 0.17;
    planter.castShadow = true;
    planter.receiveShadow = true;
    const soil = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.16, 0.16, 0.02, 18)),
      this.track(new THREE.MeshStandardMaterial({ color: 0x141312, roughness: 0.96 }))
    );
    soil.position.y = 0.335;
    plantGroup.add(planter, soil);

    const stemMat = this.track(new THREE.MeshStandardMaterial({ color: 0x242822, roughness: 0.85 }));
    const leafMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0x28322a, roughness: 0.62, side: THREE.DoubleSide })
    );
    const leafGeo = this.track(new THREE.ConeGeometry(0.075, 0.24, 5));
    const leafSpecs: [number, number, number, number, number][] = [
      [0, 0.58, 0, 0.28, 0.1],
      [-0.08, 0.52, 0.08, 0.58, 0.9],
      [0.09, 0.55, 0.06, 0.52, -0.8],
      [-0.06, 0.48, -0.09, -0.54, 0.5],
      [0.08, 0.50, -0.08, -0.48, -0.6],
      [0.01, 0.68, 0.02, 0.18, -0.2],
    ];
    for (const [lx, ly, lz, rx, rz] of leafSpecs) {
      const stem = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.008, 0.011, 0.28, 6)), stemMat);
      stem.position.set(lx * 0.5, 0.44, lz * 0.5);
      stem.rotation.set(rx * 0.6, 0, rz * 0.6);
      const leaf = new THREE.Mesh(leafGeo, leafMat);
      leaf.position.set(lx, ly, lz);
      leaf.scale.set(1, 1, 0.28);
      leaf.rotation.set(rx + 0.55, rz, rz);
      leaf.castShadow = true;
      plantGroup.add(stem, leaf);
    }
    this.scene.add(plantGroup);

    // 5. Front wall floating shelf + vinyl sleeve & analog camera + acoustic wall slats
    const shelfMat = this.track(
      new THREE.MeshStandardMaterial({
        map: woodShelfTex.map,
        bumpMap: woodShelfTex.bumpMap,
        bumpScale: 0.006,
        roughness: 0.75,
      })
    );
    const wallShelf = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.86, 0.028, 0.22)), shelfMat);
    wallShelf.position.set(-1.52, 1.56, -2.28);
    wallShelf.castShadow = true;

    const vinyl1 = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.28, 0.28, 0.012)),
      this.track(new THREE.MeshStandardMaterial({ color: 0x2c2c34, roughness: 0.65 }))
    );
    vinyl1.position.set(-1.74, 1.71, -2.33);
    vinyl1.rotation.y = 0.1;

    const vinylAccent = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.22, 0.22, 0.014)),
      this.track(new THREE.MeshStandardMaterial({ color: 0x3b3545, roughness: 0.68 }))
    );
    vinylAccent.position.set(-1.66, 1.68, -2.31);
    vinylAccent.rotation.y = -0.08;

    const camBody = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.115, 0.068, 0.048)),
      this.track(new THREE.MeshStandardMaterial({ map: brushedTex, roughness: 0.38, metalness: 0.72 }))
    );
    camBody.position.set(-1.26, 1.608, -2.27);
    camBody.rotation.y = 0.22;
    const camLens = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.024, 0.026, 0.036, 16)),
      this.track(new THREE.MeshStandardMaterial({ color: 0x131317, roughness: 0.25, metalness: 0.85 }))
    );
    camLens.rotation.x = Math.PI / 2;
    camLens.position.set(-1.255, 1.606, -2.238);
    camLens.rotation.z = 0.22;
    this.scene.add(wallShelf, vinyl1, vinylAccent, camBody, camLens);

    // Acoustic wood slat accent panel on front-right wall + power strip along floorboard
    const slatGroup = new THREE.Group();
    slatGroup.position.set(1.52, 1.48, -2.375);
    const backing = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.96, 1.62, 0.016)),
      this.track(new THREE.MeshStandardMaterial({ color: 0x151519, roughness: 0.94 }))
    );
    slatGroup.add(backing);
    for (let i = 0; i < 12; i++) {
      const slat = new THREE.Mesh(
        this.track(new THREE.BoxGeometry(0.036, 1.62, 0.024)),
        shelfMat
      );
      slat.position.set(-0.44 + i * 0.08, 0, 0.01);
      slat.castShadow = true;
      slatGroup.add(slat);
    }
    this.scene.add(slatGroup);

    // Rear wall minimalist analog clock + framed contact sheet
    const clockGroup = new THREE.Group();
    clockGroup.position.set(-0.04, 2.38, 2.37);
    const clockRim = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.16, 0.16, 0.028, 28)),
      this.track(new THREE.MeshStandardMaterial({ map: brushedTex, roughness: 0.35, metalness: 0.75 }))
    );
    clockRim.rotation.x = Math.PI / 2;
    const clockFace = new THREE.Mesh(
      this.track(new THREE.CircleGeometry(0.142, 28)),
      this.track(new THREE.MeshStandardMaterial({ color: 0x26262e, roughness: 0.82 }))
    );
    clockFace.rotation.y = Math.PI;
    clockFace.position.z = -0.016;
    const handH = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.008, 0.072, 0.004)),
      this.track(new THREE.MeshStandardMaterial({ color: 0xe6e6ec }))
    );
    handH.position.set(0.018, 0.024, -0.019);
    handH.rotation.z = -0.7;
    const handM = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.005, 0.105, 0.004)),
      this.track(new THREE.MeshBasicMaterial({ color: 0x9520fa }))
    );
    handM.position.set(-0.028, 0.032, -0.02);
    handM.rotation.z = 0.65;
    clockGroup.add(clockRim, clockFace, handH, handM);
    this.scene.add(clockGroup);

    // Wall power strip tucked cleanly on floor under left wall behind desk
    const powerStrip = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.28, 0.024, 0.065)),
      this.track(new THREE.MeshStandardMaterial({ color: 0x1b1b20, roughness: 0.6 }))
    );
    powerStrip.position.set(-1.32, 0.014, -2.22);
    const stripLed = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.01, 0.006, 0.01)),
      this.track(new THREE.MeshBasicMaterial({ color: 0x9520fa }))
    );
    stripLed.position.set(-1.42, 0.027, -2.22);
    this.scene.add(powerStrip, stripLed);
  }

  public setMonitorActive(active: boolean): void {
    gsap.to(this.monitorScreenMat, {
      emissiveIntensity: active ? 1.15 : 0.85,
      duration: 0.35,
      ease: 'power2.out',
    });
  }

  public updateMonitorScreenTexture(snap: MonitorScreenSnapshot): void {
    const ctx = this.monitorCanvas.getContext('2d');
    if (!ctx) return;
    drawMonitorDesktopToCanvas(ctx, snap, () => {
      this.monitorTex.needsUpdate = true;
    });
    this.monitorTex.needsUpdate = true;
  }

  public hasIsolatedFocus(): boolean {
    return this.isolatedEntry !== null;
  }

  private isolateForFocus(obj: THREE.Object3D): void {
    if (this.isolatedEntry && this.isolatedEntry.obj !== obj) {
      this.restoreIsolatedFocus();
    }
    if (!this.isolatedEntry) {
      const originalParent = obj.parent ?? this.scene;
      this.isolatedEntry = { obj, originalParent };
      this.inspectScene.attach(obj);
    }
  }

  private restoreIsolatedFocus(): void {
    if (!this.isolatedEntry) return;
    const { obj, originalParent } = this.isolatedEntry;
    originalParent.attach(obj);
    this.isolatedEntry = null;
  }

  public rotateInspectObject(
    kind: 'poster' | 'doc',
    id: string,
    deltaX: number,
    deltaY: number
  ): void {
    const target: THREE.Object3D | undefined =
      kind === 'poster'
        ? this.posters.get(id)?.group
        : this.documents.get(id as DrawerDocumentId)?.group;
    if (!target) return;

    const qYaw = new THREE.Quaternion().setFromAxisAngle(
      new THREE.Vector3(0, 1, 0),
      deltaX * 0.0085
    );
    const qPitch = new THREE.Quaternion().setFromAxisAngle(
      new THREE.Vector3(1, 0, 0),
      deltaY * 0.0065
    );
    target.quaternion.premultiply(qYaw).premultiply(qPitch);
  }

  public zoomInspectObject(kind: 'poster' | 'doc', id: string, deltaY: number): void {
    const target: THREE.Object3D | undefined =
      kind === 'poster'
        ? this.posters.get(id)?.group
        : this.documents.get(id as DrawerDocumentId)?.group;
    if (!target) return;

    const next = THREE.MathUtils.clamp(
      target.scale.x - deltaY * 0.0008,
      kind === 'poster' ? 0.9 : 1.0,
      2.2
    );
    target.scale.setScalar(next);
  }

  public getMonitorScreenViewportRect(
    camera: THREE.Camera,
    domElement: HTMLElement
  ): ViewportRect {
    const rect = domElement.getBoundingClientRect();
    this.monitorScreenMesh.updateWorldMatrix(true, false);

    // Local corners of 0.69 x 0.38 plane
    const halfW = 0.345;
    const halfH = 0.19;
    const corners = [
      new THREE.Vector3(-halfW, halfH, 0),
      new THREE.Vector3(halfW, halfH, 0),
      new THREE.Vector3(-halfW, -halfH, 0),
      new THREE.Vector3(halfW, -halfH, 0),
    ];

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    for (const c of corners) {
      c.applyMatrix4(this.monitorScreenMesh.matrixWorld).project(camera);
      const sx = rect.left + ((c.x + 1) * 0.5) * rect.width;
      const sy = rect.top + ((1 - c.y) * 0.5) * rect.height;
      minX = Math.min(minX, sx);
      maxX = Math.max(maxX, sx);
      minY = Math.min(minY, sy);
      maxY = Math.max(maxY, sy);
    }

    return {
      x: minX,
      y: minY,
      width: Math.max(40, maxX - minX),
      height: Math.max(30, maxY - minY),
    };
  }

  public getPosterWorldPosition(workId: string): THREE.Vector3 | null {
    const p = this.posters.get(workId);
    return p ? p.restPos.clone() : null;
  }

  public async detachPoster(workId: string, camera: THREE.Camera): Promise<void> {
    const poster = this.posters.get(workId);
    if (!poster) return;

    this.isolateForFocus(poster.group);
    camera.updateMatrixWorld();
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
    const targetPos = camera.position
      .clone()
      .addScaledVector(forward, 0.96)
      .addScaledVector(up, 0.05);
    const targetQuat = camera.quaternion.clone();
    const startQuat = poster.group.quaternion.clone();
    const state = { t: 0 };

    await new Promise<void>((resolve) => {
      gsap
        .timeline({ onComplete: resolve })
        .to(
          poster.group.position,
          {
            x: targetPos.x,
            y: targetPos.y,
            z: targetPos.z,
            duration: 0.72,
            ease: 'power3.out',
          },
          0
        )
        .to(
          poster.group.scale,
          { x: 1.35, y: 1.35, z: 1.35, duration: 0.72, ease: 'power3.out' },
          0
        )
        .to(
          state,
          {
            t: 1,
            duration: 0.72,
            ease: 'power3.out',
            onUpdate: () => {
              poster.group.quaternion.slerpQuaternions(startQuat, targetQuat, state.t);
            },
          },
          0
        );
    });
  }

  public async returnPoster(workId: string): Promise<void> {
    const poster = this.posters.get(workId);
    if (!poster) return;

    const startQuat = poster.group.quaternion.clone();
    const state = { t: 0 };

    await new Promise<void>((resolve) => {
      gsap
        .timeline({
          onComplete: () => {
            this.restoreIsolatedFocus();
            resolve();
          },
        })
        .to(
          poster.group.position,
          {
            x: poster.restPos.x,
            y: poster.restPos.y,
            z: poster.restPos.z,
            duration: 0.58,
            ease: 'power3.inOut',
          },
          0
        )
        .to(
          poster.group.scale,
          {
            x: poster.restScale.x,
            y: poster.restScale.y,
            z: poster.restScale.z,
            duration: 0.58,
            ease: 'power3.inOut',
          },
          0
        )
        .to(
          state,
          {
            t: 1,
            duration: 0.58,
            ease: 'power3.inOut',
            onUpdate: () => {
              poster.group.quaternion.slerpQuaternions(startQuat, poster.restQuat, state.t);
            },
          },
          0
        );
    });
  }

  public getBookWorldPosition(chapterId: BookChapterId): THREE.Vector3 | null {
    const b = this.books.get(chapterId);
    return b ? b.restPos.clone() : null;
  }

  public async pullAndOpenBook(chapterId: BookChapterId, camera: THREE.Camera): Promise<void> {
    const book = this.books.get(chapterId);
    if (!book) return;

    this.isolateForFocus(book.root);
    camera.updateMatrixWorld();
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
    const pullOutPos = book.restPos.clone().add(new THREE.Vector3(-0.36, 0, 0));
    const frontPos = camera.position
      .clone()
      .addScaledVector(forward, 0.44)
      .addScaledVector(up, 0.02);
    const lightPos = camera.position
      .clone()
      .addScaledVector(forward, 0.18)
      .addScaledVector(up, 0.16);
    this.bookReadingLight.position.copy(lightPos);

    const openQuat = camera.quaternion.clone();
    const startQuat = book.root.quaternion.clone();
    const state = { t: 0 };

    await new Promise<void>((resolve) => {
      gsap
        .timeline({ onComplete: resolve })
        .to(this.bookReadingLight, { intensity: 1.35, duration: 0.5, ease: 'power2.out' }, 0.2)
        .to(book.root.position, {
          x: pullOutPos.x,
          y: pullOutPos.y,
          z: pullOutPos.z,
          duration: 0.26,
          ease: 'power2.out',
        })
        .to(book.root.position, {
          x: frontPos.x,
          y: frontPos.y,
          z: frontPos.z,
          duration: 0.48,
          ease: 'power3.out',
        })
        .to(
          state,
          {
            t: 1,
            duration: 0.52,
            ease: 'power3.out',
            onUpdate: () => {
              book.root.quaternion.slerpQuaternions(startQuat, openQuat, state.t);
            },
          },
          '<'
        )
        .to(
          book.leftWing.rotation,
          { y: -1.38, duration: 0.44, ease: 'power2.inOut' },
          '-=0.22'
        )
        .to(
          book.rightWing.rotation,
          { y: 1.38, duration: 0.44, ease: 'power2.inOut' },
          '<'
        );
    });
  }

  public setBookDisplayedChapter(
    openBookId: BookChapterId,
    displayChapterId: BookChapterId
  ): void {
    const book = this.books.get(openBookId);
    const idx = BOOK_CHAPTER_LIST.findIndex((c) => c.id === displayChapterId);
    const chapter = BOOK_CHAPTER_LIST[idx];
    if (!book || !chapter) return;

    const oldL = book.leftPageMat.map;
    const oldR = book.rightPageMat.map;

    const nextL = this.track(
      makeBookSpreadTexture(
        chapter.title,
        chapter.eyebrow,
        chapter.body,
        'left',
        `0${idx * 2 + 1}`
      )
    );
    const nextR = this.track(
      makeBookSpreadTexture(
        'NOTES & INDEX',
        'ARCHIVE MARGINALIA',
        chapter.highlights,
        'right',
        `0${idx * 2 + 2}`
      )
    );

    book.leftPageMat.map = nextL;
    book.leftPageMat.emissiveMap = nextL;
    book.leftPageMat.needsUpdate = true;
    book.rightPageMat.map = nextR;
    book.rightPageMat.emissiveMap = nextR;
    book.rightPageMat.needsUpdate = true;
    oldL?.dispose();
    oldR?.dispose();

    // Subtle 3D page-turn flutter
    gsap
      .timeline()
      .to(book.rightWing.rotation, { y: 1.05, duration: 0.14, ease: 'power2.out' })
      .to(book.rightWing.rotation, { y: 1.38, duration: 0.22, ease: 'power2.inOut' });
  }

  public async returnBook(chapterId: BookChapterId): Promise<void> {
    const book = this.books.get(chapterId);
    if (!book) return;

    const startQuat = book.root.quaternion.clone();
    const state = { t: 0 };

    await new Promise<void>((resolve) => {
      gsap
        .timeline({
          onComplete: () => {
            this.restoreIsolatedFocus();
            resolve();
          },
        })
        .to(this.bookReadingLight, { intensity: 0, duration: 0.35, ease: 'power2.out' }, 0)
        .to(book.leftWing.rotation, { y: 0, duration: 0.3, ease: 'power2.inOut' }, 0)
        .to(book.rightWing.rotation, { y: 0, duration: 0.3, ease: 'power2.inOut' }, 0)
        .to(
          book.root.position,
          {
            x: book.restPos.x,
            y: book.restPos.y,
            z: book.restPos.z,
            duration: 0.55,
            ease: 'power3.inOut',
          },
          0.12
        )
        .to(
          state,
          {
            t: 1,
            duration: 0.55,
            ease: 'power3.inOut',
            onUpdate: () => {
              book.root.quaternion.slerpQuaternions(startQuat, book.restQuat, state.t);
            },
          },
          0.12
        );
    });
  }

  public getOpenBookViewportRect(
    chapterId: BookChapterId,
    camera: THREE.Camera,
    domElement: HTMLElement
  ): ViewportRect {
    const book = this.books.get(chapterId);
    const rect = domElement.getBoundingClientRect();
    if (!book) {
      return {
        x: rect.width * 0.18,
        y: rect.height * 0.18,
        width: rect.width * 0.64,
        height: rect.height * 0.64,
      };
    }

    camera.updateMatrixWorld();
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
    const center = book.root.position.clone();
    const halfW = 0.21;
    const halfH = 0.145;

    const corners = [
      center.clone().addScaledVector(right, -halfW).addScaledVector(up, halfH),
      center.clone().addScaledVector(right, halfW).addScaledVector(up, halfH),
      center.clone().addScaledVector(right, -halfW).addScaledVector(up, -halfH),
      center.clone().addScaledVector(right, halfW).addScaledVector(up, -halfH),
    ];

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    for (const c of corners) {
      c.project(camera);
      const sx = rect.left + ((c.x + 1) * 0.5) * rect.width;
      const sy = rect.top + ((1 - c.y) * 0.5) * rect.height;
      minX = Math.min(minX, sx);
      maxX = Math.max(maxX, sx);
      minY = Math.min(minY, sy);
      maxY = Math.max(maxY, sy);
    }

    return {
      x: minX,
      y: minY,
      width: Math.max(240, maxX - minX),
      height: Math.max(180, maxY - minY),
    };
  }

  public async liftDocument(docId: DrawerDocumentId, camera: THREE.Camera): Promise<void> {
    const doc = this.documents.get(docId);
    if (!doc) return;

    camera.updateMatrixWorld();
    this.topDrawerGroup.updateWorldMatrix(true, false);

    // Move card into foreground inspectScene while preserving world coordinates
    this.isolateForFocus(doc.group);

    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
    const worldTarget = camera.position
      .clone()
      .addScaledVector(forward, 0.39)
      .addScaledVector(up, 0.014);

    // Orient top face (+Y local of card) toward camera (+Z camera)
    const targetQuat = camera.quaternion
      .clone()
      .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2));
    const startQuat = doc.group.quaternion.clone();
    const state = { t: 0 };

    await new Promise<void>((resolve) => {
      gsap
        .timeline({ onComplete: resolve })
        .to(
          doc.group.position,
          {
            x: worldTarget.x,
            y: worldTarget.y,
            z: worldTarget.z,
            duration: 0.56,
            ease: 'power3.out',
          },
          0
        )
        .to(
          doc.group.scale,
          { x: 1.55, y: 1.55, z: 1.55, duration: 0.56, ease: 'power3.out' },
          0
        )
        .to(
          state,
          {
            t: 1,
            duration: 0.56,
            ease: 'power3.out',
            onUpdate: () => {
              doc.group.quaternion.slerpQuaternions(startQuat, targetQuat, state.t);
            },
          },
          0
        );
    });
  }

  public async returnDocument(docId: DrawerDocumentId): Promise<void> {
    const doc = this.documents.get(docId);
    if (!doc) return;

    this.topDrawerGroup.updateWorldMatrix(true, false);
    const restWorldPos = doc.restPos.clone().applyMatrix4(this.topDrawerGroup.matrixWorld);
    const restWorldQuat = this.topDrawerGroup
      .getWorldQuaternion(new THREE.Quaternion())
      .multiply(doc.restQuat);

    const startQuat = doc.group.quaternion.clone();
    const state = { t: 0 };

    await new Promise<void>((resolve) => {
      gsap
        .timeline({
          onComplete: () => {
            this.restoreIsolatedFocus();
            doc.group.position.copy(doc.restPos);
            doc.group.quaternion.copy(doc.restQuat);
            doc.group.scale.copy(doc.restScale);
            resolve();
          },
        })
        .to(
          doc.group.position,
          {
            x: restWorldPos.x,
            y: restWorldPos.y,
            z: restWorldPos.z,
            duration: 0.48,
            ease: 'power3.inOut',
          },
          0
        )
        .to(
          doc.group.scale,
          {
            x: doc.restScale.x,
            y: doc.restScale.y,
            z: doc.restScale.z,
            duration: 0.48,
            ease: 'power3.inOut',
          },
          0
        )
        .to(
          state,
          {
            t: 1,
            duration: 0.48,
            ease: 'power3.inOut',
            onUpdate: () => {
              doc.group.quaternion.slerpQuaternions(startQuat, restWorldQuat, state.t);
            },
          },
          0
        );
    });
  }

  public getDocumentViewportRect(
    docId: DrawerDocumentId,
    camera: THREE.Camera,
    domElement: HTMLElement
  ): ViewportRect {
    const doc = this.documents.get(docId);
    const rect = domElement.getBoundingClientRect();
    if (!doc) {
      return {
        x: rect.width * 0.25,
        y: rect.height * 0.16,
        width: rect.width * 0.5,
        height: rect.height * 0.68,
      };
    }

    camera.updateMatrixWorld();
    doc.group.updateWorldMatrix(true, false);
    const worldCenter = new THREE.Vector3();
    doc.group.getWorldPosition(worldCenter);

    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
    const halfW = 0.168;
    const halfH = 0.12;

    const corners = [
      worldCenter.clone().addScaledVector(right, -halfW).addScaledVector(up, halfH),
      worldCenter.clone().addScaledVector(right, halfW).addScaledVector(up, halfH),
      worldCenter.clone().addScaledVector(right, -halfW).addScaledVector(up, -halfH),
      worldCenter.clone().addScaledVector(right, halfW).addScaledVector(up, -halfH),
    ];

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    for (const c of corners) {
      c.project(camera);
      const sx = rect.left + ((c.x + 1) * 0.5) * rect.width;
      const sy = rect.top + ((1 - c.y) * 0.5) * rect.height;
      minX = Math.min(minX, sx);
      maxX = Math.max(maxX, sx);
      minY = Math.min(minY, sy);
      maxY = Math.max(maxY, sy);
    }

    return {
      x: minX,
      y: minY,
      width: Math.max(240, maxX - minX),
      height: Math.max(180, maxY - minY),
    };
  }

  public async openDrawer(): Promise<void> {
    await new Promise<void>((resolve) => {
      gsap.to(this.topDrawerGroup.position, {
        x: -0.44,
        duration: 0.55,
        ease: 'power3.out',
        onComplete: resolve,
      });
    });
  }

  public async closeDrawer(): Promise<void> {
    await new Promise<void>((resolve) => {
      gsap.to(this.topDrawerGroup.position, {
        x: 0,
        duration: 0.48,
        ease: 'power3.inOut',
        onComplete: resolve,
      });
    });
  }

  public toggleDeskLamp(): boolean {
    this.deskLampOn = !this.deskLampOn;
    gsap.to(this.deskSpot, {
      intensity: this.deskLampOn ? 8.4 : 0,
      duration: 0.22,
      ease: 'power2.out',
    });
    gsap.to(this.lampBulbMat, {
      emissiveIntensity: this.deskLampOn ? 0.95 : 0.02,
      duration: 0.22,
      ease: 'power2.out',
    });
    return this.deskLampOn;
  }

  public pressCdButton(btn: 'prev' | 'play' | 'next'): void {
    const mesh = this.cdButtons?.[btn];
    if (!mesh) return;
    gsap.killTweensOf(mesh.position);
    gsap
      .timeline()
      .to(mesh.position, { y: 0.05, duration: 0.06, ease: 'power2.out' })
      .to(mesh.position, { y: 0.054, duration: 0.12, ease: 'power2.out' });
  }

  public setCdDeckState(trackIndex: number, isPlaying: boolean): void {
    this.cdPlaying = isPlaying;
    const track = MUSIC_TRACKS[trackIndex] ?? MUSIC_TRACKS[0];
    if (track && this.cdCoverCanvas) {
      drawCdLabelCanvas(
        this.cdCoverCanvas.getContext('2d')!,
        track.coverSrc,
        track.title,
        () => {
          this.cdCoverTex.needsUpdate = true;
        }
      );
      this.cdCoverTex.needsUpdate = true;
    }
    if (this.cdOledCanvas) {
      drawCdOledCanvas(this.cdOledCanvas.getContext('2d')!, trackIndex, isPlaying);
      this.cdOledTex.needsUpdate = true;
    }
    if (this.cdLedMat) {
      this.cdLedMat.emissiveIntensity = isPlaying ? 1.85 : 0.06;
    }
  }

  public toggleWindowAtmosphere(): boolean {
    this.windowStormMode = !this.windowStormMode;
    this.skyMat.color.setHex(this.windowStormMode ? 0x160f21 : 0x0b0c10);
    this.windowSpot.color.setHex(this.windowStormMode ? 0xc2b2df : 0xb5c9e8);
    this.windowSpot.intensity = this.windowStormMode ? 21 : 18;
    return this.windowStormMode;
  }

  public pulseDoor(): void {
    gsap
      .timeline()
      .to(this.doorSlabGroup.rotation, { y: 0.035, duration: 0.14, ease: 'power2.out' })
      .to(this.doorSlabGroup.rotation, { y: 0, duration: 0.25, ease: 'power2.inOut' });
  }

  public update(elapsedTime: number, deltaSeconds: number): void {
    const speedFactor = this.windowStormMode ? 1.85 : 1.0;
    for (const drop of this.rainDrops) {
      drop.mesh.position.y -= drop.speed * speedFactor * deltaSeconds;
      if (drop.mesh.position.y < 0.7) {
        drop.mesh.position.y = 2.28;
        drop.mesh.position.z = -1.55 + Math.random() * 1.2;
      }
    }

    if (this.cdPlaying && this.cdDiscGroup) {
      this.cdDiscGroup.rotation.y -= deltaSeconds * 1.45;
    }

    this.monitorLight.intensity = 0.65 + Math.sin(elapsedTime * 2.2) * 0.06;
    this.doorStripMat.opacity = 0.35 + Math.sin(elapsedTime * 1.6) * 0.2;
  }

  public dispose(): void {
    for (const item of this.disposables) {
      item.dispose();
    }
    this.disposables = [];
  }
}
