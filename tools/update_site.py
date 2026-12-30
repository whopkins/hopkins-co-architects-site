#!/usr/bin/env python3
"""Rebuilds the parts of the site that are made from the homes/ and content/ folders.

GitHub runs this by itself after every change (see .github/workflows/update-site.yml).
To run it on a computer:   pip install -r tools/requirements.txt
                           python tools/update_site.py

What it does:
  1. Reads content/*.yml and every homes/<home>/home.yml, and checks them for mistakes.
  2. Tidies new photos: resizes them, saves them as numbered .webp files and removes hidden
     camera data such as the location. The large upload is replaced by the tidy copy.
  3. Lists photos that were added to a home's folder, and drops ones that were deleted.
  4. Makes generated/ (small photos and book pages, thumbnails, covers and site-data.js), only where needed,
     and the list of homes in homes/README.md.

Use --check to look for mistakes without changing anything.
"""
import hashlib, io, json, re, sys
from pathlib import Path

import yaml
from PIL import Image, ImageCms, ImageOps

ROOT = Path(__file__).resolve().parent.parent
HOMES, CONTENT, OUT = ROOT / "homes", ROOT / "content", ROOT / "generated"
CHECK = "--check" in sys.argv

MAX_HEIGHT, MAX_WIDTH = 1200, 2000   # largest photo kept, in pixels
BOOK_WIDTH = 1400  # the smaller copy of each book page, for phones and ordinary screens
SMALL_HEIGHT = 600                   # quick version shown first
THUMB, THUMB_COLUMNS = (360, 270), 8 # thumbnails are packed into one picture per home
PAPER = "#fffcee"
PHOTO_TYPES = {".jpg", ".jpeg", ".png", ".webp", ".tif", ".tiff"}
HOME_KEYS = {"title", "style", "label", "setting", "cover", "note", "note_from_pages", "book_pages", "drawing", "photos"}
PHOTO_KEYS = {"file", "shows", "room", "details", "id", "tile_position"}

problems, news = [], []


def natural(name):
    return [int(x) if x.isdigit() else x.lower() for x in re.split(r"(\d+)", str(name))]


def short_hash(*parts):
    h = hashlib.sha1()
    for p in parts:
        h.update(p if isinstance(p, bytes) else str(p).encode())
        h.update(b"|")
    return h.hexdigest()[:10]


def read_yaml(path):
    where = path.relative_to(ROOT).as_posix()
    if not path.exists():
        problems.append(f"{where} is missing.")
        return None
    try:
        return yaml.safe_load(path.read_text(encoding="utf-8"))
    except yaml.YAMLError as e:
        mark = getattr(e, "problem_mark", None)
        line = f" near line {mark.line + 1}" if mark else ""
        problems.append(f"{where} can't be read{line}. Check the spacing there, and put quotation "
                        "marks around any text that contains a colon.")
    except UnicodeDecodeError:
        problems.append(f"{where} isn't plain text. Save it as UTF-8 text.")
    return None


# ---------- writing home.yml ----------

class Block(str):
    """Long text, written as an indented paragraph."""


yaml.SafeDumper.add_representer(
    Block, lambda d, s: d.represent_scalar("tag:yaml.org,2002:str", str(s), style="|"))


def home_text(home):
    """The text of a home.yml file, always laid out the same way."""
    top = {k: home[k] for k in ("title", "style", "label", "setting", "cover") if home.get(k)}
    if home.get("drawing"):
        top["drawing"] = home["drawing"]
    if home.get("note"):
        top["note"] = Block(home["note"].strip() + "\n")
    pages = "".join(f"{k}: [{', '.join(map(str, home[k]))}]\n" for k in ("note_from_pages", "book_pages") if home.get(k))
    photos = [{k: p[k] for k in ("file", "shows", "room", "details", "tile_position", "id") if p.get(k) not in (None, "", [])} for p in home["photos"]]
    dump = lambda x: yaml.safe_dump(x, sort_keys=False, allow_unicode=True, width=10**6)
    return dump(top) + pages + "\n# The photos, in the order the site shows them. README.md explains each line.\n" + dump({"photos": photos})


# ---------- photos ----------

def open_photo(path):
    im = ImageOps.exif_transpose(Image.open(path))
    icc = im.info.get("icc_profile")
    if im.mode in ("RGBA", "LA", "P"):
        im = im.convert("RGBA")
        paper = Image.new("RGBA", im.size, PAPER)
        im = Image.alpha_composite(paper, im)
    elif icc and im.mode == "RGB":
        try:
            im = ImageCms.profileToProfile(im, ImageCms.ImageCmsProfile(io.BytesIO(icc)), ImageCms.createProfile("sRGB"))
        except ImageCms.PyCMSError:
            pass
    im = im.convert("RGB")
    im.info.clear()
    return im


def is_tidy(path):
    if not re.fullmatch(r"\d{2,}\.webp", path.name):
        return False
    with Image.open(path) as im:
        return im.height <= MAX_HEIGHT and im.width <= MAX_WIDTH and not {"exif", "xmp", "icc_profile"} & set(im.info)


def tidy_photos(folder, home):
    """Turns uploads into numbered .webp files and matches the list in home.yml to the folder."""
    where = f"homes/{folder.name}"
    photos_dir = folder / "photos"
    files = sorted((f for f in photos_dir.glob("*") if f.is_file() and not f.name.startswith(".")),
                   key=lambda f: natural(f.name)) if photos_dir.exists() else []
    for f in files:
        if f.suffix.lower() not in PHOTO_TYPES:
            hint = " Save it as a JPG first." if f.suffix.lower() in (".heic", ".heif", ".pdf") else ""
            problems.append(f"{where}/photos/{f.name} isn't a photo the site can use.{hint}")
    files = [f for f in files if f.suffix.lower() in PHOTO_TYPES]
    taken = {int(f.stem) for f in files if f.stem.isdigit()}
    renamed, changed = {}, False
    for f in files:
        try:
            if is_tidy(f):
                continue
            im = open_photo(f)
        except Exception:
            problems.append(f"{where}/photos/{f.name} can't be opened. The upload may be damaged.")
            continue
        if CHECK:
            continue
        im.thumbnail((MAX_WIDTH, MAX_HEIGHT), Image.LANCZOS)
        if im.height < SMALL_HEIGHT:
            news.append(f"{where}/photos/{f.name} is only {im.height} pixels tall, so it may look soft.")
        if f.stem.isdigit():
            number = int(f.stem)         # same number as an existing photo: this one replaces it
        else:
            number = max(taken, default=0) + 1
        taken.add(number)
        name = f"{number:02d}.webp"
        f.unlink()
        im.save(photos_dir / name, quality=80, method=4)
        renamed[f.name] = name
        news.append(f"{where}: {'photo ' + f.stem if f.stem.isdigit() else 'a new photo'} is ready as {name}.")
    if CHECK:
        return False
    have = {f.name for f in photos_dir.glob("*.webp")} if photos_dir.exists() else set()
    kept, seen = [], set()
    for p in home["photos"]:
        name = renamed.get(p["file"], p["file"])
        if name not in have and Path(name).stem.isdigit():
            name = f"{int(Path(name).stem):02d}.webp"
        if name not in have:
            if p.get("id"):
                news.append(f"{where}: {p['file']} was deleted, so it is off the list.")
                changed = True
            else:
                problems.append(f"{where}/home.yml lists {p['file']}, but that photo isn't in the photos folder.")
            continue
        if name in seen:
            changed = True
            continue
        seen.add(name)
        changed |= name != p["file"]
        kept.append({**p, "file": name})
    for name in sorted(have - seen, key=natural):
        kept.append({"file": name, "details": []})
        news.append(f"{where}: {name} was added to the end of the photo list.")
        changed = True
    home["photos"] = kept
    if home.get("cover") in renamed:
        home["cover"] = renamed[home["cover"]]
        changed = True
    if not kept:
        problems.append(f"{where} has no photos yet. Put at least one in {where}/photos.")
    return changed


# ---------- reading and checking ----------

def as_list(v):
    return v if isinstance(v, list) else [v] if v else []


def check_words(where, field, words, allowed):
    for w in words:
        if w not in allowed:
            problems.append(f'{where}: "{w}" isn\'t a {field} the site knows. Use one of: {", ".join(allowed)}.')


def check_pages(where, pages):
    for n in pages:
        if not isinstance(n, int) or not (ROOT / "book" / f"pages-{n // 2 * 2:03d}-{n // 2 * 2 + 1:03d}.webp").exists():
            problems.append(f"{where}: there is no page {n} in the book folder.")


def load_home(folder, words):
    where = f"homes/{folder.name}/home.yml"
    home = read_yaml(folder / "home.yml")
    if home is None:
        return None
    if not isinstance(home, dict) or not home.get("title"):
        problems.append(f"{where} needs a title line, such as  title: French Chateau")
        return None
    if not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", folder.name):
        problems.append(f'The folder "homes/{folder.name}" needs a name in lowercase letters, numbers and hyphens, such as french-chateau.')
    if re.search(r"--\d+$", folder.name):
        problems.append(f"homes/{folder.name}: the folder name can't end that way.")
    for k in set(home) - HOME_KEYS:
        problems.append(f'{where}: "{k}" isn\'t a line the site knows.')
    home["setting"], home["photos"] = as_list(home.get("setting")), as_list(home.get("photos"))
    home["style"] = words["old_styles"].get(home.get("style"), home.get("style"))
    if home["style"]:
        check_words(where, "style", [home["style"]], words["styles"])
    check_words(where, "setting", home["setting"], words["settings"])
    for k in ("note_from_pages", "book_pages"):
        home[k] = as_list(home.get(k))
        check_pages(where, home[k])
    photos = []
    for p in home["photos"]:
        p = {"file": p} if isinstance(p, str) else p
        if not isinstance(p, dict) or not p.get("file"):
            problems.append(f"{where}: every photo needs a file line, such as  - file: 01.webp")
            continue
        p["file"], p["details"] = str(p["file"]), as_list(p.get("details"))
        spot = f"{where}, photo {p['file']}"
        for k in set(p) - PHOTO_KEYS:
            problems.append(f'{spot}: "{k}" isn\'t a line the site knows.')
        check_words(spot, '"shows" value', [p["shows"]] if p.get("shows") else [], words["shows"])
        check_words(spot, "room", [p["room"]] if p.get("room") else [], words["rooms"])
        check_words(spot, "detail", p["details"], words["details"])
        at = p.get("tile_position")
        if at is not None and (not isinstance(at, (int, float)) or not 0 <= at <= 100):
            problems.append(f"{spot}: tile_position should be a number from 0 to 100.")
        photos.append(p)
    home["photos"] = photos
    return home


# ---------- making generated/ ----------

class Maker:
    """Makes a file only when what it is made from has changed."""

    def __init__(self):
        self.path = OUT / "made-from.json"
        self.old = json.loads(self.path.read_text()) if self.path.exists() else {"files": {}}
        self.files = {}

    def make(self, target, key, build):
        name = target.relative_to(OUT).as_posix()
        self.files[name] = key
        if self.old["files"].get(name) == key and target.exists():
            return
        target.parent.mkdir(parents=True, exist_ok=True)
        build(target)

    def finish(self, next_id):
        for f in list(OUT.rglob("*.webp")):
            if f.relative_to(OUT).as_posix() not in self.files:
                f.unlink()
        for d in sorted((d for d in OUT.rglob("*") if d.is_dir()), reverse=True):
            if not any(d.iterdir()):
                d.rmdir()
        self.path.write_text(json.dumps({"next_photo_id": next_id, "files": dict(sorted(self.files.items()))}, indent=1) + "\n")


def small_page(page, target):
    im = Image.open(page).convert("RGB")
    im.resize((BOOK_WIDTH, round(im.height * BOOK_WIDTH / im.width)), Image.LANCZOS).save(target, quality=80, method=4)


def build_home(maker, folder, home):
    slug, photos_dir = folder.name, folder / "photos"
    entries, marks = [], []
    for p in home["photos"]:
        path = photos_dir / p["file"]
        data = path.read_bytes()
        with Image.open(path) as im:
            w, h = im.size
        width = round(w * SMALL_HEIGHT / h)
        mark = short_hash(data)
        at = p.get("tile_position")
        marks.append(mark + ("d" if p.get("shows") == "Drawing" else "") + ("" if at is None else f"@{at}"))
        large = h if h > SMALL_HEIGHT + 40 else 0
        if large:
            maker.make(OUT / "small-photos" / slug / p["file"], mark, lambda t, path=path, width=width:
                       Image.open(path).convert("RGB").resize((width, SMALL_HEIGHT), Image.LANCZOS).save(t, quality=80, method=4))
        entries.append([p["id"], p.get("shows", ""), p.get("room", ""), p["details"], width, large, p["file"]] + ([] if at is None else [at]))

    def thumbnails(target):
        tw, th = THUMB
        n = len(home["photos"])
        sheet = Image.new("RGB", (tw * min(THUMB_COLUMNS, n), th * -(-n // THUMB_COLUMNS)), PAPER)
        for j, p in enumerate(home["photos"]):
            im = Image.open(photos_dir / p["file"]).convert("RGB")
            # tile_position says which part of a tall photo (top to bottom) or a wide one (left to right) the tile keeps
            at = p.get("tile_position")
            middle = (.5, .45) if at is None else (at / 100, at / 100)
            im = (ImageOps.contain(im, THUMB, Image.LANCZOS) if p.get("shows") == "Drawing"
                  else ImageOps.fit(im, THUMB, Image.LANCZOS, centering=middle))
            sheet.paste(im, (j % THUMB_COLUMNS * tw + (tw - im.width) // 2, j // THUMB_COLUMNS * th + (th - im.height) // 2))
        sheet.save(target, quality=70, method=4)

    names = [p["file"] for p in home["photos"]]
    cover = home.get("cover") or names[0]
    if cover not in names:
        problems.append(f"homes/{slug}/home.yml: the cover {cover} isn't in the photo list.")
        cover = names[0]

    def cover_picture(target):
        im = Image.open(photos_dir / cover).convert("RGB")
        ImageOps.fit(im, (840, 630) if im.height > 700 else (760, 570), Image.LANCZOS, centering=(.5, .45)).save(target, quality=74, method=4)

    maker.make(OUT / "thumbnails" / f"{slug}.webp", short_hash(*marks), thumbnails)
    maker.make(OUT / "covers" / f"{slug}.webp", short_hash(marks[names.index(cover)]), cover_picture)
    data = {"id": slug, "t": home["title"], "s": home["style"] or "", "sub": home.get("label") or home["style"] or "",
            "w": home["setting"], "cv": names.index(cover), "v": short_hash(*marks, cover)[:6], "p": entries}
    if home.get("note"):
        data["note"] = [" ".join(x.split()) for x in home["note"].split("\n\n") if x.strip()]
        data["np"] = home["note_from_pages"]
    if home["book_pages"]:
        data["bp"] = home["book_pages"]
    if home.get("drawing"):
        pair = [folder / "drawing.webp", folder / "drawing-photo.webp"]
        if all(f.exists() for f in pair):
            with Image.open(pair[0]) as im:
                data["d"] = [*im.size, home["drawing"].get("book_page", 0), short_hash(*(f.read_bytes() for f in pair))[:6]]
        else:
            problems.append(f"homes/{slug} has a drawing line, but drawing.webp or drawing-photo.webp is missing.")
    return data


def main():
    styles = read_yaml(CONTENT / "styles.yml") or []
    settings = read_yaml(CONTENT / "settings.yml") or []
    labels = read_yaml(CONTENT / "photo-labels.yml") or {}
    front = read_yaml(CONTENT / "front-page.yml") or {}
    firm = read_yaml(CONTENT / "firm-page.yml") or []
    contact = read_yaml(CONTENT / "contact.yml") or {}
    planning = read_yaml(CONTENT / "planning-page.yml") or {}
    order = [str(x) for x in read_yaml(CONTENT / "home-order.yml") or []]
    if problems:
        return
    words = {"styles": [s["name"] for s in styles], "settings": [s["name"] for s in settings],
             "old_styles": {old: s["name"] for s in styles for old in as_list(s.get("old_names"))},
             **{k: [x["name"] for x in labels[k]] for k in ("rooms", "details", "shows")}}

    folders = {f.name: f for f in sorted(HOMES.iterdir()) if f.is_dir() and not f.name.startswith(".")}
    for name in [n for n in order if n not in folders]:
        news.append(f"There is no folder homes/{name}, so it is off the list in content/home-order.yml.")
    new = [n for n in folders if n not in order]
    for name in new:
        news.append(f"homes/{name} is new, so it was added to the end of content/home-order.yml.")
    new_order = [n for n in order if n in folders] + new

    homes = {n: load_home(folders[n], words) for n in new_order}
    # Every picture on the front page has to come from a home that exists
    wanted = [(f"content/front-page.yml", x["home"]) for x in front["big_photos"] + front["look_closer"]]
    wanted += [("content/front-page.yml", front["drawing"])]
    wanted += [(f"content/{f}.yml", x["picture_from"]) for f, xs in (("styles", styles), ("settings", settings)) for x in xs if x.get("picture_from")]
    wanted += [("content/planning-page.yml", x["home"]) for x in planning["steps"]]
    check_pages("content/planning-page.yml", [x["book_page"] for x in planning["steps"]])
    for where, home in wanted:
        if home not in homes:
            problems.append(f"{where} uses the home {home}, but there is no folder homes/{home}.")
    if problems:
        return
    changed = {n: tidy_photos(folders[n], h) for n, h in homes.items()}
    if problems or CHECK:
        return

    maker = Maker()
    used = [p["id"] for h in homes.values() for p in h["photos"] if p.get("id")]
    if len(set(used)) != len(used):
        twice = sorted({i for i in used if used.count(i) > 1})
        problems.append(f"Two photos share the id {twice[0]}. Delete the id line from the newer one.")
        return
    next_id = max([maker.old.get("next_photo_id", 1), *(i + 1 for i in used)])
    for n, h in homes.items():
        for p in h["photos"]:
            if not p.get("id"):
                p["id"], next_id, changed[n] = next_id, next_id + 1, True
    for i, x in enumerate(front["big_photos"]):
        if x.get("photo") and x["photo"] not in [p["file"] for p in homes[x["home"]]["photos"]]:
            problems.append(f"content/front-page.yml: {x['home']} has no photo {x['photo']}.")
        if not isinstance(x.get("position", 50), (int, float)) or not 0 <= x.get("position", 50) <= 100:
            problems.append(f"content/front-page.yml: the position for {x['home']} should be a number from 0 to 100.")
    for x in planning["steps"]:
        there = [p["file"] for p in homes[x["home"]]["photos"]] + ["drawing.webp"] * bool(homes[x["home"]].get("drawing"))
        if x["photo"] not in there:
            problems.append(f"content/planning-page.yml: {x['home']} has no photo {x['photo']}.")
    data = [build_home(maker, folders[n], h) for n, h in homes.items()]
    if not homes[front["drawing"]].get("drawing"):
        problems.append(f"content/front-page.yml: {front['drawing']} has no drawing to compare.")
    if problems:
        return
    for n, h in homes.items():
        if changed[n]:
            (folders[n] / "home.yml").write_text(home_text(h), encoding="utf-8")
    if new_order != order:
        text = (CONTENT / "home-order.yml").read_text(encoding="utf-8")
        head = "".join(l for l in text.splitlines(True) if l.startswith("#"))
        (CONTENT / "home-order.yml").write_text(head + "".join(f"- {n}\n" for n in new_order), encoding="utf-8")

    site = {"homes": data, "styles": styles, "settings": settings, "labels": labels, "front": front, "firm": firm, "contact": contact, "planning": planning}
    text = ("// Made by tools/update_site.py from homes/ and content/. Changes made here are overwritten.\nwindow.SITE="
            + json.dumps(site, ensure_ascii=False, separators=(",", ":")) + ";\n")
    (OUT / "site-data.js").write_text(text, encoding="utf-8")
    for page in sorted((ROOT / "book").glob("*.webp")):
        maker.make(OUT / "small-book" / page.name, short_hash(page.read_bytes()), lambda t, page=page: small_page(page, t))
    maker.finish(next_id)
    # A list of the homes, which GitHub shows when someone opens the homes folder
    rows = "".join(f"| {h['title']} | {h['style'] or 'Not set yet'} | {', '.join(h['setting']) or 'Not set yet'} | {len(h['photos'])} | [{n}]({n}) |\n"
                   for n, h in homes.items())
    (HOMES / "README.md").write_text(
        "# The homes\n\nOne folder for each home, in the order the site shows them. This list updates itself, so there is no need to "
        "edit it. See the [guide](../README.md) for how to add or change a home.\n\n"
        "| Home | Style | Setting | Photos | Folder |\n| --- | --- | --- | ---: | --- |\n" + rows, encoding="utf-8")
    # New version numbers make browsers fetch the changed files
    page = (ROOT / "index.html").read_text(encoding="utf-8")
    for f in ("code/site.css", "code/site.js", "generated/site-data.js"):
        page = re.sub(re.escape(f) + r"(\?v=\w+)?\"", f'{f}?v={short_hash((ROOT / f).read_bytes())[:6]}"', page)
    (ROOT / "index.html").write_text(page, encoding="utf-8")


if __name__ == "__main__":
    main()
    for n in news:
        print("-", n)
    if problems:
        print("\nThe site was not updated. Please fix this first:" if not CHECK else "\nPlease fix this:")
        for p in dict.fromkeys(problems):
            print("*", p)
        sys.exit(1)
    print("Everything checks out." if CHECK else "The site is up to date.")
