// Spreads work over the processor cores: every worker takes the next piece as soon as it is ready. A few large buildings
// cost more than a hundred small designs, so with a fixed share per core most cores would wait for one.
import os from 'node:os';
import { Worker, parentPort } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { LIST, NEEDS } from '../configurator/js/designs/list.js';

const FILE = new Map(LIST.map((x) => [x.id, x.file]));
/** Guess of the work in a design: the number of modules it is made of. */
const cost = (id) => NEEDS[FILE.get(id) ?? '']?.length ?? 0;

/**
 * Takes `--shard 2/4` out of the arguments: this run does the second of four equal parts (CI, a runner per part).
 * @param {string[]} args
 */
export function takeShard(args) {
  const i = args.indexOf('--shard');
  if (i < 0) return null;
  const [k, n] = args.splice(i, 2)[1]?.split('/').map(Number) ?? [];
  if (!(Number.isInteger(n) && k >= 1 && k <= n)) throw new Error('--shard k/n, for example --shard 2/4');
  return { k, n };
}

/**
 * Runs the tasks (each with the id of its design) in workers of `url`, the heaviest first; the answers are in no fixed order.
 * @template {{ id: string }} T
 * @param {string} url import.meta.url of the tool, which calls serve() in the worker @param {T[]} tasks
 * @param {any} [data] workerData @param {{ k: number, n: number } | null} [shard] @returns {Promise<any[]>}
 */
export async function runPool(url, tasks, data = {}, shard = null) {
  const queue = tasks.map((x, i) => ({ x, i, c: cost(x.id) })).sort((a, b) => b.c - a.c || a.i - b.i).map(({ x }) => x)
    .filter((_, i) => !shard || i % shard.n === shard.k - 1), out = [];
  const cores = Math.max(1, Math.min(os.availableParallelism(), queue.length));
  await Promise.all(Array.from({ length: cores }, () => new Promise((ok, fail) => {
    const w = new Worker(fileURLToPath(url), { workerData: data });
    const next = () => { const x = queue.shift(); if (x) w.postMessage(x); else w.terminate().then(ok, fail); };
    w.on('message', (m) => { if (m !== 'ready') out.push(m.answer); next(); });
    w.on('error', fail);
    w.on('exit', (code) => { if (code && queue.length) fail(new Error(`worker stopped with code ${code}`)); });
  })));
  return out;
}

/** In the worker: answers every task. @param {(task: any) => any} work */
export function serve(work) {
  parentPort.on('message', async (task) => parentPort.postMessage({ answer: await work(task) }));
  parentPort.postMessage('ready');
}
