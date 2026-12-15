# Shelfflix: Aleana's Private Book Collection

A Netflix-style book library. Pure static files (HTML, CSS, JS). No server, no build step, no images stored in the repo.

## Deploy on GitHub Pages
1. Create a new repo and upload everything in this folder.
2. **Settings > Pages > Deploy from a branch > main / root**.
3. Open `https://YOUR-USERNAME.github.io/REPO-NAME/`.
4. **Actions tab > "Refresh book metadata" > Run workflow** (once). This pre-fetches covers and descriptions into `data/metadata.json`, so visitors don't have to.

## Features
- Login screen: *Welcome to your Private Book Collection, Aleana.* First visit asks you to choose a passcode.
- Home page: auto-rotating hero, Browse by Author and Category tiles, Top 10, genre rows, series rows, random picks.
- Pages: Library, Series, Authors, My List (favorites), search.
- Click a book for its details: description, year, pages, rating, subjects, plus Open Library and Goodreads links.
- Add books with the **+** button. Heart any book to add it to My List.
- Settings: export or import your data, change the passcode, log out.

## Where public info comes from
| Data | Source |
|---|---|
| Covers, year, pages, subjects, rating | [Open Library](https://openlibrary.org) |
| Descriptions and fallback covers | [Google Books API](https://developers.google.com/books) |

Both are free public APIs. They are called through their official interfaces, not HTML scraping.

## Bandwidth: what if it hits a limit?
Covers are **hotlinked**, so GitHub never stores or serves them. Your repo only holds text. Protections built in:
1. **Open Library cover-by-ID URLs are not rate-limited.** The site uses those.
2. **Lazy loading.** Only covers near the screen are requested.
3. **Prebuilt `metadata.json`.** The GitHub Action fetches everything once a month, so normal visits make almost no API calls.
4. **Browser cache.** Lookups are saved in localStorage and never repeated.
5. **Throttle.** At most 3 live lookups at once.
6. **Fallback chain.** Open Library cover, then Google Books cover, then a colored title placeholder. A broken image never shows.
7. **Paste your own cover URL** when adding a book.

If you ever outgrow this, rehost covers on a free CDN: download them into a `covers/` folder, or use Cloudflare R2 or imgbb, then point `cover` at them.

## Honest note about "private"
GitHub Pages is static, so the login is a **client-side passcode** (hashed, stored in your browser). It keeps casual visitors out but is **not real security**. Favorites and added books are saved **per browser**; use Export and Import to move them between devices. The page includes `noindex` so search engines skip it. For true privacy, use a private repo with Cloudflare Access in front.

## Editing the collection
Edit `data/books.mjs`, using the format `[title, author, series, number, genre, note]`. Two books (*Greek Mythology* and *Finding Faeries*) have no readable author on the spines, so fill those in.
