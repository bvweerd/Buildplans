// Instellingen van een ontwerp als URL-parameters ("lengte=1800&poten=4"), in beide richtingen.
// Zuiver (geen DOM): gedeeld door de configurator en de tools.

/**
 * Leest de URL-parameters van een ontwerp. Onbekende parameters en ongeldige waarden vallen weg (dan geldt de
 * standaard); getallen worden begrensd zoals in het formulier; vinkjes: "1" = aan.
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
 * Schrijft de instellingen die afwijken van de standaard als query ("" als alles standaard is).
 * @param {Record<string, any>} params
 * @param {Record<string, any>} defaultValue
 */
export function writeParams(params, defaultValue) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== defaultValue[k]) q.set(k, typeof v === 'boolean' ? (v ? '1' : '0') : String(v));
  return q.toString();
}
