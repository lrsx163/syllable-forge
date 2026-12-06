// forge.js — the rules of Syllable Forge as a small state machine. It owns the round: the
// rack, the chain on the anvil, the forge heat, the streak, the clock and the score. The UI
// (ui.js) only renders this state and forwards clicks and keys; every rule lives here so the
// screenshot scenes and the tests can play the real game without a browser.
//
// The twist: syllables are metal. Chain two or more into a real word and hammer it home —
// longer chains pay far more than short ones, and every forged word stokes the forge hotter.
// Heat multiplies every score (up to x2 when Blazing) but cools every second, so the game is
// as much about keeping the fire up as about finding words. Ember tiles glow: their letters
// count double. Forging a non-word cracks the streak and lets heat escape.

import { buildRack, refillRack, findWords, WORDSET, MIN_CHAIN, MAX_CHAIN } from "./lexicon.js";

export const ROUND_SECONDS = 90;
export const HEAT_MAX = 100;
export const HEAT_START = 20;
export const HEAT_DECAY_PER_SEC = 2.5;
export const HEAT_PER_FORGE = 10;
export const HEAT_PER_CHAIN_TILE = 2;
export const HEAT_LOST_ON_MISS = 8;
export const HEAT_LOST_ON_SHUFFLE = 5;
export const STREAK_BONUS_EVERY = 5;
export const STREAK_BONUS_POINTS = 25;
export const STAR_THRESHOLDS = [150, 320, 550];

/** Heat tiers: name, multiplier, and the heat at which the tier begins. */
export const HEAT_TIERS = [
  { name: "Cold", mult: 1.0, at: 0 },
  { name: "Warm", mult: 1.25, at: 25 },
  { name: "Hot", mult: 1.5, at: 50 },
  { name: "Blazing", mult: 2.0, at: 75 },
];

/** The tier a heat value sits in. */
export function heatTier(heat) {
  let tier = HEAT_TIERS[0];
  for (const t of HEAT_TIERS) if (heat >= t.at) tier = t;
  return tier;
}

/** Points a chain of tiles earns at the given heat: letters (embers double) x chain x tier. */
export function chainPoints(tiles, heat) {
  const letters = tiles.reduce((sum, t) => sum + t.text.length * (t.ember ? 2 : 1), 0);
  return Math.round(letters * tiles.length * heatTier(heat).mult);
}

/** Stars (0-3) a final score earns. */
export function starsFor(score) {
  return STAR_THRESHOLDS.filter((t) => score >= t).length;
}

/**
 * One round of Syllable Forge. `rng` is injectable so tests and screenshot scenes repeat.
 * Events the UI may react to are returned from each action ({ type, ... }) rather than
 * emitted, which keeps the machine trivially testable.
 */
export class Forge {
  constructor(rng = Math.random) {
    this.rng = rng;
    this.phase = "title"; // title | playing | over
    this.rack = [];
    this.chain = []; // rack indices on the anvil, in order
    this.score = 0;
    this.heat = HEAT_START;
    this.streak = 0;
    this.bestStreak = 0;
    this.timeLeft = ROUND_SECONDS;
    this.forged = []; // { word, points, tiles } in forge order
    this.lastEvent = null;
  }

  /** Start a fresh round: new rack, cold-ish forge, full clock. */
  startRound() {
    this.phase = "playing";
    this.rack = buildRack(this.rng);
    this.chain = [];
    this.score = 0;
    this.heat = HEAT_START;
    this.streak = 0;
    this.bestStreak = 0;
    this.timeLeft = ROUND_SECONDS;
    this.forged = [];
    this.lastEvent = { type: "start" };
    return this.lastEvent;
  }

  /** The tiles currently on the anvil, in chain order. */
  chainTiles() {
    return this.chain.map((i) => this.rack[i]);
  }

  /** The word the anvil currently spells ("" when empty). */
  chainWord() {
    return this.chainTiles().map((t) => t.text).join("");
  }

  /** True when the anvil spells a forgeable word right now. */
  chainIsWord() {
    return this.chain.length >= MIN_CHAIN && WORDSET.has(this.chainWord());
  }

  /** Points the current chain would earn if forged this instant (0 when not a word). */
  chainPreviewPoints() {
    return this.chainIsWord() ? chainPoints(this.chainTiles(), this.heat) : 0;
  }

  /** How many words the current rack hides (the player's hint counter). */
  hiddenWordCount() {
    return findWords(this.rack).length;
  }

  /** Put rack tile `index` on the anvil. Returns an event, or null when the move is illegal. */
  pickTile(index) {
    if (this.phase !== "playing") return null;
    if (index < 0 || index >= this.rack.length) return null;
    if (this.chain.includes(index)) return null;
    if (this.chain.length >= MAX_CHAIN) return null;
    this.chain.push(index);
    this.lastEvent = { type: "pick", index };
    return this.lastEvent;
  }

  /** Take the last anvil tile back to the rack. */
  unpickTile() {
    if (this.phase !== "playing" || this.chain.length === 0) return null;
    const index = this.chain.pop();
    this.lastEvent = { type: "unpick", index };
    return this.lastEvent;
  }

  /** Take a specific anvil tile (by chain position) back, keeping the rest in order. */
  unpickAt(position) {
    if (this.phase !== "playing" || position < 0 || position >= this.chain.length) return null;
    const [index] = this.chain.splice(position, 1);
    this.lastEvent = { type: "unpick", index };
    return this.lastEvent;
  }

  /** Clear the anvil without penalty. */
  clearChain() {
    if (this.phase !== "playing" || this.chain.length === 0) return null;
    this.chain = [];
    this.lastEvent = { type: "clear" };
    return this.lastEvent;
  }

  /**
   * Hammer the anvil chain home. A real word scores, stokes the heat, grows the streak and
   * deals fresh tiles into the used slots. Anything else cracks: streak lost, heat escapes,
   * and the chain stays on the anvil so the player can fix it.
   */
  forgeChain() {
    if (this.phase !== "playing") return null;
    if (this.chain.length < MIN_CHAIN) {
      this.lastEvent = { type: "too-short" };
      return this.lastEvent;
    }
    const word = this.chainWord();
    if (!WORDSET.has(word)) {
      this.streak = 0;
      this.heat = Math.max(0, this.heat - HEAT_LOST_ON_MISS);
      this.lastEvent = { type: "miss", word };
      return this.lastEvent;
    }
    const tiles = this.chainTiles();
    const points = chainPoints(tiles, this.heat);
    this.score += points;
    this.streak += 1;
    this.bestStreak = Math.max(this.bestStreak, this.streak);
    let bonus = 0;
    if (this.streak % STREAK_BONUS_EVERY === 0) {
      bonus = STREAK_BONUS_POINTS;
      this.score += bonus;
    }
    this.heat = Math.min(HEAT_MAX, this.heat + HEAT_PER_FORGE + HEAT_PER_CHAIN_TILE * tiles.length);
    this.forged.push({ word, points, tiles: tiles.length });
    const used = [...this.chain];
    this.chain = [];
    const changed = refillRack(this.rack, used, this.rng);
    this.lastEvent = { type: "forged", word, points, bonus, changed, streak: this.streak };
    return this.lastEvent;
  }

  /**
   * Swap three rack tiles for fresh ones at a small heat cost — the escape hatch when the
   * rack hides nothing the player can see. The anvil is cleared (its tiles may be swapped).
   */
  shuffleRack() {
    if (this.phase !== "playing") return null;
    this.chain = [];
    this.heat = Math.max(0, this.heat - HEAT_LOST_ON_SHUFFLE);
    const order = this.rack.map((_, i) => i).sort(() => this.rng() - 0.5);
    const changed = refillRack(this.rack, order.slice(0, 3), this.rng);
    this.lastEvent = { type: "shuffle", changed };
    return this.lastEvent;
  }

  /**
   * Advance the clock by `dt` seconds: heat cools, and at zero the round ends. Returns an
   * "over" event on the tick that ends the round, else null.
   */
  tick(dt) {
    if (this.phase !== "playing") return null;
    this.heat = Math.max(0, this.heat - HEAT_DECAY_PER_SEC * dt);
    this.timeLeft -= dt;
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      this.phase = "over";
      this.lastEvent = { type: "over", results: this.results() };
      return this.lastEvent;
    }
    return null;
  }

  /** The end-of-round summary the results screen shows. */
  results() {
    const best = this.forged.reduce((a, f) => (f.points > (a?.points ?? -1) ? f : a), null);
    const longest = this.forged.reduce((a, f) => Math.max(a, f.tiles), 0);
    return {
      score: this.score,
      stars: starsFor(this.score),
      wordsForged: this.forged.length,
      bestWord: best ? best.word : null,
      bestWordPoints: best ? best.points : 0,
      longestChain: longest,
      bestStreak: this.bestStreak,
      forged: [...this.forged],
    };
  }
}
