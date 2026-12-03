# WHOOP Briefing

Web-App fürs iPhone: Morgen- und Abend-Briefing aus WHOOP-Daten als Push-Nachricht, plus Dashboard.
Läuft komplett auf Netlify (Functions + Blobs + Scheduled Functions), kein Laptop nötig.

## Netlify-Umgebungsvariablen
- `WHOOP_CLIENT_ID`, `WHOOP_CLIENT_SECRET` – aus dem WHOOP Developer Dashboard
- `APP_PIN` – frei wählbare PIN, schützt deine Daten

## WHOOP Redirect URI
`https://<deine-seite>.netlify.app/api/callback` im WHOOP Developer Dashboard eintragen.

## Zeitplan
- Morgens: alle 15 Min zwischen 5 und 12 Uhr geprüft, Push sobald die Recovery da ist
- Abends: 21:17 Uhr (Berlin)

Test der Briefing-Logik: `node test/run.mjs`
