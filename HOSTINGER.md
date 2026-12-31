# Mayfair on Hostinger

## Hosting handoff

Mayfair runs at https://mayfair.vastuchitra.com on Hostinger Node 24 with a dedicated MySQL database.

Hostinger automatically builds and deploys every push to `main` in [UmeAfk/Mayfair](https://github.com/UmeAfk/Mayfair). Use a separate branch for work in progress. Run `npm run build` and `npm test` before merging. Check the commit and build status in Mayfair's Hostinger deployment history, then verify the tour and admin login.

Keep production secrets in Hostinger's environment settings. Database schema changes require a separate migration. To roll back a code change, revert the offending commit and push the revert to `main` after checking database compatibility.

The registrar delegates DNS to Hostinger. Add project subdomains in the existing Hostinger zone.

## Project launch

- The project hostname is mayfair.vastuchitra.com. Repeat with a unique prefix for every project. A client can own multiple projects. Keep a private inventory mapping client, project, hostname, deployment, database, database user, backup owner and enabled services. hPanel controls actual website directories. Each project has its own assets under its site and a separate managed database outside the public files. Never upload SQL exports or secrets to public_html.
- Use one Node.js website per project. Check the account's Node app quota before rolling out multiple projects. Use Node 24, npm ci, npm run build, entry server.js, start command npm start. Deploy the application root with its runtime dependencies and server/headers.json. Upload only application files. Exclude .env*, .git, .local-data, node_modules and test data. A static upload of dist alone cannot serve the API. Media currently ships in the project build.
- In hPanel create a fresh MySQL database and unique password for its own user. The application creates the schema from server/mysql.sql on first use. Alternatively import it once into the empty database before starting the app. No legacy test data import. Verify the view, indexes and foreign keys. Where grants are available restrict the runtime user to SELECT, INSERT, UPDATE and DELETE on this database only. Leave remote MySQL access disabled. Host is 127.0.0.1, port 3306. Use an independent backup and test restores. Never reuse an owner hash, database password or sales login across projects.
- Set server environment values in hPanel and restart. Keep credentials out of Git, chat and public JS. Do not set YB_PREVIEW or MAYFAIR_LOCAL_DB in production.

| Setting | Value |
| --- | --- |
| NODE_ENV | production |
| SITE_ORIGIN | https://mayfair.vastuchitra.com with no trailing slash, adjusted to the confirmed host |
| MYSQL_DATABASE, MYSQL_USER, MYSQL_PASSWORD | Full project-specific values from hPanel |
| ADMIN_PASSWORD_HASH | Run npm run owner-key privately on your computer. Save the generated password in a password manager and paste only the full scrypt hash here. The former PIN is rejected. |
| CRM_FIELDS | name,phone,clicks,favourites or a subset. Also supports seconds and registered. Omit to disable sales access. |
| UE_URL, HERITAGE_URL | Optional public HTTPS destinations. Never put private tokens here. Omit to hide the respective cards. |

- Point the project hostname at the exact record target Hostinger provides, issue its SSL certificate and enforce HTTPS at the edge. Confirm that the proxy preserves the public Host header. Keep API, CRM and admin responses out of CDN caches. Set edge abuse limits on sign-in and registration. Verify actual limits with normal team traffic.
- / is the project hub. /interactive-web/ runs the browser tour. /ue-archviz and /heritage redirect to the enabled destinations. Unreal streaming requires its own running GPU streaming service. Check provider access controls. Hostinger serves the landing page.
- Sign in at /admin and open Sales team or /team. Create one ID at a time, e.g. sales-01 through sales-07. Share each generated password privately with the assigned person. Revoke a lost login and create a replacement. Each ID sees the same opted-in project leads and allowed fields. There is no individual lead assignment. The browser CRM at /crm is separate from the existing Windows CRM.
- Verify sign-in, consent on and off, favourite changes, click totals, analytics, dimensions, PDF and Excel, session revocation and visitor deletion. The npm postbuild step refreshes DB-IP City Lite outside dist on each deployment. Redeploy monthly for updated data. Keep the Hostinger loopback proxy and its overwritten X-Real-IP header in place. Missing or nonpublic addresses leave location blank. Review retention, privacy wording, contact details, hosting access and backups before collecting real leads.

## Local verification

Run npm ci, npm run build and npm test. To preview the hub in PowerShell use the commands below. The preview uses a separate local SQLite file and binds to loopback. Set ADMIN_PASSWORD_HASH in the local shell with a disposable owner hash if testing the team tools. Use single quotes around the hash to preserve dollar signs.

~~~powershell
$env:YB_PREVIEW='1'
$env:CRM_FIELDS='name,phone,clicks,favourites'
npm start
~~~

Open http://127.0.0.1:4180/. For database integration tests provision an empty disposable loopback database named yb_test_ followed by random lowercase hex digits. Import server/mysql.sql and set DB_ENGINE=mysql, YB_TEST_MYSQL=1, MYSQL_DATABASE, MYSQL_USER, MYSQL_PASSWORD and optional MYSQL_PORT for that test instance only. Run node --test tests/api.test.cjs. Never run integration tests against client data.
