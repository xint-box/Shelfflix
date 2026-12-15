// Looks up public book info. Works in the browser AND in Node 18+ (same code).
// Sources: Open Library (covers, year, pages, subjects, rating, description)
// and Google Books (optional fallback only; it rate-limits shared IPs with 429).

export const META_VERSION = 3;
const OL = "https://openlibrary.org";
const OL_FIELDS = "key,title,author_name,edition_count,cover_i,first_publish_year,number_of_pages_median,subject,ratings_average,publisher";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function getJSON(url, tries = 3) {
  for (let k = 0; k < tries; k++) {
    const r = await fetch(url);
    if (r.ok) return r.json();
    if (r.status !== 429 && r.status < 500) throw new Error(url + " -> " + r.status);
    await sleep(1500 * (k + 1)); // rate-limited or server hiccup: wait, then retry
  }
  throw new Error(url + " -> gave up after retries");
}

const norm = (s) => String(s || "").toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, " ").trim();
const tokens = (s) => norm(s).split(" ").filter(Boolean);
const overlap = (a, b) => {
  const A = new Set(tokens(a)), B = new Set(tokens(b));
  let n = 0; A.forEach((x) => B.has(x) && n++);
  return n / Math.max(A.size, 1);
};
const GUIDE = /study guide|literature guide|summary of|analysis of|companion to|sparknotes|cliffsnotes|teaching/;

function pickBest(b, docs) {
  const last = norm(b.author).split(" ").pop();
  const ref = b.alt || b.title; // alternate catalog title wins when given
  const t = norm(ref);
  const score = (x) => {
    const xt = norm(x.title);
    let s = xt === t ? 300 : Math.max(overlap(ref, x.title), overlap(b.title, x.title)) * 200;
    const authorOk = !last || (x.author_name || []).some((a) => norm(a).includes(last));
    s += authorOk ? 300 : -600;
    if (GUIDE.test(xt) || GUIDE.test(norm((x.publisher || []).join(" ")))) s -= 1500;
    // Popularity: the real book has hundreds of editions; study guides and oddities have few.
    s += Math.min(x.edition_count || 0, 500) * 3;
    if (x.cover_i) s += 100;
    return s;
  };
  return [...docs].sort((p, q) => score(q) - score(p));
}

function cleanDesc(d) {
  if (!d) return null;
  let s = typeof d === "string" ? d : d.value || "";
  s = s.split(/\r?\n-{3,}/)[0]                      // drop "-------- Also contained in..." tails
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")        // markdown links -> text
    .replace(/\(\[source\]\[\d+\]\)/g, "")
    .replace(/\[\d+\]:\s*\S+/g, "")
    .replace(/\s+\n/g, "\n").trim();
  return s.length > 20 ? s : null;
}

async function olSearch(params) {
  const q = new URLSearchParams({ limit: "10", fields: OL_FIELDS, ...params });
  return (await getJSON(OL + "/search.json?" + q)).docs || [];
}

export async function openLibrary(b) {
  const ref = b.alt || b.title;
  const p1 = { title: ref }; if (b.author) p1.author = b.author;
  let docs = await olSearch(p1);
  // Nothing with a cover? Widen to a free-text search (matches alternate titles too).
  if (!docs.some((x) => x.cover_i)) {
    try { docs = docs.concat(await olSearch({ q: `${ref} ${b.author || ""}`.trim() })); } catch {}
  }
  const ranked = pickBest(b, docs);
  const d = ranked[0];
  if (!d) return {};
  const withCover = ranked.find((x) => x.cover_i); // best-ranked result that actually has a cover
  const out = {
    // Cover-by-ID URLs are NOT rate limited (ISBN/OLID lookups are).
    cover: withCover ? `https://covers.openlibrary.org/b/id/${withCover.cover_i}-L.jpg?default=false` : null,
    year: d.first_publish_year || null,
    pages: d.number_of_pages_median || null,
    subjects: (d.subject || []).slice(0, 6),
    rating: d.ratings_average ? Math.round(d.ratings_average * 10) / 10 : null,
    publisher: (d.publisher || [])[0] || null,
    olKey: d.key || null,
  };
  // Description lives on the "work" record.
  try {
    const w = await getJSON(OL + d.key + ".json");
    out.desc = cleanDesc(w.description);
  } catch {}
  return out;
}

// Optional fallback. In Node you can set GOOGLE_BOOKS_KEY to avoid 429s.
export async function googleBooks(b) {
  const key = typeof process !== "undefined" && process.env && process.env.GOOGLE_BOOKS_KEY;
  const parts = [`intitle:${b.title}`];
  if (b.author) parts.push(`inauthor:${b.author}`);
  const q = new URLSearchParams({ q: parts.join(" "), maxResults: "1", printType: "books" });
  if (key) q.set("key", key);
  const j = await getJSON("https://www.googleapis.com/books/v1/volumes?" + q, 1);
  const v = j.items && j.items[0] && j.items[0].volumeInfo;
  if (!v) return {};
  const thumb = v.imageLinks && (v.imageLinks.thumbnail || v.imageLinks.smallThumbnail);
  return {
    desc2: v.description || null,
    cover2: thumb ? thumb.replace("http://", "https://").replace("zoom=1", "zoom=2") : null,
    year2: v.publishedDate ? parseInt(v.publishedDate, 10) : null,
    pages2: v.pageCount || null,
    rating2: v.averageRating || null,
  };
}

export async function lookup(b) {
  const out = { v: META_VERSION, ts: Date.now() };
  try { Object.assign(out, await openLibrary(b)); } catch (e) { out.err = String(e); }
  // Google Books only when Open Library came up short.
  if (!out.cover || !out.desc) {
    try { Object.assign(out, await googleBooks(b)); } catch (e) { out.err2 = String(e); }
  }
  out.desc = out.desc || out.desc2 || null;
  out.year = out.year || out.year2 || null;
  out.pages = out.pages || out.pages2 || null;
  out.rating = out.rating || out.rating2 || null;
  delete out.desc2; delete out.year2; delete out.pages2; delete out.rating2;
  return out;
}
