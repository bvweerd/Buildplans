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

/** A screw, and the kind it is; the first that fits. @type {[RegExp, string | null][]} */
export const SCREWS = [
  [/vlonderschr|terrasschr|trallskr|deck(?:ing)? ?screw/, 'deckScrew'],
  [/gevelschr|fasadskr|facade ?screw|paneelschr|panelskr/, 'facadeScrew'],
  [/pocket|snedskr/, 'skewScrew'],
  [/constructieschr|konstr\w*skr|houtbouwschr|tellerkop|tellerhuv|structural screw/, 'structural'],
  [/schroef|schroev|schr\b|skruv(?!dragar)|skr\b|\bscrews?\b/, null],
];
export const BOLT = /slotbout|vagnsbult|slottbult|carriage bolt/;
export const NUT = /\bmoer|moeren\b|mutter|muttrar|\bnuts?\b/;
export const WASHER = /\bring(?:en)?\b|sluitring|carrosseriering|bricka|brickor|washer/;
/** Material of screws and bolts; the first that fits. @type {[RegExp, string][]} */
export const MATERIALS = [[/\ba4\b|syrafast/, 'stainless_a4'], [/\brvs\b|rostfri|\ba2\b|stainless|\binox\b/, 'stainless_a2'], [/\bc4\b|thermisch|varmf|varmgalv|hot.dip/, 'hotDipGalvanised'], [/\bverz|\bfzb\b|elf(?:or)?z|elforzink|\bgalv/, 'galvanised']];

/** Hardware that has a size but is not timber; also names that start like timber (balkdrager, balksko). */
export const HARDWARE = /beslag|vinkel|hoekanker|hoekijzer|hoeksteun|gangjarn|scharnier|hengsel|hinge|handtag|handgreep|knop\b|knopp|hjul|wiel|castor|hanglas|hangslot|padlock|lasbleck|\bslot\b|krok|haak|\bhook|ketting|katting|chain|touw|\brep\b|\brope|balkdrager|balkschoen|raveel|balksko|paaldrager|paalhouder|paalpunt|stolpsko|stolpfot|plintror|jordankare|bracket|anker|spijkerplaat|spikplat|betongplatta|stoeptegel|tegel|plugg?\b|pluggen|deuvel|dowel|magne|gasfjad|gasveer|\bkit\b|fogmassa|spik\b|spijker|dyckert|\bnails?\b/;

/** A sheet and its kind in the catalogue (null: not in it). @type {[RegExp, string | null][]} */
export const SHEETS = [
  [/betonplex|betontriplex|betonmultiplex|formply|film ?faced/, 'filmFacedPlywood'],
  [/(?:berken|bjork|birch).*(?:plex|ply)|(?:plex|plywood).*(?:berken|bjork|birch)/, 'birchPlywood'],
  [/multiplex|plywood|plyfa|triplex|underlagsply|vurenplex/, 'plywood'],
  [/\bmdf/, 'mdf'],
  [/gips(?!skr|schr)|plasterboard/, 'plasterboard'],
  [/hardfib|masonit|hardboard|hardbord/, 'hardFibreboard'],
  [/limfog|hyllplan|timmerpaneel|lijmpaneel|meubelpaneel|edge.glued/, 'gluedPanel_pine'],
  [/(?:bankskiva|werkblad|worktop).*(?:\bek\b|eik|oak)|(?:\bek\b|eik|oak).*(?:bankskiva|werkblad|worktop)/, 'worktop_oak'],
  [/\bosb|spaanpl|spanskiva|chipboard|underlayment|bankskiva|werkblad/, null],
];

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
