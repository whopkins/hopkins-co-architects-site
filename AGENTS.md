# Instructions for AI assistants

A static site for an architecture firm, published by GitHub Pages from the root of `main`. No framework and no bundler. Read `README.md` first: it explains the folders and every line of `home.yml`.

## Rules

- The repository is public. Never add homeowners' names, street addresses of homes, or photo metadata to files, file names or commit messages. If a photo's file name contains a person's name, rename it before committing. Names the firm has already published, such as those in magazine pages here, may stay.
- Edit `homes/`, `content/` and `code/`. Never edit `generated/` or `homes/README.md` by hand.
- After any change, run `python tools/update_site.py` and commit what it produces. The GitHub workflow does the same if you don't.
- Keep links working. Home folder names, photo `id` values and the names of styles, settings, rooms and details are all part of web addresses. Use `old_names` when renaming a style.
- Labels, headings, buttons and links are in title case. Sentences are not.
- Don't guess facts about a home. Leave `style`, `setting` or labels out and ask instead.
- Text in quotation marks and the architect's notes are the firm's own words. Don't rewrite them.

## How it works

- `tools/update_site.py` checks the YAML, turns uploads into numbered WebP files (at most 1200 px tall), and writes `generated/`. It keeps a record in `generated/made-from.json` so unchanged pictures are not remade.
- `generated/site-data.js` sets `window.SITE`. In it, each photo is `[id, shows, room, details, width at 600 px tall, full height or 0, file, tile position if set]`.
- `code/site.js` draws every page from that data, using the part of the address after `#`:
  `start`, `portfolio`, `style-<name>`, `setting-<name>`, `photos-<label>`, `home-<folder>`, `home-<folder>--<photo position>`, `drawing-<folder>`, `book-<page>`, `file`, `file-<id>.<id>`, `planning`, `firm`, `contact`.
- The page shows the 600 px photo first, then the full one when the screen needs it.
- `index.html` must also work when opened straight from disk, so use no `fetch` and no ES modules.

## Before you finish

Open the front page, the portfolio, a home and the design file at phone and desktop widths. Look for errors in the browser console.
