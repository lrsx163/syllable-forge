// ui.js — everything the player sees and touches. It renders the Forge state into the page
// (score, heat gauge, anvil, rack, ticker, results) and turns clicks and keys into Forge
// actions. All rules live in forge.js; this file owns presentation and feedback: tile pops,
// the floating points after a forge, the shake on a miss, and the streak flame.

import { heatTier, ROUND_SECONDS } from "./forge.js";
import { sound } from "./sound.js";

const BEST_KEY = "syllable-forge-best";

/** Read the saved best score (0 when storage is unavailable, e.g. some file:// setups). */
export function loadBest() {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

/** Save the best score if this round beat it; returns the best now on record. */
export function saveBest(score) {
  const best = Math.max(loadBest(), score);
  try {
    localStorage.setItem(BEST_KEY, String(best));
  } catch {
    /* storage unavailable: the in-memory best still shows for this visit */
  }
  return best;
}

const el = (id) => document.getElementById(id);

/**
 * Build the UI around a Forge instance. `hooks.onAction(event)` lets main.js react to round
 * end; the UI itself handles sounds and animation for every other event.
 */
export function createUI(forge, hooks = {}) {
  const ui = {
    forge,
    holdFloater: false, // screenshot scenes keep the +points floater on screen
    lastWholeSecond: ROUND_SECONDS,

    /** Show one of the three screens: "title", "game" or "results". */
    showScreen(name) {
      for (const s of ["title", "game", "results"]) {
        el(`screen-${s}`).classList.toggle("hidden", s !== name);
      }
      if (name === "title") {
        const best = loadBest();
        el("best-score-title").textContent = best > 0 ? `Best score: ${best}` : "";
      }
    },

    /** Full render after any action: HUD, anvil, rack, ticker, hint. */
    render(event = null) {
      this.renderHud();
      this.renderAnvil();
      this.renderRack(event);
      this.renderTicker();
      el("hint-count").textContent = String(forge.hiddenWordCount());
      if (event) this.react(event);
    },

    /** Score, clock, heat gauge and streak — the parts that move every tick. */
    renderHud() {
      el("score-value").textContent = String(forge.score);
      const pct = Math.max(0, (forge.timeLeft / ROUND_SECONDS) * 100);
      el("timer-fill").style.width = `${pct}%`;
      el("timer-fill").classList.toggle("urgent", forge.timeLeft <= 10 && forge.phase === "playing");
      el("timer-text").textContent = `${Math.ceil(forge.timeLeft)}s`;
      const tier = heatTier(forge.heat);
      el("heat-fill").style.width = `${forge.heat}%`;
      el("heat-fill").dataset.tier = tier.name.toLowerCase();
      el("heat-label").textContent = tier.name;
      el("heat-mult").textContent = `x${tier.mult.toFixed(2).replace(/0$/, "")}`;
      el("streak-count").textContent = forge.streak > 1 ? `${forge.streak} in a row` : "";
      el("streak-flame").classList.toggle("lit", forge.streak >= 2);
      el("streak-flame").classList.toggle("roaring", forge.streak >= 5);
    },

    /** The anvil: chained tiles, the spelled word, and a live verdict with preview points. */
    renderAnvil() {
      const anvil = el("anvil");
      anvil.innerHTML = "";
      if (forge.chain.length === 0) {
        anvil.innerHTML = `<span class="anvil-empty">Pick syllable tiles to build a word</span>`;
      } else {
        forge.chainTiles().forEach((tile, pos) => {
          const chip = document.createElement("button");
          chip.className = `tile anvil-tile${tile.ember ? " ember" : ""}`;
          chip.textContent = tile.text;
          chip.title = "Click to put this tile back";
          chip.addEventListener("click", () => this.act(forge.unpickAt(pos)));
          anvil.appendChild(chip);
          if (pos < forge.chain.length - 1) {
            const plus = document.createElement("span");
            plus.className = "anvil-plus";
            plus.textContent = "+";
            anvil.appendChild(plus);
          }
        });
      }
      const word = forge.chainWord();
      const verdict = el("anvil-verdict");
      if (forge.chain.length === 0) {
        verdict.textContent = "Chain 2 or more syllables, then forge.";
        verdict.className = "verdict neutral";
      } else if (forge.chainIsWord()) {
        verdict.textContent = `${word} — a real word! Forge it for +${forge.chainPreviewPoints()}`;
        verdict.className = "verdict good";
      } else if (forge.chain.length < 2) {
        verdict.textContent = `${word}… add at least one more syllable.`;
        verdict.className = "verdict neutral";
      } else {
        verdict.textContent = `${word} — not a word yet. Keep chaining, or take a tile back.`;
        verdict.className = "verdict bad";
      }
      el("btn-forge").disabled = forge.chain.length < 2;
      el("btn-forge").classList.toggle("ready", forge.chainIsWord());
      el("btn-clear").disabled = forge.chain.length === 0;
    },

    /** The rack: nine tiles with number-key hints; picked tiles dim in place. */
    renderRack(event = null) {
      const rack = el("rack");
      rack.innerHTML = "";
      const changed = event?.changed ?? [];
      forge.rack.forEach((tile, i) => {
        const btn = document.createElement("button");
        const picked = forge.chain.includes(i);
        btn.className = `tile rack-tile${tile.ember ? " ember" : ""}${picked ? " picked" : ""}${changed.includes(i) ? " pop" : ""}`;
        btn.disabled = picked;
        btn.innerHTML = `<span class="tile-text">${tile.text}</span><span class="tile-key">${i + 1}</span>${tile.ember ? '<span class="tile-ember-tag">ember x2</span>' : ""}`;
        btn.addEventListener("click", () => this.act(forge.pickTile(i)));
        rack.appendChild(btn);
      });
    },

    /** The ticker of recently forged words, newest first. */
    renderTicker() {
      const ticker = el("ticker");
      ticker.innerHTML = "";
      const recent = [...forge.forged].reverse().slice(0, 8);
      if (recent.length === 0) {
        ticker.innerHTML = `<span class="ticker-empty">Forged words will line up here.</span>`;
        return;
      }
      for (const f of recent) {
        const chip = document.createElement("span");
        chip.className = "ticker-chip";
        chip.textContent = `${f.word} +${f.points}`;
        ticker.appendChild(chip);
      }
    },

    /** Fill the results screen from the finished round. */
    renderResults() {
      const r = forge.results();
      el("res-score").textContent = String(r.score);
      el("res-stars").innerHTML = [1, 2, 3]
        .map((n) => `<span class="star${n <= r.stars ? " earned" : ""}">★</span>`)
        .join("");
      el("res-words-count").textContent = String(r.wordsForged);
      el("res-best-word").textContent = r.bestWord ?? "—";
      el("res-best-word-points").textContent = r.bestWord ? `+${r.bestWordPoints} pts` : "";
      el("res-longest").textContent = r.longestChain ? `${r.longestChain} syllables` : "—";
      el("res-streak").textContent = String(r.bestStreak);
      const best = saveBest(r.score);
      el("res-best").textContent = r.score >= best && r.score > 0 ? "New best score!" : `Best score: ${best}`;
      const list = el("res-word-list");
      list.innerHTML = "";
      for (const f of r.forged) {
        const item = document.createElement("span");
        item.className = "ticker-chip";
        item.textContent = `${f.word} +${f.points}`;
        list.appendChild(item);
      }
      if (r.forged.length === 0) list.innerHTML = `<span class="ticker-empty">No words forged this round.</span>`;
    },

    /** Sounds and animation for one Forge event. */
    react(event) {
      switch (event.type) {
        case "pick":
          sound.pick();
          break;
        case "unpick":
        case "clear":
          sound.unpick();
          break;
        case "forged":
          sound.forged(event.streak);
          if (event.bonus) sound.bonus();
          this.floatPoints(event);
          break;
        case "miss":
          sound.miss();
          this.shakeAnvil();
          break;
        case "too-short":
          sound.miss();
          break;
        case "shuffle":
          sound.shuffle();
          break;
        case "over":
          sound.over(event.results.stars);
          break;
      }
    },

    /** The +points that float up from the anvil after a forge. */
    floatPoints(event) {
      const layer = el("floater-layer");
      const floater = document.createElement("div");
      floater.className = "floater";
      floater.textContent = event.bonus
        ? `+${event.points}  streak bonus +${event.bonus}!`
        : `+${event.points}`;
      layer.appendChild(floater);
      if (!this.holdFloater) {
        setTimeout(() => floater.remove(), 1400);
      } else {
        floater.classList.add("held");
      }
    },

    /** A short horizontal shake of the anvil panel on a miss. */
    shakeAnvil() {
      const panel = el("anvil-panel");
      panel.classList.remove("shake");
      void panel.offsetWidth; // restart the animation
      panel.classList.add("shake");
    },

    /** Run one Forge action, render its outcome, and pass round-end up to main.js. */
    act(event) {
      if (!event) return;
      sound.unlock();
      this.render(event);
      if (event.type === "over" && hooks.onRoundOver) hooks.onRoundOver(event);
    },

    /** Per-tick HUD refresh plus the countdown tick sound. */
    tickHud() {
      this.renderHud();
      const whole = Math.ceil(forge.timeLeft);
      if (forge.phase === "playing" && whole <= 5 && whole !== this.lastWholeSecond && whole > 0) {
        sound.tick();
      }
      this.lastWholeSecond = whole;
    },
  };

  // Buttons and keys.
  el("btn-forge").addEventListener("click", () => ui.act(forge.forgeChain()));
  el("btn-clear").addEventListener("click", () => ui.act(forge.clearChain()));
  el("btn-shuffle").addEventListener("click", () => ui.act(forge.shuffleRack()));
  el("btn-start").addEventListener("click", () => hooks.onStart?.());
  el("btn-again").addEventListener("click", () => hooks.onStart?.());
  el("btn-title").addEventListener("click", () => ui.showScreen("title"));
  el("btn-quit").addEventListener("click", () => hooks.onQuit?.());
  el("btn-mute").addEventListener("click", () => {
    sound.setMuted(!sound.isMuted());
    el("btn-mute").textContent = sound.isMuted() ? "Sound: off" : "Sound: on";
  });

  document.addEventListener("keydown", (e) => {
    if (forge.phase !== "playing") {
      if (e.key === "Enter" && !el("screen-title").classList.contains("hidden")) hooks.onStart?.();
      return;
    }
    if (e.key >= "1" && e.key <= "9") ui.act(forge.pickTile(Number(e.key) - 1));
    else if (e.key === "Backspace") { e.preventDefault(); ui.act(forge.unpickTile()); }
    else if (e.key === "Enter") ui.act(forge.forgeChain());
    else if (e.key === "Escape") ui.act(forge.clearChain());
    else if (e.key.toLowerCase() === "s") ui.act(forge.shuffleRack());
  });

  return ui;
}
