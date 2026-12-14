// Register van alle ontwerpen.
//
// Nieuw ontwerp: een bestand met één ontwerp exporteert het als default; een bestand met meer ontwerpen (een
// familie of bundel) exporteert `ontwerpen`, een lijst. Registreer het bestand hieronder. `categorie` staat
// altijd op het ontwerp zelf en bepaalt de groep in de keuzelijst (de lijst sorteert binnen een groep op naam).
// Hulpfuncties die een bestand ook exporteert, komen zo nooit per ongeluk in het register.
import picknicktafel from './picknicktafel.js';
import bijzettafel from './bijzettafel.js';
import werkbank from './werkbank.js';
import plantenbak from './plantenbak.js';
import wijnrek from './wijnrek.js';
import wandwijnrek from './wandwijnrek.js';
import klapzaagbok from './klapzaagbok.js';
import tuinbank from './tuinbank.js';
import loungebank from './loungebank.js';
import { hoekloungebank } from './hoekbank.js';
import tvmeubel from './tvmeubel.js';
import salontafelklep from './salontafelklep.js';
import stoelslank from './stoelslank.js';
import schommelbank from './schommelbank.js';
import ligbed from './ligbed.js';
import stapelbed from './stapelbed.js';
import boomrondbank from './boomrondbank.js';
import skistandaard from './skistandaard.js';
import klappicknicktafel from './klappicknick.js';
import kledingrek from './kledingrek.js';
import { ontwerpen as bedden } from './bedframe.js';
import { ontwerpen as tafels } from './tafels.js';
import { ontwerpen as stoelen } from './stoelen.js';
import { ontwerpen as kozijnen } from './kozijn.js';
import { ontwerpen as kasten } from './kasten.js';
import { ontwerpen as keukenkasten } from './keukenkasten.js';
import { ontwerpen as kisten } from './kisten.js';
import { ontwerpen as rekken } from './rekken.js';
import { ontwerpen as vlonders } from './vlonder.js';
import { ontwerpen as werkplaats } from './werkplaats.js';
import { ontwerpen as wand } from './wand.js';
import { ontwerpen as tuinopslag } from './tuinopslag.js';
import { ontwerpen as pergolas } from './pergola.js';
import { ontwerpen as dieren } from './dieren.js';
import zandbak from './zandbak.js';
import compostbak from './compostbak.js';
import { ontwerpen as kippenhok } from './kippenhok/index.js';
import { ontwerpen as berging } from './berging.js';
import tuinhuis from './tuinhuis.js';
import { ontwerpen as overkapping } from './overkapping/index.js';
import { ontwerpen as kas } from './kas/index.js';
import { ontwerpen as tunnelkas } from './tunnelkas/index.js';
import { ontwerpen as keuken } from './keuken.js';
import { ontwerpen as kleinetafels } from './kleinetafels.js';
import palletbank from './palletbank.js';
import containerberging from './containerberging.js';
import palletstelling from './palletstelling.js';
import { ontwerpen as sauna } from './sauna.js';
import { ontwerpen as decoratie } from './decoratie.js';
import { ontwerpen as varianten } from './varianten.js';

export const CATEGORIEEN = ['Tuin & terras', 'Woonkamer', 'Keuken & eetkamer', 'Slaapkamer & kinderkamer', 'Opbergen', 'Werkplaats', 'Badkamer & sauna', 'Deuren & ramen', 'Seizoen & decoratie'];

/** @type {import('../typen').Ontwerp[]} */
export const ontwerpen = [
  werkbank,
  picknicktafel, klappicknicktafel, tuinbank, loungebank, hoekloungebank, ligbed, boomrondbank, skistandaard, ...kozijnen,
  schommelbank, plantenbak,
  bijzettafel, tvmeubel, salontafelklep, stoelslank,
  wijnrek, wandwijnrek, klapzaagbok,
  ...tafels, ...stoelen,
  ...kasten,
  ...keukenkasten,
  ...kisten,
  ...rekken, kledingrek,
  ...bedden, stapelbed, ...vlonders, ...werkplaats, ...wand,
  tuinopslag[0], tuinopslag[1], pergolas[0], dieren[0], zandbak, compostbak, ...kippenhok, pergolas[1], dieren[1], tuinopslag[2], ...berging, tuinhuis, ...overkapping, ...kas, ...tunnelkas, ...keuken, ...kleinetafels, palletbank, palletstelling, containerberging, ...sauna, ...decoratie, ...varianten,
];

/** Controleert bij het laden of elk ontwerp de velden heeft die de rest van de app verwacht. */
export function controleerRegister(lijst) {
  const fouten = [], gezien = new Set();
  for (const [i, o] of lijst.entries()) {
    const wie = o?.id ?? `#${i}`;
    if (!o || typeof o.id !== 'string' || !o.id) { fouten.push(`${wie}: geen id`); continue; }
    if (gezien.has(o.id)) fouten.push(`${wie}: id komt twee keer voor`);
    gezien.add(o.id);
    if (typeof o.naam !== 'string') fouten.push(`${wie}: geen naam`);
    if (!CATEGORIEEN.includes(o.categorie)) fouten.push(`${wie}: onbekende categorie ${JSON.stringify(o.categorie)}`);
    if (!Array.isArray(o.parameters)) fouten.push(`${wie}: geen parameters`);
    if (typeof o.bouw !== 'function') fouten.push(`${wie}: geen bouw(p, b)`);
    if (typeof o.groepen !== 'function') fouten.push(`${wie}: geen groepen(p)`);
    for (const q of o.parameters ?? []) if (!q.id || !q.type || q.standaard === undefined) fouten.push(`${wie}: parameter ${q.id ?? '?'} mist id, type of standaard`);
  }
  if (fouten.length) throw new Error(`Register van ontwerpen klopt niet:\n${fouten.join('\n')}`);
}
controleerRegister(ontwerpen);
