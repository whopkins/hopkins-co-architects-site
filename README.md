# The Hopkins Company website

This is the whole website: the homes, photos, words and code. There is no database, no monthly fee and nothing to install. It is a design demo for now, and you can see it at <https://whopkins.github.io/hopkins-co-architects-site/>.

You can make every change below in a web browser on GitHub. You need a free GitHub account that has been invited to this project.

**After you save a change**, the site refreshes itself in a few minutes. The **Actions** tab shows a green check when it is done, or a red X if something needs fixing. With a red X, visitors keep seeing the last good version, except for any photos you deleted.

## Before you add anything

**Everything here is public, including old versions.** Leave homeowners' names and street addresses out of folder names, file names, titles and notes. Check photo file names before you upload them, because the original name stays in the project's history.

Photos also carry hidden data, such as where they were taken. The site removes it from the photos it shows, but the original upload stays in the history too. If a home's location is private, remove the location before you upload. On Windows, right-click the photo, then choose Properties, Details and "Remove Properties and Personal Information."

## What is where

| Folder | What it holds |
| --- | --- |
| [`homes`](homes) | One folder for each home, with its photos and a short text file called `home.yml` |
| [`content`](content) | The words and lists used across the site: styles, settings, photo labels, front page, Firm page, contact details and the order of the homes |
| [`book`](book) | The pages of *Creating Your Architectural Style* |
| [`images`](images) | The logo, the book cover and the Firm page pictures |
| [`code`](code) | How the site looks and works |
| [`generated`](generated) | Small copies of the photos and book pages, made automatically. Never edit these. |
| [`tools`](tools) | The program that resizes photos and checks for mistakes |

## Add a home

1. On your computer, make a folder named for the home, in lowercase with hyphens, such as `lakeside-cottage`. This becomes part of the home's web address.
2. Inside it, make a folder called `photos` and put the photos in it. JPG and PNG files both work, up to 25 MB each and 100 files at a time.
3. Next to the `photos` folder, save a plain text file called `home.yml` with these lines:

   ```yaml
   title: Lakeside Cottage
   style: Louisiana
   label: Louisiana Cottage
   setting:
   - On the Water
   note: |
     A few sentences about the home, in the architect's words.
   ```

4. Open the [`homes`](homes) folder on GitHub, choose **Add file**, then **Upload files**, and drag your new folder in. Choose **Commit changes**.

The site numbers and resizes the photos, and lists them in `home.yml` for you. It uses the first photo as the cover.

5. A few minutes later, open the home's `home.yml` on GitHub and choose the pencil. Label each photo so the filters can find it:

   ```yaml
   - file: 04.webp
     shows: Interior
     room: Kitchen
     details:
     - Ceilings
     - Windows
     id: 612
   ```

What each line means:

| Line | Meaning |
| --- | --- |
| `title` | The home's name on the site |
| `style` | One of the names in [`content/styles.yml`](content/styles.yml). Leave the line out if it isn't decided. |
| `label` | The more exact style shown under the name, in any words you like |
| `setting` | Any of the names in [`content/settings.yml`](content/settings.yml). Leave it out if none fits. |
| `cover` | The photo that stands for the home in the portfolio |
| `note` | "From the Architect" on the home's page. Leave it out if there isn't one. |
| `note_from_pages` | Book pages the note is quoted from. The site then names the pages instead of showing the signature. |
| `book_pages` | Pages of *Creating Your Architectural Style* that show this home, such as `[28, 63]` |
| `shows`, `room`, `details` | Words from [`content/photo-labels.yml`](content/photo-labels.yml). Leave out any that don't apply. |
| `tile_position` | Which part of the photo its small tile shows, if the middle isn't best: 0 is the top of a tall photo (or the left of a wide one), 100 the bottom (or the right). Used to show staircases down to the floor. |
| `id` | The photo's permanent number, added automatically. Don't change it, because saved design files use it. |

New homes appear last. To move one, change the order of the lines in [`content/home-order.yml`](content/home-order.yml).

## Change the photos of a home

- **Swap a photo:** give the new photo the same number as the old one, such as `03.jpg` to replace `03.webp`, and upload it to the home's `photos` folder. Then check that its labels in `home.yml` still fit.
- **Add a photo:** upload it to the `photos` folder. It goes to the end of the list in `home.yml`, where you can label it.
- **Remove a photo:** open it in the `photos` folder and delete it. If it was the cover, change the `cover` line first.
- **Change the order:** move the photo's lines up or down in `home.yml`. The file names can stay as they are.

Use the largest photos you have. The site keeps up to 1,200 pixels of height, and photos under 600 look soft.

## Change a style

- **Give a home a different style:** change the `style` line in its `home.yml`.
- **Rename a style everywhere:** in [`content/styles.yml`](content/styles.yml), change its `name` and add the old name under `old_names`, like this. Homes and links that use the old name keep working.

  ```yaml
  - name: Colonial & English
    old_names:
    - Colonial and English
  ```

- **Add a style:** copy one of the entries in the same file and change the words.

Settings, rooms and details work the same way in their own files, but they have no `old_names`. If you rename one, change it in the homes that use it too.

## Change other words

| To change | Edit |
| --- | --- |
| Phone numbers, addresses, email and social media links | [`content/contact.yml`](content/contact.yml) |
| The Firm page | [`content/firm-page.yml`](content/firm-page.yml) |
| The "How a Home Comes Together" page | [`content/planning-page.yml`](content/planning-page.yml) |
| The photos on the front page | [`content/front-page.yml`](content/front-page.yml) |
| Headings, buttons and quotes built into the pages | [`code/site.js`](code/site.js) |

Headings, buttons and labels use title case, such as "In the Country."

## Add a drawing to a home

Six homes let visitors drag a line between the drawing and the finished house. Each has two extra pictures in its folder, `drawing.webp` and `drawing-photo.webp`. They must be exactly the same size, with the house in the same place in both. Lining them up takes a photo editor or an AI assistant. The home also needs these lines in its `home.yml`:

```yaml
drawing:
  book_page: 51
```

## If you see a red X

Open the **Actions** tab, then the run with the red X, then **update**. The message at the end says which file has the problem and how to fix it. The usual causes are:

- a style, room or detail spelled differently from the list
- a title that contains a colon and has no quotation marks around it, which should look like `title: "Under Construction: Thibodaux"`
- spaces missing at the start of a line

To undo a change, open the file, choose **History**, and copy the earlier version back in.

## Work on it from a computer

Open `index.html` in a browser to see the site. To check changes or prepare photos without GitHub, install Python and run:

```
pip install -r tools/requirements.txt
python tools/update_site.py --check    (looks for mistakes only)
python tools/update_site.py            (updates the site files)
```

AI coding assistants can do any of this too. Their instructions are in [`AGENTS.md`](AGENTS.md).

## Hand it to someone else

- **To let someone help,** open **Settings**, then **Collaborators**, and invite them.
- **To hand it over,** open **Settings**, scroll to the bottom and choose **Transfer ownership**. The best home for it is a GitHub account that belongs to the firm rather than to one person. The github.io address changes with the owner's name, so share the new link afterwards, and check under **Settings**, then **Pages**, that the site is still being published from the `main` branch.
