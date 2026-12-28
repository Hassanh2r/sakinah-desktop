import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import pngToIco from 'png-to-ico';

const root = process.cwd();
const buildDir = path.join(root, 'build');
const iconsDir = path.join(root, 'resources', 'icons');
fs.mkdirSync(buildDir, { recursive: true });
fs.mkdirSync(iconsDir, { recursive: true });

function crc32(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i++) {
    c = (c >>> 8) ^ crcTable[(c ^ buf[i]) & 0xff];
  }
  return (c ^ -1) >>> 0;
}
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    raw[y * stride] = 0;
    rgba.copy(raw, y * stride + 1, y * width * 4, (y + 1) * width * 4);
  }
  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    sig,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function renderSakinahIcon(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const half = size / 2;
  const radius = size * 0.45;
  const cornerR = size * 0.22;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const dx = x - half + 0.5;
      const dy = y - half + 0.5;

      // Rounded square SDF
      const bx = Math.abs(dx) - (radius - cornerR);
      const by = Math.abs(dy) - (radius - cornerR);
      const distSq =
        Math.hypot(Math.max(bx, 0), Math.max(by, 0)) + Math.min(Math.max(bx, by), 0) - cornerR;

      if (distSq > 1) {
        rgba[idx + 3] = 0;
        continue;
      }

      const bgAlpha = distSq < -1 ? 1 : Math.max(0, Math.min(1, 0.5 - distSq * 0.5));

      // Deep emerald radial gradient background
      const distCenter = Math.hypot(dx, dy) / radius;
      let r = 11 + (1 - Math.min(1, distCenter)) * 16;
      let g = 58 + (1 - Math.min(1, distCenter)) * 52;
      let b = 45 + (1 - Math.min(1, distCenter)) * 38;

      // Subtle gold inner border ring
      const borderDist = Math.abs(distSq + size * 0.045);
      if (borderDist < size * 0.015) {
        const t = 1 - borderDist / (size * 0.015);
        r = r * (1 - t * 0.6) + 200 * (t * 0.6);
        g = g * (1 - t * 0.6) + 162 * (t * 0.6);
        b = b * (1 - t * 0.6) + 74 * (t * 0.6);
      }

      // 8-point Islamic Rub el Hizb geometric star (subtle emerald-gold outline)
      const s = size * 0.25;
      const dSquare1 = Math.max(Math.abs(dx), Math.abs(dy)) - s;
      const rx = (dx + dy) * Math.SQRT1_2;
      const ry = (-dx + dy) * Math.SQRT1_2;
      const dSquare2 = Math.max(Math.abs(rx), Math.abs(ry)) - s;
      const dStar = Math.min(dSquare1, dSquare2);
      if (Math.abs(dStar) < size * 0.018) {
        const st = 1 - Math.abs(dStar) / (size * 0.018);
        r = r * (1 - st * 0.55) + 215 * (st * 0.55);
        g = g * (1 - st * 0.55) + 178 * (st * 0.55);
        b = b * (1 - st * 0.55) + 88 * (st * 0.55);
      }

      // Luminous Heritage Gold Crescent in center
      const cOuter = Math.hypot(dx + size * 0.02, dy) - size * 0.21;
      const cInner = Math.hypot(dx - size * 0.065, dy + size * 0.025) - size * 0.175;
      const crescent = Math.max(cOuter, -cInner);
      if (crescent < 1) {
        const ca = crescent < -1 ? 1 : Math.max(0, Math.min(1, 0.5 - crescent * 0.5));
        const cr = 235;
        const cg = 198;
        const cb = 108;
        r = r * (1 - ca) + cr * ca;
        g = g * (1 - ca) + cg * ca;
        b = b * (1 - ca) + cb * ca;
      }

      // Tiny accent star next to crescent
      const starDist = Math.hypot(dx - size * 0.11, dy + size * 0.06) - size * 0.032;
      if (starDist < 1) {
        const sa = starDist < -1 ? 1 : Math.max(0, Math.min(1, 0.5 - starDist * 0.5));
        r = r * (1 - sa) + 248 * sa;
        g = g * (1 - sa) + 236 * sa;
        b = b * (1 - sa) + 198 * sa;
      }

      rgba[idx] = Math.round(r);
      rgba[idx + 1] = Math.round(g);
      rgba[idx + 2] = Math.round(b);
      rgba[idx + 3] = Math.round(bgAlpha * 255);
    }
  }
  return encodePng(size, size, rgba);
}

async function main() {
  const png256 = renderSakinahIcon(256);
  const png64 = renderSakinahIcon(64);
  const png32 = renderSakinahIcon(32);

  const mainPngPath = path.join(buildDir, 'icon.png');
  fs.writeFileSync(mainPngPath, png256);
  fs.writeFileSync(path.join(iconsDir, 'icon.png'), png256);
  fs.writeFileSync(path.join(iconsDir, 'tray.png'), png32);
  fs.writeFileSync(path.join(iconsDir, 'tray@2x.png'), png64);

  const icoBuf = await pngToIco([png256, png64, png32]);
  fs.writeFileSync(path.join(buildDir, 'icon.ico'), icoBuf);
  fs.writeFileSync(path.join(iconsDir, 'icon.ico'), icoBuf);

  console.log('[generate-icons] Generated build/icon.ico, build/icon.png, and tray icons.');
}

main().catch((err) => {
  console.error('[generate-icons] Error:', err);
  process.exit(1);
});

