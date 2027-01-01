// A photo of a receipt → its text, in the browser: the photo does not leave the device. tesseract.js, its WebAssembly and the
// language data come from this site itself (configurator/vendor/tesseract/, ± 9 MB) and only when somebody reads a photo.
//
// Page rules: a worker started from an address has the rules of its own file, not those of the page, so the page needs only
// script-src (or worker-src) 'self' and connect-src 'self'. A server that also sends a Content-Security-Policy with
// worker.min.js must allow 'wasm-unsafe-eval' there. A photo is a file input: no permission for the camera is needed.
import { dataFile } from '../host.js';
import { evenLight, findPaper, grey, slope } from './receiptImage.js';

const PLACE = new URL('../../../vendor/tesseract/', import.meta.url).href;
/** Dutch and Swedish; English words on a receipt are read with these too. */
const LANGUAGES = ['nld', 'swe'];
/** Width of the paper in the picture that is read: ± 25 px for a letter. */
const WIDTH = 1200;

/** @param {CanvasImageSource & { width: number, height: number }} image @param {{ x: number, y: number, w: number, h: number }} part in parts of the image @param {number} width @param {number} [turn] degrees */
function draw(image, part, width, turn = 0) {
  const sw = part.w * image.width, sh = part.h * image.height, scale = width / sw, h = Math.round(sh * scale), a = turn * Math.PI / 180;
  const c = Object.assign(document.createElement('canvas'), { width: Math.round(Math.abs(width * Math.cos(a)) + Math.abs(h * Math.sin(a))), height: Math.round(Math.abs(width * Math.sin(a)) + Math.abs(h * Math.cos(a))) });
  const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#444'; g.fillRect(0, 0, c.width, c.height);
  g.translate(c.width / 2, c.height / 2); g.rotate(a);
  g.drawImage(image, part.x * image.width, part.y * image.height, sw, sh, -width / 2, -h / 2, width, h);
  return c;
}
const pixels = (/** @type {HTMLCanvasElement} */ c) => grey(c.getContext('2d').getImageData(0, 0, c.width, c.height));

/** Without any progress for this long (ms) it is not going to work: page rules that forbid WebAssembly give no error. */
const PATIENCE = 90000;
const ALL = { x: 0, y: 0, w: 1, h: 1 };
const small = (/** @type {any} */ x) => pixels(draw(x, ALL, Math.min(300, x.width)));

/** The receipt alone, straight and black on white, as it lies and (when asked) turned from its side. @param {ImageBitmap} image */
function prepare(image) {
  const rough = findPaper(small(image), 0.01), lies = slope(evenLight(pixels(draw(image, rough, Math.min(500, image.width)))));
  const page = (/** @type {boolean} */ side) => {
    // on its side the width of the paper is the height in the photo
    const wide = Math.min(3000, side ? WIDTH * rough.w * image.width / (rough.h * image.height) : WIDTH);
    const straight = draw(image, rough, Math.round(wide), side ? 90 - lies.side : -lies.flat);
    // once more, now the edges of the paper are straight: what lies beside it must not look like letters
    const paper = findPaper(small(straight), -0.006), c = draw(straight, paper, Math.round(straight.width * paper.w));
    const g = evenLight(pixels(c)), out = new ImageData(g.w, g.h);
    for (let i = 0, j = 0; i < g.data.length; i++, j += 4) { out.data[j] = out.data[j + 1] = out.data[j + 2] = g.data[i]; out.data[j + 3] = 255; }
    c.getContext('2d').putImageData(out, 0, 0);
    return c;
  };
  return { page, ratio: lies.ratio };
}

/** Reads it the right way up: a strip tells flat from on its side, a low confidence tells upside down. @param {any} worker @param {ReturnType<typeof prepare>} photo */
async function readAnyWay(worker, photo) {
  const read = async (/** @type {HTMLCanvasElement} */ c, /** @type {boolean} */ strip = false) => (await worker.recognize(c, strip ? { rectangle: { left: 0, top: Math.round(c.height * 0.4), width: c.width, height: Math.min(300, Math.round(c.height * 0.4)) } } : {})).data;
  let side = photo.ratio > 2;
  if (photo.ratio > 0.5 && photo.ratio < 2) side = (await read(photo.page(true), true)).confidence > (await read(photo.page(false), true)).confidence;
  let best = null;
  for (const s of [side, !side]) {
    const c = photo.page(s);
    for (const degrees of [0, 180]) {
      const data = await read(degrees ? draw(c, ALL, c.width, degrees) : c);
      if (!best || data.confidence > best.confidence) best = data;
      if (best.confidence >= 65) return best;
    }
  }
  return best;
}

/**
 * @param {Blob} file a photo @param {{ onProgress?: (part: number, reading: boolean) => void, signal?: AbortSignal }} [options] part: 0..1; reading: false while the parts come in
 * @returns {Promise<{ text: string, confidence: number }>} throws an Error with the name 'picture' when the file is not a picture this browser can open, AbortError when stopped
 */
export async function readPhoto(file, { onProgress = () => {}, signal } = {}) {
  let image;
  try { image = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { throw Object.assign(new Error('not a picture'), { name: 'picture' }); }
  const { createWorker } = (await import(`${PLACE}tesseract.esm.min.js`)).default;
  signal?.throwIfAborted();
  /** @type {any} */ let worker, stop = () => {}, alive = () => {}, timer = 0;
  const stopped = new Promise((_, no) => {
    stop = () => no(signal?.reason); signal?.addEventListener('abort', stop);
    alive = () => { clearTimeout(timer); timer = Number(setTimeout(() => no(new Error('no progress')), PATIENCE)); };
  });
  alive();
  // the worker and its parts by address, not as a blob: that needs nothing extra in the Content-Security-Policy
  const making = createWorker(LANGUAGES, 1, { workerPath: `${PLACE}worker.min.js`, workerBlobURL: false, corePath: `${PLACE}tesseract-core-simd-lstm.js`, langPath: new URL(dataFile('configurator/vendor/tesseract'), location.href).href, cacheMethod: 'none', errorHandler: () => {},
    logger: (/** @type {any} */ m) => { alive(); onProgress(m.progress, m.status === 'recognizing text'); } });
  let over = false;
  making.then((/** @type {any} */ w) => { if (over) w.terminate(); }, () => {});
  const read = async () => {
    worker = await making;
    await worker.setParameters({ tessedit_pageseg_mode: '6', preserve_interword_spaces: '1' });
    return readAnyWay(worker, prepare(image));
  };
  try {
    const { text, confidence } = await Promise.race([read(), stopped]);
    return { text, confidence };
  } finally { over = true; clearTimeout(timer); signal?.removeEventListener('abort', stop); worker?.terminate(); image.close(); }
}
