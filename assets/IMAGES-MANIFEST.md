# MamaBoon — Image Manifest

**To update any photo: replace the file with the exact same filename below. No HTML editing needed.**
Recommended: square photos (1:1), min 1000×1000px, JPG or PNG, under 500KB (compress with squoosh.app or TinyPNG).

| Filename | Used on | Section | Recommended shot |
|---|---|---|---|
| `logo.png` | index.html, old-design.html, our-story.html | Nav + footer brand mark | MamaBoon logo, transparent background |
| `pho-closeup.jpg` | index.html | Hero (round bowl photo) | Phở close-up, top-down, steam if possible |
| `pho-story.jpg` | index.html | "Le feu est dans notre Phở" split section | Phở bowl, warm/moody lighting |
| `boon-saigon.jpg` | index.html, old-design.html | Best sellers — Boon Saigon card | Bo bún plated dish |
| `com-saigon.jpg` | index.html, old-design.html | Best sellers — Cơm Saigon card | *(currently missing — shows placeholder)* |
| `com-baie-halong.jpg` | index.html, old-design.html | Best sellers — Cơm Baie Halong card | *(currently missing — shows placeholder)* |
| `banh-mi.png` | index.html, old-design.html | Best sellers — Bánh Mì card | Bánh mì sandwich, cut open |
| `mama-riz-coco.jpg` | index.html, old-design.html | Best sellers — Mama Riz Coco card | *(currently missing — shows placeholder)* |
| `bubble-tea.png` | index.html, old-design.html, our-story.html | Best sellers — Bubble Tea card + Story gallery | Bubble tea, tapioca pearls visible |
| `frederic-nguyen-tran.jpg` | index.html, old-design.html, our-story.html | Notre Histoire + Team (Dzien) + Story hero | Founder portrait |
| `yann.jpg` | index.html, old-design.html, our-story.html | Team (Yann) | Team portrait |
| `isabelle.jpg` | index.html, old-design.html, our-story.html | Team (Isabelle) | Team portrait |
| `mocktails.jpg` | index.html, old-design.html | Mocktails split section | *(currently missing — shows placeholder)* |
| `vietnam-chez-vous.jpg` | index.html, old-design.html | Traiteur & événements section | *(currently missing — shows placeholder)* |

## How replacement works
- **New design (`index.html`, `our-story.html`)**: every `<img>` has a `data-slot="…"` attribute. If a file is missing or fails to load, JavaScript swaps it for a neutral placeholder box (no fake generated artwork) — so a broken image never looks like a bug.
- **Old design (`old-design.html`)**: unchanged from the original build — missing images fall back to a generated brand-colored SVG card via the `fb()` function.

## Adding a brand-new section image
1. Drop the file into `assets/` with a new descriptive filename.
2. Add `<img src="assets/your-file.jpg" alt="…" data-slot="your-slot-name">` where you want it.
3. Add a row to this manifest.

## Color palette (new design)
| Token | Value | Use |
|---|---|---|
| `--forest` | `#7CA36F` | Light natural green — accents, tags, stickers |
| `--deep` | `#3C6249` | Medium natural green — headings, footer/values backgrounds |
| `--mandarin` | `#F04A0C` | Primary CTA color |
| `--turmeric` | `#F7C934` | Secondary accent |
| `--rice` | `#FFF8E9` | Page background |
| `--charcoal` | `#183229` | Body text |

(Old design keeps its original darker green: `--forest:#064F35`, `--deep:#023B29`.)
