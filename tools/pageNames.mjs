// The designs that have a page of their own for search engines (tools/pages.mjs), with the words people type into one: the
// name in the singular, without a capital. The address of the page follows from it: do not change a name
// once it is live, or the page loses its place in the search results.
/** @type {Record<string, { en: string, nl: string, sv: string }>} */
export const PAGE_NAMES = {
  picnicTable: { en: 'picnic table', nl: 'picknicktafel', sv: 'picknickbord' },
  gardenBench: { en: 'garden bench', nl: 'tuinbank', sv: 'trädgårdsbänk' },
  loungeBench: { en: 'outdoor lounge sofa', nl: 'loungebank', sv: 'loungesoffa' },
  diningTable: { en: 'dining table', nl: 'eettafel', sv: 'matbord' },
  workbench: { en: 'workbench', nl: 'werkbank', sv: 'arbetsbänk' },
  bunkBed: { en: 'bunk bed', nl: 'stapelbed', sv: 'våningssäng' },
  planter: { en: 'raised garden bed', nl: 'moestuinbak', sv: 'odlingslåda' },
  greenhouse: { en: 'greenhouse', nl: 'tuinkas', sv: 'växthus' },
  polytunnel: { en: 'polytunnel', nl: 'tunnelkas', sv: 'tunnelväxthus' },
  henHouse: { en: 'chicken coop', nl: 'kippenhok', sv: 'hönshus' },
  dogHouse: { en: 'dog house', nl: 'hondenhok', sv: 'hundkoja' },
  nestBox: { en: 'birdhouse', nl: 'vogelhuisje', sv: 'fågelholk' },
  insectHotel: { en: 'insect hotel', nl: 'insectenhotel', sv: 'insektshotell' },
  sandpit: { en: 'sandpit with lid', nl: 'zandbak met deksel', sv: 'sandlåda med lock' },
  playhouse: { en: 'playhouse', nl: 'speelhuisje', sv: 'lekstuga' },
  swingSet: { en: 'swing set', nl: 'schommel', sv: 'gungställning' },
  pergola: { en: 'pergola', nl: 'pergola', sv: 'pergola' },
  terrace: { en: 'wooden deck', nl: 'vlonderterras', sv: 'altan' },
  fence: { en: 'garden fence', nl: 'schutting', sv: 'plank' },
  outdoorKitchen: { en: 'outdoor kitchen', nl: 'buitenkeuken', sv: 'utekök' },
  binStore: { en: 'wheelie bin store', nl: 'containerombouw', sv: 'soptunnegömma' },
  logStore: { en: 'firewood shed', nl: 'houtopslag', sv: 'vedförråd' },
  shed: { en: 'lean-to shed', nl: 'berghok tegen de muur', sv: 'väggförråd' },
  carport: { en: 'carport with storage', nl: 'overkapping met berging', sv: 'carport med förråd' },
  saunaHouse: { en: 'outdoor sauna', nl: 'buitensauna', sv: 'bastustuga' },
};
