// Settings of a design as URL parameters ("length=1800&legs=4"), both ways. Pure (no DOM): shared by the configurator and the
// tools.

/**
 * Reads the URL parameters of a design. Unknown parameters and invalid values are dropped (the default applies); numbers are
 * limited as in the form; tick boxes: "1" = on.
 * @param {{ parameters: { id: string, type: string, min?: number, max?: number, options?: any[] }[] }} design
 * @param {string | URLSearchParams} [query]
 * @returns {Record<string, any>}
 */
export function readParams(design, query = '') {
  const p = {};
  const q = query instanceof URLSearchParams ? query : new URLSearchParams(query.replace(/^\?/, ''));
  for (const [k, v] of q) {
    const def = design.parameters.find((x) => x.id === k);
    if (!def) continue;
    if (def.type === 'number') {
      if (v.trim() !== '' && Number.isFinite(Number(v))) p[k] = Math.min(def.max ?? Infinity, Math.max(def.min ?? -Infinity, Number(v)));
    } else if (def.type === 'tick') p[k] = v === '1';
    else if (!def.options) p[k] = v;
    else { const o = def.options.find((x) => String(x.value) === v); if (o) p[k] = o.value; }   // a choice can be a number (cabinet width 500)
  }
  return p;
}

/**
 * Writes the settings that differ from the default as a query ("" when everything is default).
 * @param {Record<string, any>} params
 * @param {Record<string, any>} defaultValue
 */
export function writeParams(params, defaultValue) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== defaultValue[k]) q.set(k, typeof v === 'boolean' ? (v ? '1' : '0') : String(v));
  return q.toString();
}
