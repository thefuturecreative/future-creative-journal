# The Future Creative — A Living Journal

An interactive journal for **DMD 2030: Generative AI for Creative Minds** (University of Connecticut).
Student groups describe how AI could change a professional domain, and the app turns their answers into a two-page publication:

- **Page 1 — Envisioning the Future:** predictions, the Future Creative Workflow, the unintended consequence, the Human Advantage and the educational recommendation.
- **Page 2 — Visualizing the Future:** the group's generated image, their creative intent, the complete meta-prompt, the platform used and optional project resource links.

Version **1.0.0**. The app is plain HTML, CSS and JavaScript. It needs no build step, no server code, no accounts and no outside services, so it runs on GitHub Pages as it is.

---

## Privacy: everything stays on the student's device

- Responses are saved in the browser's local storage. Uploaded images are saved in the browser's IndexedDB storage. Neither is ever sent to a server.
- The image is checked and, if it is very large, resized in the browser.
- The PDF is made by the browser's own print window. The JSON file is created in the browser and downloaded.
- Fonts, icons and every other asset are in this folder. The app loads nothing from other websites.
- GitHub Pages only serves the app's files. It never receives student work.

Because the draft lives in one browser on one device, students should finish in the same browser and keep their PDF. See **Limitations** below.

---

## Publish on GitHub Pages

### Files to upload

Upload these to the **root** of the repository, keeping the folder structure exactly as it is:

```
index.html
README.md
assets/   (with example/ and fonts/ inside)
css/
js/
```

`index.html` must be at the top level of the repository, not inside another folder.

### Upload through the GitHub website

1. Open the repository on github.com and click **Add file → Upload files**.
2. In Finder, open the project folder and select `index.html`, `README.md` and the `assets`, `css` and `js` folders. Drag them all onto the upload area together; GitHub keeps the folders. Don't drag the project folder itself, or everything ends up one level too deep.
3. Check the list GitHub shows. You should see paths like `css/app.css`, `js/config.js` and `assets/fonts/ibm-plex-sans-latin-400-normal.woff2`.
4. Add a short commit message such as "Publish version 1.0.0" and click **Commit changes**.

### Turn on GitHub Pages

1. In the repository, go to **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
3. Choose the **main** branch and the **/ (root)** folder, then click **Save**.
4. After a minute or two the page shows the site address. It usually looks like `https://<your-username>.github.io/future-creative-journal/`.

### Check the live site

- The page shows IBM Plex type, not a fallback font, and the icons appear.
- **Load example** fills both pages, including the example artwork.
- **Generate PDF** produces two US Letter pages.
- Open your browser's developer tools (Network tab) to confirm every request goes to the github.io address only.

---

## Updating the app later

- **Wording, questions, domains, colors, capabilities, limits and the example** are all in `js/config.js`. Most yearly updates only change this one file.
- To update, edit the file on your Mac, test it locally (below), then upload the changed file to the same place in the repository with **Add file → Upload files**. GitHub replaces the old version. You can also open a file on github.com and click the pencil icon to edit it there.
- **Every time you change a CSS or JavaScript file**, also update the version tag in `index.html`. Each stylesheet and script link ends in `?v=1.0.0`. Change all of them to the new version (for example `?v=1.0.1`) and upload `index.html` too. This makes every browser load the new files together instead of mixing new and old ones. Use the same number for `appVersion` in `config.js`.
- GitHub Pages can take a few minutes to update. Reload with **Shift + Command + R** (Mac) or **Ctrl + Shift + R** (Windows) to see the change.
- **Character limits:** if you raise one, test with very long text and watch for the "Some text does not fit" warning. The PDF can't be generated while that warning shows.
- **Changes to the JSON structure:** if you add, rename or remove fields, increase `schemaVersion` in `config.js` so older and newer records can be told apart.
- **Keep earlier years:** if you want to keep each year's version online, create a GitHub release or a dated branch before you upload changes.
- Keep the family colors the same from year to year so domains stay recognizable across the journal.

---

## Test it on your Mac

Use a simple local web server. Double-clicking `index.html` won't work, because browsers block some features for files opened directly.

1. Open **Terminal** (Applications → Utilities → Terminal).
2. Type `cd `, with a space after it, then drag the project folder from Finder into the Terminal window and press Return.
3. Start the server:

   ```bash
   python3 -m http.server 8000
   ```

4. Open **http://localhost:8000** in Safari, Chrome or Firefox.
5. To stop the server, click in Terminal and press **Control + C**.

If macOS says `python3` needs the command line developer tools, click **Install** and run step 3 again.

### Things to try

- **Load example** fills in an illustrative Animation submission, including placeholder artwork for page 2.
- Use **Page 1 / Page 2 / Both** above the preview. The preview also follows the section you're editing.
- Upload a JPG, PNG or WebP image. Try a small or portrait image to see the advice messages.
- Add up to four project resources. A link that isn't a valid web address is flagged when you leave the field.
- **Generate PDF** on an incomplete form lists every missing item; click one to jump to it. On a complete form it explains the print settings, then opens the print window.
- **Export data** downloads the JSON record.
- Reload the page. The draft and the image come back.
- **Reset** asks for confirmation, then clears the form, the draft and the stored image.
- Make the window narrow, or use a phone. A **Write / Preview** switch appears at the bottom.

---

## Saving the PDF (instructions for students)

1. Select **Generate PDF**, read the short checklist, then select **Open print window**.
2. Set the destination to **Save as PDF**. In Safari, use the **PDF** menu at the bottom left and choose **Save as PDF**.
3. Paper size **Letter**. Margins **None** (or Default). Scale **100%**.
4. Turn **Background graphics** on (Chrome, Edge) or **Print backgrounds** on (Safari, Firefox) if colors or the image are missing.
5. Turn **Headers and footers** off if your browser adds a date or web address to the page edges.
6. Save. The suggested name is `FutureCreative_YYYY-MM_Domain.pdf`.

The PDF keeps selectable text, embedded IBM Plex fonts, the full-resolution image and clickable resource links.

---

## Folder structure

```
index.html            App shell (must stay in the root for GitHub Pages)
README.md             This file
assets/
  fonts/              IBM Plex Sans + Mono (.woff2, self-hosted) and OFL-LICENSE.txt
  example/            Placeholder artwork used by "Load example" (not AI-generated)
css/
  fonts.css           @font-face rules for the local IBM Plex files
  base.css            Design tokens: colors, fonts, accent variables
  app.css             Interface: top bar, form, cards, dialogs, responsive layout
  publication.css     The two US Letter publication pages and print rules
js/
  config.js           ← EDITABLE CONTENT: wording, questions, domains, colors,
                        capabilities, character limits, example submission
  icons.js            Inline vector icons (Lucide-style, ISC license)
  color.js            Derives accessible text colors and tints from each family color
  state.js            Submission data, validation, progress, local saving, JSON record
  media.js            The uploaded image: checks, resizing and IndexedDB storage
  form.js             Builds the form from config.js
  preview.js          Renders both publication pages from the current data
  ui.js               Dialogs and notifications
  export.js           Two-page PDF (browser print) and JSON download
  app.js              Connects everything
```

All paths are relative, so the app works at any address, including a GitHub Pages project address.

---

## Design notes

- **Typography:** IBM Plex only, stored in the project.
  - Plex Sans Bold (700): publication title, domain title
  - Plex Sans Semibold (600): Human Advantage capability
  - Plex Sans Medium (500): section headings and subheadings
  - Plex Sans Regular (400): body copy
  - Plex Mono Medium (500): dates, section numbers, time horizons, family labels
  - Plex Mono Regular (400): footer and secondary information

  The fonts are licensed under the SIL Open Font License, which allows free use and redistribution.
- **Fit guarantee:** the character limits and the pages' fixed box sizes were tested together. The tests used every field at its limit, all 14 capabilities, six 32-character authors, four resources and a 32-character custom domain. They were checked in the preview and in real PDFs.
  - **Page 1:** body text is 12–13 px, which prints at 9–10 pt.
  - **Page 2:** the meta-prompt prints at 14 px when there is room and never below 12 px.
  - Long domain names and author lists shrink slightly instead of being cut off.
- **Meta-prompt limit:** 850 characters. With four resource links, page 2 holds about 890 characters at 12 px. A pasted prompt over the limit is never cut: the counter turns red and the student is asked to shorten it.

---

## Limitations

- **Drafts belong to one browser on one device.** Clearing browsing data, using a private window, or switching browser or computer starts a fresh form. Safari may delete stored data for a site that hasn't been visited for about seven days. Students should finish in one sitting or within the week, and keep their PDF.
- **The PDF depends on the browser's print window.** Students must choose **Save as PDF** and may need to turn on background graphics. The layout was verified in Chrome; check one PDF from Safari and Firefox before the first class uses the site.
- **The JSON record doesn't contain the image**, only its description. The image is in the PDF.
- **Modern browsers only:** current Chrome, Edge, Firefox or Safari (version 15.4 or later).
- The "Vision recorded" month comes from the device's date when the PDF is made.
