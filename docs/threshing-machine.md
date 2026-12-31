# Electric threshing machine: settings, wiring, calculations and first test

Belongs to the design `threshingMachine`. The drawings and the shopping list come from the configurator; this page has what a drawing
cannot show. **Nobody has built this machine yet.** The sizes and speeds come from working ranges of small threshers and from the
calculations below, so take the tests seriously and expect to adjust something.

## How it works

1. You push a thin layer through the **feed chute**, ears first. The drum pulls it in at the left end.
2. Pegs on the drum strike and rub the ears over a **concave** of round steel bars. The guide laths above the drum slant, so the crop
   moves to the right while it goes round a few times.
3. Paddles throw the **straw** out at the right end, at the rear, through the straw chute.
4. **Grain and chaff** fall between the bars, over two smooth pans, as a thin curtain through a 50 mm slot into the wind channel.
5. Two fans blow the chaff out at the rear. Grain is heavier, drops through the floor onto the **sieve**, and from there into the
   grain box, which slides out at the left.

## Settings

| Crop | Speed over the pegs | Drum | Bars | Sieve |
|---|---|---|---|---|
| wheat, rye, spelt, barley, oats | 18 m/s, start at 15 | 1010 rpm | 9 mm apart (16 mm works, with more short straw) | 6 × 6 mm |
| beans, peas | 9 m/s, start at 7 | 510 rpm (step pulley: 550) | 16 mm apart | 13 mm |

| You see | Do |
|---|---|
| broken grain | 10 % slower |
| grain left in the ears | dryer crop, thinner layer; only then 10 % faster, never above 20 m/s (1125 rpm) |
| grain behind the machine | less wind |
| chaff or short straw in the box | more wind; sieve and blow a second time |
| straw winds round the drum | stop: the crop is too damp or too long. Cut long straw in half |

The first figures are a start, not a truth: every harvest differs. Write down what worked. Without an inverter there are two
speeds; you move the belt to the other pair of pulleys.

**Spelt** comes out of the drum in its husk and needs a dehuller. **Ergot** (black, longer than a grain) is poisonous: pick it out of rye above all,
and do not eat or feed a lot that is full of it.

## Wiring

A person who is allowed to work on mains does this. With inverter:

```
230 V 16 A socket ─ RCD that suits inverters ─ contactor ─ inverter 1.5 kW ─ screened cable ─ motor, in delta (3 × 230 V)
contactor coil ─ emergency stop (NC) ─ lid switch (NC) ─ two chute switches (NC) ─ start (NO), with a holding contact across it
inverter: its own start and stop button and speed knob in the lid of the box, stop = ramp of 10 s
230 V ─ speed controller ─ two fans
```

- The **contactor before the inverter** takes the mains away when the emergency stop or one of the switches opens, without any program in
  between, and stays off after a power cut. The drum is then *not* braked and may run on for up to a minute. The ordinary stop of the inverter does
  brake; use that one, and open nothing until the drum stands still. Do not use the contactor for every start and stop: that wears the inverter.
- After the contactor closes, the drum must stand still until you press start on the inverter. Test that.
- An inverter with a built-in safe torque off (STO) is an alternative without this contactor, but costs ± €700 instead of ± €150.
- A cheap inverter is open (IP20): put it with the contactor in a closed box with filter mats, away from the straw, and blow it clean.
- If the inverter trips on overvoltage while braking, make the ramp longer.
- Automatic restart off, also after a power cut or a fault. Set the rated current of the motor for the overload protection.
- Ordinary RCDs can go blind on the leakage current of an inverter. The manual of the inverter says which type it asks for (often B or F).
- Earth the motor, the inverter, the bearings and the concave bars: dry straw makes static.

Without inverter, on 230 V or 400 V: a **magnetic starter**, wired by the same person.

```
socket ─ RCD 30 mA ─ magnetic starter with overload relay ─ motor (on 400 V in star)
coil 230 V ─ emergency stop (NC) ─ lid switch (NC) ─ two chute switches (NC) ─ stop (NC) ─ start (NO), with a holding contact of the starter across it
```

Every switch that opens lets the starter drop out, and so does a power cut; it stays off until you press start. Never use a starter that
latches mechanically. A ready-made switch box with a socket (for a router table) cannot take the lid and chute switches. There is no
brake: the drum runs on. On 230 V: own socket, 16 A slow.

## Driving it without an inverter

| Drive | Speed | For and against |
|---|---|---|
| three-phase motor + inverter | any | soft start, brakes; needs a box and careful settings |
| used three-phase motor + inverter | any | the same for less; the plate has to say 230/400 V, else no full power on 230 V |
| single-phase motor on 230 V | 15 or 18 m/s, by moving the belt | plugs in anywhere; high starting current |
| used three-phase motor on 400 V | 15 or 18 m/s, by moving the belt | cheapest; needs a 400 V socket, and swapped phases turn the drum backwards |

With beans the second pair of pulleys gives ± 10 m/s instead of 15.

Other ideas, not choices in the design:

- **Treadmill motor with its own controller**: cheap and any speed, but the board is live with mains voltage, some go to full speed when
  they are switched on, and the motor is open to dust. Only for someone who knows electronics: closed box, magnetic starter in front, and pulleys
  chosen so that the highest motor speed gives no more than 20 m/s at the drum.
- **Vacuum cleaner, drill or washing machine motor with a dimmer**: no. Without load these race; the drum is then over its safe speed within seconds.
- **Dimmer or fan controller on the single-phase motor**: no. It loses its torque and burns out.
- **Petrol engine**: no. A hot exhaust between straw and dust is a fire.

## Calculations

Drum: the timber version.

| What | Value |
|---|---|
| Speed over the pegs | π × 0.339 m × 1010 / 60 = 18 m/s |
| Drum with shaft | ± 21 kg; stored at 1010 rpm ± 1.2 kJ, a 20 kg sack that falls 6 m |
| Band clamps | they alone could hold staves, pegs and paddles at 20 m/s: up to ± 1270 N each, working load 2500 N. The screws and glue come on top |
| Wheel axle Ø20 | 91 to 103 N/mm² over a bump, of 235 |
| Shaft Ø25, C45 | belt pull 600 N, doubled for a jam, 77 mm outside the bearing: 60 N/mm², plus the torque |
| Wind | 2 × 1400 m³/h through 0.25 × 0.60 m = 5.2 m/s; 4.1 m/s in the 750 mm chamber |
| Capacity | estimate 40–60 kg/h, so 1000 kg in 17 to 25 hours. Damp or weedy crop: much less |

Chaff flies at 1–4 m/s, short straw at about 5, wheat only at 7–8. The wind stays between those.

The fans must really deliver 1400 m³/h against the resistance of the guards and the channel: compare the curve in the data sheet
at 30–50 Pa, not the free-air figure.

## Timber or welded steel

The choice *Drum and concave* changes only those two; frame, walls, chutes and winnowing stay timber. A 45 × 95 on edge is stiffer and
cheaper than thin tube, and timber damps the shaking.

| | Timber | Welded steel |
|---|---|---|
| Drum | eight glued staves, band clamps | eight bars 8 × 50 through slots in discs of 8 mm |
| Balance | can shift when the timber dries or gets damp | stays |
| Clearance to the pegs | fixed, 25 mm | 15 to 35 mm |
| Concave | bars through the end walls | loose rack; with beans a second one for grain |
| You need | drill press or guide | to be able to weld well |

- **The bars go through the discs.** The rim outside a slot holds a bar when its weld breaks. Do not weld bars on the outside of a disc
  instead. Weld both sides of every crossing over the full 50 mm: 4 mm throat.
- Order: tack everything on its shaft, straighten until it runs true within 2 mm, weld opposite bars in turn, balance. A disc or ring
  can be laser-cut from the drawing, or sawn from 8 mm plate with an angle grinder, a drill and a file.
- A bar carries its own centrifugal force and that of its pegs: 136 N/mm² at 20 m/s with the safety factor in it, of 235 allowed.
- **The rack** hangs on four M8 bolts in upright slots. A loose bolt lets it sink away from the drum, not into it. Set the clearance with
  the plug out, turn the drum by hand, tighten all four lock nuts.
- To change racks the lid, the guide panels and the drum come out.
- The steel drum is heavier and runs on longer. Look at its welds before every threshing day; a crack means: do not run it.

## Moving it

Two wheels of 400 mm hang 15 mm above the ground at the motor end; two people lift the handles at the other end, ± 25 kg each (30 kg with
the long steel version), and roll it like a wheelbarrow. In use it stands on its four legs: on wheels it would shake and wander.
The low rails under the motor come down when you lift: there is room for ± 8 cm of lift at the end of the frame. Plug out, box empty.
Without the chutes it is 910 mm wide.
The chutes come off with four star knobs each, and their posts with four more. They do not fold: the feed chute is longer than the
machine is high. A pallet is no good base: it needs a pallet truck and a hard floor, and lifts the feed table 15 cm too high.

## Balance

An unbalanced drum shakes the machine loose. Lay the finished drum, pegs and pulley included, with its shaft on two level steel edges and let it
roll. The heavy side goes down: put a screw with washers in a stave opposite it, near the end disc, until the drum stays
where you leave it. All screws go into the wood over a disc, and get glue. 10 g at 115 mm pulls 13 N at full speed, 100 g already 130 N.

## First test

1. Plug out. Turn the drum by hand: 25 mm free over the bars, 8 mm at the ends, nothing touches. All nuts with thread locker.
2. Lid, belt guard and both chutes on. Direction: seen from the motor side the drum turns **anticlockwise**.
3. Stand at the left or right front corner, never in line with the pegs or behind the straw chute. Start at 10 Hz, stop, look; then 25, 40 Hz and full
   speed, two minutes each. It must not shake at any speed; if it does, balance again. Without an inverter it cannot start slowly:
   use the slow pulleys and switch it on for a second first.
4. Press the emergency stop at full speed and time how long the drum runs on. Write that time on the lid.
5. Take the lid off at a standstill and try to start: it must not run. Do the same with each chute.
6. Ten minutes at full speed. Plug out, feel the bearings (hand-warm is fine), retighten nuts and band clamps.
7. One sheaf. Look at grain, straw and chaff and set speed and wind. Check nuts and band clamps after one hour and every threshing day.

## Safety

- The drum kills. The **chutes keep arms away from it: never shorten them**. Do not lean into them, keep children away from the machine.
- Never push with your hand; use a wooden stick shorter than the chute. Jam: plug out, wait, lid off.
- Two people: one feeds, one takes the straw away and can reach the plug.
- Stones, wire and bale twine become bullets: check the sheaves.
- P3 mask, goggles, ear protection. Dust from mouldy grain makes you ill for life; dust in a closed shed can explode. Work outside.
- Compare the chutes with EN ISO 13857 and the machine with your national rules before you lend it out or let staff use it: a machine you built yourself
  is your responsibility.

## Sources

- Speed, clearance and energy of small peg-drum threshers for wheat:
  [modification of a wheat thresher](https://cyberleninka.ru/article/n/modification-and-performance-evaluation-of-a-wheat-thresher),
  [study of a peg drum](https://journals.ekb.eg/article_200943_8be017f14081b8fa3453d0cc6d155eb4.pdf) (both only through their summaries)
- Air speeds: [aerodynamic properties of wheat and straw](https://agro.icm.edu.pl/agro/element/bwmeta1.element.agro-article-cc3ac06c-0b49-443c-ac47-5cf15293834c/c/Aerodynamic_properties_of.pdf)
- Small home-made threshers: [Farm Hack](https://farmhack.org/node/204), [Washington State University](https://vegetables.wsu.edu/creating-a-grain-thresher/)
