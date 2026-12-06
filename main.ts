// main.ts — Syllable Forge's hand-in program (Node 22, standard library only).
//
// The game itself is the static site under game/ (game/index.html plus its ES modules, no
// build step, no network). This program hands it in: it copies game/ and screenshots/ from
// beside this file into /output and writes /output/dossier.json with buildDossier from the
// vendored make.fun library — the same library, byte for byte, that the gate scorer runs,
// so the dossier written here is the one the gate rebuilds and compares.
//
// Run it locally to see exactly what the grader will see:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// (MAKEFUN_OUTPUT_DIR stands in for /output outside the grader's container.)
// Play the game locally with `node serve.ts`, then open http://localhost:8080.

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError, type DossierCaps } from "./vendor/makefun-game.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// The gate's own caps (its gate.json): only text_max_bytes shapes the dossier bytes; the
// rest make this program refuse exactly where the scorer would — more than 4 screenshots
// or one over 256 KiB, more than 993 entries in game/, more than 48 MiB of game files, or
// a game/ path over 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, "game"), join(out, "game"), { recursive: true });
mkdirSync(join(out, "screenshots"), { recursive: true });
if (existsSync(join(here, "screenshots"))) {
  cpSync(join(here, "screenshots"), join(out, "screenshots"), { recursive: true });
}

try {
  writeFileSync(join(out, "dossier.json"), buildDossier(out, caps));
  console.log("dossier.json written: the entry is ready to check and submit.");
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // The grader keeps a run's output from the entrant, so a local run is where a refusal
  // is read and fixed before submitting.
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  console.error("Fix the file it names (a screenshot over its cap, a missing index.html,");
  console.error("a symlink under game/) and run again: the gate refuses the same way.");
  process.exitCode = 1;
}
