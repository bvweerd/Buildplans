// Bouwsteen verplaatst: een stuk ontwerp (bv. een deur of raam met kozijn uit kozijn.js) op een andere plek
// bouwen, verschoven en gedraaid om de z-as in stappen van 90°. Geeft een builder terug die alle punten en
// richtingen omrekent en de rest (artikelen, meldingen, groepen, lijm) gewoon doorgeeft aan de echte builder.
//   const Bd = verplaatst(b, { o: [x, y, z], rot: 90 });   // rot in graden: 0, 90, 180, 270
//   bouwDeur(p, Bd, { buiten: true, los: false });
// Het lokale assenstelsel is dat van kozijn.js: de muur ligt in het xz-vlak, de buitenkant aan −y.

// teller per model (op de builder, via de proxy ook bij geneste stukken): scharniergroepen per verplaatst stuk uniek
// houden, en hetzelfde ontwerp geeft altijd dezelfde nummers, wat er ook eerder in het proces gebouwd is
const TELLER = Symbol('verplaatst');
export function verplaatst(b, { o = [0, 0, 0], rot = 0 } = {}) {
  const id = (b[TELLER] = (b[TELLER] ?? 0) + 1);
  const r = ((Math.round(rot / 90) % 4) + 4) % 4;
  const R = (v) => {
    if (!v) return v;
    const [x, y, z] = v;
    return r === 0 ? [x, y, z] : r === 1 ? [-y, x, z] : r === 2 ? [-x, -y, z] : [y, -x, z];
  };
  const T = (p) => (p ? R(p).map((c, i) => c + o[i]) : p);
  const kader = (min, max) => {
    const a = T(min), c = T(max);
    return { min: a.map((x, i) => Math.min(x, c[i])), max: a.map((x, i) => Math.max(x, c[i])) };
  };
  const zet = {
    blok: (x) => b.blok({ ...x, ...kader(x.min, x.max), afschuin: x.afschuin && (Array.isArray(x.afschuin) ? x.afschuin.map((a) => ({ ...a, richting: R(a.richting) })) : { ...x.afschuin, richting: R(x.afschuin.richting) }) }),
    plaat: (x) => b.plaat({ ...x, ...kader(x.min, x.max) }),
    deel: (x) => b.deel({ ...x, poly: x.poly.map(T), n: R(x.n), as: R(x.as), verschuif: x.verschuif && x.verschuif.map(R) }),
    bekleding: (x) => b.bekleding({ ...x, poly: x.poly.map(T), n: R(x.n), as: R(x.as) }),
    schroef: (x) => b.schroef({ ...x, pos: T(x.pos), dir: R(x.dir) }),
    bout: (x) => b.bout({ ...x, pos: T(x.pos), dir: R(x.dir) }),
    gat: (x) => b.gat({ ...x, pos: T(x.pos), dir: R(x.dir) }),
    beslag: (x) => b.beslag({ ...x, pos: T(x.pos), n: R(x.n), as: R(x.as), draaias: R(x.draaias), pen: T(x.pen), groep: x.groep && `${x.groep} #${id}` }),
    hoekijzer: (x) => b.hoekijzer({ ...x, c: T(x.c), nA: R(x.nA), nB: R(x.nB) }),
    lijmLijn: (p1, p2) => b.lijmLijn(T(p1), T(p2)),
    maat: () => {},                                       // maatlijnen horen bij het losse ontwerp
  };
  return new Proxy(b, {
    get(doel, k) {
      if (k in zet) return zet[k];
      const v = Reflect.get(doel, k);
      return typeof v === 'function' ? v.bind(doel) : v;
    },
    set(doel, k, v) { return Reflect.set(doel, k, v); },
  });
}
