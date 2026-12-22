// Bouwsteen verplaatst: een stuk ontwerp (bv. een deur of raam met kozijn uit kozijn.js) op een andere plek
// bouwen, verschoven en gedraaid om de z-as in stappen van 90°. Geeft een builder terug die alle punten en
// richtingen omrekent en de rest (artikelen, meldingen, groepen, lijm) gewoon doorgeeft aan de echte builder.
//   const Bd = verplaatst(b, { o: [x, y, z], rot: 90 });   // rot in graden: 0, 90, 180, 270
//   bouwDeur(p, Bd, { buiten: true, los: false });
// Het lokale assenstelsel is dat van kozijn.js: de muur ligt in het xz-vlak, de buitenkant aan −y.

// teller per model (op de builder, via de proxy ook bij geneste stukken): scharniergroepen per verplaatst stuk uniek
// houden, en hetzelfde ontwerp geeft altijd dezelfde nummers, wat er ook eerder in het proces gebouwd is
const COUNTER = Symbol('translated');
export function translated(b, { o = [0, 0, 0], rot = 0 } = {}) {
  const id = (b[COUNTER] = (b[COUNTER] ?? 0) + 1);
  const r = ((Math.round(rot / 90) % 4) + 4) % 4;
  const R = (v) => {
    if (!v) return v;
    const [x, y, z] = v;
    return r === 0 ? [x, y, z] : r === 1 ? [-y, x, z] : r === 2 ? [-x, -y, z] : [y, -x, z];
  };
  const T = (p) => (p ? R(p).map((c, i) => c + o[i]) : p);
  const casing = (min, max) => {
    const a = T(min), c = T(max);
    return { min: a.map((x, i) => Math.min(x, c[i])), max: a.map((x, i) => Math.max(x, c[i])) };
  };
  const set = {
    block: (x) => b.block({ ...x, ...casing(x.min, x.max), chamfer: x.chamfer && (Array.isArray(x.chamfer) ? x.chamfer.map((a) => ({ ...a, direction: R(a.direction) })) : { ...x.chamfer, direction: R(x.chamfer.direction) }) }),
    sheet: (x) => b.sheet({ ...x, ...casing(x.min, x.max) }),
    part: (x) => b.part({ ...x, poly: x.poly.map(T), n: R(x.n), as: R(x.as), translate: x.translate && x.translate.map(R) }),
    cladding: (x) => b.cladding({ ...x, poly: x.poly.map(T), n: R(x.n), as: R(x.as) }),
    screw: (x) => b.screw({ ...x, pos: T(x.pos), dir: R(x.dir) }),
    bolt: (x) => b.bolt({ ...x, pos: T(x.pos), dir: R(x.dir) }),
    hole: (x) => b.hole({ ...x, pos: T(x.pos), dir: R(x.dir) }),
    hardware: (x) => b.hardware({ ...x, pos: T(x.pos), n: R(x.n), as: R(x.as), hingeAxis: R(x.hingeAxis), pin: T(x.pin), group: x.group && `${x.group} #${id}` }),
    angleBracket: (x) => b.angleBracket({ ...x, c: T(x.c), nA: R(x.nA), nB: R(x.nB) }),
    glueLineStrokeLine: (p1, p2) => b.glueLineStrokeLine(T(p1), T(p2)),
    size: () => {},                                       // maatlijnen horen bij het losse ontwerp
  };
  return new Proxy(b, {
    get(target, k) {
      if (k in set) return set[k];
      const v = Reflect.get(target, k);
      return typeof v === 'function' ? v.bind(target) : v;
    },
    set(target, k, v) { return Reflect.set(target, k, v); },
  });
}
