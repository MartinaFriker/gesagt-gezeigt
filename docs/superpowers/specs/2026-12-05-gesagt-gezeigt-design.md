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
- **Wortstufen** (Martina, 2026-12-05): Die Lehrperson stellt ein, wie viele
  Wörter als Bild erscheinen – von «nur wichtige Wörter» bis «Wort für Wort».
- **Eigene Fotos** (Martina, 2026-12-05): Für ein Wort kann ein eigenes Foto
  gewählt oder aufgenommen werden (z. B. Namen von Kindern, Schulzimmer).
- **Schnellsätze** (Martina, 2026-12-05): Eine geprüfte Bildreihe lässt sich
  merken und später mit einem Tipp wieder aufrufen, ohne neu zu sprechen.

## Vorbilder

Martina nannte am 2026-12-05 zwei Apps als Vorbild (ohne METACOM):
- **Speech To Symbol** (ARASAAC): Mikrofon → Symbole, Symbol austauschen,
  eigene Bilder, Teilen als PDF/Messenger.
- **Voice2Symbol** (METACOM/PCS): Wort für Wort mit sichtbarer Grammatik,
  Farbrahmen nach Wortart, Einzelsymbol gross per Doppeltipp, Favoriten,
  eigene Fotos, Profile, PIN, Dialogkarten, Übungsmodus.

Übernommen werden die Wortstufen (statt nur «Wort für Wort»), eigene Fotos und
Schnellsätze. Bewusst nicht übernommen (Version 1): Farbrahmen nach Wortart,
Einzelbild gross, Teilen, Profile, PIN (nur die Lehrperson bedient die App),
Dialogkarten, Übungsmodus.

## Nicht-Ziele (für Version 1)

- Keine Sprachausgabe, keine Eingabe durch das Kind.
- Kein automatischer Verlauf früherer Sätze (nur bewusst gemerkte
  Schnellsätze), keine Tagespläne.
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

- **«Merken»** (Stern in der unteren Leiste, aktiv sobald eine Bildreihe da
  ist) → speichert die aktuelle Bildreihe als Schnellsatz, benannt mit dem
  erkannten Text (änderbar).
- **«Schnellsätze»** (Listen-Knopf in der unteren Leiste) → Liste der
  gemerkten Sätze, jeweils mit Mini-Bildern; antippen lädt die Bildreihe,
  Wischen oder Papierkorb löscht. Gespeichert wird die fertige Bildreihe
  (nicht nur der Text), damit sie genau so wiederkommt.
- **Eigenes Foto:** Im Auswahlfenster gibt es «Eigenes Foto» (Kamera oder
  Fotomediathek). Das Foto wird quadratisch zugeschnitten (Mitte), verkleinert
  und nur auf dem Gerät gespeichert; es wird wie eine Korrektur für das Wort
  gelernt.

### Zeigen-Ansicht (für das Kind)

- Ganzer Bildschirm, nur die Bilder (mit Wort darunter), so gross wie möglich,
  heller ruhiger Hintergrund, keine Knöpfe ausser einem kleinen «Zurück» für die
  Lehrperson.
- Passt sich hoch/quer an.

### Einstellungen (klein, über ein Zahnrad)

- Erkennungssprache: «Deutsch (Schweiz)» (Standard) oder «Deutsch
  (Deutschland)».
- Wörter unter den Bildern anzeigen: ein/aus (Standard: ein).
- **Wortstufe** (Standard: Stufe 1):
  - *Stufe 1 – Wichtige Wörter:* Tun-Wörter, Namenwörter, Eigenschaften,
    Zeit- und Ortswörter (auf, unter, neben …), «nicht/kein», Fragewörter.
  - *Stufe 2 – Mehr Wörter:* zusätzlich Personen (ich, du, wir, er, sie …),
    die übrigen Verhältniswörter (in, mit, zu …) und «und/oder/aber».
  - *Stufe 3 – Wort für Wort:* zusätzlich Begleiter (der, die, das, ein,
    mein …) und Hilfsverben (ist, hat, wird …). Nur reine Füllwörter
    («halt», «mal», «gell», «äh») fallen auch hier weg.
  - Findet ARASAAC zu einem Wort der Stufe 2 oder 3 kein Bild, erscheint das
    Wort als reine Textkarte (ohne «?»), weil es kein Fehler ist.
  Stufen-Einteilung der Wörter ist eine eigene Entscheidung (Claude).
- Gelernte Wörter ansehen und einzeln löschen.
- Info: ARASAAC-Lizenz, Hinweis zur Spracherkennung.

## Satz → Bilder

1. Text normalisieren (Kleinschreibung für den Vergleich, Satzzeichen weg).
2. **Korrekturliste zuerst:** Gelernte Einträge können auch mehrere Wörter
   umfassen («go poschte» → *einkaufen*); längster Treffer gewinnt.
3. **Wörter je nach Wortstufe weglassen** (siehe Einstellungen). Jedes
   bekannte kleine Wort gehört zu einer Wortgruppe (Füllwort, Begleiter,
   Hilfsverb, Person, Verhältniswort, Bindewort), auch gängige Mundart-Formen
   (de, d, es, gsi, isch …). **Behalten:** Verneinung («nicht», «kein») und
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
- Speicherort (localStorage; eigene Fotos und Schnellsätze in IndexedDB) und
  Caching-Strategie.
- Farben, Schrift, Icon, App-Name-Darstellung (ruhig, kindgerecht, gute
  Kontraste).
- Wie viele Treffer das Auswahlfenster zeigt.

## Ablieferung

- Neues Repo `~/checkouts/gesagt-gezeigt`, öffentlich auf GitHub,
  live über GitHub Pages.
- Erster Schritt der Umsetzung: kurzer Test auf Martinas iPad, ob die
  Spracherkennung vom Home-Bildschirm aus läuft.
