# Mango Snap — v1

## The flow

1. **Homepage** — step into the photobooth (also features a "board" of sample photostrips — click it for a full-screen view)
2. **Choose your frame** — pick one of 5 frame styles before shooting
3. **Camera** — pick a filter (Original / BnW / Ricoh film), take 4 photos
4. **Printing** — an automatic "photos ready in 3 2 1.." reveal, strip slides out of a printer slot
5. **Pick up** — final photostrip, download or take another

The hero photo is a local file (`booth-hero.png`) — no dependency on Figma.

## Feature photos board

`feature-1.jpg`, `feature-2.jpg`, `feature-3.jpg` are shown pinned to the panel on the hero photo, and open into a full-screen gallery when clicked. **These are curated by you, not uploaded by visitors** — this is a static site with no backend/database, so there's no way for real visitors' uploads to be saved and shown to other people without adding external infrastructure (e.g. Firebase/Supabase storage). To change which photos appear: replace the matching JPG file(s) with new ones of the same filename and upload to GitHub — no code changes needed.

## Frame styles

Four frames use real custom artwork (drawn as the background, photos placed on top):

- **Classic** — `frame-classic.png`
- **Ribbon** — `frame-ribbon.png`
- **Girly** — `frame-girly.png`
- **Film** — `frame-film.png`

**Doodle** doesn't have artwork yet — it falls back to a simple programmatic cream frame with an emoji caption until artwork is provided.

### Adding/replacing frame artwork

Each artwork file must be **exactly 1144 × 3456px**, with 4 opaque rectangles marking where the photos go (they'll be fully covered by real photos — the rectangles are just placeholder guides, not transparent windows). Exact photo slot positions (all in the 2x/1144-wide coordinate space):

| Photo | Position (x, y) | Size |
|---|---|---|
| 1 | 52, 52 | 1040 × 780 |
| 2 | 52, 864 | 1040 × 780 |
| 3 | 52, 1676 | 1040 × 780 |
| 4 | 52, 2488 | 1040 × 780 |

To swap in new artwork: replace the matching PNG file (same filename) and upload it to GitHub — no code changes needed. Each frame also has a smaller `-thumb.png` (286×864) used for the fast-loading preview on the "Choose your frame" screen — regenerate that as a scaled-down copy of the full artwork if you update it.

## How to open it

No install, no build step. Just open `index.html` in Chrome or Firefox.

**One thing to know:** browsers block camera access on files opened directly from disk in some cases. If the camera doesn't turn on, run a tiny local server instead:

- **Mac/Linux:** open Terminal in this folder, run `python3 -m http.server`, then visit `http://localhost:8000`
- **Windows:** same command works if Python is installed, or use the free "Live Server" extension in VS Code

## How to customize the design (no code required beyond editing values)

Open **`theme.css`**. Every color, font, spacing size, and the final photo strip's look all live there as labeled variables, e.g.:

```css
--color-mango: #FF8A3D;   /* change this hex to change the accent everywhere */
--font-display: 'Fraunces', Georgia, serif;
```

Change a value, save, refresh the browser — the whole site (including the downloaded photo strip) updates. You don't need to touch `styles.css` or `script.js` unless you want to change layout or behavior.

To try a different display font, swap the Google Fonts link in `index.html`'s `<head>` and update `--font-display` / `--font-body` in `theme.css` to match.

## What's in this version

- Landing screen with camera-shaped hero detail
- Live mirrored webcam preview inside an arched "booth window"
- 3-2-1 countdown with shutter flash, repeated for 4 shots
- Auto-composed vertical photo strip with your accent color as the frame
- One-click PNG download
- Nothing leaves your computer — no server, no uploads

## Known simple things to improve next (not built yet, on purpose)

- Choice of multiple frame styles
- Filters / effects
- Custom shot count
- Sharing shortcuts

Let's test this version first, then decide what to add.
