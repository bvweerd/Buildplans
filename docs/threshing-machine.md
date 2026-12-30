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

The first figures are a start, not a truth: every harvest differs. Write down what worked. With the single-phase motor the speed is
fixed; another speed means another pulley.

**Spelt** comes out of the drum in its husk and needs a dehuller. **Ergot** (black, longer than a grain) is poisonous: pick it out of rye above all,
and do not eat or feed a lot that is full of it.

## Wiring

A person who is allowed to work on mains does this. With inverter:

```
230 V 16 A socket ─ RCD that suits inverters ─ inverter 1.5 kW ─ screened cable ─ motor, in delta (3 × 230 V)
                                                 ├─ STO inputs ─ emergency stop (NC) ─ lid switch (NC)
                                                 └─ start and stop button (momentary contacts), stop = ramp of 10 s
230 V ─ speed controller ─ two fans
```

- **Safe torque off (STO)**: the emergency stop and the lid switch take the current off the motor without any program in between. The
  drum is then *not* braked and may run on for up to a minute. The ordinary stop does brake; use that one, and open nothing until the drum stands still.
- If the inverter trips on overvoltage while braking, make the ramp longer.
- Automatic restart off, also after a power cut or a fault. Set the rated current of the motor for the overload protection.
- Ordinary RCDs can go blind on the leakage current of an inverter. The manual of the inverter says which type it asks for (often B or F).
- Earth the motor, the inverter, the bearings and the concave bars: dry straw makes static.

With the single-phase motor: a switch with **no-voltage release**, motor protection and emergency stop, with the lid switch in the
circuit of its coil. Own socket, 16 A slow, RCD 30 mA. There is no brake: the drum runs on.

## Calculations

| What | Value |
|---|---|
| Speed over the pegs | π × 0.339 m × 1010 / 60 = 18 m/s |
| Drum with shaft | ± 21 kg; stored at 1010 rpm ± 1.2 kJ, a 20 kg sack that falls 6 m |
| Band clamps | they alone could hold staves, pegs and paddles at 20 m/s: up to ± 1270 N each, working load 2500 N. The screws and glue come on top |
| Shaft Ø25, C45 | belt pull 600 N, doubled for a jam, 77 mm outside the bearing: 60 N/mm², plus the torque |
| Wind | 2 × 1400 m³/h through 0.25 × 0.60 m = 5.2 m/s; 4.1 m/s in the 750 mm chamber |
| Capacity | estimate 40–60 kg/h, so 1000 kg in 17 to 25 hours. Damp or weedy crop: much less |

Chaff flies at 1–4 m/s, short straw at about 5, wheat only at 7–8. The wind stays between those.

The fans must really deliver 1400 m³/h against the resistance of the guards and the channel: compare the curve in the data sheet
at 30–50 Pa, not the free-air figure.

## Balance

An unbalanced drum shakes the machine loose. Lay the finished drum, pegs and pulley included, with its shaft on two level steel edges and let it
roll. The heavy side goes down: put a screw with washers in a stave opposite it, near the end disc, until the drum stays
where you leave it. All screws go into the wood over a disc, and get glue. 10 g at 115 mm pulls 13 N at full speed, 100 g already 130 N.

## First test

1. Plug out. Turn the drum by hand: 25 mm free over the bars, 8 mm at the ends, nothing touches. All nuts with thread locker.
2. Lid, belt guard and both chutes on. Direction: seen from the motor side the drum turns **anticlockwise**.
3. Stand at the left or right front corner, never in line with the pegs or behind the straw chute. Start at 10 Hz, stop, look; then 25, 40 Hz and full
   speed, two minutes each. It must not shake at any speed; if it does, balance again. The single-phase machine cannot start slowly:
   switch it on for a second first.
4. Press the emergency stop at full speed and time how long the drum runs on. Write that time on the lid.
5. Loosen the lid at a standstill and try to start: it must not run.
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
