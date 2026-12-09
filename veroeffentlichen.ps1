# Baut die Trainingskalender-App neu und lädt sie auf GitHub Pages hoch.
# Nach einer Planänderung in trainingskalender.html: erst "node ..\plan_export.js", dann dieses Skript.
Set-Location $PSScriptRoot
# Erst den Stand von GitHub holen (falls dort etwas geändert wurde)
git pull --ff-only
if ($LASTEXITCODE -ne 0) { Write-Host "git pull hat nicht geklappt. Bitte Claude fragen."; exit 1 }
node build.js
if ($LASTEXITCODE -ne 0) { exit 1 }
git add -A
git diff --cached --quiet
if ($LASTEXITCODE -eq 0) { Write-Host "Keine Änderungen."; exit 0 }
git commit -m "Kalender aktualisiert"
git push
Write-Host "Fertig. Die App holt sich die neue Version beim nächsten Öffnen (mit Internet)."
