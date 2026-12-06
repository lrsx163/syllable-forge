// lexicon.js — the wordsmith's stock: every syllable tile the forge can deal, every real word
// those tiles can chain into, and the rack builder that keeps each rack solvable.
//
// A word is stored as the list of syllable tiles that spell it, so "moonlight" is ["moon",
// "light"]. The tile pool is the union of all parts plus a few decoy syllables. The rack
// builder seeds the parts of real target words into every rack, so a player always has
// something to find; findWords() proves it by solving the rack outright.

/** Every forgeable word, as the syllable tiles that spell it. */
export const WORDS = [
  // sky, sea and weather compounds
  ["sun", "set"], ["sun", "rise"], ["sun", "light"], ["sun", "shine"], ["sun", "burn"],
  ["sun", "flower"], ["sun", "day"], ["moon", "light"], ["moon", "rise"], ["moon", "shine"],
  ["star", "light"], ["star", "fish"], ["star", "ship"], ["day", "light"], ["day", "dream"],
  ["day", "time"], ["night", "time"], ["night", "ly"], ["snow", "fall"], ["snow", "flake"],
  ["snow", "man"], ["snow", "board"], ["snow", "storm"], ["rain", "fall"], ["rain", "bow"],
  ["rain", "drop"], ["rain", "storm"], ["wind", "mill"], ["sea", "shell"], ["sea", "shore"],
  ["sea", "port"], ["sea", "side"], ["sea", "food"], ["sea", "weed"], ["sea", "sick"],
  ["sea", "son"], ["sky", "line"], ["thunder", "storm"], ["hail", "storm"], ["sand", "storm"],
  ["fire", "storm"], ["space", "ship"], ["space", "port"], ["space", "suit"],
  // land, home and town compounds
  ["stone", "work"], ["wood", "land"], ["wood", "work"], ["green", "house"], ["house", "boat"],
  ["house", "work"], ["tree", "house"], ["tree", "top"], ["hill", "side"], ["hill", "top"],
  ["road", "way"], ["home", "town"], ["home", "work"], ["home", "land"], ["air", "port"],
  ["air", "line"], ["air", "craft"], ["air", "mail"], ["air", "way"], ["air", "field"],
  ["air", "plane"], ["air", "tight"], ["water", "fall"], ["water", "way"], ["water", "melon"],
  ["water", "color"], ["water", "proof"], ["water", "tight"], ["river", "bank"], ["river", "side"],
  ["ocean", "side"], ["coast", "line"], ["shore", "line"], ["mountain", "side"], ["country", "side"],
  ["earth", "quake"], ["earth", "worm"], ["wild", "flower"], ["wall", "flower"], ["rose", "bud"],
  ["rose", "wood"], ["pine", "cone"], ["pine", "tree"], ["pine", "apple"],
  // food and garden
  ["straw", "berry"], ["blue", "berry"], ["black", "berry"], ["rasp", "berry"], ["grape", "fruit"],
  ["grape", "vine"], ["apple", "pie"], ["apple", "tree"], ["butter", "fly"], ["butter", "cup"],
  ["butter", "milk"], ["honey", "bee"], ["honey", "moon"], ["honey", "comb"], ["dragon", "fly"],
  ["lady", "bird"], ["lady", "bug"], ["song", "bird"], ["fish", "er", "man"],
  // rooms, books and boards
  ["bed", "room"], ["bed", "time"], ["class", "room"], ["bath", "room"], ["class", "mate"],
  ["team", "mate"], ["room", "mate"], ["play", "mate"], ["check", "mate"], ["mail", "box"],
  ["sand", "box"], ["tool", "box"], ["lunch", "box"], ["lunch", "time"], ["key", "board"],
  ["black", "board"], ["card", "board"], ["skate", "board"], ["surf", "board"], ["note", "book"],
  ["hand", "book"], ["text", "book"], ["cook", "book"], ["year", "book"], ["scrap", "book"],
  ["guide", "book"], ["song", "book"], ["story", "book"], ["book", "mark"], ["book", "shop"],
  ["work", "shop"], ["work", "book"], ["play", "ground"], ["play", "house"], ["news", "paper"],
  ["news", "room"], ["news", "cast"], ["news", "letter"], ["paper", "work"], ["paper", "clip"],
  ["paper", "bag"], ["letter", "box"], ["window", "sill"], ["window", "seat"], ["candle", "light"],
  ["candle", "stick"], ["pocket", "book"], ["pocket", "knife"], ["rocket", "ship"],
  ["market", "place"], ["basket", "ball"], ["foot", "ball"], ["base", "ball"],
  // fire, forge and craft
  ["fire", "fly"], ["fire", "wood"], ["fire", "place"], ["fire", "side"], ["camp", "fire"],
  ["black", "smith"], ["gold", "smith"], ["lock", "smith"], ["word", "smith"], ["hammer", "head"],
  ["spark", "plug"], ["table", "cloth"], ["table", "top"], ["bottle", "cap"],
  // lines, times and ways
  ["head", "line"], ["dead", "line"], ["base", "line"], ["story", "line"], ["time", "line"],
  ["side", "line"], ["life", "time"], ["some", "time"], ["some", "thing"], ["some", "where"],
  ["some", "one"], ["every", "day"], ["every", "thing"], ["every", "where"], ["any", "thing"],
  ["any", "where"], ["no", "thing"], ["no", "where"], ["birth", "day"], ["birth", "place"],
  ["summer", "time"], ["winter", "time"], ["spring", "time"], ["tea", "time"], ["meal", "time"],
  ["week", "end"], ["week", "day"], ["month", "ly"], ["year", "ly"], ["hour", "ly"],
  // prefixes: un-, re-, pre-, over-, under-, out-, up-, down-, back-, fore-, mid-
  ["un", "happy"], ["un", "fair"], ["un", "lock"], ["un", "tie"], ["un", "do"], ["un", "kind"],
  ["un", "safe"], ["un", "well"], ["un", "real"], ["re", "play"], ["re", "read"], ["re", "do"],
  ["re", "write"], ["re", "build"], ["re", "make"], ["re", "turn"], ["re", "call"], ["re", "fill"],
  ["re", "open"], ["pre", "view"], ["pre", "pare"], ["pre", "pay"], ["pre", "test"], ["pre", "heat"],
  ["over", "take"], ["over", "flow"], ["over", "come"], ["over", "look"], ["over", "night"],
  ["over", "time"], ["over", "head"], ["over", "board"], ["under", "stand"], ["under", "take"],
  ["under", "ground"], ["under", "line"], ["under", "water"], ["out", "side"], ["out", "line"],
  ["out", "run"], ["out", "door"], ["out", "come"], ["out", "look"], ["out", "put"],
  ["up", "stairs"], ["up", "hill"], ["up", "date"], ["up", "hold"], ["down", "town"],
  ["down", "hill"], ["down", "stairs"], ["down", "load"], ["back", "stage"], ["back", "yard"],
  ["back", "ground"], ["back", "pack"], ["back", "bone"], ["fore", "cast"], ["fore", "tell"],
  ["fore", "head"], ["fore", "ground"], ["fore", "see"], ["mid", "night"], ["mid", "day"],
  ["mid", "term"], ["mid", "way"], ["mid", "point"], ["mid", "field"],
  // -ing, -ed, -er
  ["play", "ing"], ["play", "ed"], ["play", "er"], ["sing", "ing"], ["sing", "er"],
  ["read", "ing"], ["read", "er"], ["write", "er"], ["make", "er"], ["dance", "er"],
  ["jump", "ing"], ["jump", "ed"], ["jump", "er"], ["work", "ing"], ["work", "er"],
  ["work", "ed"], ["dream", "ing"], ["dream", "er"], ["dream", "ed"], ["glow", "ing"],
  ["fall", "ing"], ["rain", "ing"], ["snow", "ing"], ["sleep", "ing"], ["day", "dream", "ing"],
  ["day", "dream", "er"], ["moon", "light", "ing"], ["snow", "board", "ing"], ["snow", "board", "er"],
  ["skate", "board", "ing"], ["skate", "board", "er"], ["surf", "board", "er"], ["fore", "cast", "er"],
  ["out", "stand", "ing"], ["under", "stand", "ing"], ["over", "look", "ed"], ["re", "play", "ed"],
  ["book", "mark", "ed"], ["run", "way"],
  // -ly, -ness, -less, -ful, -est, -ship
  ["quick", "ly"], ["slow", "ly"], ["sad", "ly"], ["glad", "ly"], ["kind", "ly"], ["dark", "ly"],
  ["soft", "ly"], ["loud", "ly"], ["proud", "ly"], ["warm", "ly"], ["cold", "ly"], ["free", "ly"],
  ["friend", "ly"], ["dark", "ness"], ["kind", "ness"], ["sad", "ness"], ["glad", "ness"],
  ["mad", "ness"], ["soft", "ness"], ["sick", "ness"], ["weak", "ness"], ["un", "kind", "ness"],
  ["sleep", "less"], ["home", "less"], ["care", "less"], ["fear", "less"], ["end", "less"],
  ["hope", "less"], ["help", "less"], ["pain", "less"], ["harm", "less"], ["rest", "less"],
  ["wire", "less"], ["friend", "less"], ["care", "less", "ness"], ["hope", "less", "ness"],
  ["fear", "less", "ness"], ["care", "ful"], ["hope", "ful"], ["joy", "ful"], ["play", "ful"],
  ["power", "ful"], ["help", "ful"], ["harm", "ful"], ["pain", "ful"], ["rest", "ful"],
  ["thank", "ful"], ["wonder", "ful"], ["peace", "ful"], ["fast", "est"], ["slow", "est"],
  ["quick", "est"], ["dark", "est"], ["bright", "est"], ["strong", "est"], ["long", "est"],
  ["short", "est"], ["tall", "est"], ["small", "est"], ["kind", "est"], ["warm", "est"],
  ["cold", "est"], ["soft", "est"], ["loud", "est"], ["proud", "est"], ["great", "est"],
  ["friend", "ship"], ["member", "ship"], ["leader", "ship"], ["partner", "ship"],
  ["citizen", "ship"], ["relation", "ship"], ["champion", "ship"], ["owner", "ship"],
];

/** The spelled word for a parts list, e.g. ["moon", "light"] -> "moonlight". */
export function spell(parts) {
  return parts.join("");
}

/** Every word the forge accepts, as a set of spelled strings. */
export const WORDSET = new Set(WORDS.map(spell));

/** Decoy syllables that complete no word on their own; they keep racks honest. */
const DECOYS = ["qua", "vex", "jor", "nym", "zel", "thra", "osk", "ulm", "eph", "ix"];

/** The tile pool: every syllable any word uses, plus the decoys. */
export const TILE_POOL = [...new Set([...WORDS.flat(), ...DECOYS])];

/** How many tiles a rack holds, and the longest chain a player may forge. */
export const RACK_SIZE = 9;
export const MAX_CHAIN = 5;
export const MIN_CHAIN = 2;

let nextTileId = 1;

/** One rack tile: its syllable, whether it glows as an ember (letters count double), and an id. */
export function makeTile(text, ember) {
  return { id: nextTileId++, text, ember: Boolean(ember) };
}

/** A random word from the lexicon; three-syllable words are seeded often enough to hunt for. */
function pickTargetWord(rng) {
  const threePart = WORDS.filter((w) => w.length === 3);
  const short = WORDS.filter((w) => w.length <= 3);
  const pool = rng() < 0.35 ? threePart : short;
  return pool[Math.floor(rng() * pool.length)];
}

/** A random pool syllable that is not already on the rack too many times. */
function pickFiller(rng, rackTexts) {
  for (let tries = 0; tries < 12; tries++) {
    const text = TILE_POOL[Math.floor(rng() * TILE_POOL.length)];
    const count = rackTexts.filter((t) => t === text).length;
    if (count < 2) return text;
  }
  return TILE_POOL[Math.floor(rng() * TILE_POOL.length)];
}

/**
 * Every word chainable from these rack tiles: all ordered runs of MIN_CHAIN..MAX_CHAIN distinct
 * tiles whose spelling is in the lexicon. Returns [{ word, indices }] with indices into `rack`.
 * The rack has 9 tiles, so this is at most ~19k concatenations — instant.
 */
export function findWords(rack) {
  const found = [];
  const used = new Array(rack.length).fill(false);
  const chain = [];
  const walk = () => {
    if (chain.length >= MIN_CHAIN) {
      const word = chain.map((i) => rack[i].text).join("");
      if (WORDSET.has(word)) found.push({ word, indices: [...chain] });
    }
    if (chain.length >= MAX_CHAIN) return;
    for (let i = 0; i < rack.length; i++) {
      if (used[i]) continue;
      used[i] = true;
      chain.push(i);
      walk();
      chain.pop();
      used[i] = false;
    }
  };
  walk();
  return found;
}

/** True when the rack still hides at least `min` findable words. */
export function rackIsSolvable(rack, min = 2) {
  return findWords(rack).length >= min;
}

/**
 * Deal a fresh rack: seed the parts of two target words so the rack always hides real words,
 * fill the rest from the pool, shuffle, and light one or two ember tiles.
 */
export function buildRack(rng) {
  const texts = [];
  const first = pickTargetWord(rng);
  const second = pickTargetWord(rng);
  texts.push(...first, ...second);
  while (texts.length < RACK_SIZE) texts.push(pickFiller(rng, texts));
  shuffle(texts, rng);
  const rack = texts.slice(0, RACK_SIZE).map((text) => makeTile(text, false));
  lightEmbers(rack, rng, 1 + Math.floor(rng() * 2));
  return rack;
}

/**
 * Replace the tiles at `usedIndices` after a forge (or a shuffle): seed a fresh target word
 * into the freed slots where it fits, fill the rest, then repair until the rack is solvable.
 * Returns the indices that changed, so the UI can pop them in.
 */
export function refillRack(rack, usedIndices, rng) {
  const changed = [];
  const target = pickTargetWord(rng);
  const freed = [...usedIndices];
  for (const part of target) {
    if (freed.length === 0) break;
    const at = freed.shift();
    rack[at] = makeTile(part, rng() < 0.15);
    changed.push(at);
  }
  for (const at of freed) {
    rack[at] = makeTile(pickFiller(rng, rack.map((t) => t.text)), rng() < 0.15);
    changed.push(at);
  }
  // Repair: if the rack went dry, overwrite random tiles with a target word's parts.
  for (let round = 0; round < 4 && !rackIsSolvable(rack); round++) {
    const rescue = pickTargetWord(rng);
    const slots = shuffledIndices(rack.length, rng).slice(0, rescue.length);
    rescue.forEach((part, k) => {
      rack[slots[k]] = makeTile(part, rng() < 0.15);
      if (!changed.includes(slots[k])) changed.push(slots[k]);
    });
  }
  return changed;
}

/** Mark `count` random tiles as embers (their letters score double). */
function lightEmbers(rack, rng, count) {
  const order = shuffledIndices(rack.length, rng);
  for (let i = 0; i < Math.min(count, rack.length); i++) rack[order[i]].ember = true;
}

function shuffledIndices(n, rng) {
  const idx = Array.from({ length: n }, (_, i) => i);
  shuffle(idx, rng);
  return idx;
}

function shuffle(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** A small deterministic RNG (mulberry32) so screenshot scenes and tests repeat exactly. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
