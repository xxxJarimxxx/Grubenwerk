# Grubenwerk – Glück auf!

Ein Mining-Spiel im Browser mit HTML, JavaScript und Canvas, gebaut Abend für Abend.
Ein kleiner Bergmann gräbt sich immer tiefer in die Erde, bringt seine Funde nach oben und kauft bessere Werkzeuge.

Zum Spielen `index.html` im Browser öffnen. Es wird nichts installiert.

## Dateien
- `index.html`: die Seite
- `css/style.css`: Aussehen von Leiste, Anzeigen und Knöpfen
- `js/`: der Spielcode, die Übersicht steht oben in `js/daten.js`

## Stand
- Abend 1: Welt aus Blöcken in Abschnitten von 32 Zeilen, die erst beim Hinschauen entstehen; Zufall mit Samen (gleiche Weltnummer = gleiche Welt); Gras, Erde, Stein, Kohle, Kupfer, Zinn ab 20 m; Felswand links und rechts mit Tiefenmarken; Himmel mit Sonne, Hügeln und Wolken; Kamera mit Ziehen, Mausrad, zwei Fingern und Pfeiltasten; Tiefenanzeige mit tiefstem Blick; Block unter Maus oder Finger wird angezeigt
- Abend 2: Bergmann mit gelbem Helm und Grubenlampe; Laufen, Springen, Schwerkraft, Zusammenstöße mit Blöcken (erst waagerecht, dann senkrecht); kleine Mulden in der Wiese; Kamera folgt weich, nach dem Ziehen 3 Sekunden freie Sicht; Pfeiltasten, A/D, W oder Leertaste; runde Fingertasten auf dem Handy; Tiefe und Rekord des Bergmanns in der Leiste
- Abend 3: Spitzhacke mit Haltbarkeit 10 Blöcke, Stärke und Stufe; graben seitlich (gegen die Wand laufen), nach unten (Pfeil runter, S oder Fingertaste) und schräg nach unten, oder Block neben dem Bergmann antippen und halten; Blöcke haben Härte × 3 Lebenspunkte und bekommen 1 bis 3 Risse; Hacke schwingt, Krümel fliegen; zu harte Blöcke und die Felswand: „Kling!“ mit Funken; stumpfe Hacke macht „tock“; Hackenanzeige oben links mit 10 Kästchen; Meldungen; Schleifstein neben dem Schild schärft die Hacke (bis der Schmied kommt); Seil hochziehen, wenn man mit stumpfer Hacke unten feststeckt (bis es Leitern gibt)
- Abend 4: Rucksack mit 8 Plätzen zu je 10 Stück; abgebaute Blöcke lassen Brocken fallen, die hüpfen und in den Rucksack fliegen (Stein manchmal, Erze immer, Erde nie); „+1 Kohle“ schwebt hoch, Rucksackleiste unten zeigt den Inhalt; voller Rucksack: Brocken bleibt blinkend liegen und wird später eingesammelt; Erze glitzern; Eisen ab 40 m (noch zu hart für die Alte Hacke); Startfehler behoben, bei dem der Bergmann auf dem Handy im Boden stecken konnte
- Abend 5: Dorf an der Oberfläche mit Händler (links) und Schmied (rechts) auf gemauertem Fundament; vor der Tür erscheint „Zum Händler“ / „Zum Schmied“ (oder Taste E); der Händler kauft den Rucksack für Münzen (einzeln oder alles), der Schmied schärft kostenlos und verkauft Kupferhacke (25), Zinnhacke (80) und Eisenhacke (200); Hacken stehen als Tabelle in daten.js, der Hackenkopf hat die Farbe der Hacke; Münzen in der Leiste; Seil hochziehen auch bei vollem Rucksack; der Schleifstein ist weg
- Abend 6: Leitern beim Schmied (2 Münzen, einzeln oder 10 Stück); Baumenü unten rechts (einklappbar, auf dem Handy ein runder Leiter-Knopf mit Anzahl); Leiter setzen mit Taste L, Knopf oder Antippen eines freien Felds daneben; an der Leiter keine Schwerkraft, hoch und runter klettern, oben auf der obersten Sprosse kann man stehen; Leiter antippen und halten baut sie wieder ab (zurück in den Vorrat); gegrabene Gänge haben einen dunklen Hintergrund
- Nachtrag Abend 6: Das Seil ist jetzt ein echter Notausgang mit Preis: Wer sich hochziehen lässt, verliert den ganzen Rucksack. Der Knopf fragt vorher nach („Wirklich? Dein Rucksack bleibt unten!“) und muss ein zweites Mal gedrückt werden.
- Nachtrag Abend 6: Jede neue Welt beginnt mit 10 Leitern im Vorrat (START_LEITERN in daten.js).
- Nachtrag Abend 6: Leiterbau zum Einschalten (Taste L oder Knopf im Baumenü, leuchtet grün): Ist er an, setzt der Bergmann unter Tage beim Hochklettern automatisch in jedes freie Feld eine Leiter, bis oben oder bis der Vorrat leer ist. Antippen eines freien Felds daneben setzt weiter einzelne Leitern.
- Abend 7: Gesteinsschichten alle 50 m mit gewellter Grenze (Mutterboden, Lehmschicht, Grauer Fels, Tiefstein, Basalt, Schieferkeller) mit eigener Farbe, Härte 1 bis 6 und eigenen Erzen; Erze sind so hart wie ihr Gestein; neue Erze Silber (ab 60 m), Gold (110 m), Rubin (160 m), Smaragd (210 m); Stahl-, Gold- und Rubinhacke beim Schmied, jede Hacke zeigt, bis zu welcher Schicht sie reicht; Tiefenanzeige mit Schichtname; großer Schichtname beim Eintritt in eine neue Schicht (mit Warnung, wenn die Hacke zu schwach ist); Schichtnamen an der Felswand; Legende zeigt nur entdeckte Blöcke und „? unbekannt“
