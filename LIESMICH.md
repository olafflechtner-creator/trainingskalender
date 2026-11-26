# Trainingskalender-App

Installierbare Web-App (PC und Handy) für den Trainingsplan bis zur Salzkammergut Trophy 2027.

- `vorlage.html`: Aussehen und Funktionen der App
- `build.js`: setzt die App aus `../trainingskalender.html` (Plan) und `../plan_tage.json` (Kohlenhydrat-Tipps) zusammen und schreibt sie nach `docs/`
- `docs/`: fertige App, wird von GitHub Pages ausgeliefert
- `veroeffentlichen.ps1`: neu bauen und hochladen

## Plan geändert?

1. Im Ordner Trainingsplan: `node plan_export.js`
2. Hier: `.\veroeffentlichen.ps1`

## Installieren

- **PC (Edge oder Chrome):** Adresse öffnen, dann oben „App installieren“ oder in der Adressleiste das App-Symbol anklicken.
- **iPhone (Safari):** Teilen, dann „Zum Home-Bildschirm“.
- **Android (Chrome):** Menü ⋮, dann „App installieren“ bzw. „Zum Startbildschirm hinzufügen“.

Abgehakte Einheiten und die FTP werden nur auf dem jeweiligen Gerät gespeichert.
