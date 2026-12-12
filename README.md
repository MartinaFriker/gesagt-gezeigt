# Gesagt – gezeigt

Web-App für Lehrpersonen: Einen Satz sprechen (oder eintippen), die App zeigt ihn als Reihe von
Piktogrammen (ARASAAC und BildWort). Die Lehrperson prüft und korrigiert die Bilder und zeigt das Gerät dann dem Kind.

- Live: https://martinafriker.github.io/gesagt-gezeigt/
- Wortstufen 1–3 (wichtige Wörter bis Wort für Wort), eigene Fotos, Schnellsätze
- Gelernte Korrekturen (auch Mundart) bleiben auf dem Gerät
- Kein Server, keine Konten; die Spracherkennung übernimmt der Browser

## Entwicklung

```bash
npm test            # Logik-Tests (node --test)
python3 -m http.server 8646
```

Bei jeder Veröffentlichung `VERSION` in `sw.js` erhöhen, damit installierte Geräte die neue Version laden.

## Lizenzen der Piktogramme

Piktogramme: Sergio Palao. Herkunft: ARASAAC (https://arasaac.org). Lizenz: CC BY-NC-SA.
Eigentum: Gobierno de Aragón (Spanien).

Weitere Piktogramme: BildWort, https://symbole.urff.app. Lizenz: CC BY 4.0
(https://creativecommons.org/licenses/by/4.0/). Die Bilder werden unverändert verwendet.
