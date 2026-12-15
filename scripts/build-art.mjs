// Run:  node scripts/build-art.mjs
// For each book category, finds a PUBLIC-DOMAIN artwork on Wikimedia Commons and saves
// data/art.json (image URL + title + artist + license page). Only works whose license
// says "Public domain" / "PD" / "CC0" are accepted. The site shows credits at the bottom.
import { writeFile, readFile } from "node:fs/promises";

const UA = { "User-Agent": "ShelfflixBot/1.0 (https://github.com/xint-box/Shelfflix; personal book library)" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Ordered search ideas per category. First acceptable result wins.
const QUERIES = {
  "Fantasy": ["Saint George and the Dragon painting", "dragon painting medieval", "dragon illustration 19th century"],
  "Mythology & Legends": ["Waterhouse Circe Invidiosa", "Waterhouse Circe Offering the Cup to Ulysses", "Odysseus Circe painting"],
  "Romance": ["Hayez The Kiss 1859 painting", "Klimt The Kiss", "Waterhouse The Soul of the Rose"],
  "Dark Romance": ["Fuseli The Nightmare", "Waterhouse La Belle Dame sans Merci", "Gothic romanticism painting night"],
  "Young Adult": ["Waterhouse The Lady of Shalott", "Waterhouse Miranda The Tempest", "Pre-Raphaelite painting young woman"],
  "Mystery & Thriller": ["Sidney Paget Sherlock Holmes Strand illustration", "Dore London a pilgrimage engraving", "foggy London street painting"],
  "Classics": ["Spitzweg The Bookworm", "old library painting books", "reading man painting library"],
  "Kids": ["John Tenniel Alice's Adventures in Wonderland 1865", "Walter Crane children's book illustration", "Arthur Rackham Peter Pan in Kensington Gardens", "Beatrix Potter Peter Rabbit illustration", "Alice in Wonderland illustration"],
  "History & Reference": ["Gutenberg Bible page", "antique map engraving", "illuminated manuscript page"],
  "Fiction": ["Fragonard The Reader", "woman reading painting 19th century", "reading girl painting"],
};

const strip = (h) => String(h || "").replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const clean = (t) => strip(t).replace(/\s*(title|label|description)\s*QS:.*$/i, "").replace(/\s*\($/, "").trim();
const PD = /public domain|^pd\b|pd-|cc0/i;

async function search(q) {
  const p = new URLSearchParams({
    action: "query", format: "json", generator: "search", gsrnamespace: "6",
    gsrsearch: q + " filetype:bitmap", gsrlimit: "10",
    prop: "imageinfo", iiprop: "url|size|mime|extmetadata", iiurlwidth: "560",
    iiextmetadatafilter: "LicenseShortName|Artist|ObjectName",
  });
  let r;
  for (let k = 0; k < 4; k++) { // Wikimedia sometimes rate-limits: wait and retry
    r = await fetch("https://commons.wikimedia.org/w/api.php?" + p, { headers: UA });
    if (r.ok) break;
    await sleep(2000 * (k + 1));
  }
  if (!r.ok) throw new Error("HTTP " + r.status);
  const pages = Object.values((await r.json()).query?.pages || {}).sort((a, b) => a.index - b.index);
  return pages.map((pg) => {
    const ii = (pg.imageinfo || [])[0]; if (!ii) return null;
    const md = ii.extmetadata || {};
    return {
      thumb: ii.thumburl, page: ii.descriptionurl, w: ii.width, h: ii.height, mime: ii.mime,
      license: strip(md.LicenseShortName?.value),
      title: clean(md.ObjectName?.value) || pg.title.replace(/^File:/, "").replace(/\.\w+$/, ""),
      artist: clean((strip(md.Artist?.value).split(/\s*\(/)[0] || "")).slice(0, 60),
    };
  }).filter(Boolean);
}

// Keep artwork already chosen (delete an entry from data/art.json to have it re-picked).
let out = {};
try { out = JSON.parse(await readFile(new URL("../data/art.json", import.meta.url), "utf8")); } catch {}
for (const [cat, qs] of Object.entries(QUERIES)) {
  if (out[cat]) { console.log("keep", cat); continue; }
  for (const q of qs) {
    try {
      const hit = (await search(q)).find((x) => /jpe?g|png/.test(x.mime) && PD.test(x.license) && x.w >= 900 && x.thumb);
      if (hit) { out[cat] = hit; console.log("ok  ", cat, "<-", q, "|", hit.title.slice(0, 60), "|", hit.license); break; }
      console.log("none", cat, "<-", q);
    } catch (e) { console.log("err ", cat, q, String(e)); }
    await sleep(700);
  }
  if (!out[cat]) console.log("MISS", cat);
  await sleep(700);
}
await writeFile(new URL("../data/art.json", import.meta.url), JSON.stringify(out, null, 1));
console.log("Saved", Object.keys(out).length, "of", Object.keys(QUERIES).length);
