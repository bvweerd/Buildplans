// Builds a piece of a design (e.g. a door or window with frame) somewhere else, shifted and turned around the z axis in steps
// of 90°. Returns a builder that converts all points and directions and passes the rest (articles, messages, groups, glue)
// on to the real builder.
//   const Bd = translated(b, { o: [x, y, z], rot: 90 });   // rot in degrees: 0, 90, 180, 270
//   buildDoor(p, Bd, { outside: true, loose: false });
// The local axes are those of door.js and window.js: the wall lies in the xz plane, the outside at −y.

// counter per model (on the builder, through the proxy also for nested pieces): keeps hinge groups unique per moved piece,
// and the same design always gives the same numbers, whatever was built earlier in the process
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
    size: () => {},                                       // dimension lines belong to the separate design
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
