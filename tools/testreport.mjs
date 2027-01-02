// The tests that failed, as messages on the page of a run on GitHub (npm test there; the log itself asks for an account).
const clean = (/** @type {string} */ s) => s.replaceAll('%', '%25').replaceAll('\r', '').replaceAll('\n', '%0A');
export default async function* report(/** @type {AsyncIterable<any>} */ source) {
  for await (const { type, data } of source) {
    if (type !== 'test:fail' || data.details?.error?.failureType === 'subtestsFailed') continue;
    const e = data.details?.error, why = String(e?.cause?.message ?? e?.message ?? '').slice(0, 2500);
    yield `\n::error title=${clean(data.name).replace(/[,:]/g, ' ')}::${clean(`${data.file ?? ''}\n${why}`)}\n`;
  }
}
