// Frostline Curling Clash hand-in: copies game/ and screenshots/ to the
// output directory and writes dossier.json with the kit's buildDossier.
import { cpSync, mkdirSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const root = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || "/output";

export function handInGame(sourceRoot: string, outputDir: string): void {
  mkdirSync(outputDir, { recursive: true });
  for (const part of ["game", "screenshots"]) {
    const from = join(sourceRoot, part);
    if (!existsSync(from)) throw new Error("missing " + part + "/ in repository");
    cpSync(from, join(outputDir, part), { recursive: true });
  }
  const dossier = buildDossier(outputDir, {
    text_max_bytes: 160 * 1024,
    screenshots: { max: 4, max_bytes: 256 * 1024 },
    game_max_files: 993,
    game_max_bytes: 48 * 1024 * 1024,
    game_path_max_bytes: 1000,
  });
  writeFileSync(join(outputDir, "dossier.json"), dossier);
}

handInGame(root, out);
console.log("frostline: game, screenshots and dossier.json written to " + out);
