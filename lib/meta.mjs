// Looks up public book info. Works in the browser AND in Node 18+ (same code).
// Sources: Open Library (cover id, year, pages, subjects, rating) and
// Google Books (description, fallback cover). Both are free public APIs.

const OL_FIELDS = "key,title,author_name,edition_count,cover_i,first_publish_year,number_of_pages_median,subject,ratings_average,publisher";
const norm = (s) => String(s || "").toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, " ").trim();

async function getJSON(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(url + " -> " + r.status);
  return r.json();
}

export async function openLibrary(b) {
  const q = new URLSearchParams({ title: b.title, limit: "10", fields: OL_FIELDS });
  if (b.author) q.set("author", b.author);
  const j = await getJSON("https://openlibrary.org/search.json?" + q);
  // The first hit is often a study guide or odd edition. Score the candidates instead:
  // exact title + matching author + many editions (= the real, popular book) wins.
  const t = norm(b.title), last = norm(b.author).split(" ").pop();
  const score = (x) => {
    const xt = norm(x.title);
    let s = xt === t ? 1000 : xt.startsWith(t) || t.startsWith(xt) ? 300 : 0;
    if (!last || (x.author_name || []).some((a) => norm(a).includes(last))) s += 500;
    if (/study guide|literature guide|summary|analysis|companion to/.test(xt)) s -= 800;
    s += Math.min(x.edition_count || 0, 400);
    if (x.cover_i) s += 50;
    return s;
  };
  const d = [...(j.docs || [])].sort((a, c) => score(c) - score(a))[0];
  if (!d) return {};
  return {
    // Cover-by-ID URLs are NOT rate limited (ISBN/OLID lookups are).
    cover: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg?default=false` : null, // default=false: missing cover = 404 (so we can fall back) instead of a blank 1px image
    year: d.first_publish_year || null,
    pages: d.number_of_pages_median || null,
    subjects: (d.subject || []).slice(0, 6),
    rating: d.ratings_average ? Math.round(d.ratings_average * 10) / 10 : null,
    publisher: (d.publisher || [])[0] || null,
    olKey: d.key || null,
  };
}

export async function googleBooks(b) {
  const parts = [`intitle:${b.title}`];
  if (b.author) parts.push(`inauthor:${b.author}`);
  const q = new URLSearchParams({ q: parts.join(" "), maxResults: "1", printType: "books" });
  const j = await getJSON("https://www.googleapis.com/books/v1/volumes?" + q);
  const v = j.items && j.items[0] && j.items[0].volumeInfo;
  if (!v) return {};
  const thumb = v.imageLinks && (v.imageLinks.thumbnail || v.imageLinks.smallThumbnail);
  return {
    desc: v.description || null,
    cover2: thumb ? thumb.replace("http://", "https://").replace("zoom=1", "zoom=2") : null,
    year2: v.publishedDate ? parseInt(v.publishedDate, 10) : null,
    pages2: v.pageCount || null,
    rating2: v.averageRating || null,
    categories: v.categories || [],
  };
}

// withDesc=true also calls Google Books (used by the build script and the details modal).
export async function lookup(b, { withDesc = false } = {}) {
  const out = { ts: Date.now() };
  try { Object.assign(out, await openLibrary(b)); } catch (e) { out.err = String(e); }
  if (withDesc || !out.cover) {
    try { Object.assign(out, await googleBooks(b)); } catch (e) { out.err = String(e); }
  }
  out.year = out.year || out.year2 || null;
  out.pages = out.pages || out.pages2 || null;
  out.rating = out.rating || out.rating2 || null;
  return out;
}
