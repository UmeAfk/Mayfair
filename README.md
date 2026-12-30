# YetBuilt · Mayfair

An interactive architectural presentation for Mayfair. Visitors can select a floor, inspect the plan, browse cutsections and interiors, and open immersive views.

## Pages

- `/` — building and floor selection
- `/floor-plan` — floor layout and area details
- `/gallery` — cutsections, interiors, and the immersive interior tour

Vercel serves the extensionless page URLs and redirects the `.html` versions.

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

Vercel runs `node tools/build.mjs` for the static `dist/` site and deploys `api/curation.js` as a server function. The build copies the three pages plus allowed scripts, styles, fonts, and media. Private database files and environment files are excluded. See [SECURITY.md](SECURITY.md) for deployment security settings.

## Favourites and visitor details

Before opening a floor plan, visitors see a compact name/mobile form with a fixed +91 prefix and 4–3–3 number spacing. Shared browser/API rules require a 10-digit Indian mobile starting with 6–9 and reject repeated digits/blocks and obvious dummy sequences. Names accept Unicode letters and ordinary name punctuation. These checks cannot verify phone ownership; OTP verification is not enabled. The popup shows only name, mobile number and Explore; creating favourites does not request a callback. Matching SVG heart buttons add or remove available homes from Favourites. The Favourites entry sits immediately left of the collapse control on each panel. A private HttpOnly cookie remembers the browser for 90 days. This is a browser shortlist, not cross-device account access. “Favourites” lets visitors review saved homes or delete their contact details, favourites and visit records. Opening and closing animations honour reduced-motion preferences.

Live storage uses the free Neon PostgreSQL resource `mayfair-collections`, connected to the Vercel project. `DATABASE_URL` is a server-side Vercel environment variable; never put it in frontend code or commit it. Tables initialise on first API use. Local development uses SQLite unless a `DATABASE_URL` is explicitly supplied through the environment or an ignored `.env.local` file.

The database tables are `mayfair_visitors` (name, phone, callback choice, consent version/time and initial context), `mayfair_favourites` (saved units), and `mayfair_visits` (plan visits and context). Context includes browser user agent, language, timezone, screen size, visit time, selected floor/unit and approximate city/region/country from Vercel. Exact location is not requested. Raw IP addresses are not stored in these tables. Visitors receive their own name and favourite unit numbers, never a list of contacts. Review/export records in the Neon SQL editor through Vercel → Storage → mayfair-collections; database credentials stay private.

Registration has a basic per-instance throttle. Configure an edge rate-limit rule for `/api/curation` in Vercel Firewall for stronger protection against distributed submissions. Current submissions record the versioned data-use notice accepted through the submit action and set `callback_requested` to 0; older records preserve any earlier callback choice. Do not treat a collection submission as callback permission.

## Changing the immersive tour

Edit `mayfairInteriorTour` at the top of `src/js/plan-data.js`. If the replacement uses a different provider/origin, update `frame-src` and the sensor/fullscreen origins in `vercel.json` too. Rebuild and deploy after changing it.

## Private admin dashboard

Open `/admin` and sign in with the configured admin password. The dashboard supports name/mobile search, visitor totals, current favourite units, checked floors, click counts, active time, browser/device, approximate location and detailed per-visitor activity and favourite history. Export Excel downloads four sheets: Visitors, Activity, Favourite history and Legacy visits. Detail sheets include visitor name/mobile for easy filtering. Exports respect the current search, preserve phone numbers as text, and use UTC timestamps. Overview pages show 50 visitors; exports allow up to 10,000 matching visitors and the hosting response-size limit. Narrow the search if an export exceeds these limits.

`ADMIN_PASSWORD_HASH` is a sensitive Production environment variable in Vercel, containing a random-salt scrypt hash (N=32768, r=8, p=1, 64-byte key). The original password is not in the repository or frontend. Local configuration uses the same variable in ignored `.env.local`. Admin sessions use random tokens in HttpOnly, SameSite=Strict cookies (Secure in production), expire after eight hours, and are revoked on logout. Changing the hash invalidates existing sessions. Persistent database counters allow five attempts per IP per 15-minute bucket, with a global limit of 30; these counters are shared between function instances. A four-digit password remains a low-entropy credential, so use a longer password if you need stronger protection.

Every admin API request and Excel export requires server-side authentication. The `/admin` HTML is only a public login shell; it contains no visitor records. Dashboard/API responses are not cached, and search/detail content is inserted as plain text. Admin session hashes and login counters are never exported. The admin password and database URL must stay out of public files.

## Dimension display modes


