# Polytunnel – structural concept

Why the polytunnel (`designs/polytunnel/`) is built the way it is. December 2026; calculation in `structure.js`.

## Requirements

- Sweden: snow sk 1.5–3.0 kN/m², wind garden/open, frost depth 0.8–1.5 m. 4–6 m wide, 3–15 m long.
- Home-made from DIY-store timber (45 × 95 ripped to laths, 45 × 45 … 145 blocks, 45 × 145 sill, 95 × 95 posts) with one jig on
  the floor. Greenhouse film 200 µm in clamping profiles, or bendable polycarbonate.
- Winter use is a choice that decides the structural system: film off / sweep snow, or snow stays.
- Two beds along the walls and a path in the middle (5 m: ± 1.6 m each). Posts of a support row at ± 1/3 of the width stand
  exactly on the edge between bed and path; the beam above carries plant strings. Ventilation 15–25 % of the floor.

## Round or gothic

| | Round (half circle) | Gothic (two arches meeting in the ridge) |
|---|---|---|
| Snow | lies on ± 87 % of the width; nearly flat at the top, drift on one side (μ3 up to 2.0) | slides off sooner, no flat part; weakest point halfway up |
| Practice | cheap, classic | recommended for snow (Missouri, Cornell, Vermont extension) |
| Making | one jig, one arch | one jig for half an arch, ridge joint with two cleats and bolts, ridge purlin |

Gothic snow is calculated as a gable roof with the local slope (EN 1991-1-3 §5.3.3: μ 0.8 up to 30°, 0 from 60°, one half at
half). **That is an assumption**: the standard does not mention the pointed arch.

## System per winter use

1. **Film off / sweep snow**: free ladder arch, or with a tie at ± 2 m by choice.
2. **Snow stays**: the same, or an arch on two support rows (posts 95 × 95, double beam, saddle block per arch). If that fails
   too: a red message.

Few controls; the design picks the rest, per arch spacing from wide to narrow: the chosen system, the other one (yellow
message), then support rows. The tie holds the feet together: less thrust, fewer arches and footings (gothic 5 m,
full snow: 13 arches over 8.5 m; without a tie it does not reach the strength), but headroom ± 1.95 m. Up to ± 2.2 kN a single tie with 3 screws per side; above
that a double tie with 1 or 2 carriage bolts M10 per side through a 150 block (± 6 / 10 kN).

Arch spacing follows the standard sheet of 2100 (+ 10 mm H-profile) over 2, 3 or 4 bays: 1055, 703 or 527 mm; the length goes in
whole sheets, with film too. When single laths fail, or pass only with a block in every segment, every lath is two glued layers
(D4/PU on the jig, staggered joints): ± 20–25 % more timber per arch, but fewer arches, bolts and anchors.

## The arch: two ways to fail

- **Bending of the arch** → distance between the laths (block height hk): one lath in tension, the other in compression,
  σ = M / (d · A_lath) ± N / (2 · A_lath).
- **Shear (Vierendeel)** → the laths bend between two blocks: σ = (V/2) · (free length / 2) / W_lath. Higher blocks do not help,
  only a shorter free length: a **block length per segment**, long at feet and posts, short elsewhere.

Both together (EN 1995-1-1 6.2.3 and 6.2.4): σt / ft,d + σm / fm,d ≤ 1 and (σc / fc,d)² + σm / fm,d ≤ 1. The laths are ripped from
45 × 95, so they count as **C14** (EN 338: fm 14, ft 7.2, fc 16 N/mm²) in service class 3. kmod 0.65 for snow (medium) and 0.9 for
wind as the main action (instantaneous: Svenskt Trä, *Dimensionering av träkonstruktioner* part 2, 2019, table 2.1). The app shows
the share used as an equivalent bending stress. The axial force relieves the tension lath under snow; that is left out.

Order: lath thickness from the bending radius (± r/120) → hk as small as possible → block length per segment → only then arches
closer. Blocks stay 45 × 45 (± 2 × the lath): higher makes a truss a home builder does not saw, a piece of lath makes it weak.

**Blocks follow the bend**: a straight block of length l leaves a gap l²/8r; above ± 1 mm the lath lies hollow. So at most
√(8 · r · 1 mm), ± 150 mm at r 2.9 m (`cleatMax` in `arch.js`). If the shear asks for more: glued laths or arches closer.

## Lengthwise and foundation

- Purlins 45 × 70 carry the cladding and stop the arches buckling sideways; they do not help against bending. Wind bracing
  crossed in the end bays.
- Sill 45 × 145 on edge on footings ≤ 2.11 m apart (continuous beam, M ≈ q·L²/10, biaxial), one anchor per footing; the other feet
  with two carriage bolts. Footings also under door posts and support posts, to below the frost line.
- Or a concrete strip all round: 400 high, ± 220 wide along the sides, 200 under the end walls, 4 × Ø10, on 100 mm of crushed
  stone, a bracket for every arch foot. Frost-susceptible ground: XPS ground insulation outside, or footings.

## End walls

Studs in the plane of the end arch, double door posts, head rail, hatch; a support post counts as a stud. The film is clamped as
on a timber frame (First Tunnels): laths ripped like the arch laths, wood screws 4 × 40 every ± 300 mm. On the end arch the
lath lies on the outside, over roof film and folded end wall film, and bends flat; on the face of the wall it would have to bend
on edge, which is impossible. Straight pieces along bottom rail, outer door post (the inner one stays free for the door) and
head rail (clear of the hinges); on door and hatch inside on the frame.

## Design basis

By default a building (Eurocode/EKS, 50 years, γ 1.5). EN 13031-1 (greenhouses) allows a shorter design life:

| Class | Life | Snow sk | Wind qp | KFI (on γ) | Total snow / wind |
|---|---|---|---|---|---|
| Eurocode | 50 years | × 1 | × 1 | 1 | 1 / 1 |
| B15 (CC1) | 15 years | × 0.79 | × 0.83 | 0.9 | ± 0.71 / 0.75 |
| B5 (CC0) | 5 years | × 0.59 | × 0.68 | 0.8 | ± 0.47 / 0.55 |

- Wind: cprob(n) of EN 1991-1-4 (4.2) with K 0.2, n 0.5; snow: Gumbel, coefficient of variation 0.5; KFI from the German annex
  (DIN EN 13031-1:2021). **The Swedish values are not known: assumption.**
- Sweeping (0.5 kN/m²) is a controlled load: KFI only, no reduction for the design life.
- B5 only for structures with a limited life (small tunnels): a warning. Hobby greenhouses are formally outside EN 13031-1, so
  Eurocode stays the default.

## Roll-up motor (option)

Per side wall a 24 V motor (60 Nm, limit switches) on the end of the roll tube, 140 mm outside the rear end wall, climbing on a
telescopic arm around a post 95 × 95 on its own footing ± 1 m inside the side. Control box (230 → 24 V, thermostat, manual/auto)
inside on the door post; **the 230 V connection (outdoor socket with RCD) by an electrician**. Open from ± 25 °C, closed below
± 18 °C, and closed in storm and snow.

Prices of all variants of a tunnel of 10550 × 5000: [polytunnel-10550x5000.md](polytunnel-10550x5000.md) (generated:
`node tools/greenhouseVariants.mjs 10550 5000 > docs/polytunnel-10550x5000.md`).

Sources: [Missouri – snow removal](https://ipm.missouri.edu/MPG/2011/3/Snow-Removal-From-High-Tunnels/),
[Cornell – structures](https://blogs.cornell.edu/hightunnels/structures),
[Vermont – prevent collapse](https://uvm.edu/vtvegandberry/factsheets/PreventGreenhouseCollapse.html),
[Illinois – snow and ice](https://extension.illinois.edu/blogs/commercial-fruit-and-vegetable-growers/2025-01-23-be-diligent-snow-and-ice-removal-high).
