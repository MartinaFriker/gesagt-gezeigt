# Gesagt – gezeigt: Design

Stand: 2026-12-05

## Worum es geht

Eine Lehrperson spricht einen Satz ins Smartphone oder Tablet, z. B.
«Nimm dein Heft und setz dich an den Platz». Die App zeigt daraus eine Reihe
ARASAAC-Piktogramme (*nehmen – Heft – sitzen – Platz*). Die Lehrperson prüft
die Bilder kurz, korrigiert falls nötig, und zeigt dann das Gerät dem Schüler
oder der Schülerin.

**Warum:** Schülerinnen und Schüler, die gesprochene Sprache schlecht oder gar
nicht verstehen, bekommen Anweisungen und Mitteilungen der Lehrperson sofort
als Bildsprache, ohne dass die Lehrperson vorher Karten heraussuchen muss.

**Wer bedient was:** Nur die Lehrperson bedient die App. Das Kind schaut nur
die Bilder an und tippt nichts.

## Ziele

- So einfach wie möglich: ein grosser Mikrofon-Knopf, sprechen, die Bilder
  erscheinen.
- Die Spracherkennung beendet die Aufnahme selbst, wenn die Lehrperson
  aufhört zu sprechen.
- Die Lehrperson kann ein falsches Bild antippen und ersetzen oder entfernen.
- Die App merkt sich Korrekturen («poschte» → Bild *einkaufen*) und lernt so
  die Mundart und die Wörter der Lehrperson.
- Ein «Zeigen»-Knopf schaltet auf eine Ansicht nur mit grossen Bildern um,
  die dem Kind gezeigt wird.
- Läuft auf Smartphone und Tablet (iOS/iPadOS Safari, Android Chrome), hoch und
  quer.
- Schweizerdeutsch soll so gut gehen, wie es die eingebaute Erkennung zulässt;
  die gelernten Korrekturen gleichen den Rest aus.

## Nicht-Ziele (für Version 1)

- Keine Sprachausgabe, keine Eingabe durch das Kind.
- Kein Verlauf früherer Sätze, keine Sammlungen oder Tagespläne.
- Keine Konten, keine Synchronisation zwischen Geräten.
- Keine KI- oder Server-Komponente (Weg 2 und 3 sind bewusst zurückgestellt).
- Kein App-Store-Paket (zuerst als Web-App; eine native Hülle wie beim
  Sprechbrett ist später möglich).

## Anti-Ziele (wäre ein Misserfolg, auch wenn es technisch läuft)

- Das Kind sieht Bilder, die die Lehrperson nicht geprüft hat. Die
  Kind-Ansicht erscheint nur über den «Zeigen»-Knopf.
- Die Bedienung braucht Erklärung, Menüs oder viele Einstellungen.
- Korrigieren dauert länger als den Satz einfach neu zu sprechen.
- Die Bilder sind auf dem Handy zu klein, um sie auf Armlänge zu erkennen.

## Rahmenbedingungen

- **ARASAAC:** Bilder über die öffentliche API (`api.arasaac.org`,
  deutsche Suche) und `static.arasaac.org`. Lizenz CC BY-NC-SA: Die App ist
  gratis und nennt in einem «Info»-Bereich Urheber (Sergio Palao), Eigentümer
  (Gobierno de Aragón) und Lizenz.
- **Spracherkennung:** Web Speech API (`SpeechRecognition` /
  `webkitSpeechRecognition`). Die Aufnahme geht dabei je nach Browser an Apple
  oder Google; die App selbst speichert und sendet keine Aufnahmen. Das steht
  kurz in der Info.
- **Risiko iOS:** Ob die Erkennung funktioniert, wenn die App vom
  Home-Bildschirm aus (Standalone-Modus) gestartet wird, ist auf iPadOS 17.7
  (Martinas iPad) zuerst zu prüfen. Falls nicht: Die App funktioniert auch im
  normalen Safari-Tab, und es gibt immer ein Textfeld als Ausweg, in das man
  mit der Diktier-Taste der iOS-Tastatur sprechen kann.
- **Internet nötig** für Erkennung und Bildersuche. Bereits geladene Bilder
  werden zwischengespeichert.
- Wie beim Sprechbrett: reine Web-App ohne Framework (HTML, CSS,
  JavaScript-Module), Tests mit `node --test`, Service Worker mit `VERSION`,
  veröffentlicht über GitHub Pages.

## Vorgehen (Approaches)

Erwogen wurden drei Wege:

1. **Alles im Browser** – eingebaute Spracherkennung, eigene Wortaufbereitung
   (Füllwörter weg, Grundform), ARASAAC-Suche, lernende Korrekturliste.
   Gratis, kein Schlüssel, einfach zu betreiben; anfangs ungenauer bei
   Grammatik und Mundart.
2. **Wie 1 plus KI-Schritt** für die Wortauswahl (z. B. Claude). Viel besser bei
   Mundart und Grammatik, braucht aber Server, API-Schlüssel, kleine Kosten;
   der Text verlässt das Gerät.
3. **Eigenes Schweizerdeutsch-Erkennungsmodell auf einem Server.** Beste
   Mundart-Erkennung, aber Hosting, Kosten und Tonaufnahmen auf dem Server.

**Gewählt: Weg 1** (Martina, 2026-12-05). Weg 2 wird nur nachgerüstet, wenn die
Erkennung im Alltag zu oft danebenliegt. Der Aufbau soll den Austausch der
Wortaufbereitung später erlauben (eine Funktion «Satz → Begriffe»).

## Bedienung

### Hauptansicht (Lehrperson)

```
┌──────────────────────────────────────┐
│  «nimm dein Heft und sitz an Platz»  │  ← erkannter Text, klein, antippbar
│                                      │
│  ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐ │
│  │ Bild │ │ Bild │ │ Bild │ │ Bild │ │  ← Bildreihe, Satzreihenfolge
│  │nehmen│ │ Heft │ │sitzen│ │ Platz│ │
│  └──────┘ └──────┘ └──────┘ └──────┘ │
│                                      │
│        [ 🎤 ]           [ Zeigen ]   │  ← grosser Mikrofon-Knopf
└──────────────────────────────────────┘
```

- **Mikrofon antippen** → Knopf pulsiert, erkannter Text erscheint schon
  während des Sprechens. Die Erkennung stoppt bei einer Sprechpause von selbst;
  nochmals Antippen stoppt sofort. Danach erscheinen die Bilder.
- Ein neuer Satz ersetzt den alten.
- **Bild antippen** → Auswahlfenster: weitere ARASAAC-Treffer zum Wort, ein
  Suchfeld für ein anderes Wort, «Bild entfernen». Die Wahl wird in der
  Korrekturliste gespeichert.
- **Wort ohne Treffer** → Karte mit dem Wort und einem «?»; antippen öffnet
  dasselbe Auswahlfenster.
- **Erkannten Text antippen** → Text lässt sich bearbeiten oder eintippen
  (auch als Ausweg, wenn die Erkennung nicht verfügbar ist); «Fertig»
  erzeugt die Bilder neu.
- **«+» am Ende der Bildreihe** → Bild über die Suche hinzufügen (für ein
  Wort, das weggelassen wurde). Eigene Entscheidung, nicht ausdrücklich
  besprochen.
- «Bild entfernen» wird ebenfalls gelernt: Das gesprochene Wort wird danach
  immer weggelassen. Gelernt wird jeweils für die gesprochene Wortform.
- Die Bilder werden so gross wie möglich dargestellt; bei vielen Begriffen
  brechen sie in mehrere Zeilen um.

### Zeigen-Ansicht (für das Kind)

- Ganzer Bildschirm, nur die Bilder (mit Wort darunter), so gross wie möglich,
  heller ruhiger Hintergrund, keine Knöpfe ausser einem kleinen «Zurück» für die
  Lehrperson.
- Passt sich hoch/quer an.

### Einstellungen (klein, über ein Zahnrad)

- Erkennungssprache: «Deutsch (Schweiz)» (Standard) oder «Deutsch
  (Deutschland)».
- Wörter unter den Bildern anzeigen: ein/aus (Standard: ein).
- Gelernte Wörter ansehen und einzeln löschen.
- Info: ARASAAC-Lizenz, Hinweis zur Spracherkennung.

## Satz → Bilder

1. Text normalisieren (Kleinschreibung für den Vergleich, Satzzeichen weg).
2. **Korrekturliste zuerst:** Gelernte Einträge können auch mehrere Wörter
   umfassen («go poschte» → *einkaufen*); längster Treffer gewinnt.
3. **Füllwörter weglassen:** Artikel, Konjunktionen, Hilfsverben, Partikeln
   (der, die, das, ein, und, halt, mal, bitte …), auch gängige Mundart-Formen
   (de, d, es, gsi …). **Behalten:** Verneinung («nicht», «kein») und
   Fragewörter, weil sie den Sinn verändern. Persönliche Fürwörter (ich, du,
   wir …) fallen in Version 1 weg; bei Bedarf fügt die Lehrperson sie mit «+»
   hinzu (eigene Entscheidung).
4. **Grundform finden:** kleine eingebaute Tabelle für häufige unregelmässige
   Verben und Schulwörter (ist → sein, gegangen → gehen, nimm → nehmen …),
   dazu einfache Endungsregeln (-st, -t, -en, ge-…-t). Die Kandidaten werden der
   Reihe nach gesucht.
5. **ARASAAC-Suche** pro Begriff (`bestsearch`, dann `search`); erster Treffer
   wird angezeigt, die weiteren stehen im Auswahlfenster bereit. Mehrwortbegriffe
   von ARASAAC (z. B. «Zähne putzen») werden zuerst versucht, wenn zwei
   benachbarte Wörter passen.
6. Ergebnisse der Suche werden auf dem Gerät zwischengespeichert.

## Was dem Builder überlassen ist

- Genaue Füllwort- und Grundform-Listen (mit Tests auf typische
  Lehrpersonen-Sätze, Hochdeutsch und Mundart).
- Speicherort (localStorage oder IndexedDB) und Caching-Strategie.
- Farben, Schrift, Icon, App-Name-Darstellung (ruhig, kindgerecht, gute
  Kontraste).
- Wie viele Treffer das Auswahlfenster zeigt.

## Ablieferung

- Neues Repo `~/checkouts/gesagt-gezeigt`, öffentlich auf GitHub,
  live über GitHub Pages.
- Erster Schritt der Umsetzung: kurzer Test auf Martinas iPad, ob die
  Spracherkennung vom Home-Bildschirm aus läuft.
