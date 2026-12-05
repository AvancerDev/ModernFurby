/**
 * Furby Boom identity data: Furbish names, fur patterns, personalities and
 * Sickbay illnesses.
 *
 * Name IDs match BlueSyncLine/furbycomm (furbydata.c, extracted from the
 * official Boom app) so Boost status `nameId` (1..130) indexes them directly:
 *   nameId = firstIndex * 10 + secondIndex + 1
 *   13 first syllables × 10 second syllables = 130 combinations (IDs 1..130).
 *   In the original Boom app Bee-Doh (15) and Noo-Kah (97) were unavailable.
 */

export const FIRST_SYLLABLES = Object.freeze([
  'AH', 'BEE', 'DAH', 'DAY', 'DEE', 'DOO', 'KEE', 'LOO', 'MAY', 'NOO', 'TAY', 'TOH', 'WAY',
]);

export const SECOND_SYLLABLES = Object.freeze([
  'BAY', 'BOH', 'BOO', 'DAH', 'DOH', 'DOO', 'KAH', 'KOH', 'TAH', 'TOH',
]);

// Order: BAY, BOH, BOO, DAH, DOH, DOO, KAH, KOH, TAH, TOH
const MEANINGS_BY_FIRST = {
  AH: [
    ['Happy Snuggler', 'Dolce coccolone'],
    ['Tiger Paws', 'Zampe di tigre'],
    ['Sugar Beach', 'Spiaggia di zucchero'],
    ['Bear Hug', "Abbraccio d'orso"],
    ['Bubble Bath', 'Bagno di schiuma'],
    ['Cotton Candy', 'Zucchero filato'],
    ['One Scoop', 'Una pallina'],
    ['1000 Squeezes', 'Mille strizzatine'],
    ['Big Eats', 'Grande mangione'],
    ['Touch Down', 'Meta vincente'],
  ],
  BEE: [
    ['Hot Sizzle', 'Sfrigolio bollente'],
    ['Dancing Machine', 'Macchina da ballo'],
    ['Strong Beak', 'Becco forte'],
    ['Big Gossip', 'Grande pettegolo'],
    null, // Bee-Doh — not available in the Boom app
    ['Diamond Sparkles', 'Scintille di diamante'],
    ['Hot Dog', 'Hot Dog'],
    ['Rainbow Sprinkles', 'Codette arcobaleno'],
    ['Honey Bunny', 'Coniglietto di miele'],
    ['Star Light', 'Luce stellare'],
  ],
  DAH: [
    ['Chubby Cheeks', 'Guance paffute'],
    ['Shiny Celebrity', 'Celebrità brillante'],
    ['Poopy Pants', 'Mutande sporche'],
    ['Big Daddy', 'Grande papà'],
    ['Whale Sock', 'Calzino balena'],
    ['Big Splash', 'Grande tuffo'],
    ['Sweet', 'Dolcezza'],
    ['Star Runner', 'Corridore stellare'],
    ['Big Spender', 'Grande spendaccione'],
    ['Big Bang', 'Big Bang'],
  ],
  DAY: [
    ['Chatty Bug', 'Insetto chiacchierone'],
    ['Fuzzy Tummy', 'Pancia pelosa'],
    ['Puppy Power', 'Potere cucciolo'],
    ['Big Fluff', 'Grande batuffolo'],
    ['Powder Puff', 'Piumino da cipria'],
    ['Rainbow Maker', 'Creatore di arcobaleni'],
    ['Fuzzy Pumpkin', 'Zucca pelosa'],
    ['Moon Tiger', 'Tigre lunare'],
    ['Lazer Bean', 'Fagiolo laser'],
    ['Belly Button', 'Ombelico'],
  ],
  DEE: [
    ['Tiny Tot', 'Piccolino'],
    ['Little Booger', 'Piccola caccoletta'],
    ['Little Squeak', 'Piccolo squittio'],
    ['Elephant Hamster', 'Criceto elefante'],
    ['Little Dude', 'Piccolo amico'],
    ['Tiny Sun', 'Piccolo sole'],
    ['Little Peanut', 'Piccola nocciolina'],
    ['Little Monster', 'Piccolo mostro'],
    ['Baby Cupcake', 'Piccolo cupcake'],
    ['Twinkle Toes', 'Piedini scintillanti'],
  ],
  DOO: [
    ['Gourmet Spinach', 'Spinaci gourmet'],
    ['Fire Sparkle', 'Scintilla di fuoco'],
    ['Motor Mouth', 'Bocca a motore'],
    ['Handy Feet', 'Piedi tuttofare'],
    ['Lazy Tummy', 'Pancia pigra'],
    ['Smell Good', 'Buon profumo'],
    ['Shiny Princess', 'Principessa brillante'],
    ['Big Heart', 'Grande cuore'],
    ['Shark Pig', 'Maiale squalo'],
    ['Dancing Eyes', 'Occhi danzanti'],
  ],
  KEE: [
    ['Happy Tail', 'Coda felice'],
    ['Bright Eyes', 'Occhi luminosi'],
    ['Space Traveler', 'Viaggiatore spaziale'],
    ['Secret Power', 'Potere segreto'],
    ['Snow Flake', 'Fiocco di neve'],
    ['Floppy Ears', 'Orecchie flosce'],
    ['Busy Beak', 'Becco indaffarato'],
    ['Butter Tongue', 'Lingua di burro'],
    ['Party Animal', 'Animale da festa'],
    ['Tail of Truth', 'Coda della verità'],
  ],
  LOO: [
    ['Silly Magnet', 'Calamita di sciocchezze'],
    ['Goofy Gabber', 'Chiacchierone buffo'],
    ['Serious Smile', 'Sorriso serio'],
    ['Big Funny', 'Grande simpaticone'],
    ['Jelly Belly', 'Pancia di gelatina'],
    ['Furdonkulous', 'Furdonkuloso'],
    ['Joke Mountain', 'Montagna di barzellette'],
    ['Crazy Heart', 'Cuore pazzo'],
    ['Hairy Joker', 'Burlone peloso'],
    ['Happy Giggles', 'Risatine felici'],
  ],
  MAY: [
    ['Sometimes Maybe', 'Forse qualche volta'],
    ['Kissy Face', 'Faccina da bacini'],
    ['Robot Dancer', 'Ballerino robot'],
    ['Loud Bark', 'Abbaio potente'],
    ['Walkie Talkie', 'Walkie-talkie'],
    ['Fluffy Marshmallow', 'Marshmallow soffice'],
    ['Furry Slippers', 'Pantofole pelose'],
    ['Speeding Turtle', 'Tartaruga veloce'],
    ['Big Smooch', 'Super bacio'],
    ['Busy Bee', 'Ape operosa'],
  ],
  NOO: [
    ['Golden Peanut', 'Arachide dorata'],
    ['Sleeping Booty', 'Sedere dormiente'],
    ['Bull Kitty', 'Gattino toro'],
    ['Jumping Heart', 'Cuore saltellante'],
    ['Mess Builder', 'Re del disordine'],
    ['Cloud Sailor', 'Marinaio delle nuvole'],
    null, // Noo-Kah — unavailable in Boom ("Sugar Snapper" on Connect)
    ['Starry Glitter', 'Glitter stellato'],
    ['Ice Dream', 'Sogno di ghiaccio'],
    ['Happy Cheeks', 'Guance felici'],
  ],
  TAY: [
    ['Secret Sparkles', 'Scintille segrete'],
    ['Swift Kicks', 'Calci veloci'],
    ['Candy Chomper', 'Masticacaramelle'],
    ['Big Magic', 'Grande magia'],
    ['Flying Monkey', 'Scimmia volante'],
    ['Big Smile', 'Grande sorriso'],
    ['Seashell Whisper', 'Sussurro di conchiglia'],
    ['Balloon Popper', 'Scoppiapalloncini'],
    ['Fire Weasel', 'Donnola di fuoco'],
    ['Liquid Metal', 'Metallo liquido'],
  ],
  TOH: [
    ['Little BigEars', 'Piccole grandi orecchie'],
    ['Star Catcher', 'Acchiappastelle'],
    ['Ghost Foot', 'Piede fantasma'],
    ['Big Muscle', 'Grande muscolo'],
    ['Cookie Dough', 'Impasto di biscotti'],
    ['Glitter Pebble', 'Ciottolo glitterato'],
    ['Puddle Hopper', 'Saltapozzanghere'],
    ['Singing Waterfall', 'Cascata canterina'],
    ['Moon Beamer', 'Raggio lunare'],
    ['Season Keeper', 'Guardiano delle stagioni'],
  ],
  WAY: [
    ['Laughing Belly', 'Pancia ridente'],
    ['Sweet Treat', 'Dolce bontà'],
    ['Standing Donkey', 'Asinello in piedi'],
    ['Big Noodle', 'Grande sciocchino'],
    ['Sunset Dreamer', 'Sognatore del tramonto'],
    ['Giggle Master', 'Maestro delle risate'],
    ['Deep Thinker', 'Grande pensatore'],
    ['Mad Science', 'Scienza pazza'],
    ['Wacky Prank', 'Scherzo pazzesco'],
    ['Extra Sprinkles', 'Codette extra'],
  ],
};

function titleCase(s) {
  return s.charAt(0) + s.slice(1).toLowerCase();
}

export const FURBY_NAMES = (() => {
  const list = [
    Object.freeze({
      id: 0, firstIdx: -1, secondIdx: -1, upper: 'NO NAME', furbish: 'No name',
      en: 'Unnamed', it: 'Senza nome', selectable: false,
    }),
  ];
  FIRST_SYLLABLES.forEach((first, firstIdx) => {
    SECOND_SYLLABLES.forEach((second, secondIdx) => {
      const id = firstIdx * 10 + secondIdx + 1;
      const meaning = MEANINGS_BY_FIRST[first][secondIdx];
      const f1 = titleCase(first);
      const f2 = titleCase(second);
      list.push(
        Object.freeze({
          id,
          firstIdx,
          secondIdx,
          upper: `${first}-${second}`,
          furbish: `${f1}-${f2}`,
          en: meaning ? meaning[0] : 'Not Available',
          it: meaning ? meaning[1] : 'Non disponibile',
          selectable: Boolean(meaning),
        }),
      );
    });
  });
  for (let id = list.length; id < 256; id++) {
    list.push(
      Object.freeze({
        id, firstIdx: -1, secondIdx: -1, upper: '???', furbish: '?',
        en: 'Unknown', it: 'Sconosciuto', selectable: false,
      }),
    );
  }
  return Object.freeze(list);
})();

export function getNameById(id) {
  return FURBY_NAMES[id] || FURBY_NAMES[0];
}

export function getNameId(firstIdx, secondIdx) {
  if (firstIdx < 0 || firstIdx >= FIRST_SYLLABLES.length) return 0;
  if (secondIdx < 0 || secondIdx >= SECOND_SYLLABLES.length) return 0;
  return firstIdx * SECOND_SYLLABLES.length + secondIdx + 1;
}

export function getNameBySyllables(firstIdx, secondIdx) {
  return getNameById(getNameId(firstIdx, secondIdx));
}

/**
 * Fur patterns (indices match Boost patternId 0..63).
 * Palettes drive the procedural SVG fur renderer so a scanned Boom looks
 * like the real toy.
 */
const PATTERN_DEFS = [
  [0, 'Unknown', 'Sconosciuto', ['#8b5cf6', '#ec4899', '#22d3ee'], 'unknown', false],
  [1, 'Checkerboard', 'Scacchiera', ['#f8fafc', '#1e1b4b', '#ec4899'], 'checker', false],
  [2, 'Stripes', 'Strisce', ['#ec4899', '#1e1b4b', '#f59e0b'], 'stripes', false],
  [3, 'Peacock', 'Pavone', ['#06b6d4', '#ec4899', '#facc15'], 'peacock', false],
  [4, 'Zigzags', 'Zig-zag', ['#f8fafc', '#111827', '#22d3ee'], 'zigzag', false],
  [5, 'Triangles', 'Triangoli', ['#111827', '#22d3ee', '#f472b6'], 'triangles', false],
  [6, 'Waves', 'Onde', ['#3b82f6', '#22c55e', '#fde047'], 'waves', false],
  [7, 'Hearts', 'Cuori', ['#ef4444', '#22d3ee', '#fecdd3'], 'hearts', false],
  [8, 'Cubes', 'Cubi', ['#f8fafc', '#ec4899', '#8b5cf6'], 'cubes', false],
  [9, 'Diagonals', 'Diagonali', ['#f97316', '#3b82f6', '#fde047'], 'diagonals', false],
  [10, 'Lightning', 'Fulmini', ['#7c3aed', '#fde047', '#111827'], 'lightning', false],
  [11, 'Christmas', 'Natale', ['#dc2626', '#16a34a', '#f8fafc'], 'stripes', false],
  [12, 'Diamonds', 'Rombi', ['#2563eb', '#67e8f9', '#f8fafc'], 'diamonds', false],
  [13, 'Spring Hearts', 'Cuori primaverili', ['#f9a8d4', '#fef08a', '#67e8f9'], 'hearts', false],
  [14, 'Spring Stars', 'Stelle arancioni', ['#fb923c', '#fef08a', '#f8fafc'], 'stars', false],
  [15, 'Spring Diamonds', 'Rombi rosa-blu', ['#ec4899', '#3b82f6', '#c4b5fd'], 'diamonds', false],
  [16, 'Spring Waves', 'Onde azzurre', ['#0ea5e9', '#67e8f9', '#e0f2fe'], 'waves', false],
  [17, 'Spring Houndstooth', 'Pied-de-poule', ['#14b8a6', '#f472b6', '#111827'], 'houndstooth', false],
  [18, 'Spring Easter', 'Pasqua', ['#c084fc', '#86efac', '#fde68a'], 'dots', false],
  [19, 'Crystal Yellow-Orange', 'Cristallo giallo-arancio', ['#fde047', '#fb923c', '#fff7ed'], 'crystal', true],
  [20, 'Crystal Orange-Pink', 'Cristallo arancio-rosa', ['#fb923c', '#f472b6', '#fff1f2'], 'crystal', true],
  [21, 'Crystal Pink-Purple', 'Cristallo rosa-viola', ['#f472b6', '#a855f7', '#faf5ff'], 'crystal', true],
  [22, 'Crystal Green-Blue', 'Cristallo verde-blu', ['#4ade80', '#38bdf8', '#ecfeff'], 'crystal', true],
  [23, 'Crystal Pink-Blue', 'Cristallo rosa-blu', ['#f472b6', '#60a5fa', '#eff6ff'], 'crystal', true],
  [24, 'Crystal Rainbow', 'Cristallo arcobaleno', ['#f472b6', '#fde047', '#38bdf8'], 'rainbow', true],
];

export const FUR_PATTERNS = (() => {
  const list = PATTERN_DEFS.map(([id, en, it, colors, motif, crystal]) =>
    Object.freeze({
      id,
      en,
      it,
      key: en.replace(/\s+/g, ''),
      colors: Object.freeze(colors),
      motif,
      crystal,
      known: id > 0,
    }),
  );
  for (let id = list.length; id < 64; id++) {
    list.push(
      Object.freeze({
        id,
        en: 'Unknown',
        it: 'Sconosciuto',
        key: '?',
        colors: Object.freeze(['#8b5cf6', '#6366f1', '#22d3ee']),
        motif: 'unknown',
        crystal: false,
        known: false,
      }),
    );
  }
  return Object.freeze(list);
})();

export function getPatternById(id) {
  return FUR_PATTERNS[id] || FUR_PATTERNS[0];
}

/**
 * Boom personalities indexed by Boost personalityId (0..7).
 * `forceCommand` maps to the Boom personality-switch ComAir codes 550..554.
 */
export const BOOM_PERSONALITIES = Object.freeze([
  Object.freeze({
    id: 0, internal: 'Default', en: 'Easygoing', it: 'Tranquillo',
    forceCommand: null, color: '#a78bfa', emoji: '😊',
    spaLikes: [], spaDislikes: [], foodLikes: [], foodDislikes: [],
  }),
  Object.freeze({
    id: 1, internal: 'ToughGirl', en: 'Feisty', it: 'Grintoso',
    forceCommand: 553, color: '#ef4444', emoji: '😤',
    spaLikes: ['Shower gel', 'Fly swatter', 'Electric shaver'],
    spaDislikes: ['Glitter', 'Microphone', 'Hair dryer'],
    foodLikes: ['Chinese takeaway', 'Oyster', 'Wasabi peas'],
    foodDislikes: ['Butter', 'Blackcurrant juice', 'Rubber chicken'],
  }),
  Object.freeze({
    id: 2, internal: 'Kooky', en: 'Hyper', it: 'Iperattivo',
    forceCommand: 551, color: '#eab308', emoji: '🤪',
    spaLikes: ['Toothpaste', 'Banana skin', 'Hairdryer'],
    spaDislikes: ['Ketchup', 'Duck scrubber', 'Electric shaver'],
    foodLikes: ['Lemon', 'Tea bag', 'Wasabi peas'],
    foodDislikes: ['Chinese takeaway', 'Roadkill', 'Lobster'],
  }),
  Object.freeze({
    id: 3, internal: 'RockStar', en: "Rockin'", it: 'Rockstar',
    forceCommand: 550, color: '#ec4899', emoji: '🎸',
    spaLikes: ['Mud', 'Microphone', 'Electric shaver'],
    spaDislikes: ['Deodorant', 'Cotton candy', 'Curling iron'],
    foodLikes: ['Dog food', 'Half-eaten fish', 'Lobster'],
    foodDislikes: ['Cookies', 'Gingerbread man', 'Posh chocolate'],
  }),
  Object.freeze({
    id: 4, internal: 'SweetBelle', en: 'Sweet', it: 'Dolce',
    forceCommand: 554, color: '#f472b6', emoji: '🥰',
    spaLikes: ['Honey', 'Body puff', 'Hairspray'],
    spaDislikes: ['Mud', 'Mop', 'Toilet roll'],
    foodLikes: ['Wedding cake', 'Maple syrup', 'Gingerbread man'],
    foodDislikes: ['Pepper pot', 'Lemon', 'Raw eggs'],
  }),
  Object.freeze({
    id: 5, internal: 'Gobbler', en: 'Jolly', it: 'Allegro',
    forceCommand: 552, color: '#22c55e', emoji: '😋',
    spaLikes: ['Ketchup', 'Cotton candy', 'Toilet roll'],
    spaDislikes: ['Disco soap', 'Fly swatter', 'Comb'],
    foodLikes: ['Butter', 'Posh chocolate', 'Sausages'],
    foodDislikes: ['Lemon', 'Oyster', 'Tea bag'],
  }),
  Object.freeze({ id: 6, internal: '?', en: 'Unknown', it: 'Sconosciuto', forceCommand: null, color: '#94a3b8', emoji: '❔', spaLikes: [], spaDislikes: [], foodLikes: [], foodDislikes: [] }),
  Object.freeze({ id: 7, internal: '?', en: 'Unknown', it: 'Sconosciuto', forceCommand: null, color: '#94a3b8', emoji: '❔', spaLikes: [], spaDislikes: [], foodLikes: [], foodDislikes: [] }),
]);

export function getPersonalityById(id) {
  return BOOM_PERSONALITIES[id] || BOOM_PERSONALITIES[0];
}

/** 2012-style personality reports (900..911) sent by Furby to the app. */
export const PERSONALITY_REPORTS = Object.freeze({
  900: { en: 'No personality yet', it: 'Nessuna personalità sviluppata', boomId: 0 },
  901: { en: 'Princess', it: 'Principessa', boomId: 4 },
  902: { en: 'Diva', it: 'Diva', boomId: 2 },
  903: { en: 'Warrior', it: 'Guerriero', boomId: 1 },
  904: { en: 'Joker', it: 'Burlone', boomId: 5 },
  905: { en: 'Gossip Queen', it: 'Regina del gossip', boomId: 2 },
  906: { en: 'Snuggleby', it: 'Coccoloso', boomId: 4 },
  907: { en: 'Sassby', it: 'Sfacciato', boomId: 1 },
  908: { en: 'Scoffby', it: 'Sbuffante', boomId: 1 },
  909: { en: 'Chuckleby', it: 'Ridacchione', boomId: 5 },
  910: { en: 'Gassby', it: 'Puzzettone', boomId: 5 },
  911: { en: 'Lateby', it: 'Ritardatario', boomId: 0 },
});

/** Sickbay ingredients and authentic illness cure recipes. */
export const MEDICINE_INGREDIENTS = Object.freeze([
  Object.freeze({ id: 'honey', icon: '🍯', en: 'Honey', it: 'Miele', color: '#f59e0b' }),
  Object.freeze({ id: 'mint', icon: '🍬', en: 'Freshmint Candy', it: 'Caramella alla menta', color: '#34d399' }),
  Object.freeze({ id: 'cola', icon: '🥤', en: 'Coca-Cola', it: 'Cola', color: '#7c2d12' }),
  Object.freeze({ id: 'teapot', icon: '🫖', en: 'Teapot', it: 'Tè caldo', color: '#fb923c' }),
  Object.freeze({ id: 'ice', icon: '🧊', en: 'Ice Cubes', it: 'Cubetti di ghiaccio', color: '#7dd3fc' }),
]);

export const ILLNESSES = Object.freeze([
  Object.freeze({
    id: 'difurrhea', name: 'Difurrhea', germ: '🦠', color: '#84cc16',
    itDesc: 'Mal di pancia peloso', enDesc: 'Furry tummy trouble',
    cures: Object.freeze([['honey', 'honey'], ['mint', 'cola']]),
  }),
  Object.freeze({
    id: 'hypofurbia', name: 'Hypofurbia', germ: '🥶', color: '#38bdf8',
    itDesc: 'Brividi da freddo', enDesc: 'Chilly fur shivers',
    cures: Object.freeze([['teapot', 'teapot'], ['honey', 'teapot']]),
  }),
  Object.freeze({
    id: 'furlorn', name: 'Forlorn', germ: '😢', color: '#a78bfa',
    itDesc: 'Tristezza acuta', enDesc: 'Lonely blues',
    cures: Object.freeze([['honey', 'cola'], ['mint', 'ice']]),
  }),
  Object.freeze({
    id: 'furbilitis', name: 'Furbilitis', germ: '🤧', color: '#fb7185',
    itDesc: 'Starnuti glitterati', enDesc: 'Glitter sneezes',
    cures: Object.freeze([['mint', 'mint'], ['teapot', 'mint']]),
  }),
  Object.freeze({
    id: 'furtigue', name: 'Muscle Furtigue', germ: '⚡', color: '#facc15',
    itDesc: 'Stanchezza muscolare', enDesc: 'Achy fur muscles',
    cures: Object.freeze([['ice', 'ice'], ['cola', 'ice']]),
  }),
]);

export function checkCure(illnessId, ingredientA, ingredientB) {
  const illness = ILLNESSES.find((i) => i.id === illnessId);
  if (!illness || !ingredientA || !ingredientB) return false;
  return illness.cures.some(
    ([a, b]) => (a === ingredientA && b === ingredientB) || (a === ingredientB && b === ingredientA),
  );
}
