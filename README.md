# EVA Studio: evastudio.si

Website of architect Eva Logonder. Plain HTML, CSS and JavaScript: no framework,
no build step. What is in `public/` is what visitors get.

## Run it locally

```bash
python3 -m http.server 4321 --directory public
```

Then open http://localhost:4321. Opening the files directly does not work,
because links start at `/`.

## Where things are

| What | File |
| --- | --- |
| Homepage, project list, contact | `public/index.html` |
| One page per project, with its plans and photos | `public/projekti/<code>/` |
| All styles | `public/css/site.css` |
| Theme button, mobile menu, plan wipe, gallery | `public/js/site.js` |
| Fullscreen viewer (PhotoSwipe 5.4.4, unchanged) | `public/js/photoswipe*.js`, `public/css/photoswipe.css` |
| Page for wrong addresses | `public/404.html` |
| For search engines and AI assistants | `public/robots.txt`, `public/sitemap.xml`, `public/llms.txt` |
| Caching and security headers | `public/_headers` |

## Add a project

H01 and H03 are on the homepage but have no page yet.

1. Copy the folder of a similar project and change the texts, plans and photos.
   The code, size, type and status also appear in the page's `<head>`.
2. Plans: two SVG files with the same `viewBox`, so the walls line up.
   `--w` and `--h` on the `<figure>` are its width and height.
3. Photos: WebP at 320, 520, 800 and 1200 px wide, plus a `-full` file (2400 px on
   the long side) for fullscreen. `data-pswp-width` and `data-pswp-height` are
   the size of the `-full` file.
4. Sharing image: `og.png`, 1200 x 630 px.
5. On the homepage, turn the row into a link: `<a class="proj-row" href="/projekti/<code>/">`.
6. Update "previous" and "next" on the neighbouring project pages.
7. Add the page to `sitemap.xml` and `llms.txt`.

## Good to know

- The header and footer are repeated in every page. Change one, change all.
- The short scripts in each `<head>` are allowed by their hash in
  `public/_headers`. If you edit one, the browser's console shows the new hash
  to put there.
- Replacing a photo or plan: use a new file name, because browsers keep the old
  file for up to 30 days.
