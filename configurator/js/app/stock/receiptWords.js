// The words on a receipt of a DIY store (Dutch, Swedish, English, often cut short) and what they stand for. Lower case, without
// accents (plain() in receipt.js): "Geïmpregneerd" is "geimpregneerd", "råspont" is "raspont".

/** What ends the articles: nothing below the total is read, that is where the payment and the card are. */
export const TOTAL = /^\W*(?:te betalen|totaal|eindtotaal|total|totalt|totalsumma|slutsumma|kopesumma|summa|att betala|to pay|amount due)\b/;

/** Lines that are not an article, also with a price: subtotals, VAT, discounts, loyalty, payment, the store and the customer. */
export const NOT_AN_ARTICLE = new RegExp(`\\b(?:${[
  'subtotaal', 'subtotal', 'delsumma', 'tussentotaal', 'btw', 'moms', 'vat', 'netto', 'bruto', 'brutto', 'excl', 'exkl', 'incl', 'inkl',
  'korting\\w*', '\\w+korting', 'rabatt\\w*', '\\w+rabatt', 'discount', 'actie', 'kampanj\\w*', 'voordeel', 'erbjudande', 'prisjustering',
  'bonus\\w*', 'spaar\\w*', 'punten', 'poang', 'medlem\\w*', 'klantenkaart', 'voordeelpas', 'klubb\\w*',
  'pin', 'pinnen', 'bankpas', 'maestro', 'visa', 'mastercard', 'vpay', 'amex', 'kort', 'kortnr', 'kortkop', 'kortbetalning', 'kaart\\w*', 'swish', 'klarna', 'ideal', 'paypal', 'contant', 'kontant\\w*', 'cash',
  'wisselgeld', 'vaxel', 'change', 'betaald', 'betalt', 'betaling', 'betalning', 'cadeaukaart', 'presentkort', 'afronding', 'oresavrundning', 'avrundning',
  'klant\\w*', 'kund\\w*', 'customer', 'kassa\\w*', 'kassier\\w*', 'kassor\\w*', 'cashier', 'terminal', 'transactie', 'transaktion', 'autorisatie', 'auth', 'aid', 'kopia',
  'bon', 'bonnr', 'bonnummer', 'kvitto\\w*', 'receipt', 'datum', 'date', 'tel', 'telefoon', 'telefon', 'kvk', 'orgnr', 'iban', 'filiaal', 'butik',
  'bezorg\\w*', 'verzend\\w*', 'frakt\\w*', 'leverans\\w*', 'hemleverans', 'delivery', 'statiegeld', 'pant', 'bedankt', 'tack', 'welkom', 'valkommen', 'openingstijden', 'oppettider', 'retour\\w*', 'returratt',
].join('|')})\\b|www\\.|https?:|@`);

/** Has the word screw in it, but is another thing. */
export const NOT_A_SCREW = /schroef(?:oog|ogen|haak|haken|duim|bit|boor|machine|tol)|schroevend|schroefjes|skruv(?:krok|ogl|drag|mejsel|bit|tving|hylsa|stad|automat)|\bbit(?:s|set)?\b|screw(?:driver| eye| hook)/;
/** A screw for something else than wood, or of another make than those in the catalogue. */
export const OTHER_SCREW = /gips|beton|metaal|plaatschr(?<!spaanplaatschr)|platskr|metall|dakschr|takskr|karmskr|kozijn|zelfbor|sjalvborr|fransk|houtdraad|sexkant|zeskant|tapbout|ankar|muur|plugg?\b/;
/** A nut or washer that is not the plain one. */
export const OTHER_NUT = /borg|las(?:mutter|moer)|vleugel|ving|slag|inslag|islag|dop|kupol|hylsa|hylsmutter|lang/;
export const LARGE_WASHER = /carrosserie|karosseri|\b9021\b|\bgro(?:ot|te)\b|\bstor|large/;
/** Sold in a pack whose content must be known. */
export const PACK = /\b(?:pak(?:ken)?|pkt|paket|fp|forp|forpackning(?:ar)?|doos|dozen|ds|bunt|bundel|zak|sack|pase|pall|pallet|set|sats|rol|rulle|rullar)\b/;
/** Numbers that say nothing about how many: the bit, a norm, grit, wood and steel grades, the thread of a screw. */
export const NOT_A_COUNT = /\b(?:tx?|torx|pz|ph)[\s-]?\d{1,2}\b|\b(?:din|iso|en|art)[\s.-]?\d{2,5}(?:-\d+)?\b|\b(?:k|p|korn|korrel)\s?\d{2,3}(?:\/\d{2,3})?\b|(?<=x\s?\d{1,3}(?:mm)?\s?)\/\s?\d{1,3}(?:\s?mm)?|\b[ac]\s?\d{1,2}\b|\bd[2-4]\b|\bkl(?:asse?|ass?)?\s?\d\b|\b\d+\s?%|(?<=rvs\s?)\d{3}\b|\b(?:8[.,]8|10[.,]9|4[.,][68])\b/g;

/** A screw, and the kind it is; the first that fits. @type {[RegExp, string | null][]} */
export const SCREWS = [
  [/vlonderschr|terrasschr|trallskr|deck(?:ing)? ?screw/, 'deckScrew'],
  [/gevelschr|fasadskr|facade ?screw|paneelschr|panelskr/, 'facadeScrew'],
  [/pocket|snedskr/, 'skewScrew'],
  [/constructieschr|konstr\w*skr|houtbouwschr|tellerkop|tellerhuv|structural screw/, 'structural'],
  [/schroef|schroev|schr\b|skruv(?!dragar)|skr\b|\bscrews?\b/, null],
];
export const BOLT = /slotbout|vagnsbult|slottbult|carriage bolt/;
export const LOCK_NUT = /borgmoer|l[åa]smutter|\block ?nuts?\b/;
export const WING_NUT = /vleugelmoer|vingmutter|\bwing ?nuts?\b/;
export const NUT = /moer\b|moeren\b|mutter|muttrar|\bnuts?\b/;
export const WASHER = /\bring(?:en)?\b|sluitring|carrosseriering|bricka|brickor|washer/;
/** Material of screws and bolts; the first that fits. @type {[RegExp, string][]} */
export const MATERIALS = [[/\ba4\b|syrafast/, 'stainless_a4'], [/\brvs\b|rostfri|\ba2\b|stainless|\binox\b/, 'stainless_a2'], [/\bc4\b|thermisch|varmf|varmgalv|hot.dip/, 'hotDipGalvanised'], [/\bverz|\bfzb\b|elf(?:or)?z|elforzink|\bgalv/, 'galvanised']];

/** Hardware that has a size but is not timber; also names that start like timber (balkdrager, balksko). */
export const HARDWARE = /beslag|regelfaste|isol|mineralull|glasull|stenull|steenwol|glaswol|vinkel|hoekanker|hoekijzer|hoeksteun|gangjarn|scharnier|hengsel|hinge|handtag|handgreep|knop\b|knopp|hjul|wiel|castor|hanglas|hangslot|padlock|lasbleck|\bslot\b|krok|haak|\bhook|ketting|katting|chain|touw|\brep\b|\brope|balkdrager|balkschoen|raveel|balksko|paaldrager|paalhouder|paalpunt|stolpsko|stolpfot|plintror|jordankare|bracket|anker|spijkerplaat|spikplat|betongplatta|stoeptegel|tegel|plugg?\b|pluggen|deuvel|dowel|magne|gasfjad|gasveer|\bkit\b|fogmassa|spik\b|spijker|dyckert|\bnails?\b/;

/** A sheet and its kind in the catalogue (null: not in it). @type {[RegExp, string | null][]} */
export const SHEETS = [
  [/betonplex|betontriplex|betonmultiplex|formply|film ?faced/, 'filmFacedPlywood'],
  [/(?:berken|bjork|birch).*(?:plex|ply)|(?:plex|plywood).*(?:berken|bjork|birch)/, 'birchPlywood'],
  [/multiplex|plywood|plyfa|triplex|underlagsply|vurenplex/, 'plywood'],
  [/\bmdf/, 'mdf'],
  [/gips(?!skr|schr)|plasterboard/, 'plasterboard'],
  [/hardfib|masonit|hardboard|hardbord/, 'hardFibreboard'],
  [/(?:limfog|hyllplan|paneel).*(?:\bek\b|eik|\bbok\b|beuk|akac)|(?:\bek\b|eik|\bbok\b|beuk|akac).*(?:limfog|hyllplan|paneel)|(?:bankskiva|werkblad|worktop).*lam|lam\w*.*(?:bankskiva|werkblad|worktop)/, null],
  [/limfog|hyllplan|timmerpaneel|lijmpaneel|meubelpaneel|edge.glued/, 'gluedPanel_pine'],
  [/(?:bankskiva|werkblad|worktop).*(?:\bek\b|eik|oak)|(?:\bek\b|eik|oak).*(?:bankskiva|werkblad|worktop)/, 'worktop_oak'],
  [/\bosb|spaanpl|spanskiva|chipboard|underlayment|bankskiva|werkblad/, null],
];

/** Looks like a board on the receipt, but is not wood. */
export const NOT_WOOD = /komposit|composiet|\bwpc|alumin|plast|kunststof|\bpvc|betong|\bbeton\b/;
/** Wood that the catalogue does not have under this name: hardwood, larch, glued beams, used. */
export const OTHER_WOOD = /lamell|gelamin|limtra|\bek\b|eiken|\bbok\b|beuken|hardhout|bangkirai|azobe|merbau|ipe\b|lark\b|larks\b|larix|lariks|ceder|sibirisk|thermo|gebruikt|begagn|sloop/;

/** Timber and its group in the catalogue; the first that fits, so the special ones come first. @type {[RegExp, string | null][]} */
export const TIMBER = [
  [/bastulav/, 'saunaRoom'], [/bastupanel/, 'saunaPanel'],
  [/douglas/, 'douglas'],
  [/parlspont|schroot|golvtilja/, 'tongueGroove'],
  [/(?:trall|vlonder).*(?:obeh|onbeh)/, 'deckingBoards_spruce'],
  [/trall|vlonder|decking/, 'deckingBoards'],
  [/impr|tryck|\bntr\b|treated/, 'pressureTreated'],
  [/snickeri/, 'joinery'],
  [/raspont|ytterpanel|baspanel|rabat\b|rabatdeel|rabatdelen|ytterp\b/, 'panel'],
  [/\blakt|panlat|tengel|batten/, 'batten'],
  [/rundstav|rondhout|dowel rod/, 'dowelRod'],
  [/regel|regl|\bsls\b|\bc ?(?:14|16|18|24)\b|balk|konstruktionsvirke|constructiehout|\bstuds?\b/, 'structural'],
  [/geschaafd|gesch\b|geschaaf|hyvl|\bhyv\b|planed/, 'planed'],
  [/vuren|grenen|\bgran\b|\bfuru\b|hout\b|virke|plank|\blat\b|latten|\blist\b|ribba|timber|spruce|\bpine\b|paal|stolpe/, null],
];

/** Tools and removers for paint, and paint of another kind than the catalogue has. */
export const NOT_A_FINISH = /pensel|kwast|roller|rulle|verwijder|borttag|afbijt|thinner|kit\b|tape\b/;
export const OTHER_FINISH = /dekkend|tackande|tackbeits|binnen|inomhus|interior/;

/** Oil, paint, varnish, sanding discs, and glue (that is hardware in the stock). @type {[RegExp, string][]} */
export const FINISHES = [
  [/hardwax|hardvax|meubelolie|mobelolja/, 'furnitureOil'],
  [/lijnolieverf|linoljefarg|oljefarg/, 'linseedPaint'],
  [/traolja|houtolie|wood oil|altanolja|tuinmeubelolie/, 'woodOil'],
  [/lasyr|\bbeits/, 'lasyr'],
  [/klarlack|blanke lak|parketlak|meubellak|lackfernissa|varnish/, 'lacquer'],
  [/schuurschij|sliprondell|slippapper.*125|sanding disc/, 'sandpaper'],
  [/(?:houtlijm|tralim|wood glue).*(?:d3|d4|buiten|utomhus|waterv|watervast|vattenf)/, 'glueLine_outside'],
  [/houtlijm|tralim|wood glue/, 'glueLine_inside'],
];
