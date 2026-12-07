# Script Archive

A compact 3D portfolio for four original YouTube scripts by **Aditya Nagwanshi**.

**Live:** [aditya-nagwanshi.github.io/script-archive](https://aditya-nagwanshi.github.io/script-archive/)

The site is a redesign of the original `record-wall.html` concept: the record wall becomes a writer's shelf. Books are rendered in CSS 3D, each cover tilts on hover and opens into a full two-page reading experience.

This is the lightweight edition — one short hero, one shelf, one about/contact strip. No grain overlay, no custom cursor and no continuous scroll animation, so the page stays smooth and small.

## What is inside

- **Four complete scripts** — no excerpts, no paywall.
- **3D shelf** — perspective covers, spines, page blocks and shelf lighting.
- **Book opening animation** — a full cover swings open to reveal the reader.
- **Two-page reader** — metadata, synopsis, tags, contents, pull quote and the full script.
- **Keyboard support** — `Esc` closes the book, `Alt + ← / →` changes scripts.
- **Responsive** — swipeable shelf on mobile, single-page reader on small screens.
- **No audio** — the original synthesized record player is removed.
- **Self-hosted fonts** — Fraunces, Manrope and JetBrains Mono live in `assets/fonts/`.

## Files

```
index.html          page structure
styles.css          visual system, 3D books, shelf and reader
app.js              shelf rendering, header state and reader logic
scripts.js          all four scripts as structured data
assets/fonts/       self-hosted webfonts
favicon.svg         site icon
.nojekyll           GitHub Pages passthrough
```

## Run locally

From this folder:

```powershell
python -m http.server 4173
```

Then open `http://127.0.0.1:4173/`.

## Edit a script

Open `scripts.js`. Each script has metadata (`title`, `subtitle`, `category`, `synopsis`, `tags`) and a `body` array:

```js
body: [
  { t: 'h', x: 'PART 1 – THE EXPERIMENT BEGINS' },
  { t: 'p', x: 'The first paragraph…' }
]
```

Use `t: 'h'` for headings and `t: 'p'` for paragraphs. Text inside square brackets, such as `[FINAL VALUE]`, is automatically highlighted in the reader as a fill-in placeholder.

## Deploy

The site is static and deploys directly to GitHub Pages from the `main` branch root.

```powershell
git add .
git commit -m "Build Script Archive"
git push origin main
```

In the repository settings, set **Pages → Build and deployment → Source** to **Deploy from a branch**, branch `main`, folder `/ (root)`.

## Design notes

- Warm ink, paper, amber and four cover accents: orange, blue, pink and green.
- The shelf is pure CSS 3D — no Three.js, no external images, no runtime dependencies.
- Scrolling only updates the header state; there is no scroll-linked 3D camera.
- `prefers-reduced-motion` removes the remaining transitions and the book-opening swing.
- Reveals run once per section and never loop.

---

© 2026 Aditya Nagwanshi. Scripts and writing belong to their author.
