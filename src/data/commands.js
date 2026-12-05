/**
 * Furby Boom ComAir command taxonomy.
 *
 * Reconstructed from iafan/Hacksby (Furby::Command) and BlueSyncLine/furbycmd2
 * (enum names from the official com.hasbro.FurbyBoom application).
 */

import { lookupPhrase } from './phrasebook.js';
import { PERSONALITY_REPORTS } from './boom-data.js';

/** Eating textures share a constant stride in the Boom food matrix. */
export const FOOD_TEXTURES = Object.freeze([
  Object.freeze({ offset: 0, key: 'crunch', en: 'Crunch', it: 'Croccante', animCode: 874 }),
  Object.freeze({ offset: 2, key: 'chomp', en: 'Chomp', it: 'Boccone', animCode: 875 }),
  Object.freeze({ offset: 3, key: 'nibbles', en: 'Nibbles', it: 'Morbido', animCode: 876 }),
  Object.freeze({ offset: 4, key: 'slurp', en: 'Slurp', it: 'Da risucchiare', animCode: 877 }),
  Object.freeze({ offset: 5, key: 'glug', en: 'Glug', it: 'Da bere', animCode: 878 }),
]);

/**
 * Flavor base codes. Gaps between flavors (351, 357, 369, 375, 381, 387, 393,
 * 399, 411) are special Boom app actions (EggTransfer, Maintenance, etc.).
 */
// Regular flavors skip base+1 (reserved for special app actions); the final
// two rejection tiers (416..420, 421..425) are contiguous [0, 1, 2, 3, 4].
const GAPPED_OFFSETS = Object.freeze([0, 2, 3, 4, 5]);
const CONTIGUOUS_OFFSETS = Object.freeze([0, 1, 2, 3, 4]);

export const FOOD_FLAVORS = Object.freeze({
  like: Object.freeze({ key: 'like', base: 350, offsets: GAPPED_OFFSETS, en: 'Tasty', it: 'Saporito', reaction: 883, emoji: '😋' }),
  dislike: Object.freeze({ key: 'dislike', base: 356, offsets: GAPPED_OFFSETS, en: 'Yucky', it: 'Sgradevole', reaction: 884, emoji: '🤢' }),
  sweet: Object.freeze({ key: 'sweet', base: 368, offsets: GAPPED_OFFSETS, en: 'Sweet', it: 'Dolce', reaction: 885, emoji: '🍰' }),
  sour: Object.freeze({ key: 'sour', base: 374, offsets: GAPPED_OFFSETS, en: 'Sour', it: 'Aspro', reaction: 886, emoji: '🍋' }),
  hot: Object.freeze({ key: 'hot', base: 380, offsets: GAPPED_OFFSETS, en: 'Hot', it: 'Caldo', reaction: 881, emoji: '🔥' }),
  cold: Object.freeze({ key: 'cold', base: 386, offsets: GAPPED_OFFSETS, en: 'Cold', it: 'Freddo', reaction: 882, emoji: '🧊' }),
  spicy: Object.freeze({ key: 'spicy', base: 392, offsets: GAPPED_OFFSETS, en: 'Spicy', it: 'Piccante', reaction: 887, emoji: '🌶️' }),
  refreshing: Object.freeze({ key: 'refreshing', base: 398, offsets: GAPPED_OFFSETS, en: 'Refreshing', it: 'Rinfrescante', reaction: 888, emoji: '🌿' }),
  caffeinated: Object.freeze({ key: 'caffeinated', base: 410, offsets: GAPPED_OFFSETS, en: 'Caffeinated', it: 'Eccitante', reaction: 889, emoji: '⚡' }),
  spitting: Object.freeze({ key: 'spitting', base: 416, offsets: CONTIGUOUS_OFFSETS, en: 'Spit out', it: 'Sputato', reaction: 879, emoji: '🤮' }),
  vomit: Object.freeze({ key: 'vomit', base: 421, offsets: CONTIGUOUS_OFFSETS, en: 'Throw up', it: 'Indigesto', reaction: 880, emoji: '🤢' }),
});

export function foodCommand(flavorKey, textureKey) {
  const flavor = FOOD_FLAVORS[flavorKey];
  const texIdx = FOOD_TEXTURES.findIndex((t) => t.key === textureKey);
  if (!flavor || texIdx < 0) throw new RangeError(`Unknown food ${flavorKey}/${textureKey}`);
  return flavor.base + flavor.offsets[texIdx];
}

/** Pantry & Juice Bar items mapped to authentic Boom food codes. */
export const PANTRY_ITEMS = Object.freeze([
  { id: 'water', icon: '💧', en: 'Fresh Water', it: 'Acqua fresca', flavor: 'refreshing', texture: 'glug', price: 0 },
  { id: 'icecubes', icon: '🧊', en: 'Ice Cubes', it: 'Ghiaccio', flavor: 'cold', texture: 'crunch', price: 0 },
  { id: 'peanuts', icon: '🥜', en: 'Peanuts', it: 'Arachidi', flavor: 'like', texture: 'crunch', price: 5 },
  { id: 'banana', icon: '🍌', en: 'Banana', it: 'Banana', flavor: 'like', texture: 'nibbles', price: 5 },
  { id: 'spaghetti', icon: '🍝', en: 'Spaghetti', it: 'Spaghetti', flavor: 'like', texture: 'slurp', price: 10 },
  { id: 'milkshake', icon: '🥛', en: 'Milkshake', it: 'Frappè', flavor: 'like', texture: 'glug', price: 10 },
  { id: 'burger', icon: '🍔', en: 'Burger', it: 'Hamburger', flavor: 'like', texture: 'chomp', price: 15 },
  { id: 'cake', icon: '🍰', en: 'Wedding Cake', it: 'Torta nuziale', flavor: 'sweet', texture: 'chomp', price: 15 },
  { id: 'candy', icon: '🍬', en: 'Freshmint Candy', it: 'Caramella', flavor: 'sweet', texture: 'crunch', price: 5 },
  { id: 'cookie', icon: '🍪', en: 'Ice Cream Sandwich', it: 'Biscotto gelato', flavor: 'sweet', texture: 'nibbles', price: 10 },
  { id: 'strawberry', icon: '🍓', en: 'Strawberry', it: 'Fragola', flavor: 'sweet', texture: 'slurp', price: 5 },
  { id: 'icecream', icon: '🍦', en: 'Ice Cream', it: 'Gelato', flavor: 'cold', texture: 'slurp', price: 10 },
  { id: 'lemon', icon: '🍋', en: 'Lemon', it: 'Limone', flavor: 'sour', texture: 'nibbles', price: 5 },
  { id: 'chili', icon: '🌶️', en: 'Chili Pepper', it: 'Peperoncino', flavor: 'spicy', texture: 'crunch', price: 10 },
  { id: 'wasabi', icon: '🟢', en: 'Wasabi Peas', it: 'Piselli wasabi', flavor: 'spicy', texture: 'nibbles', price: 10 },
  { id: 'soup', icon: '🍵', en: 'Hot Tea', it: 'Tè bollente', flavor: 'hot', texture: 'glug', price: 5 },
  { id: 'soda', icon: '🥤', en: 'Cola', it: 'Cola', flavor: 'caffeinated', texture: 'glug', price: 10 },
  { id: 'minttea', icon: '🌿', en: 'Mint Cooler', it: 'Bevanda alla menta', flavor: 'refreshing', texture: 'glug', price: 10 },
  { id: 'bone', icon: '🦴', en: 'Chicken Bone', it: 'Osso di pollo', flavor: 'dislike', texture: 'crunch', price: 0 },
  { id: 'asparagus', icon: '🥦', en: 'Asparagus', it: 'Asparagi', flavor: 'dislike', texture: 'nibbles', price: 5 },
  { id: 'rubberchicken', icon: '🐔', en: 'Rubber Chicken', it: 'Pollo di gomma', flavor: 'spitting', texture: 'chomp', price: 0 },
  { id: 'toiletpaper', icon: '🧻', en: 'Toilet Paper', it: 'Carta igienica', flavor: 'spitting', texture: 'slurp', price: 0 },
  { id: 'oyster', icon: '🦪', en: 'Oyster', it: 'Ostrica', flavor: 'vomit', texture: 'slurp', price: 20 },
].map((item) => Object.freeze({ ...item, command: foodCommand(item.flavor, item.texture) })));

/** Physical Furbling egg unlock commands (scanning a real Boom / QR codes). */
export const EGG_UNLOCKS = Object.freeze([
  { command: 584, id: 'pink-dots', en: 'Pink/white dots', it: 'Pois rosa/bianchi', colors: ['#f9a8d4', '#ffffff', '#ec4899'], motif: 'dots' },
  { command: 585, id: 'triangles', en: 'Black/aqua/pink triangles', it: 'Triangoli neri/acqua/rosa', colors: ['#111827', '#22d3ee', '#f472b6'], motif: 'triangles', patternId: 5 },
  { command: 586, id: 'waves-bgy', en: 'Blue/green/yellow waves', it: 'Onde blu/verdi/gialle', colors: ['#3b82f6', '#22c55e', '#fde047'], motif: 'waves', patternId: 6 },
  { command: 587, id: 'pink-stripes', en: 'Pink/black stripes', it: 'Strisce rosa/nere', colors: ['#ec4899', '#1e1b4b', '#f59e0b'], motif: 'stripes', patternId: 2 },
  { command: 588, id: 'zigzag', en: 'White/black zigzag', it: 'Zig-zag bianco/nero', colors: ['#f8fafc', '#111827', '#22d3ee'], motif: 'zigzag', patternId: 4 },
  { command: 589, id: 'aqua-waves', en: 'Blue/aqua waves', it: 'Onde blu/acqua', colors: ['#0ea5e9', '#67e8f9', '#e0f2fe'], motif: 'waves', patternId: 16 },
  { command: 732, id: 'hearts', en: 'Red/aqua hearts', it: 'Cuori rossi/acqua', colors: ['#ef4444', '#22d3ee', '#fecdd3'], motif: 'hearts', patternId: 7 },
  { command: 734, id: 'orange-stars', en: 'Orange stars', it: 'Stelle arancioni', colors: ['#fb923c', '#fef08a', '#f8fafc'], motif: 'stars', patternId: 14 },
  { command: 736, id: 'pink-blue', en: 'Pink/blue pattern', it: 'Fantasia rosa/blu', colors: ['#ec4899', '#3b82f6', '#c4b5fd'], motif: 'diamonds', patternId: 15 },
  { command: 737, id: 'cubes', en: 'White/pink/violet cubes', it: 'Cubi bianchi/rosa/viola', colors: ['#f8fafc', '#ec4899', '#8b5cf6'], motif: 'cubes', patternId: 8 },
  { command: 738, id: 'lozenges', en: 'Blue/aqua/white lozenges', it: 'Rombi blu/acqua/bianchi', colors: ['#2563eb', '#67e8f9', '#f8fafc'], motif: 'diamonds', patternId: 12 },
  { command: 739, id: 'bop-stripes', en: 'Blue/orange/pink stripes', it: 'Strisce blu/arancio/rosa', colors: ['#3b82f6', '#f97316', '#ec4899'], motif: 'diagonals', patternId: 9 },
  { command: 740, id: 'easter', en: 'Easter', it: 'Pasqua', colors: ['#c084fc', '#86efac', '#fde68a'], motif: 'dots', patternId: 18 },
  { command: 741, id: 'crystal-violet', en: 'Violet Crystal', it: 'Cristallo viola', colors: ['#f472b6', '#a855f7', '#faf5ff'], motif: 'crystal', patternId: 21 },
  { command: 742, id: 'crystal-pink', en: 'Pink Crystal', it: 'Cristallo rosa', colors: ['#f472b6', '#60a5fa', '#eff6ff'], motif: 'crystal', patternId: 23 },
  { command: 743, id: 'crystal-green', en: 'Green Crystal', it: 'Cristallo verde', colors: ['#4ade80', '#38bdf8', '#ecfeff'], motif: 'crystal', patternId: 22 },
  { command: 744, id: 'crystal-blue', en: 'Blue Crystal', it: 'Cristallo blu', colors: ['#60a5fa', '#818cf8', '#eff6ff'], motif: 'crystal', patternId: 22 },
  { command: 810, id: 'crystal-orange', en: 'Orange Crystal', it: 'Cristallo arancio', colors: ['#fde047', '#fb923c', '#fff7ed'], motif: 'crystal', patternId: 19 },
  { command: 811, id: 'crystal-rainbow', en: 'Rainbow Crystal', it: 'Cristallo arcobaleno', colors: ['#f472b6', '#fde047', '#38bdf8'], motif: 'rainbow', patternId: 24 },
  { command: 818, id: 'golden', en: 'Golden Egg', it: 'Uovo d’oro', colors: ['#fde047', '#f59e0b', '#fffbeb'], motif: 'stars', golden: true },
].map((e) => Object.freeze({ ...e, colors: Object.freeze(e.colors) })));

const GROUPS_RAW = [
  {
    id: 'session',
    en: 'Session & Handshake',
    it: 'Sessione e Connessione',
    entries: [
      [820, 'Application (Keep-Alive)', 'Modalità ascolto (1 min)', 'tx'],
      [427, 'Status Request (Boost)', 'Richiesta stato Boom (Boost)', 'tx'],
      [813, 'Translator / Ask Personality', 'Traduttore / Chiedi personalità', 'tx'],
      [375, 'Maintenance Mode', 'Modalità cura (doccia/bagno)', 'tx'],
      [381, 'Friend Status', 'Stato amico', 'tx'],
      [830, 'Voice Low', 'Voce bassa', 'tx'],
      [831, 'Voice Normal', 'Voce normale', 'tx'],
      [832, 'Voice High', 'Voce acuta', 'tx'],
    ],
  },
  {
    id: 'actions',
    en: 'Actions & Tricks',
    it: 'Azioni e Scherzetti',
    entries: [
      [862, 'Sleep / Snore', 'Dormi / Russa', 'tx'],
      [863, 'Laugh', 'Ridi', 'tx'],
      [864, 'Burp', 'Rutto', 'tx'],
      [865, 'Fart', 'Scoreggia', 'tx'],
      [866, 'Purr', 'Fusa', 'tx'],
      [867, 'Sneeze', 'Starnuto lungo', 'tx'],
      [868, 'Sing', 'Canta', 'tx'],
      [869, 'Talk / Silly', 'Parla / Buffonata', 'tx'],
      [870, 'Love User', 'Ti voglio bene', 'tx'],
      [871, 'Dislike', 'Non mi piace', 'tx'],
      [872, 'Rap / Whisper', 'Rap / Sussurro', 'tx'],
      [873, 'Original Song', 'Canzone originale', 'tx'],
      [718, 'Yawn', 'Sbadiglia', 'tx'],
      [721, 'Group Song 1', 'Canzone di gruppo 1', 'tx'],
      [722, 'Group Song 2', 'Canzone di gruppo 2', 'tx'],
      [723, 'Group Song 3', 'Canzone di gruppo 3', 'tx'],
      [724, 'Group Song 4', 'Canzone di gruppo 4', 'tx'],
    ],
  },
  {
    id: 'personalities',
    en: 'Force Boom Personality',
    it: 'Cambia Personalità Boom',
    entries: [
      [550, "Rockin' (RockStar)", 'Rockstar', 'tx'],
      [551, 'Hyper (Kooky)', 'Iperattivo', 'tx'],
      [552, 'Jolly (Gobbler)', 'Allegro / Golosone', 'tx'],
      [553, 'Feisty (ToughGirl)', 'Grintoso', 'tx'],
      [554, 'Sweet (SweetBelle)', 'Dolce', 'tx'],
    ],
  },
  {
    id: 'utilities',
    en: 'Shower & Poop Station',
    it: 'Doccia e Bagno',
    entries: [
      [727, 'Water Too Hot', 'Acqua troppo calda', 'tx'],
      [728, 'Water Too Cold', 'Acqua troppo fredda', 'tx'],
      [729, 'Water Just Right', 'Acqua perfetta', 'tx'],
      [731, 'Shower Song', 'Canzone della doccia', 'tx'],
      [733, 'No Water', 'Acqua chiusa', 'tx'],
      [735, 'Poop!', 'Bisognino!', 'tx'],
    ],
  },
  {
    id: 'sickbay',
    en: 'Sickbay & X-Ray',
    it: 'Infermeria e Radiografia',
    entries: [
      [772, 'Sickness', 'Ammalato', 'tx'],
      [236, 'Cure / Medicine', 'Medicina / Guarigione', 'tx'],
      [773, 'Camera / X-Ray Flash', 'Flash radiografia', 'tx'],
      [711, 'Cough', 'Colpo di tosse', 'tx'],
      [714, 'Sick Reaction', 'Reazione malato', 'tx'],
      [837, 'Ill', 'Febbre', 'tx'],
    ],
  },
  {
    id: 'naming',
    en: 'Naming',
    it: 'Scelta del Nome',
    entries: [
      [896, 'Name Prompt', 'Proponi nome', 'tx'],
      [404, 'Confirm Name', 'Conferma nome', 'tx'],
    ],
  },
  {
    id: 'eggs',
    en: 'Eggs & Furblings',
    it: 'Uova e Furbling',
    entries: [
      [228, 'Nesting Mode', 'Modalità cova', 'tx'],
      [351, 'Egg Transfer', 'Trasferimento uovo', 'tx'],
      [365, 'Egg Sitting', 'Cova dell’uovo', 'tx'],
      [366, 'Egg Helped', 'Uovo accarezzato', 'tx'],
      [814, 'Egg Attention', 'Attenzione all’uovo', 'tx'],
      [819, 'Furbling Born', 'Furbling nato', 'tx'],
      [821, 'Furbling Happy', 'Furbling felice', 'tx'],
      [822, 'Furbling Excited', 'Furbling emozionato', 'tx'],
      [823, 'Furbling Sad', 'Furbling triste', 'tx'],
      [774, 'Furbling Angry', 'Furbling arrabbiato', 'tx'],
      [775, 'Furbling Surprised', 'Furbling sorpreso', 'tx'],
      [776, 'Furbling Sympathetic', 'Furbling comprensivo', 'tx'],
      [777, 'Furbling Song 1', 'Ninna nanna 1', 'tx'],
      [778, 'Furbling Song 2', 'Ninna nanna 2', 'tx'],
      [779, 'Furbling Song 3', 'Ninna nanna 3', 'tx'],
    ],
  },
  {
    id: 'games',
    en: 'Mini-games',
    it: 'Minigiochi',
    entries: [
      [232, 'Furball Start', 'Inizio Furball', 'tx'],
      [848, 'Furball Score', 'Gol a Furball!', 'tx'],
      [849, 'Furball Sad', 'Furball deluso', 'tx'],
      [364, 'Furball Celebrate', 'Esultanza Furball', 'tx'],
      [894, 'Furball Miss', 'Tiro mancato', 'tx'],
      [230, 'Hide & Seek Start', 'Inizio Nascondino', 'tx'],
      [788, 'HideSeek Start', 'Nascondino: via', 'tx'],
      [789, 'HideSeek Ready', 'Nascondino: pronto', 'tx'],
      [792, 'Freezing', 'Gelo!', 'tx'],
      [793, 'Cold', 'Freddo', 'tx'],
      [795, 'Warm', 'Tiepido', 'tx'],
      [796, 'Hot', 'Caldo', 'tx'],
      [797, 'Boiling', 'Rovente!', 'tx'],
      [798, 'Warmer', 'Più caldo', 'tx'],
      [801, 'Colder', 'Più freddo', 'tx'],
      [805, 'Found!', 'Trovato!', 'tx'],
      [229, 'Singalong Start', 'Inizio Singalong', 'tx'],
      [787, 'Singalong Song 1', 'Canzone Singalong 1', 'tx'],
      [897, 'Singalong Song 2', 'Canzone Singalong 2', 'tx'],
      [898, 'Singalong Song 3', 'Canzone Singalong 3', 'tx'],
      [899, 'Singalong PowerUp', 'Freestyle Power-Up!', 'tx'],
      [790, 'Good Game', 'Bella partita', 'tx'],
      [791, 'You No Good', 'Non sei bravo', 'tx'],
      [782, 'Congrats', 'Complimenti', 'tx'],
    ],
  },
  {
    id: 'holidays',
    en: 'Holidays & Special',
    it: 'Festività e Speciali',
    entries: [
      [387, 'Halloween', 'Halloween', 'tx'],
      [393, 'Christmas', 'Natale', 'tx'],
      [895, 'Generic Holiday', 'Buone feste / Anno nuovo', 'tx'],
      [399, "Valentine's Day", 'San Valentino', 'tx'],
      [407, 'Easter', 'Pasqua', 'tx'],
      [408, 'Summer', 'Estate', 'tx'],
      [757, 'Love Potion', 'Pozione d’amore', 'tx'],
      [758, 'Sleep Spell', 'Incantesimo del sonno', 'tx'],
      [759, 'Happy Birthday', 'Buon compleanno', 'tx'],
      [767, 'My Birthday', 'Il mio compleanno', 'tx'],
      [768, 'Hypnotize Dog', 'Ipnotizza cane', 'tx'],
      [769, 'Hypnotize Cat', 'Ipnotizza gatto', 'tx'],
      [770, 'Hypnotize Chicken', 'Ipnotizza gallina', 'tx'],
      [771, 'Werewolf', 'Lupo mannaro', 'tx'],
    ],
  },
  {
    id: 'reactions',
    en: 'Food & Game Reactions',
    it: 'Reazioni Cibo e Giochi',
    entries: [
      [874, 'Crunch Anim', 'Masticazione croccante', 'tx'],
      [875, 'Chomp Anim', 'Boccone', 'tx'],
      [876, 'Nibbles Anim', 'Mordicchiamento', 'tx'],
      [877, 'Slurp Anim', 'Risucchio', 'tx'],
      [878, 'Glug Anim', 'Sorso', 'tx'],
      [879, 'Spit Out', 'Sputa', 'tx'],
      [880, 'Throw Up', 'Conato', 'tx'],
      [881, 'Hot Reaction', 'Scottatura!', 'tx'],
      [882, 'Cold Reaction', 'Che freddo!', 'tx'],
      [883, 'Like Food', 'Buonissimo!', 'tx'],
      [884, 'Dislike Food', 'Che schifo!', 'tx'],
      [885, 'Sweet Reaction', 'Che dolce!', 'tx'],
      [886, 'Sour Reaction', 'Che aspro!', 'tx'],
      [887, 'Spicy Reaction', 'Che piccante!', 'tx'],
      [888, 'Refreshing Reaction', 'Rinfrescante!', 'tx'],
      [889, 'Caffeinated!', 'Super carica!', 'tx'],
      [891, 'Hungry Cry', 'Lamento di fame', 'tx'],
      [892, 'Good Food', 'Ottimo cibo', 'tx'],
      [850, 'Excited', 'Emozionato', 'tx'],
      [851, 'Tender', 'Tenero', 'tx'],
      [852, 'Scared', 'Spaventato', 'tx'],
      [853, 'Angry', 'Arrabbiato', 'tx'],
      [854, 'Sad', 'Triste', 'tx'],
      [855, 'Happy', 'Felice', 'tx'],
      [856, 'Bored', 'Annoiato', 'tx'],
      [857, 'Surprised', 'Sorpreso', 'tx'],
      [858, 'Confused', 'Confuso', 'tx'],
      [859, 'Understanding', 'Capito', 'tx'],
      [860, 'Thinking', 'Pensieroso', 'tx'],
      [861, 'Tired', 'Stanco', 'tx'],
    ],
  },
  {
    id: 'f2f',
    en: 'Furby-to-Furby Events',
    it: 'Eventi tra Furby',
    entries: [
      [700, 'Bored / Sleepy', 'Annoiato / Assonnato', 'both'],
      [701, 'Burp Event', 'Rutto', 'both'],
      [702, 'Chew / Cough', 'Masticazione', 'both'],
      [703, 'Tipped / Touched', 'Toccato / Capovolto', 'rx'],
      [704, 'Fart Event', 'Scoreggia', 'both'],
      [705, 'Woke Up', 'Svegliato!', 'rx'],
      [706, 'Init Group Song 1', 'Invito canzone 1', 'both'],
      [707, 'Init Group Song 2', 'Invito canzone 2', 'both'],
      [708, 'Init Group Song 3', 'Invito canzone 3', 'both'],
      [709, 'Init Group Song 4', 'Invito canzone 4', 'both'],
      [710, 'Happiness', 'Felicità', 'both'],
      [712, 'Hunger (Kah Ay-tay!)', 'Fame!', 'rx'],
      [713, 'Tummy Touched / Laugh', 'Pancia toccata / Risata', 'both'],
      [715, 'Silliness', 'Sciocchezze', 'rx'],
      [716, 'Singing / Touched', 'Coccole / Canto', 'rx'],
      [717, 'Achoo!', 'Starnuto', 'both'],
      [719, 'Whispering', 'Sussurri', 'rx'],
      [720, 'Wonder', 'Meraviglia', 'rx'],
    ],
  },
  {
    id: 'friends2012',
    en: '2012 Friend Greetings',
    it: 'Saluti Furby 2012',
    entries: [
      [760, 'Love Friend', 'Nay nay noo la', 'tx'],
      [761, 'Baby / Day-dee', 'Day-dee', 'tx'],
      [762, 'Kiss / Princess', 'Bacio', 'tx'],
      [763, 'Warrior Song', 'Ka tulu ata', 'tx'],
      [764, 'Gossip Song', 'Witi wati', 'tx'],
      [765, 'Joker Fart', 'Scherzo rumoroso', 'tx'],
      [766, 'Diva', 'Diva', 'tx'],
    ],
  },
];

// Intensity tiers: 4 levels each (Low, Mid, High, VeryHigh)
const INTENSITY_TIERS = [
  [528, 'Laughter', 'Risata', '😂'],
  [532, 'Angry', 'Rabbia', '😡'],
  [590, 'Scared', 'Paura', '😱'],
  [594, 'Sad', 'Tristezza', '😢'],
  [598, 'Excited', 'Entusiasmo', '🤩'],
  [602, 'Love', 'Amore', '😍'],
  [606, 'Hungry', 'Fame', '🤤'],
];
const LEVEL_EN = ['Low', 'Mid', 'High', 'Very High'];
const LEVEL_IT = ['Lieve', 'Media', 'Forte', 'Fortissima'];
const intensityEntries = [];
for (const [base, en, it] of INTENSITY_TIERS) {
  for (let lvl = 0; lvl < 4; lvl++) {
    intensityEntries.push([base + lvl, `${en} (${LEVEL_EN[lvl]})`, `${it} (${LEVEL_IT[lvl]})`, 'tx']);
  }
}
GROUPS_RAW.push({ id: 'intensity', en: 'Emotion Intensity', it: 'Intensità Emozioni', entries: intensityEntries });
GROUPS_RAW.push({
  id: 'egg-unlocks',
  en: 'Furbling Egg Unlocks',
  it: 'Sblocco Uova Furbling',
  entries: EGG_UNLOCKS.map((e) => [e.command, e.en, e.it, 'tx']),
});

const foodEntries = [];
for (const flavor of Object.values(FOOD_FLAVORS)) {
  for (let ti = 0; ti < FOOD_TEXTURES.length; ti++) {
    const tex = FOOD_TEXTURES[ti];
    foodEntries.push([
      flavor.base + flavor.offsets[ti],
      `${flavor.en} ${tex.en}`,
      `${flavor.it} · ${tex.it}`,
      'tx',
    ]);
  }
}
GROUPS_RAW.splice(3, 0, { id: 'food', en: 'Food Matrix', it: 'Matrice Cibo', entries: foodEntries });

const LOOKUP = new Map();

export const COMMAND_GROUPS = Object.freeze(
  GROUPS_RAW.map((group) =>
    Object.freeze({
      id: group.id,
      en: group.en,
      it: group.it,
      entries: Object.freeze(
        group.entries.map(([id, en, it, dir]) => {
          const obj = Object.freeze({ id, en, it, dir, group: group.id, sendable: dir !== 'rx' });
          if (!LOOKUP.has(id)) LOOKUP.set(id, obj);
          return obj;
        }),
      ),
    }),
  ),
);

export function lookupCommand(id) {
  const direct = LOOKUP.get(id);
  if (direct) return direct;
  if (PERSONALITY_REPORTS[id]) {
    return {
      id,
      en: `Personality: ${PERSONALITY_REPORTS[id].en}`,
      it: `Personalità: ${PERSONALITY_REPORTS[id].it}`,
      dir: 'rx',
      group: 'personality-report',
      sendable: false,
    };
  }
  const phrase = lookupPhrase(id);
  if (phrase) {
    return {
      id,
      en: phrase.en,
      it: phrase.it,
      furbish: phrase.furbish,
      dir: 'rx',
      group: 'phrase',
      sendable: false,
    };
  }
  return null;
}

export function describeCommand(id, lang = 'it') {
  const info = lookupCommand(id);
  if (!info) return lang === 'it' ? `Codice sconosciuto (${id})` : `Unknown code (${id})`;
  return lang === 'it' ? info.it : info.en;
}
