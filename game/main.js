// main.js — boots Syllable Forge: builds the Forge and UI, runs the clock, and stages the
// screenshot scenes behind ?shot=start|play|forge|end&seed=N. The scenes drive the real
// rules with a solver-guided autopilot (it finds genuine chains with findWords and plays
// them through the same pick/forge calls a person makes), so each frame is a state a short
// real game reaches, and the same seed always gives the same frame.

import { Forge, chainPoints } from "./forge.js";
import { findWords, mulberry32 } from "./lexicon.js";
import { createUI } from "./ui.js";

const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed")) || Date.now() % 2147483647;
const rng = mulberry32(seed);
const forge = new Forge(rng);

let clockTimer = null;

const ui = createUI(forge, {
  onStart() {
    forge.startRound();
    ui.showScreen("game");
    ui.render(forge.lastEvent);
    startClock();
  },
  onQuit() {
    stopClock();
    forge.phase = "title";
    ui.showScreen("title");
  },
  onRoundOver() {
    stopClock();
    ui.renderResults();
    ui.showScreen("results");
  },
});

/** The round clock: ten ticks a second; heat cooling lives in Forge.tick. */
function startClock() {
  stopClock();
  clockTimer = setInterval(() => {
    const event = forge.tick(0.1);
    if (event) {
      ui.act(event);
    } else {
      ui.tickHud();
    }
  }, 100);
}

function stopClock() {
  if (clockTimer) clearInterval(clockTimer);
  clockTimer = null;
}

/** The best chain the rack currently hides, by points at the current heat. */
function bestChain() {
  const options = findWords(forge.rack);
  if (options.length === 0) return null;
  let best = null;
  let bestPoints = -1;
  for (const option of options) {
    const tiles = option.indices.map((i) => forge.rack[i]);
    const points = chainPoints(tiles, forge.heat);
    if (points > bestPoints) {
      bestPoints = points;
      best = option;
    }
  }
  return best;
}

/** Play one solver-chosen word through the real pick/forge path; false when the rack is dry. */
function autopilotForge() {
  const chain = bestChain();
  if (!chain) {
    forge.shuffleRack();
    return false;
  }
  forge.clearChain();
  for (const index of chain.indices) forge.pickTile(index);
  forge.forgeChain();
  return true;
}

/** Stage the named screenshot scene and render it once, frozen. */
function stageShot(name) {
  if (name === "start") {
    ui.showScreen("title");
    return;
  }
  forge.startRound();
  ui.showScreen("game");
  if (name === "play") {
    // Three forged words in, a fresh valid chain waiting on the anvil, forge running Hot.
    for (let i = 0; i < 3; i++) autopilotForge();
    const chain = bestChain();
    if (chain) for (const index of chain.indices.slice(0, 2)) forge.pickTile(index);
    if (!forge.chainIsWord() && chain) {
      forge.clearChain();
      for (const index of chain.indices) forge.pickTile(index);
    }
    // Show the ember mechanic: one anvil tile glows (the same tile glows in the rack).
    if (forge.chain.length > 0) forge.rack[forge.chain[0]].ember = true;
    forge.timeLeft = 47;
    ui.render();
    return;
  }
  if (name === "forge") {
    // The hammer just landed: six-word streak, Blazing heat, points still floating.
    for (let i = 0; i < 5; i++) autopilotForge();
    ui.holdFloater = true;
    const chain = bestChain();
    if (chain) {
      forge.clearChain();
      for (const index of chain.indices) forge.pickTile(index);
      const event = forge.forgeChain();
      // Keep an ember tile glowing in the fresh rack so the mechanic shows in the frame.
      const next = bestChain();
      if (next) forge.rack[next.indices[0]].ember = true;
      forge.timeLeft = 31;
      ui.render(event);
    } else {
      forge.timeLeft = 31;
      ui.render();
    }
    return;
  }
  if (name === "end") {
    // A whole round at autopilot pace: a word roughly every four seconds until the bell.
    let guard = 0;
    while (forge.phase === "playing" && guard++ < 60) {
      autopilotForge();
      forge.tick(4);
    }
    ui.renderResults();
    ui.showScreen("results");
    return;
  }
  ui.showScreen("title");
}

const shot = params.get("shot");
if (shot) {
  stageShot(shot);
} else {
  ui.showScreen("title");
}
