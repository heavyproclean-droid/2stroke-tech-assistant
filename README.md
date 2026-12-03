# 2-Stroke Tech Assistant

A local-first, installable web app for two-stroke equipment troubleshooting and repair records.

## Start using it

1. Extract this project folder.
2. Open PowerShell or a terminal in the extracted folder.
3. Start the included local web server with Node.js 18 or newer:

   ```sh
   npm start
   ```

   On this Windows setup, if `node` is not on PATH, run:

   ```powershell
   & 'C:\Program Files\nodejs\node.exe' .\dev-server.mjs
   ```

   Python 3 also works: `py -m http.server 8000` (or `python -m http.server 8000`).
4. Open <http://localhost:8000> in a current browser.
5. Use **Equipment** to add a unit. Arrival notes and photos are optional; save the unit even if you have no photos, then start diagnosis.
6. To test multiple equipment records, open **Settings** and enable **owner/test access on this device**. It is a local test switch, not an account or subscription.
7. Add diagnosis photos in **Diagnosis**. In **Service Records**, save repair progress, before/after photos, parts, checks, test results, and the final outcome.

Stop the server with Ctrl+C in its terminal window. Keep the same browser and localhost address to return to the same local records.

## Saved records and photos

Equipment profiles, diagnostic sessions, repair history, technical references, and research records are stored in IndexedDB in the current browser profile. Photos are resized to fit within 1500 pixels and saved with their intake, diagnosis, or repair record. Each record accepts up to eight photos. The **Export backup** action includes photos and saved records; backups can become large.

The app does not have sign-in or cloud sync. Records stay in that browser on that device. Export backups regularly and restore a backup when moving to another device. Clearing browser storage removes the app's local records.

## Verified repair knowledge

The searchable **Verified repair knowledge** list uses only completed repair records that include a confirmed finding, at least one test result, a repair outcome, and a named verifier. Draft or incomplete records stay in repair history and are not treated as reusable verified findings.

## Automated checks

Install Node.js 18 or newer, open a terminal in this folder, and run:

```sh
npm test
```

There are no package dependencies to install. This project has no separate build step; `npm start` serves the static app files.

## Offline use

After the app loads once from its local server, the service worker caches the app shell for offline use. IndexedDB data remains on the same browser and device.
