// Instellingen van een ontwerp als URL-parameters ("lengte=1800&poten=4"), in beide richtingen.
// Zuiver (geen DOM): gedeeld door de configurator en de tools.

/**
 * Leest de URL-parameters van een ontwerp. Onbekende parameters en ongeldige waarden vallen weg (dan geldt de
 * standaard); getallen worden begrensd zoals in het formulier; vinkjes: "1" = aan.
 * @param {{ parameters: { id: string, type: string, min?: number, max?: number, opties?: any[] }[] }} ontwerp
 * @param {string | URLSearchParams} [query]
 * @returns {Record<string, any>}
 */
export function leesParams(ontwerp, query = '') {
  const p = {};
  const q = query instanceof URLSearchParams ? query : new URLSearchParams(query.replace(/^\?/, ''));
  for (const [k, v] of q) {
    const def = ontwerp.parameters.find((x) => x.id === k);
    if (!def) continue;
    if (def.type === 'getal') {
      if (v.trim() !== '' && Number.isFinite(Number(v))) p[k] = Math.min(def.max ?? Infinity, Math.max(def.min ?? -Infinity, Number(v)));
    } else if (def.type === 'vink') p[k] = v === '1';
    else if (!def.opties) p[k] = v;
    else { const o = def.opties.find((x) => String(x.waarde) === v); if (o) p[k] = o.waarde; }   // een keuze kan een getal zijn (kastbreedte 500)
  }
  return p;
}

/**
 * Schrijft de instellingen die afwijken van de standaard als query ("" als alles standaard is).
 * @param {Record<string, any>} params
 * @param {Record<string, any>} standaard
 */
export function schrijfParams(params, standaard) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== standaard[k]) q.set(k, typeof v === 'boolean' ? (v ? '1' : '0') : String(v));
  return q.toString();
}
