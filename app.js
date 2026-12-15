import { SEED, TOP10, idOf } from "./data/books.mjs";
import { lookup } from "./lib/meta.mjs";

const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* ---------- storage (per browser) ---------- */
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem("sf_" + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem("sf_" + k, JSON.stringify(v)); } catch {} },
};
let userBooks = store.get("books", []);
let favs = new Set(store.get("favs", []));
let metaCache = store.get("meta3", {}); // bump this name to ignore old cached lookups
let overrides = store.get("covers", {}); // covers you chose yourself
let prebuilt = {};
let art = {};
const GENRES = ["Fantasy", "Romance", "Dark Romance", "Mythology & Legends", "Young Adult", "Mystery & Thriller", "Classics", "Kids", "History & Reference", "Fiction"];
const all = () => [...SEED, ...userBooks];
const byId = (id) => all().find((b) => b.id === id);
const saveFavs = () => store.set("favs", [...favs]);

/* ---------- login ---------- */
async function sha(s) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("shelfflix:" + s));
  return [...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
function showLogin() {
  $("#app").classList.add("hidden");
  $("#login").classList.remove("hidden");
  const first = !store.get("hash", null);
  $("#pass2").classList.toggle("hidden", !first);
  $("#loginHint").textContent = first ? "First visit: choose a passcode." : "Enter your passcode.";
}
$("#loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const p = $("#pass").value, first = !store.get("hash", null);
  if (first) {
    if (p !== $("#pass2").value) return ($("#loginErr").textContent = "Passcodes don't match.");
    store.set("hash", await sha(p));
  } else if ((await sha(p)) !== store.get("hash")) {
    return ($("#loginErr").textContent = "Wrong passcode.");
  }
  $("#loginErr").textContent = ""; $("#pass").value = ""; $("#pass2").value = "";
  sessionStorage.setItem("sf_in", "1");
  start();
});
function logout() { sessionStorage.removeItem("sf_in"); showLogin(); }

/* ---------- metadata & covers ---------- */
const urlsOf = (b) => { const m = infoOf(b); return [overrides[b.id], b.cover, m.cover, m.cover2].filter(Boolean); };
const coverOf = (b) => urlsOf(b)[0] || null;
const infoOf = (b) => ({ ...(prebuilt[b.id] || {}), ...(metaCache[b.id] || {}) });
const queue = []; let running = 0;
function enqueue(b, withDesc = false) {
  return new Promise((res) => { queue.push({ b, withDesc, res }); pump(); });
}
async function pump() {
  // Max 3 lookups at once: keeps us far under public API rate limits.
  while (running < 3 && queue.length) {
    const { b, withDesc, res } = queue.shift(); running++;
    lookup(b, { withDesc }).then((m) => {
      metaCache[b.id] = { ...(metaCache[b.id] || {}), ...m };
      store.set("meta3", metaCache); res(m);
    }).catch(() => res({})).finally(() => { running--; pump(); });
  }
}
const hue = (s) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
const placeholder = (b) => `background:linear-gradient(160deg,hsl(${hue(b.title)} 60% 38%),hsl(${(hue(b.title) + 50) % 360} 60% 18%))`;

function hydrate(el, b) {
  // Fallback chain: own/known cover -> Google cover -> colored placeholder.
  const img = $("img", el);
  const tryUrls = () => urlsOf(b);
  const apply = (urls) => {
    if (!urls.length) return false;
    const [u, ...rest] = urls;
    img.onload = () => { if (img.naturalWidth > 20) el.classList.add("has"); else img.onerror(); };
    img.onerror = () => { el.classList.remove("has"); rest.length ? apply(rest) : null; };
    img.src = u; return true;
  };
  if (!apply(tryUrls())) {
    enqueue(b).then(() => apply(tryUrls()));
  }
}
const io = new IntersectionObserver((ents) => {
  for (const e of ents) if (e.isIntersecting) { io.unobserve(e.target); hydrate(e.target, byId(e.target.dataset.id)); }
}, { rootMargin: "400px" });

/* ---------- rendering ---------- */
function card(b, rank) {
  const el = document.createElement("div");
  el.className = "card" + (favs.has(b.id) ? " isfav" : "");
  el.dataset.id = b.id; el.tabIndex = 0;
  const inner = `<div class="cover"><div class="ph" style="${placeholder(b)}">${esc(b.title)}</div><img alt="" loading="lazy" referrerpolicy="no-referrer">
    <button class="fav" title="Favorite">${favs.has(b.id) ? "♥" : "♡"}</button>${b.n && b.series ? `<span class="badge">Book ${b.n}</span>` : ""}</div>
    <div class="meta"><b>${esc(b.title)}</b><small>${esc(b.author || "Unknown author")}</small></div>`;
  el.innerHTML = rank ? `<span class="num">${rank}</span><div class="cardin">${inner}</div>` : inner;
  io.observe(el);
  return el;
}
function rowSection(title, books, { top10 = false, sub = "" } = {}) {
  if (!books.length) return null;
  const w = document.createElement("section");
  w.className = "rowwrap" + (top10 ? " top10" : "");
  w.innerHTML = `<h3>${esc(title)} ${sub ? `<small>${esc(sub)}</small>` : ""}</h3><button class="arrow l hidden">‹</button><div class="row"></div><button class="arrow">›</button>`;
  const row = $(".row", w);
  books.forEach((b, i) => row.append(card(b, top10 ? i + 1 : 0)));
  const [l, r] = w.querySelectorAll(".arrow");
  r.onclick = () => { row.scrollBy({ left: row.clientWidth * 0.85 }); l.classList.remove("hidden"); };
  l.onclick = () => row.scrollBy({ left: -row.clientWidth * 0.85 });
  return w;
}
function tilesSection(title, items, onClick) {
  // items: [{ name, count, imgs: [cover urls] , art: {thumb} }]
  const w = document.createElement("section");
  w.className = "rowwrap";
  w.innerHTML = `<h3>${esc(title)}</h3><div class="row"></div>`;
  items.forEach(({ name, count, imgs, art }) => {
    const t = document.createElement("div");
    t.className = "tile" + (art ? " wide" : "");
    t.style.background = `linear-gradient(135deg,hsl(${hue(name)} 55% 32%),hsl(${(hue(name) + 40) % 360} 55% 14%))`;
    let bg = "";
    if (art && art.thumb) bg = `<div class="tile-art" style="background-image:url('${esc(art.thumb)}')"></div>`;
    else if (imgs && imgs.length) bg = `<div class="tile-covers">${imgs.map((u) =>
      `<img src="${esc(u.replace("-L.jpg", "-M.jpg"))}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">`).join("")}</div>`;
    t.innerHTML = `${bg}<div class="tile-label">${esc(name)}<small>${count} book${count > 1 ? "s" : ""}</small></div>`;
    t.onclick = () => onClick(name);
    $(".row", w).append(t);
  });
  return w;
}
function credits() {
  const list = Object.entries(art).filter(([, a]) => a && a.page);
  const el = document.createElement("p"); el.className = "credits";
  if (!list.length) return el;
  el.innerHTML = "Category artwork (public domain, Wikimedia Commons): " + list.map(([c, a]) =>
    `${esc(c)}: <a href="${esc(a.page)}" target="_blank" rel="noopener">${esc(a.title.replace(/\s*(title|label)\s*QS:.*$/i, "").slice(0, 60))}</a>${a.artist ? " by " + esc(a.artist) : ""}`).join(" · ");
  return el;
}
const groupBy = (arr, f) => arr.reduce((m, x) => { const k = f(x); if (k) (m[k] ||= []).push(x); return m; }, {});
const seriesSort = (a, b) => (a.n ?? 999) - (b.n ?? 999) || a.title.localeCompare(b.title);

const tried = new Set();
function firstGood(urls, minW = 50) {
  return new Promise((resolve) => {
    const next = (k) => {
      if (k >= urls.length) return resolve(null);
      const im = new Image(); im.referrerPolicy = "no-referrer";
      im.onload = () => (im.naturalWidth >= minW ? resolve(urls[k]) : next(k + 1));
      im.onerror = () => next(k + 1);
      im.src = urls[k];
    };
    next(0);
  });
}
// Backdrop: a wall of your real covers. Medium-size images shown BELOW their native width,
// so they stay sharp (a 300px cover stretched across a wide banner could never be).
function wall(books) {
  const el = document.createElement("div"); el.className = "hero-wall";
  books.map((b) => urlsOf(b)[0]).filter(Boolean).sort(() => Math.random() - 0.5).slice(0, 84).forEach((u) => {
    const im = new Image(); im.alt = ""; im.referrerPolicy = "no-referrer"; im.decoding = "async";
    im.onerror = () => im.remove();
    im.src = u.replace("-L.jpg", "-M.jpg");
    el.append(im);
  });
  return el;
}
function hero(books) {
  const pool = books.filter((b) => b.series && b.n === 1).slice(0, 7);
  const w = document.createElement("section"); w.className = "hero";
  w.append(wall(books));
  const slide = document.createElement("div"); slide.className = "hero-slide"; w.append(slide);
  let i = 0;
  const draw = () => {
    const b = pool[i], m = infoOf(b), urls = urlsOf(b);
    slide.innerHTML = `<div class="hero-bg" style="${placeholder(b)}"></div>
      <div class="hero-in"><div class="hero-text">
        <div class="tags">• ${esc(b.genre)} &nbsp;•&nbsp; ${esc(b.series)} &nbsp;•&nbsp; ${esc(m.year || "")}</div>
        <h2>${esc(b.title)}</h2><p>${esc(m.desc || "By " + b.author)}</p>
        <div class="hero-btns"><button class="btn primary" data-open>▶ Details</button>
        <button class="round" data-fav>${favs.has(b.id) ? "♥" : "+"}</button></div></div>
        </div>
      <div class="dots">${pool.map((_, k) => `<i class="${k === i ? "on" : ""}" data-k="${k}"></i>`).join("")}</div>`;
    $("[data-open]", w).onclick = () => openDetail(b.id);
    $("[data-fav]", w).onclick = () => { toggleFav(b.id); draw(); };
    w.querySelectorAll(".dots i").forEach((d) => (d.onclick = () => { i = +d.dataset.k; draw(); }));
    // Try each cover URL in order; use the first one that really loads (sharp, full size).
    firstGood(urls, 250).then((u) => u || firstGood(urls)).then((u) => { // prefer a sharp (250px+) cover, else any
      if (!u || !w.isConnected || pool[i] !== b) return;
      const img = Object.assign(new Image(), { className: "hero-cover", alt: "", referrerPolicy: "no-referrer", src: u });
      $(".hero-in", w).append(img);
    });
    // Fetch missing info once per book (the guard prevents endless retries).
    if ((!urls.length || !m.desc) && !tried.has(b.id)) {
      tried.add(b.id);
      enqueue(b, true).then(() => { if (pool[i] === b) draw(); });
    }
  };
  draw();
  const timer = setInterval(() => { if (!w.isConnected) return clearInterval(timer); i = (i + 1) % pool.length; draw(); }, 9000);
  return w;
}

let view = "home", filter = null;
function render() {
  const main = $("#main"); main.innerHTML = "";
  document.querySelectorAll("#nav a").forEach((a) => a.classList.toggle("on", a.dataset.v === view));
  const books = all();
  const q = $("#search").value.trim().toLowerCase();

  if (q) return grid(main, `Search: “${q}”`, books.filter((b) => [b.title, b.author, b.series, b.genre].join(" ").toLowerCase().includes(q)));
  if (view === "library") return grid(main, "Library", [...books].sort((a, b) => a.title.localeCompare(b.title)));
  if (view === "favorites") return grid(main, "My List", books.filter((b) => favs.has(b.id)), "Tap ♡ on any book to add it here.");
  if (view === "filter") return grid(main, filter.title, filter.books);
  if (view === "series") {
    const g = groupBy(books, (b) => b.series);
    const wrap = document.createElement("div"); wrap.innerHTML = `<div class="pagehead"><h2>Series</h2></div>`;
    Object.entries(g).sort().forEach(([s, bs]) => wrap.append(rowSection(s, bs.sort(seriesSort), { sub: bs[0].author })));
    return main.append(wrap);
  }
  if (view === "authors") {
    const g = groupBy(books, (b) => b.author);
    const wrap = document.createElement("div"); wrap.innerHTML = `<div class="pagehead"><h2>Authors</h2></div>`;
    Object.entries(g).sort().forEach(([a, bs]) => wrap.append(rowSection(a, bs.sort(seriesSort))));
    return main.append(wrap);
  }

  // HOME
  main.append(hero(books));
  const byAuthor = Object.entries(groupBy(books, (b) => b.author)).sort((a, b) => b[1].length - a[1].length);
  main.append(tilesSection("Browse by Author", byAuthor.slice(0, 14).map(([a, bs]) => ({
      name: a, count: bs.length, imgs: bs.map((b) => urlsOf(b)[0]).filter(Boolean).slice(0, 4) })),
    (a) => go("filter", { title: a, books: books.filter((b) => b.author === a).sort(seriesSort) })));
  const genreCounts = Object.entries(groupBy(books, (b) => b.genre)).sort((a, b) => b[1].length - a[1].length);
  main.append(tilesSection("Browse by Category", genreCounts.map(([g, bs]) => ({ name: g, count: bs.length, art: art[g] })),
    (g) => go("filter", { title: g, books: books.filter((b) => b.genre === g) })));
  const top = TOP10.map(byId).filter(Boolean);
  main.append(rowSection("Top 10 on Shelfflix today", top, { top10: true }));
  const favBooks = books.filter((b) => favs.has(b.id));
  if (favBooks.length) main.append(rowSection("My List", favBooks));
  if (userBooks.length) main.append(rowSection("Recently Added", [...userBooks].reverse()));
  const seriesMap = groupBy(books.filter((b) => b.series), (b) => b.series);
  const big = Object.entries(seriesMap).filter(([, v]) => v.length >= 3).sort((a, b) => b[1].length - a[1].length);
  main.append(rowSection("Collections", books.filter((b) => b.n === 1 && b.series && seriesMap[b.series].length >= 3), { sub: "series starters" }));
  genreCounts.forEach(([g, bs]) => main.append(rowSection(g, bs.sort((a, b) => (a.series || "~").localeCompare(b.series || "~") || seriesSort(a, b)))));
  const rnd = [...books].sort(() => Math.random() - 0.5).slice(0, 14);
  main.append(rowSection("Pick something at random", rnd));
  big.slice(0, 6).forEach(([s, bs]) => main.append(rowSection(s, bs.sort(seriesSort), { sub: bs[0].author })));
  main.append(credits());
}
function grid(main, title, books, empty = "Nothing here yet.") {
  main.innerHTML = `<div class="pagehead"><h2>${esc(title)}</h2></div>`;
  if (!books.length) { main.innerHTML += `<p class="empty">${esc(empty)}</p>`; return; }
  const g = document.createElement("div"); g.className = "grid";
  books.forEach((b) => g.append(card(b))); main.append(g);
}
function go(v, f) { view = v; filter = f || null; $("#search").value = ""; render(); scrollTo(0, 0); }

/* ---------- interactions ---------- */
function toggleFav(id) {
  favs.has(id) ? favs.delete(id) : favs.add(id);
  saveFavs();
  toast(favs.has(id) ? "Added to My List" : "Removed from My List");
}
$("#main").addEventListener("click", (e) => {
  const c = e.target.closest(".card"); if (!c) return;
  if (e.target.closest(".fav")) {
    toggleFav(c.dataset.id);
    c.classList.toggle("isfav", favs.has(c.dataset.id));
    e.target.closest(".fav").textContent = favs.has(c.dataset.id) ? "♥" : "♡";
    if (view === "favorites") render();
    return;
  }
  openDetail(c.dataset.id);
});
$("#main").addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.classList.contains("card")) openDetail(e.target.dataset.id); });

async function openDetail(id) {
  const b = byId(id); if (!b) return;
  let loading = !infoOf(b).desc;
  const draw = () => {
    const m = infoOf(b), c = coverOf(b);
    const q = encodeURIComponent(b.title + " " + (b.author || ""));
    $("#sheet").innerHTML = `<button class="x" id="close">✕</button><div class="detail">
      ${c ? `<img src="${esc(c)}" alt="" referrerpolicy="no-referrer">` : `<div class="bigph" style="${placeholder(b)}">${esc(b.title)}</div>`}
      <div><div class="muted">${esc(b.genre)}</div><h2>${esc(b.title)}</h2>
        <div class="muted">by ${esc(b.author || "Unknown")}${b.series ? ` · ${esc(b.series)}${b.n ? " #" + b.n : ""}` : ""}</div>
        <div class="facts" style="margin-top:.7rem">${m.year ? `<span>📅 ${m.year}</span>` : ""}${m.pages ? `<span>📄 ${m.pages} pages</span>` : ""}${m.rating ? `<span>⭐ ${m.rating}</span>` : ""}${m.publisher ? `<span>🏢 ${esc(m.publisher)}</span>` : ""}</div>
        ${m.subjects && m.subjects.length ? `<div class="chips">${m.subjects.map((s) => `<span>${esc(s)}</span>`).join("")}</div>` : ""}
        <p class="desc">${m.desc ? esc(m.desc) : loading ? "Loading description…" : "No description available for this edition."}</p>
        ${b.note ? `<p class="muted">📝 ${esc(b.note)}</p>` : ""}
        <div class="row-btns">
          <button class="btn primary" id="dFav">${favs.has(id) ? "♥ In My List" : "♡ Add to My List"}</button>
          <a class="btn" target="_blank" rel="noopener" href="https://openlibrary.org/search?q=${q}">Open Library</a>
          <a class="btn" target="_blank" rel="noopener" href="https://www.goodreads.com/search?q=${q}">Goodreads</a>
          <button class="btn" id="dCover">Change cover</button>
          ${b.custom ? `<button class="btn" id="dDel">Remove</button>` : ""}
        </div></div></div>`;
    $("#close").onclick = closeModal;
    $("#dFav").onclick = () => { toggleFav(id); draw(); render(); };
    $("#dCover").onclick = () => {
      const u = prompt("Paste a cover image URL (right-click any cover online > Copy image address).\nLeave empty to reset to automatic.", overrides[id] || "");
      if (u === null) return;
      u.trim() ? (overrides[id] = u.trim()) : delete overrides[id];
      store.set("covers", overrides); draw(); render(); toast("Cover updated");
    };
    const del = $("#dDel"); if (del) del.onclick = () => { userBooks = userBooks.filter((x) => x.id !== id); favs.delete(id); store.set("books", userBooks); saveFavs(); closeModal(); render(); };
  };
  draw(); $("#modal").classList.remove("hidden");
  if (loading) { await enqueue(b, true); loading = false; if (!$("#modal").classList.contains("hidden")) draw(); }
}
function closeModal() { $("#modal").classList.add("hidden"); }
$("#modal").addEventListener("click", (e) => { if (e.target.id === "modal") closeModal(); });
addEventListener("keydown", (e) => { if (e.key === "Escape") { closeModal(); $("#addModal").classList.add("hidden"); } });

/* nav */
$("#nav").addEventListener("click", (e) => { const a = e.target.closest("a"); if (a) go(a.dataset.v); });
$("#searchBtn").onclick = () => { $("#search").classList.toggle("hidden"); $("#search").focus(); };
$("#search").addEventListener("input", () => render());
$(".logo", $("#app")).onclick = () => go("home");

/* add book */
$("#genreSel").innerHTML = GENRES.map((g) => `<option>${g}</option>`).join("");
$("#addBtn").onclick = () => $("#addModal").classList.remove("hidden");
$("#addCancel").onclick = () => $("#addModal").classList.add("hidden");
$("#addForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  const b = { title: f.get("title").trim(), author: f.get("author").trim(), series: f.get("series").trim() || null,
    n: f.get("n") ? +f.get("n") : null, genre: f.get("genre"), note: "", cover: f.get("cover") || null, custom: true };
  b.id = idOf(b);
  if (byId(b.id)) return toast("That book is already in your collection");
  userBooks.push(b); store.set("books", userBooks);
  e.target.reset(); $("#addModal").classList.add("hidden");
  toast("Book added"); go("home");
});

/* settings */
$("#gearBtn").onclick = () => $("#gearMenu").classList.toggle("hidden");
document.addEventListener("click", (e) => { if (!e.target.closest("#gearMenu,#gearBtn")) $("#gearMenu").classList.add("hidden"); });
$("#logoutBtn").onclick = logout;
$("#passBtn").onclick = () => { localStorage.removeItem("sf_hash"); logout(); };
$("#exportBtn").onclick = () => {
  const blob = new Blob([JSON.stringify({ books: userBooks, favs: [...favs] }, null, 2)], { type: "application/json" });
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: "shelfflix-backup.json" });
  a.click();
};
$("#importBtn").onclick = () => $("#importFile").click();
$("#importFile").onchange = async (e) => {
  try {
    const j = JSON.parse(await e.target.files[0].text());
    userBooks = j.books || []; favs = new Set(j.favs || []);
    store.set("books", userBooks); saveFavs(); render(); toast("Imported");
  } catch { toast("Couldn't read that file"); }
};

let tt;
function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.classList.remove("hidden");
  clearTimeout(tt); tt = setTimeout(() => t.classList.add("hidden"), 1800);
}

/* ---------- start ---------- */
async function start() {
  $("#login").classList.add("hidden"); $("#app").classList.remove("hidden");
  try { prebuilt = await (await fetch("data/metadata.json")).json(); } catch { prebuilt = {}; }
  try { art = await (await fetch("data/art.json")).json(); } catch { art = {}; }
  render();
}
if (sessionStorage.getItem("sf_in") === "1" && store.get("hash", null)) start(); else showLogin();
