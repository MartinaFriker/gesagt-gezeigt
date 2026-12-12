// Word lists for German and Swiss German (Mundart). All entries lower case.

// Small words grouped by kind; the word level decides which groups are shown.
export const GROUPS = {
  // Always dropped, at every level.
  filler: ['halt', 'mal', 'gell', 'gäll', 'äh', 'ähm', 'hm', 'bitte', 'denn', 'doch', 'ja', 
    'eben', 'ebe', 'schon', 'scho', 'eigentlich', 'also', 'so', 'gäu', 'okay', 'ok'],
  article: ['der', 'die', 'das', 'den', 'dem', 'des', 'ein', 'eine', 'einen', 'einem', 'einer', 'eines',
    'mein', 'meine', 'meinen', 'meinem', 'meiner', 'dein', 'deine', 'deinen', 'deinem', 'deiner',
    'sein', 'seine', 'seinen', 'seinem', 'ihre', 'ihren', 'ihrem', 'unser', 'unsere', 'euer', 'eure',
    // Mundart
    'de', 'd', 'es', 'em', 'en', 'e', 'ä', 'äs', 'mis', 'min', 'mini', 'dis', 'din', 'dini', 'sis', 'sini'],
  aux: ['ist', 'bin', 'bist', 'sind', 'seid', 'war', 'waren', 'gewesen', 'hat', 'habe', 'hast', 'haben',
    'habt', 'hatte', 'wird', 'werde', 'wirst', 'werden', 'wurde', 'kann', 'kannst', 'können', 'muss',
    'musst', 'müssen', 'soll', 'sollst', 'sollen', 'darf', 'darfst', 'dürfen', 'will', 'willst', 'wollen',
    // Mundart
    'isch', 'gsi', 'het', 'hesch', 'hend', 'händ', 'hani', 'bisch', 'sind', 'sii', 'chasch', 'cha', 'chönd',
    'muesch', 'mues', 'müend', 'söll', 'sötsch', 'wotsch', 'wett', 'wird', 'wirsch'],
  person: ['ich', 'du', 'er', 'sie', 'wir', 'ihr', 'mich', 'dich', 'sich', 'uns', 'euch', 'mir', 'dir',
    'ihm', 'ihnen', 'man', 'jemand',
    // Mundart
    'i', 'mer', 'si', 'är', 'öpper', 'di', 'mi', 'ois', 'eu', 'em'],
  prep: ['an', 'zu', 'in', 'mit', 'von', 'für', 'bei', 'am', 'im', 'zum', 'zur', 'aus', 'nach', 'um',
    'durch', 'gegen', 'ohne', 'ins', 'ans', 'vom', 'beim',
    // Mundart
    'uf', 'zum', 'zur', 'mit', 'vo', 'bi', 'is', 'as', 'go', 'gi', 'für'],
  conj: ['und', 'oder', 'aber', 'dass', 'weil', 'wenn', 'damit', 'als', 'ob',
    // Mundart
    'und', 'oder', 'aber', 'wil', 'wänn', 'dass'],
};

// Words that change the meaning and are never dropped, even if a list above contains them.
export const KEEP = ['nicht', 'nichts', 'kein', 'keine', 'keinen', 'nein', 'nöd', 'nid', 'kei', 'keis', 'nüt',
  'wo', 'wer', 'was', 'wann', 'warum', 'wie', 'wieso', 'welche', 'welcher', 'wohin', 'woher',
  'wär', 'wenn?', 'wiä', 'werum', 'wieso',
  'auf', 'unter', 'neben', 'hinter', 'über', 'vor', 'zwischen', 'uf', 'under', 'hinder', 'näbed'];

// Inflected or dialect form -> base form (searched right after the word itself).
export const IRREGULAR = {
  // sein / haben / werden
  ist: 'sein', bin: 'sein', bist: 'sein', sind: 'sein', seid: 'sein', war: 'sein', gewesen: 'sein',
  isch: 'sein', gsi: 'sein', hat: 'haben', hast: 'haben', habe: 'haben', het: 'haben', hesch: 'haben',
  wird: 'werden', wirst: 'werden',
  // common classroom verbs
  nimm: 'nehmen', nimmst: 'nehmen', nimmt: 'nehmen', genommen: 'nehmen', nahm: 'nehmen', nämed: 'nehmen', nimmsch: 'nehmen',
  gib: 'geben', gibst: 'geben', gibt: 'geben', gegeben: 'geben', gäbed: 'geben', gisch: 'geben', gäh: 'geben',
  iss: 'essen', isst: 'essen', gegessen: 'essen', ass: 'essen', ässe: 'essen', ässed: 'essen', gässe: 'essen',
  lies: 'lesen', liest: 'lesen', gelesen: 'lesen', läse: 'lesen', lis: 'lesen', gläse: 'lesen',
  sieh: 'sehen', siehst: 'sehen', sieht: 'sehen', gesehen: 'sehen',
  schau: 'schauen', lueg: 'schauen', lueged: 'schauen', luege: 'schauen', gluegt: 'schauen',
  geh: 'gehen', gehst: 'gehen', geht: 'gehen', gegangen: 'gehen', ging: 'gehen',
  gang: 'gehen', gönd: 'gehen', gaht: 'gehen', gah: 'gehen', gange: 'gehen', gosch: 'gehen',
  komm: 'kommen', kommst: 'kommen', kommt: 'kommen', gekommen: 'kommen', kam: 'kommen',
  chum: 'kommen', chömed: 'kommen', chunsch: 'kommen', chunnt: 'kommen', cho: 'kommen', choo: 'kommen',
  sitz: 'sitzen', gesessen: 'sitzen', sitzed: 'sitzen', hock: 'sitzen', hocked: 'sitzen', hocke: 'sitzen',
  setz: 'setzen',
  trink: 'trinken', getrunken: 'trinken', trinke: 'trinken', trinked: 'trinken', trunke: 'trinken',
  schreib: 'schreiben', geschrieben: 'schreiben', schriib: 'schreiben', schriibed: 'schreiben', schriibe: 'schreiben',
  hilf: 'helfen', hilfst: 'helfen', hilft: 'helfen', geholfen: 'helfen', hälf: 'helfen', hälfed: 'helfen', hälfe: 'helfen',
  // without this, «mag» would find «Magen»
  mag: 'mögen', magst: 'mögen', mögt: 'mögen', mochte: 'mögen', gemocht: 'mögen',
  // running away: ARASAAC has it as «flüchten»
  wegrennen: 'flüchten', davonrennen: 'flüchten', davonlaufen: 'flüchten', abhauen: 'flüchten',
  weggrenne: 'flüchten', devoseckle: 'flüchten', abhaue: 'flüchten',
  wasch: 'waschen', gewaschen: 'waschen', wäsch: 'waschen', wäsche: 'waschen', wäsched: 'waschen',
  lauf: 'laufen', läufst: 'laufen', läuft: 'laufen', gelaufen: 'laufen',
  spring: 'springen', gesprungen: 'springen', renn: 'rennen', gerannt: 'rennen', seck: 'rennen', secklet: 'rennen',
  sprich: 'sprechen', sprichst: 'sprechen', spricht: 'sprechen', gesprochen: 'sprechen', red: 'reden', redet: 'reden', rede: 'reden',
  schlaf: 'schlafen', schläfst: 'schlafen', schläft: 'schlafen', geschlafen: 'schlafen', schlafe: 'schlafen',
  wart: 'warten', warted: 'warten', warte: 'warten',
  ruf: 'rufen', zieh: 'ziehen', gezogen: 'ziehen', alegge: 'anziehen', aaleggä: 'anziehen', aalegge: 'anziehen',
  // Mundart verbs whose base form is a different word
  poschte: 'einkaufen', posched: 'einkaufen', schaffe: 'arbeiten', schaffed: 'arbeiten', gschaffet: 'arbeiten',
  spile: 'spielen', spiled: 'spielen', gspilt: 'spielen', male: 'malen', mol: 'malen', mole: 'malen',
  ufruume: 'aufräumen', ufrume: 'aufräumen', ruum: 'räumen', rume: 'räumen', bütze: 'putzen', putze: 'putzen',
  lose: 'hören', losed: 'hören', zuelose: 'zuhören', zuelosed: 'zuhören', säge: 'sagen', säg: 'sagen',
  stah: 'stehen', stönd: 'stehen', lieg: 'liegen', ligg: 'liegen', ligge: 'liegen',
  // Words ARASAAC files under another keyword
  nicht: 'nein', nöd: 'nein', nid: 'nein', do: 'hier', da: 'hier', dete: 'dort', det: 'dort', dört: 'dort',
  use: 'draussen', usse: 'draussen', dusse: 'draussen', stift: 'Bleistift',
  // Mundart nouns
  znüni: 'Pause', zmittag: 'Mittagessen', zvieri: 'Zwischenmahlzeit', zmorge: 'Frühstück', znacht: 'Abendessen',
  bänkli: 'Bank', stüehl: 'Stuhl', stuel: 'Stuhl', schuel: 'Schule', huus: 'Haus', husi: 'Hausaufgaben',
  wc: 'Toilette', hüsli: 'Toilette', velo: 'Fahrrad', guetzli: 'Keks', gspändli: 'Freund', büechli: 'Buch', buech: 'Buch',
   schue: 'Schuh', schueh: 'Schuhe', finke: 'Hausschuhe', jagge: 'Jacke',
};

// Regular suffix rules (applied after IRREGULAR): [ending, replacement].
export const SUFFIX_RULES = [
  ['st', 'en'], ['t', 'en'], ['ed', 'en'], ['et', 'en'], ['e', 'en'], ['sch', 'en'],
];
