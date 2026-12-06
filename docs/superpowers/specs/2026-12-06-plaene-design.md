# Gesagt – gezeigt: Zuerst – dann, Ablaufplan, Alternativplan

Erweiterung von `2026-12-05-gesagt-gezeigt-design.md`. Mit Martina besprochen und
freigegeben am 2026-12-06.

## Worum es geht

Die Lehrperson spricht neben einfachen Sätzen auch kleine Pläne für das Kind:
was zuerst und was danach kommt, einen Ablauf zum Abhaken und einen
Alternativplan, also einen roten und einen grünen Weg für eine schwierige
Situation. Vorbild für den Alternativplan ist Martinas Bild
(«Ferien»): links ein graues Feld mit der Situation, zwei Pfeile nach rechts,
oben rote Felder, unten grüne Felder.

## Entscheidungen von Martina

- Es gibt drei neue Funktionen neben «Sätze gespeichert»: **Zuerst – dann**,
  **Ablaufplan** (zum Abhaken) und **Alternativplan**.
- «Schnellsätze» heisst neu **«Sätze gespeichert»**. Beim Stern steht
  **«Satz speichern»**. (Erledigt.)
- **Zuerst – dann:** Es gibt nur zwei Bilder, mit einem Pfeil vom linken zum
  rechten.
- **Alternativplan:**
  - Die App nimmt eine ganze Aussage entgegen, z. B. «Wenn es zu laut ist im
    Zimmer, ist der rote Weg schreien und wegrennen, der grüne Weg Gehörschutz
    anziehen».
  - Der rote Weg ist oben, der grüne unten.
  - Ganz rechts sitzt auf dem letzten Bild ein rundes Smiley, kein eigenes
    Feld: traurig beim roten Weg, lachend beim grünen.
- **Ein Bild pro Feld**, darunter der Teilsatz.
- **Die Ausgangssituation ist kurz**, z. B. «zu laut».

## Vorschläge, die Martina angenommen hat

- Die Auswahl der Funktion ist eine Umschalt-Reihe direkt über der unteren
  Leiste: «Bildreihe | Zuerst – dann | Ablaufplan | Alternativplan». Unten
  links wäre auf dem Handy zu wenig Platz für vier Knöpfe mit Schrift.
- Man spricht die ganze Aussage auf einmal; die App teilt sie an
  Schlüsselwörtern in Felder auf.
- Das Bild eines Felds sucht die App so: zuerst die ganze Wendung, dann das
  Namenwort, dann das Tun-Wort. Antippen eines Felds: Bild wechseln oder Text
  ändern.
- Wortstufen gelten in den Plänen nicht; unter dem Bild steht der ganze
  Teilsatz.
- «Satz speichern» und «Sätze gespeichert» funktionieren auch für Pläne; ein
  gespeicherter Plan öffnet sich in seiner Funktion.
- **Zuerst – dann** teilt an «zuerst» und «dann». Fehlt ein Teil, bleibt das
  Feld leer mit «?».
- **Ablaufplan** teilt an «dann», «danach», «zum Schluss» und an Kommas. In der
  Zeigen-Ansicht hakt Antippen einen Schritt ab: grau mit grünem Häkchen,
  nochmals antippen macht es rückgängig.
- **Alternativplan** teilt an «wenn», «roter Weg» und «grüner Weg»; innerhalb
  eines Wegs an «und», «dann» und Kommas.
- Die Ausgangssituation wird gekürzt: Füllwörter, Begleiter, Hilfsverben und
  Personen fallen weg, ebenso eine Ortsangabe am Schluss («im Zimmer»).

## Vorgehen (Approaches)

- **Gewählt: im bestehenden PWA-Code**, ohne neue Abhängigkeiten. Ein reines
  Modul teilt Text in Pläne und wählt Bilder (mit `node --test` geprüft); ein
  Anzeige-Modul zeichnet die drei Pläne für Lehrperson und Kind.
- Verworfen: jedes Feld einzeln einsprechen. Martina will eine ganze Aussage
  sprechen; einzelne Felder lassen sich aber per Antippen korrigieren.
- Verworfen: mehrere Bilder pro Feld. Martina hat «ein Bild pro Feld» gewählt.

## Dem Builder überlassen

- Genaue Schlüsselwörter für Mundart («zerscht», «dänn», «rote Wäg»).
- Farben und Grössen; die Farben folgen Martinas Bild (rot, grün, grau).
- Ob ein abgehakter Schritt gespeichert wird: nein, Häkchen gelten nur bis zum
  nächsten Plan.
