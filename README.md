# YetBuilt · Mayfair

An interactive architectural presentation for Mayfair. Visitors can select a floor, inspect the plan, browse cutsections and interiors, and open immersive views.

## Pages

- `/` — Mayfair service hub
- `/interactive-web/` — interactive building and floor selection
- `/interactive-web/floor-plan` and `/interactive-web/gallery` — layouts, cutsections and interiors

[Production](https://mayfair.vastuchitra.com/) runs on Hostinger. See [HOSTINGER.md](HOSTINGER.md) for the project database, owner access, sales accounts and deployment.

## Project layout

```text
index.html, floor-plan.html, gallery.html   Static page entry points
src/css/                                    Styles
src/js/                                     Page behavior and plan data
assets/brand/                               Site icon
assets/fonts/                               Local fonts and licenses
assets/hero/                                Building render
assets/plans/                               Floor plan images
assets/gallery/                             Full-size and thumbnail images
```

Store editable image originals outside the project. Use WebP for website raster images and SVG for vector artwork.

## Local preview

With Node.js 24 installed, run:

```sh
npm install
npm run dev
```

Open http://127.0.0.1:4173. The local server supports production page links, applies deployment security headers, and runs the collection API. Refresh after editing HTML, JavaScript or CSS. Rebuild with `npm run build` after changing media. `npm run preview` starts the same local server. Local collections use the private, Git-ignored `.local-data/mayfair.sqlite` file. The server listens only on this computer. Python is not required.

For a local preview of the full site, use the Hostinger instructions. Production runs server.js and serves media from dist/assets.

## Favourites and visitor details

Before opening a floor plan, visitors see a compact name/mobile form with a fixed +91 prefix and 4–3–3 number spacing. Shared browser/API rules require a 10-digit Indian mobile starting with 6–9 and reject repeated digits/blocks and obvious dummy sequences. Names accept Unicode letters and ordinary name punctuation. These checks cannot verify phone ownership; OTP verification is not enabled. The popup shows only name, mobile number and Explore; creating favourites does not request a callback. Matching SVG heart buttons add or remove available homes from Favourites. The Favourites entry sits immediately left of the collapse control on each panel. A private HttpOnly cookie remembers the browser for 90 days. This is a browser shortlist, not cross-device account access. “Favourites” lets visitors review saved homes or delete their contact details, favourites and visit records. Opening and closing animations honour reduced-motion preferences.

Production uses the dedicated Hostinger MySQL database. The Node preview uses local SQLite. Keep all credentials outside Git.

The owner dashboard at /admin provides visitor reports and exports. Use /team to issue individual accounts for /crm. Hostinger does not provide city or country data in this setup.

Registration has a per-process throttle. Review edge rate limits and the visitor notice before running campaigns.

## Changing the immersive tour

Edit `mayfairInteriorTour` at the top of `src/js/plan-data.js`. If the replacement uses a different provider/origin, update `frame-src` and the sensor/fullscreen origins in `server/headers.json` too. Rebuild and deploy after changing it.

## Private admin dashboard

Open `/admin` and sign in with the configured admin password. The dashboard supports name/mobile search, visitor totals, current favourite units, checked floors, click counts, active time, browser/device, approximate location and detailed per-visitor activity and favourite history. Export Excel downloads four sheets: Visitors, Activity, Favourite history and Legacy visits. Detail sheets include visitor name/mobile for easy filtering. Exports respect the current search, preserve phone numbers as text, and use UTC timestamps. Overview pages show 50 visitors; exports allow up to 10,000 matching visitors and the hosting response-size limit. Narrow the search if an export exceeds these limits.

Store ADMIN_PASSWORD_HASH in the Hostinger server environment. Keep the owner password private. See HOSTINGER.md for the local credential handoff.

Every admin API request and Excel export requires server-side authentication. The `/admin` HTML is only a public login shell; it contains no visitor records. Dashboard/API responses are not cached, and search/detail content is inserted as plain text. Admin session hashes and login counters are never exported. The admin password and database URL must stay out of public files.

## Dimension display modes


