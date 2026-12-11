// Generación de gráficos pixel art en tiempo real: personajes con cambio de paleta,
// losetas isométricas procedurales, muros, puertas, escaleras y luces.
import type { OutfitId, PlayerClass, TraitId } from './game-rules';
import { SPRITE_DATA } from './sprite-data';

export const PIXEL = 3;
export const TILE_W = 32 * PIXEL;
export const TILE_H = 16 * PIXEL;
export const WALL_H = 14 * PIXEL;

export const BASE_PALETTE: Record<string, string> = {
  k: '#17121a', K: '#2b2430', m: '#dfe5ea', M: '#9aa6ae', n: '#5e6a73',
  s: '#efc09c', S: '#c08868', h: '#7a4a2e', H: '#4a2a1b', w: '#f4efe0', e: '#1e1a22',
  g: '#f0c75a', G: '#a77b2c', b: '#8f5e38', B: '#5c3a23',
  c: '#7d8a96', C: '#4e5964', d: '#e9d9a6', f: '#63e0d4', F: '#d0fffa',
  r: '#c0392b', R: '#7a1f2a', p: '#7b4fa0', P: '#4b2c66',
  o: '#ece2c8', O: '#b3a585', x: '#2a1f2b', z: '#a9dcee', Z: '#5f94b8', y: '#effcff',
  t: '#857463', T: '#54473c', q: '#e09a9a', u: '#93a86c', U: '#5b6d40',
  v: '#7a7684', V: '#4a4652', l: '#ff7a3a', L: '#ffd27a',
  a: '#7dff8a', A: '#2e8f4a', i: '#c9a07a', I: '#8a5d4a', j: '#2e2640', J: '#6b5a96'
};

export const OUTFIT_PALETTES: Record<OutfitId, Record<string, string>> = {
  acero: { c: '#7d8a96', C: '#4e5964', d: '#e9d9a6' },
  musgo: { c: '#5f9163', C: '#38593d', d: '#d8e3a4' },
  granate: { c: '#a8454f', C: '#6a2630', d: '#f0c98a' }
};

export const CLASS_SPRITE: Record<PlayerClass, string> = { caballero: 'knight', mago: 'mage', bardo: 'bard' };

export function makeCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

/** Dibuja un sprite de la cuadrícula a escala. `silhouette` lo pinta entero de un color (destellos de golpe). */
export function renderSprite(
  name: string,
  options: { scale?: number; palette?: Record<string, string>; overlays?: string[]; silhouette?: string } = {}
): HTMLCanvasElement {
  const scale = options.scale ?? PIXEL;
  const rows = SPRITE_DATA[name];
  const height = Math.max(rows.length, ...(options.overlays ?? []).map((o) => SPRITE_DATA[o]?.length ?? 0));
  const canvas = makeCanvas(16 * scale, height * scale);
  const ctx = canvas.getContext('2d')!;
  const palette = { ...BASE_PALETTE, ...(options.palette ?? {}) };
  const layers = [rows, ...(options.overlays ?? []).map((o) => SPRITE_DATA[o] ?? [])];
  for (const layer of layers) {
    layer.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch === '.' || !palette[ch]) continue;
        ctx.fillStyle = options.silhouette ?? palette[ch];
        ctx.fillRect(x * scale, y * scale, scale, scale);
      }
    });
  }
  return canvas;
}

export function renderHero(playerClass: PlayerClass, outfit: OutfitId, trait: TraitId, scale = PIXEL, silhouette?: string): HTMLCanvasElement {
  return renderSprite(CLASS_SPRITE[playerClass], {
    scale,
    palette: OUTFIT_PALETTES[outfit],
    overlays: [`trait_${trait}`],
    silhouette
  });
}

// ---------------------------------------------------------------- procedural

function hash(x: number, y: number, seed: number): number {
  let h = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const r = clamp(((n >> 16) & 255) * (1 + amount));
  const g = clamp(((n >> 8) & 255) * (1 + amount));
  const b = clamp((n & 255) * (1 + amount));
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}

type PixelFn = (x: number, y: number) => string | null;

function paint(width: number, height: number, fn: PixelFn): HTMLCanvasElement {
  const canvas = makeCanvas(width * PIXEL, height * PIXEL);
  const ctx = canvas.getContext('2d')!;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const color = fn(x, y);
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x * PIXEL, y * PIXEL, PIXEL, PIXEL);
    }
  }
  return canvas;
}

/** Coordenadas isométricas locales de un píxel dentro de la loseta (u, v en [0, 2]). */
function isoLocal(px: number, py: number): { u: number; v: number; inside: boolean; edge: number } {
  const cx = px + 0.5 - 16, cy = py + 0.5;
  const u = cx / 16 + cy / 8;
  const v = cy / 8 - cx / 16;
  const inside = u >= 0 && u <= 2 && v >= 0 && v <= 2;
  const edge = Math.min(u, v, 2 - u, 2 - v);
  return { u, v, inside, edge };
}

const STONE = '#6a6558';
const GROUT = '#2b2924';

export type FloorVariant = 'stone' | 'moss' | 'crack' | 'bones' | 'rune';

export function renderFloor(variant: FloorVariant, seed: number): HTMLCanvasElement {
  return paint(32, 16, (x, y) => {
    const { u, v, inside, edge } = isoLocal(x, y);
    if (!inside) return null;
    const su = Math.floor(u * 1.5 + (Math.floor(v * 1.5) % 2) * 0.5);
    const sv = Math.floor(v * 1.5);
    const fu = (u * 1.5 + (Math.floor(v * 1.5) % 2) * 0.5) % 1;
    const fv = (v * 1.5) % 1;
    if (fu < 0.09 || fv < 0.12) return GROUT;
    if (edge < 0.05) return shade(STONE, -0.35);
    let color = shade(STONE, (hash(su, sv, seed) - 0.5) * 0.28);
    if (fv < 0.24 || fu < 0.2) color = shade(color, 0.12);
    if (hash(x, y, seed + 9) > 0.93) color = shade(color, -0.18);
    if (variant === 'moss') {
      const m = hash(Math.floor(x / 3), Math.floor(y / 2), seed + 3);
      if (m > 0.55 && Math.abs(u - 1.1) + Math.abs(v - 0.8) < 0.9) color = m > 0.8 ? '#5e7a48' : '#46613b';
    }
    if (variant === 'crack') {
      const line = Math.abs(u - v * 0.6 - 0.45 + Math.sin(v * 9) * 0.06);
      if (line < 0.05) return GROUT;
    }
    if (variant === 'bones') {
      if (Math.abs(u - 1.2) < 0.32 && Math.abs(v - 0.9) < 0.05) return '#d9cfb4';
      if ((Math.abs(u - 0.88) < 0.06 || Math.abs(u - 1.52) < 0.06) && Math.abs(v - 0.9) < 0.1) return '#ece2c8';
      if (Math.abs(u - 0.7) < 0.12 && Math.abs(v - 1.35) < 0.1) return hash(x, y, 2) > 0.5 ? '#ece2c8' : '#b3a585';
    }
    if (variant === 'rune') {
      const r = Math.hypot(u - 1, v - 1);
      if (Math.abs(r - 0.45) < 0.04 || (r < 0.45 && Math.abs(u - v) < 0.04)) return '#3f6f68';
    }
    return color;
  });
}

export function renderFog(): HTMLCanvasElement {
  return paint(32, 16, (x, y) => (isoLocal(x, y).inside ? '#0b0e0c' : null));
}

export function renderHighlight(color: string): HTMLCanvasElement {
  return paint(32, 16, (x, y) => {
    const { inside, edge } = isoLocal(x, y);
    if (!inside) return null;
    return edge < 0.09 ? color : null;
  });
}

/** Bloque isométrico (muro o puerta cerrada). */
function renderBlock(height: number, top: PixelFn, left: PixelFn, right: PixelFn): HTMLCanvasElement {
  return paint(32, 16 + height, (x, y) => {
    // cara superior
    const t = isoLocal(x, y);
    if (t.inside) return top(x, y);
    // caras laterales: entre el borde inferior de la cara superior y el del suelo
    const topEdgeY = x < 16 ? 8 + x / 2 : 8 + (31 - x) / 2;
    const floorEdgeY = topEdgeY + height;
    if (y >= topEdgeY && y < floorEdgeY) {
      const depth = y - topEdgeY;
      return x < 16 ? left(x, depth) : right(x - 16, depth);
    }
    return null;
  });
}

export function renderWall(seed: number): HTMLCanvasElement {
  const h = WALL_H / PIXEL;
  const brick = (lx: number, depth: number, base: string, s: number) => {
    const row = Math.floor(depth / 4);
    const offset = row % 2 ? 4 : 0;
    if (depth % 4 === 0) return shade(base, -0.4);
    if ((lx + offset) % 8 === 0) return shade(base, -0.35);
    return shade(base, (hash(Math.floor((lx + offset) / 8), row, s) - 0.5) * 0.25 - (depth > h - 3 ? 0.2 : 0));
  };
  return renderBlock(h,
    (x, y) => {
      const { edge, u, v } = isoLocal(x, y);
      if (edge < 0.08) return (u < 0.1 || v < 0.1) ? '#5d655f' : '#272c29';
      // parte superior oscura con grietas: se distingue del suelo transitable
      if (hash(Math.floor(u * 6), Math.floor(v * 6), seed) > 0.86) return '#232825';
      return shade('#353b37', (hash(Math.floor(x / 3), Math.floor(y / 2), seed) - 0.5) * 0.25);
    },
    (lx, d) => (lx === 0 ? '#1e221f' : brick(lx, d, '#454c47', seed)),
    (lx, d) => (lx === 15 ? '#1e221f' : brick(lx, d, '#363c38', seed + 1))
  );
}

export function renderDoorClosed(): HTMLCanvasElement {
  const h = 16;
  const wood = (lx: number, d: number, base: string) => {
    if (d === 3 || d === h - 4) return '#3a3f45';
    if (lx % 4 === 0) return shade(base, -0.35);
    if (d > h - 2) return shade(base, -0.3);
    return shade(base, (hash(lx >> 2, d >> 3, 5) - 0.5) * 0.15);
  };
  return renderBlock(h,
    (x, y) => (isoLocal(x, y).edge < 0.08 ? '#6b4528' : '#8a5a34'),
    (lx, d) => (lx === 8 && d > 6 && d < 9 ? '#f0c75a' : wood(lx, d, '#7a4c2c')),
    (lx, d) => wood(lx, d, '#5c381f')
  );
}

export function renderDoorOpen(): HTMLCanvasElement {
  return paint(32, 16, (x, y) => {
    const { inside, u, v } = isoLocal(x, y);
    if (!inside) return null;
    if (Math.abs(u - v) < 0.18) return '#5c381f';
    return null;
  });
}

export function renderStairs(): HTMLCanvasElement {
  const floor = renderFloor('stone', 77);
  const ctx = floor.getContext('2d')!;
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 32; x++) {
      const { u, v } = isoLocal(x, y);
      if (u < 0.3 || v < 0.3 || u > 1.75 || v > 1.75) continue;
      const step = Math.floor((u - 0.3) / 0.36);
      const shadeAmount = -0.45 - step * 0.12;
      const lip = (u - 0.3) % 0.36 < 0.08;
      ctx.fillStyle = lip ? '#7c847e' : shade('#3b423d', shadeAmount);
      ctx.fillRect(x * PIXEL, y * PIXEL, PIXEL, PIXEL);
    }
  }
  return floor;
}

export function renderPillar(): HTMLCanvasElement {
  const width = 16, height = 30;
  return paint(width, height, (x, y) => {
    const capital = y < 4, base = y > height - 5;
    const half = capital || base ? 6 : 4;
    const cx = x - 7.5;
    if (Math.abs(cx) > half) return null;
    if (Math.abs(cx) > half - 1) return '#17121a';
    if (y === 0 || y === height - 1 || y === 3 || y === height - 5) return '#17121a';
    const light = cx < -1 ? 0.18 : cx > 2 ? -0.3 : 0;
    const flute = !capital && !base && Math.round(cx) % 3 === 0 ? -0.12 : 0;
    const crack = !capital && !base && Math.abs(cx + 1 - (y % 7) * 0.3) < 0.3 && y > 10 && y < 20 ? -0.4 : 0;
    return shade('#7a7f78', light + flute + crack + (hash(x, y, 4) - 0.5) * 0.08);
  });
}

export function renderGlow(color: string, size = 160): HTMLCanvasElement {
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d')!;
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

export function renderShadow(): HTMLCanvasElement {
  return paint(14, 5, (x, y) => {
    const dx = (x - 6.5) / 7, dy = (y - 2) / 2.5;
    return dx * dx + dy * dy <= 1 ? '#000000' : null;
  });
}

export function renderSquare(color: string, size = PIXEL): HTMLCanvasElement {
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

export function renderSlash(): HTMLCanvasElement {
  return paint(16, 16, (x, y) => {
    const r = Math.hypot(x - 2, y - 14);
    if (r > 12 && r < 14.5 && x > y - 10) return r > 13.5 ? '#ffffff' : '#ffe9a8';
    return null;
  });
}

export function renderBolt(core: string, edge: string): HTMLCanvasElement {
  return paint(7, 7, (x, y) => {
    const r = Math.hypot(x - 3, y - 3);
    return r < 1.6 ? '#ffffff' : r < 2.5 ? core : r < 3.4 ? edge : null;
  });
}

export function renderNote(): HTMLCanvasElement {
  const rows = ['...kkk', '...kgk', '...kgk', '...kgk', '.kkkgk', 'kggggk', 'kgggk.', '.kkk..'];
  return paint(6, 8, (x, y) => {
    const ch = rows[y][x];
    return ch === 'k' ? '#17121a' : ch === 'g' ? '#f0c75a' : null;
  });
}

export function renderArrow(): HTMLCanvasElement {
  // Flecha horizontal; la escena la gira hacia su objetivo.
  return paint(10, 3, (x, y) => {
    if (y === 1 && x < 8) return x < 2 ? '#e9d9a6' : '#8f5e38';
    if (x >= 7 && Math.abs(y - 1) <= 9 - x) return '#dfe5ea';
    if (x < 2 && y !== 1) return '#c0392b';
    return null;
  });
}

export function renderDanger(color: string): HTMLCanvasElement {
  // Rombo de aviso: relleno translúcido con borde de trazos.
  return paint(32, 16, (x, y) => {
    const { inside, edge, u, v } = isoLocal(x, y);
    if (!inside) return null;
    if (edge < 0.1) return (Math.floor((u + v) * 6) % 2 === 0) ? color : null;
    return (x + y) % 2 === 0 ? color : null;
  });
}
