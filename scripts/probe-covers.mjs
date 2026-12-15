// Diagnostic: measures the real pixel size of covers from each source. Writes data/probe.json
import { writeFile, readFile } from "node:fs/promises";
const meta = JSON.parse(await readFile(new URL("../data/metadata.json", import.meta.url), "utf8"));

function dims(buf) {
  if (buf[0] === 0xff && buf[1] === 0xd8) { // JPEG
    let i = 2;
    while (i < buf.length) {
      if (buf[i] !== 0xff) { i++; continue; }
      const m = buf[i + 1];
      if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return { w: buf.readUInt16BE(i + 7), h: buf.readUInt16BE(i + 5) };
      i += 2 + buf.readUInt16BE(i + 2);
    }
  }
  if (buf[0] === 0x89 && buf[1] === 0x50) return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
  if (buf[0] === 0x47) return { w: buf.readUInt16LE(6), h: buf.readUInt16LE(8) };
  return { w: 0, h: 0 };
}
async function size(url) {
  try {
    const r = await fetch(url);
    if (!r.ok) return { status: r.status };
    const b = Buffer.from(await r.arrayBuffer());
    return { status: 200, bytes: b.length, ...dims(b) };
  } catch (e) { return { err: String(e).slice(0, 80) }; }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const sample = ["harry-potter-and-the-sorcerer-s-stone-j-k-rowling", "circe-madeline-miller", "fourth-wing-rebecca-yarros",
  "the-lightning-thief-rick-riordan", "twisted-love-ana-huang", "a-court-of-thorns-and-roses-sarah-j-maas", "six-of-crows-leigh-bardugo", "the-hobbit-j-r-r-tolkien"];
const out = { openlibrary: {}, google: {} };

for (const id of sample) {
  const m = meta[id]; if (!m || !m.cover) continue;
  out.openlibrary[id] = { L: await size(m.cover), M: await size(m.cover.replace("-L.jpg", "-M.jpg")) };
}
// Google Books: look up volume ids, then test the image zoom levels.
const g = { "harry-potter-sorcerers-stone": "intitle:Harry Potter Sorcerer's Stone inauthor:Rowling", circe: "intitle:Circe inauthor:Miller", "fourth-wing": "intitle:Fourth Wing inauthor:Yarros" };
for (const [k, q] of Object.entries(g)) {
  await sleep(2500);
  try {
    const r = await fetch("https://www.googleapis.com/books/v1/volumes?maxResults=1&q=" + encodeURIComponent(q));
    if (!r.ok) { out.google[k] = { apiStatus: r.status }; continue; }
    const v = (await r.json()).items?.[0];
    if (!v) { out.google[k] = { none: true }; continue; }
    out.google[k] = { id: v.id, thumb: v.volumeInfo.imageLinks?.thumbnail, zoom: {} };
    for (const z of [0, 1, 2, 3, 4]) out.google[k].zoom[z] = await size(`https://books.google.com/books/content?id=${v.id}&printsec=frontcover&img=1&zoom=${z}`);
    out.google[k].fife = await size(`https://books.google.com/books/content?id=${v.id}&printsec=frontcover&img=1&zoom=1&fife=w800`);
  } catch (e) { out.google[k] = { err: String(e).slice(0, 80) }; }
}
await writeFile(new URL("../data/probe.json", import.meta.url), JSON.stringify(out, null, 1));
console.log(JSON.stringify(out, null, 1));
