// Run:  node scripts/build-metadata.mjs
// Fetches public info for every seed book and saves data/metadata.json.
// The website loads that file first, so visitors rarely hit the public APIs.
import { writeFile, readFile } from "node:fs/promises";
import { SEED } from "../data/books.mjs";
import { lookup, META_VERSION } from "../lib/meta.mjs";

const OUT = new URL("../data/metadata.json", import.meta.url);
let old = {};
try { old = JSON.parse(await readFile(OUT, "utf8")); } catch {}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const out = { ...old };
let ok = 0, miss = 0;

for (const b of SEED) {
  const have = old[b.id];
  if (have && have.v === META_VERSION && have.cover && have.desc) { ok++; continue; } // keep good, current entries
  const m = await lookup(b);
  if (m.cover || m.cover2) ok++; else miss++;
  out[b.id] = m;
  console.log((m.cover || m.cover2 ? "ok   " : "MISS ") + b.title);
  await sleep(800); // be polite to the free APIs
}

await writeFile(OUT, JSON.stringify(out));
console.log(`Done. ${ok} with covers, ${miss} missing.`);
