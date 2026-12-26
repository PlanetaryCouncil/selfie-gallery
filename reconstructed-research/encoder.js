const COLS = 80, ROWS = 40;

const work = document.createElement('canvas');
work.width = COLS; work.height = ROWS;
const wctx = work.getContext('2d', { willReadFrequently: true });

// sample the source with a centre crop, mirrored like a real mirror
function sample(source, w, h) {
  const want = COLS / (ROWS * 2);          // cells are ~2x tall
  const have = w / h;
  let sw = w, sh = h, sx = 0, sy = 0;
  if (have > want) { sw = h * want; sx = (w - sw) / 2; }
  else             { sh = w / want; sy = (h - sh) / 2; }
  wctx.setTransform(-1, 0, 0, 1, COLS, 0);
  wctx.drawImage(source, sx, sy, sw, sh, 0, 0, COLS, ROWS);
  const px = wctx.getImageData(0, 0, COLS, ROWS).data;
  const lum = new Float32Array(COLS * ROWS);
  let lo = 255, hi = 0;
  for (let i = 0; i < lum.length; i++) {
    const o = i * 4;
    const v = 0.299 * px[o] + 0.587 * px[o+1] + 0.114 * px[o+2];
    lum[i] = v;
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  // stretch to whatever range the room actually gave us
  const span = Math.max(1, hi - lo);
  for (let i = 0; i < lum.length; i++) lum[i] = (lum[i] - lo) / span;
  return lum;
}

const grid = (fn) => {
  let out = '';
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) out += fn(x, y);
    if (y < ROWS - 1) out += '\n';
  }
  return out;
};

function sobel(lum) {
  const mag = new Float32Array(COLS * ROWS);
  const dir = new Uint8Array(COLS * ROWS);
  let peak = 0;
  const at = (x, y) => lum[Math.min(ROWS-1, Math.max(0, y)) * COLS
                         + Math.min(COLS-1, Math.max(0, x))];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const gx = -at(x-1,y-1) - 2*at(x-1,y) - at(x-1,y+1)
             +  at(x+1,y-1) + 2*at(x+1,y) + at(x+1,y+1);
    const gy = -at(x-1,y-1) - 2*at(x,y-1) - at(x+1,y-1)
             +  at(x-1,y+1) + 2*at(x,y+1) + at(x+1,y+1);
    const i = y * COLS + x;
    mag[i] = Math.hypot(gx, gy);
    if (mag[i] > peak) peak = mag[i];
    let a = Math.atan2(gy, gx) + Math.PI / 2;
    a = ((a % Math.PI) + Math.PI) % Math.PI;
    dir[i] = Math.round(a / Math.PI * 4) % 4;
  }
  return { mag, dir, peak: Math.max(peak, 1e-6) };
}

// ─────────────── the filters ───────────────
const FILTERS = [
  { n: 1, name: 'BLOCKS', run(lum) {
      const R = ' \u2591\u2592\u2593\u2588';
      // Clamped both ends and NaN-guarded. An out-of-range index returns
      // undefined, and string concatenation happily writes the *word*
      // "undefined" into the middle of a face. It shipped that way.
      return grid((x, y) => {
        const v = lum[y*COLS+x];
        if (!(v >= 0)) return ' ';                 // NaN, undefined, negative
        const i = Math.floor(v * R.length);
        return R[i < 0 ? 0 : i > R.length - 1 ? R.length - 1 : i];
      });
  }}
];
let filter = 0;
