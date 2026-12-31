# Security and deployment

This viewer has public static images and a server-side collection API. The name/mobile popup creates a browser shortlist; it does not verify phone ownership or make images private. Its HttpOnly, SameSite cookie is an opaque random session token; only a SHA-256 token hash is stored in the database. Sessions expire after 90 days. Never expose submitted phone numbers or all visitor records through a public API.

## Protections included

- Hostinger runs the Node service. Express serves public pages, scripts and media from allowlisted paths. Keep credentials and local databases outside the upload.
- `.env` variants and private key files are ignored by Git and deployment uploads. Ignore rules do not remove previously committed secrets. If a real secret is ever committed, revoke/rotate it and remove it from history as appropriate.
- No credentials should be placed in HTML, JavaScript, CSS, URLs, or images. Moving a secret into a frontend environment variable does not hide it; any future service credential belongs on a server or in the hosting secret store.
- URL inputs are reduced to known floors, residence modes, areas, lighting modes, and measurement units. UI text uses `textContent`; HTML injection APIs and inline script handlers are not used.
- The response policy permits only local scripts/styles/media/fonts, blocks plugins and unwanted framing, and allows the immersive frame only from `https://tour.panoee.net`. Sensor access is limited to the viewer and that tour origin; camera, microphone, geolocation, payment, and USB access are disabled.
- The immersive iframe is unloaded on close. Its provider is an external service and controls its own application and network requests.
- No permissive CORS headers are set. Collection mutations require a matching Origin, JSON requests, a size limit, and a valid session for favourite changes. Database queries use bound parameters. No phone or connection secret is included in the client profile. CORS does not make public static assets private.
- HTTPS deployments receive HSTS. The HTTP loopback preview deliberately omits HSTS.

## Production rate limiting

The API has a per-process throttle. Review Hostinger edge protection separately from the application limits.

Monitor shared IPs and normal browsing traffic before applying network limits. Keep owner and sales access separate and verify session revocation after staff changes.



## Verification

Run `npm run build`, then `npm run preview`. Verify floor selection, residence labels and areas, duplex switching, fullscreen controls, image viewing and the external immersive tour in a browser before deployment.

## Admin access

`/admin` is backed by `/api/admin`. The password hash is stored only in server configuration (`ADMIN_PASSWORD_HASH`), using salted scrypt; constant-time comparison is used for the derived key. Admin sessions are stored as token hashes in `mayfair_admin_sessions` and expire after eight hours. The current password hash fingerprint is checked on every request, so rotating the password invalidates old sessions. Login attempt counters in `mayfair_admin_limits` are persistent across function instances. Mutation requests require a matching Origin and JSON login requests have a size limit. No visitor data or exports are returned before authentication. Excel exports use text values rather than formulas for submitted data.
