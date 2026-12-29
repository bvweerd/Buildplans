# Automatic cheese turning cabinet: drive, wiring and program

Belongs to the design `cheeseTurner`. The drawings and the shopping list come from the configurator; this page has what a drawing
cannot show. Program: [cheese-turner.yaml](cheese-turner.yaml) (ESPHome, runs on its own or with Home Assistant). ESPHome
2026.12 accepts it (configuration check and code generation), but it has not run on a built cabinet yet: do the tests below first.

## How it turns

- Every cheese lies between two loose planks with 10 mm of play. The rotor swings half a turn, all cheeses at once, and each lies
  on the other plank. The next time it swings **back the way it came**.
- During the swing the cheeses lean on two rear battens, always the same ones. That is why the front needs no bars, and why the
  rotor never makes a full turn: with the front down the cheeses would fall out. Two stop blocks make that impossible.
- The worm gear holds the rotor when the power is off.

## How often

| Youngest cheese in the cabinet | Turn |
|---|---|
| up to 2 weeks | every day |
| 2 to 6 weeks | every 2 days |
| older | once a week |

A rule of thumb: the recipe has the last word. All cheeses turn together, so the youngest decides; turning an old one more often does no harm. Enter the
date of your youngest cheese; the program does the rest at 8:00.

## Wiring (24 V DC)

```
230 V ─ plug ─ power supply 24 V 5 A ─ fuse 3 A slow ─┬─ emergency stop ─ door switch ─ BTS7960 B+ ─ motor (M+ M−)
                                                     ├─ 24 → 5 V converter ─ ESP32, BTS7960 logic
                                                     └─ MOSFET or relay module ─ fogger with fan
```

| ESP32 | To |
|---|---|
| GPIO25 | limit switch of the loading position, closed contact (NC) to ground |
| GPIO26 | limit switch of the turned position, NC to ground |
| GPIO27 | second contact of the door switch, closed when the door is closed, to ground |
| GPIO32, GPIO33 | BTS7960 RPWM and LPWM; R_EN and L_EN to 5 V; all grounds together |
| GPIO18 | module that switches the fogger |
| GPIO21, GPIO22 | SHT31 sensor SDA and SCL, supply 3.3 V |

- **Emergency stop and door switch are in the feed of the motor itself.** The program sees the door too, but safety does not depend
  on it.
- The limit switches work through the program only. If one fails the rotor runs gently against its stop block and the motor stops
  after 40 s with a fault. Check the fuse rating against the data sheet of your motor.
- The cooler has its own power supply and thermostat: set it to 12 °C.
- Keep the 230 V side in a closed, earthed box behind a residual-current device (30 mA). Have an electrician do anything beyond a plug.
- Everything with contacts sits outside the damp cabinet, except the sensor, the switches and the fogger: use cable glands and
  leave a drip loop.

## First test

1. Planks out, chain off. Swing the rotor by hand from stop to stop: 15 mm free all round, the pin flat on both blocks.
2. Press each limit switch and the door switch by hand and watch the inputs change in ESPHome.
3. Chain on, planks in, no cheese. Press *Go to the loading position*, with a hand on the emergency stop. Runs it the wrong way? Swap the two motor
   wires. From the loading position the **rear** battens must go down first.
4. *Turn now*: about 20 s, and it stops at the switch. Open the door halfway: it must stop at once.
5. Repeat with a closed can of water of the weight of a cheese in every place, and then with only the upper half filled.
6. Switch *Turn automatically* on.

## Use

- Load and empty it only in the loading position, spread over the tiers: as many cheeses above as below the axle.
- Cheeses smaller than 80 % of the diameter you chose drop between the battens: build the cabinet for your largest mould.
- Young cheese that is still wet sticks to the plank. Dry it a day or two on the draining table or the rack first, until the rind feels dry.
- Swap the planks for a clean, dry set whenever they feel damp or smell. Wipe up mould on the battens at the same time.
- Water tray: fresh water every week, and scrub it: fog spreads whatever grows in it.
- Selling cheese? Ask the food authority first (NVWA, Livsmedelsverket or your municipality), also about wooden planks.
