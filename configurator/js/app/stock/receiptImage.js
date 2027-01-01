// Makes a photo of a receipt easy to read: find the paper, straighten it, and even out light and shadow. Pure, on grey values.

/** @typedef {{ w: number, h: number, data: Uint8ClampedArray }} Grey one byte per pixel */

/** @param {{ width: number, height: number, data: Uint8ClampedArray }} image @returns {Grey} */
export function grey({ width, height, data }) {
  const out = new Uint8ClampedArray(width * height);
  for (let i = 0, j = 0; i < out.length; i++, j += 4) out[i] = 0.3 * data[j] + 0.59 * data[j + 1] + 0.11 * data[j + 2];
  return { w: width, h: height, data: out };
}

/** The value above which a pixel is paper, also in the shade: nearer to the dark ones than to the light ones (Otsu finds both). @param {Grey} g */
function threshold(g) {
  const count = new Array(256).fill(0);
  for (const v of g.data) count[v]++;
  const all = g.data.length, sum = count.reduce((s, n, v) => s + n * v, 0);
  let below = 0, sumBelow = 0, best = 0, at = 128;
  for (let v = 0; v < 256; v++) {
    below += count[v]; sumBelow += v * count[v];
    if (!below || below === all) continue;
    const dark = sumBelow / below, light = (sum - sumBelow) / (all - below), spread = below * (all - below) * (light - dark) ** 2;
    if (spread > best) { best = spread; at = dark + 0.25 * (light - dark); }
  }
  return at;
}

/**
 * The light paper on a darker table, in parts of the image; the whole image when there is no clear paper.
 * @param {Grey} g a small version @param {number} margin kept around it; less than 0 takes the edge off
 */
export function findPaper(g, margin) {
  const at = threshold(g), cols = new Array(g.w).fill(0), rows = new Array(g.h).fill(0);
  for (let y = 0, i = 0; y < g.h; y++) for (let x = 0; x < g.w; x++, i++) if (g.data[i] > at) { cols[x]++; rows[y]++; }
  const range = (/** @type {number[]} */ list) => {
    const enough = 0.35 * Math.max(...list), from = list.findIndex((n) => n > enough), to = list.findLastIndex((n) => n > enough), edge = margin * list.length;
    return [Math.max(0, from - edge) / list.length, Math.min(list.length, to + 1 + edge) / list.length];
  };
  const [x0, x1] = range(cols), [y0, y1] = range(rows);
  return x1 - x0 < 0.15 || y1 - y0 < 0.15 ? { x: 0, y: 0, w: 1, h: 1 } : { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

/** Light and shadow evened out: every pixel against the mean around it; paper becomes white, print black. @param {Grey} g @returns {Grey} */
export function evenLight(g) {
  const { w, h, data } = g, r = Math.max(8, Math.round(Math.min(w, h) / 30)), sums = new Float64Array((w + 1) * (h + 1)), out = new Uint8ClampedArray(w * h);
  for (let y = 0; y < h; y++) for (let x = 0, row = 0; x < w; x++) { row += data[y * w + x]; sums[(y + 1) * (w + 1) + x + 1] = sums[y * (w + 1) + x + 1] + row; }
  for (let y = 0; y < h; y++) {
    const a = Math.max(0, y - r), b = Math.min(h, y + r + 1);
    for (let x = 0; x < w; x++) {
      const c = Math.max(0, x - r), d = Math.min(w, x + r + 1);
      const mean = (sums[b * (w + 1) + d] - sums[a * (w + 1) + d] - sums[b * (w + 1) + c] + sums[a * (w + 1) + c]) / ((b - a) * (d - c));
      out[y * w + x] = 255 * (data[y * w + x] / Math.max(mean, 1) - 0.55) / 0.4;
    }
  }
  return { w, h, data: out };
}

/** How much the rows differ when the image is turned by this angle: most when the lines of text lie flat. @param {number[][]} dark @param {number} size @param {number} degrees */
function flatness(dark, size, degrees) {
  const tan = Math.tan(degrees * Math.PI / 180), rows = new Float64Array(size * 2);
  for (const [x, y] of dark) { const i = Math.round(y - x * tan + size / 2); if (i >= 0 && i < rows.length) rows[i]++; }
  let s = 0;
  for (let i = 1; i < rows.length; i++) s += (rows[i] - rows[i - 1]) ** 2;
  return s;
}

/**
 * How the text lies: the slope of its lines in degrees (at most 15) when it lies flat and when it stands on its side, and how much
 * more it looks like the second. Letters of one width stand in columns too, so a ratio between 0.5 and 2 says little.
 * @param {Grey} g evened, ± 500 px
 */
export function slope(g) {
  /** @type {number[][]} */ const dark = [], side = [];
  for (let y = 0, i = 0; y < g.h; y++) for (let x = 0; x < g.w; x++, i++) if (g.data[i] < 110) { dark.push([x, y]); side.push([y, x]); }
  const size = Math.max(g.w, g.h) * 1.5;
  const best = (/** @type {number[][]} */ points) => {
    let angle = 0, most = -1;
    const look = (/** @type {number} */ from, /** @type {number} */ to, /** @type {number} */ step) => { for (let a = from; a <= to; a += step) { const s = flatness(points, size, a); if (s > most) { most = s; angle = a; } } };
    look(-15, 15, 1); look(angle - 0.75, angle + 0.75, 0.25);
    return { angle, most };
  };
  const flat = best(dark), upright = best(side);
  return { flat: flat.angle, side: -upright.angle, ratio: upright.most / flat.most };
}
