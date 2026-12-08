// Isolated HTML fragment fixture, not a production or Vercel measurement.
// Run with Node 24.12+: node scripts/benchmark-photo-payload.mjs
import { gzipSync } from 'node:zlib';
import { performance } from 'node:perf_hooks';
import sharp from 'sharp';
import { preparePhotosForDisplay } from '../src/photo/display.ts';

// Deterministic, distinct 200px JPEG blurs, matching the stored blur generator.
const photos = await Promise.all(Array.from({ length: 60 }, async (_, i) => {
  const width = 200;
  const height = i % 3 === 0 ? 300 : 133;
  const pixels = Buffer.alloc(width * height * 3);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      for (let c = 0; c < 3; c++) {
        pixels[(y * width + x) * 3 + c] = Math.round(127 + 120 *
          Math.sin(x / (7 + i % 11) + y / (9 + c * 3) + i + c));
      }
    }
  }
  const bytes = await sharp(pixels, { raw: { width, height, channels: 3 } })
    .modulate({ saturation: 1.15 }).blur(4).jpeg({ quality: 80 }).toBuffer();
  return {
    id: `photo${String(i).padStart(3, '0')}`,
    url: `/fixture/photo-${i}.jpg`,
    aspectRatio: width / height,
    blurData: `data:image/jpeg;base64,${bytes.toString('base64')}`,
  };
}));

// Mirrors ImageWithFallback's aspect-ratio SVG and serialized Photo props.
// Omits app chrome, styles, JS references and the full React Flight protocol.
const html = items => items.map((photo, i) => {
  const width = 500;
  const height = width / photo.aspectRatio;
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" ' +
    `width="${width}" height="${height}" ` +
    `viewBox="0 0 ${width} ${height}" preserveAspectRatio="none">` +
    `<image href="${photo.blurData}" width="100%" height="100%" ` +
    'preserveAspectRatio="none"/></svg>';
  return `<a href="/p/${photo.id}"><img aria-hidden="true" ` +
    `src="data:image/svg+xml,${encodeURIComponent(svg)}"/>` +
    `<img src="${photo.url}" ` +
    `loading="${i < 6 ? 'eager' : 'lazy'}"/></a>`;
}).join('') + '<script type="application/json">' +
  JSON.stringify(items) + '</script>';

const sizes = items => {
  const fragment = html(items);
  return {
    htmlBytes: Buffer.byteLength(fragment),
    gzipBytes: gzipSync(fragment).length,
    blurCharacters: items.reduce((sum, p) => sum + p.blurData.length, 0),
  };
};

const start = performance.now();
const compact = await preparePhotosForDisplay(photos);
const compactionMs = Math.round(performance.now() - start);
console.log(JSON.stringify({
  fixture: '60 distinct generated JPEG blurs; SVG + JSON HTML fragment',
  grid: { before: sizes(photos), after: sizes(compact) },
  detail: { before: sizes(photos.slice(0, 13)),
    after: sizes(compact.slice(0, 13)) },
  compactionMs,
}, null, 2));
