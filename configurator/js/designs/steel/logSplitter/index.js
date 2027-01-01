// Log splitter on wheels: the steel is made at home, everything that holds oil under pressure is bought.
import { choice, paintParameter, weldingDone } from '../../../blocks/steelFrame.js';
import { number } from '../../../blocks/parameters.js';
import { frame } from './frame.js';
import { CLEAR, sizes, TRAY, YL } from './sizes.js';
import { HIGH, strength } from './strength.js';
import { splittingBeam } from './tools.js';

const KW = { 400: 3, 230: 2.2 };

/** @type {import('../../../types').Design} */
export default {
  id: 'logSplitter', name: 'Hydraulic log splitter (preliminary design)', sv: 'Hydraulisk vedklyv (preliminär)', category: 'Yard & outdoor living', outside: true, welded: true, preliminary: true,
  description: 'Horizontal log splitter of 7 or 10 tonnes on wheels: a heavy rolled beam with a fixed wedge, moved by a bought cylinder, power unit and two-hand valve. Buying is cheaper and safer: a new electric splitter of 7 to 8 tonnes costs 4000 to 6000 kr, with CE marking. This one only makes sense when you already have the hydraulics or the steel, and weld well.',
  parameters: [
    choice('force', 'Splitting force', 'Dimensions', '7', [['7', '7 tonnes: cylinder 70 mm at 180 bar'], ['10', '10 tonnes: cylinder 80 mm at 200 bar']], { hint: '7 tonnes splits almost all birch and spruce up to 30 cm' }),
    choice('log', 'Longest log', 'Dimensions', '500', ['400', '500', '600'].map((v) => [v, `${v} mm`]), { hint: 'also the stroke of the cylinder you buy' }),
    number('height', 'Working height', 600, 800, 650, { hint: 'top of the beam; lower is easier with heavy logs' }),
    choice('motor', 'Electric motor', 'Layout', '400', [['400', '3 kW, 400 V'], ['230', '2.2 kW, 230 V, slower']]),
    paintParameter(true),
  ],
  groups: () => ['steelBeam', 'steelTube', 'steelFlat', 'steelCut'],
  fixMat: () => 'hotDipGalvanised',
  build(p, b) {
    const s = sizes(p), k = { b, p, s };
    splittingBeam(k);
    frame(k);
    const { lift, m } = strength(k), { xc, top } = k.console, mv = k.moving, kN = s.F / 1000;
    b.size('front', [s.x0, 0, 0], [s.x1, 0, 0], 'h', 'lower', 0);
    b.size('front', [s.x0, 0, 0], [s.x0, 0, s.zt], 'v', 'left', 0);
    b.size('front', [mv.end, 0, 0], [mv.end, 0, top], 'v', 'right', 0);
    b.size('front', [s.xf, 0, s.zt], [s.xw, 0, s.zt], 'h', 'upper', 0);
    b.size('front', [75, 0, s.zt], [s.xf - 65, 0, s.zt], 'h', 'upper', 1);
    b.size('side', [0, -YL, 0], [0, YL, 0], 'h', 'lower', 0);
    const q = (KW[p.motor] * 600 * 0.85) / s.bar, out = (s.litres / q) * 60;
    b.infoLine('Outside dimension (L × W × H)', `${Math.round(mv.end + 125)} × ${2 * mv.half} × ${top} mm`);
    b.infoLine('Moving', `± ${Math.round(m)} kg with oil on two wheels and a jockey wheel that carries ± ${Math.round(lift * (mv.grip - s.axle) / (s.front + 63 - s.axle))} kg: nothing to lift, ± ${Math.ceil(m * 0.08)} kg to push on a hard yard`);
    b.infoLine('Winding it up', `after ± ${Math.round(mv.up.touch / 5) * 5} mm the wheels carry, after 200 mm the rear feet are ± ${Math.round(mv.up.free / 5) * 5} mm free`);
    b.infoLine('Splitting force', `${kN.toFixed(0)} kN at ${s.bar} bar`);
    b.infoLine('Time for a full stroke at full force', `± ${Math.round(out)} s out and ${Math.round(out * s.back)} s back; the two-stage pump is faster until the log resists`);
    b.infoLine('Opening between pusher and wedge', `${s.S + CLEAR} mm; the pusher stops ${CLEAR} mm before the edge`);
    b.infoLine('Levers', `360 mm apart, ${Math.round(s.xf - xc - 180)} mm behind the pusher and ${TRAY - 20} mm beside the beam`);
    messages(b, p, s);
    weldingDone(b, p, { outside: true, timber: false });
    steps(b, s);
  },
};

function messages(b, p, s) {
  b.message('warning', 'Preliminary design, not a CE-marked machine: have the welds of the wedge, the lugs and the stiffeners tested for cracks by a qualified welder (dye penetrant) before the first log. Use EN 609-1 (log splitters, safety) as your guide. Whoever makes a machine, also for himself, has to meet the EU rules for machines.');
  b.message('warning', 'Two-hand control: never tie down, extend or bypass a lever. Letting go of either one must send the pusher back by itself. Test that every time before you start; if it fails, stop using the machine.');
  b.message('warning', 'One person only: whoever lays the log also works both levers. Everybody else, and every child, stays at least 5 m away. Never hold a log while it moves.');
  b.message('warning', `Oil at ${s.bar} bar: buy the cylinder, the hoses and the valve ready-made and never weld on them. Have the relief valve set at ${s.bar} bar and sealed, below the ${s.rated} bar the cylinder is rated for; a higher pressure overloads the welds. Never look for a leak with your hand: the jet goes through skin.`);
  b.message('info', 'Wear safety glasses, hearing protection, gloves and boots with steel toecaps. Split logs of 30 cm at most, sawn square, lying flat on the beam, along the grain and never across it.');
  b.message('info', `The strength is worked out with the full force ${HIGH} mm above the beam and a factor of 2 on every part and weld that carries it. 10 tonnes is the most this design allows: do not fit a larger cylinder.`);
  b.message('info', 'A log that sticks: let the pusher go back, switch off, pull out the plug and then knock the log off the wedge from behind with a hammer.');
  b.message('info', p.motor === '400' ? '3 kW on 400 V: a 16 A socket with a residual current device. An electrician connects the motor and the switch.' : '2.2 kW on 230 V starts heavily: a 16 A socket with a slow fuse and a short cable of 2.5 mm². An electrician connects the motor and the switch.');
  b.message('info', 'No petrol engine: its hot exhaust would sit under the hoses and the beam. That needs another frame.');
  b.message('info', 'Every season: look for cracks at the wedge, the lugs and the sled with the paint clean, check the hoses, tighten the bolts of the sled and replace the oil filter.');
}

function steps(b, s) {
  b.step('Buy the cylinder, the power unit and the valve first and measure them: the distance between the lugs and the sled follows the closed cylinder. Then order the beam and the laser-cut plates.');
  b.step('Mark the wedge and the lugs in the middle of the beam, right above the web, and tack them. These plates need no preheating above 5 °C, but the electrodes or the wire must be dry.');
  b.step('Weld the stiffeners first. Then the wedge: a throat of 6 mm on both sides in three runs, alternating left and right, without a stop at the front. Weld the lugs from outside in the bevel with a piece of pipe and the pin in place, then the rear plate. Leave these welds as they are: no grinding.');
  b.step('Have the welds tested, and only then weld on the cross tubes, the arms and the console. Keep the ground clamp on the beam, never on the cylinder.');
  b.step('Weld pusher and ears on the sled plate. Slide the sled on the beam, bolt on the keeper rails and check that it runs over the whole length by hand with 1 mm play; grease the flange.');
  b.step('Paint everything but the top and the edges of the upper flange. Close all tube ends with a plug or plate.');
  b.step('Fit the axle and the wheels, clamp the jockey wheel on the front cross tube, and fit the power unit on its bearers, the cylinder with its pins, the valve and the switch. Let a hose shop press the hoses.');
  b.step('To move it: unplug it, loosen the clamp, let the jockey wheel down to the ground, tighten the clamp and wind it down 200 mm. The wheels then carry the rear and the feet hang free. To split: wind it back up until the machine stands firm on its four feet, and pull the jockey wheel clear of the ground.');
  b.step(`Fill with oil, let the cylinder go in and out ten times without a log to get the air out, and have the relief valve set to ${s.bar} bar with the gauge at the end of the stroke. Seal it.`);
  b.step('Test both levers: one alone does nothing, letting go of either brings the pusher back. Then a small log, then a large one; look at the welds after each.');
}
