// Grubenwerk – daten.js
// Einstellungen, Blockarten und der ganze Spielzustand.

// =====================================================================
//  Übersicht der Dateien (werden in dieser Reihenfolge geladen):
//   daten.js            Einstellungen, Blockarten, Spielzustand (diese Datei)
//   welt.js             Zufall mit Samen, Abschnitte, Blöcke lesen und setzen, Weltgenerator
//   welt-zeichnen.js    Blöcke, Erze, Felswand und Abschnittsbilder zeichnen
//   bergmann.js         der Bergmann: Laufen, Springen, Fallen, Zusammenstöße, Zeichnen
//   graben.js           Spitzhacke: zuschlagen, Risse, Haltbarkeit, Härte, Krümel
//   rucksack.js         Brocken, die in den Rucksack fliegen, Rucksack mit Plätzen, Glitzern der Erze
//   dorf.js             das Dorf an der Oberfläche: Händler, Schmied, Münzen, Ladenfenster
//   bauen.js            Leitern und Fackeln setzen und abbauen, das Baumenü
//   licht.js            Dunkelheit, Helmlampe, Fackeln, schon gesehene Blöcke
//   hoehle.js           fallender Kies und Schatztruhen
//   ansicht.js          Kamera, Himmel, Hauptzeichnung draw()
//   anzeige.js          Tiefe, Hacke, Meldungen, Info, Legende
//   steuerung.js        Maus, Finger, Mausrad, Tastatur, Knöpfe
//   start.js            Spielschleife und Start
// =====================================================================
// Die Welt ist ein Raster aus quadratischen Blöcken. Die Spalte heißt x
// (0 = ganz links), die Zeile y. y = 0 ist die Grasnarbe, jede Zeile
// darunter ist ein Meter Tiefe. Über der Grasnarbe (y < 0) ist Himmel.

// ---------- Einstellungen (zum Drehen!) ----------
const BLOCK = 32;              // so viele Pixel ist ein Block breit und hoch
const WELT_BREITE = 48;        // so viele Blöcke ist die Welt breit
const ABSCHNITT_HOEHE = 32;    // so viele Zeilen hat ein Abschnitt
const HIMMEL_HOEHE = 14;       // so viele Blöcke Himmel über der Grasnarbe
const ERDE_DICKE = 3;          // so viele Zeilen Erde unter dem Gras
const MULDEN = 4;              // so viele kleine Mulden hat die Wiese
const MIN_ZOOM = 0.25, MAX_ZOOM = 3;

// ---------- Der Bergmann (zum Drehen!) ----------
const SCHWERKRAFT = 1800;      // so stark zieht es nach unten (Pixel pro Sekunde²)
const MAX_FALLTEMPO = 900;     // schneller fällt er nicht (Pixel pro Sekunde)
const LAUF_TEMPO = 150;        // so schnell läuft er (Pixel pro Sekunde)
const SPRUNG_KRAFT = 400;      // so kräftig springt er ab – reicht für gut einen Block
const KLETTER_TEMPO = 120;     // so schnell klettert er auf Leitern (Pixel pro Sekunde)
const TREPPEN_TEMPO = 1.6;     // auf Treppen läuft er so viel schneller (1.6 = schräg hoch doppelt so schnell wie auf Leitern)
const BERGMANN_BREITE = 20, BERGMANN_HOEHE = 30;   // passt durch einen Gang, der einen Block hoch ist
const START_SPALTE = 24;       // hier steht er zu Beginn

// ---------- Aufzug (Abend 13) ----------
const AUFZUG_SPALTE = 27;      // in dieser Spalte geht der Schacht nach unten, darüber steht der Förderturm
const ABSATZ_BREITE = 3;       // so viele Blöcke breit ist der Absatz links und rechts an jeder Haltestelle unten
// Haltestellen: zeile = die Zeile, in der die Kabine dort steht (-1 = an der Oberfläche)
const HALTESTELLEN = [
  { zeile: -1, name: 'Förderturm' },
  { zeile: 24, name: 'Haltestelle 25 m' }
];
const SCHACHT_UNTEN = 25;      // die unterste Zeile des Schachts (darauf steht die Kabine an der letzten Haltestelle)
// Wie schnell fährt die Kabine? v = Höchsttempo, anfahren = wie schnell sie schneller wird (Pixel pro Sekunde)
const AUFZUG_TEMPI = [
  { name: 'Gemütlich', v: 110, anfahren: 120 },
  { name: 'Flott',     v: 240, anfahren: 300 },
  { name: 'Rakete',    v: 1100, anfahren: 2000, rakete: true }
];
const KABINEN_FARBEN = [
  { name: 'Holz', farbe: '#8a5a32' }, { name: 'Rot', farbe: '#c8402e' }, { name: 'Blau', farbe: '#2f7fd0' },
  { name: 'Grün', farbe: '#3a9a4a' }, { name: 'Gelb', farbe: '#e8b22e' }, { name: 'Lila', farbe: '#8d4fb5' }
];
const BERGMANN_FARBEN = {
  helm: '#f2c230', lampe: '#fff6b0', haut: '#f1c39b', hemd: '#3f6fb0',
  hose: '#5a4632', stiefel: '#2b211a', auge: '#2a1d14'
};

const SCHLAG_PAUSE = 0.28;            // Sekunden zwischen zwei Schlägen

// ---------- Das Dorf an der Oberfläche (zum Drehen!) ----------
const HAUS_BREITE = 5;                // so viele Blöcke breit ist ein Haus
const HAENDLER_SPALTE = 13;           // hier fängt das Haus des Händlers an (links vom Mineneingang)
const SCHMIED_SPALTE = 30;            // hier fängt die Schmiede an (rechts vom Mineneingang)
const SCHMELZE_SPALTE = 0;            // hier fängt die Schmelze an (ganz links am Felsen)
const LAGER_SPALTE = 6;               // hier fängt das Lagerhaus an (links im Dorf)
const SCHNEIDER_SPALTE = 37;          // hier fängt das Haus des Schneiders an (ganz rechts im Dorf)
const LEITER_PREIS = 2;               // so viele Münzen kostet eine Leiter beim Schmied
const START_LEITERN = 50;             // so viele Leitern hat der Bergmann zu Beginn einer Welt
const FACKEL_PREIS = 3;               // so viele Münzen kostet eine Fackel beim Schmied
const START_FACKELN = 5;              // so viele Fackeln hat der Bergmann zu Beginn einer Welt
const HOLZ_PREIS = 2;                 // so viele Münzen kostet ein Stück Holz beim Händler
const START_HOLZ = 10;                // so viel Holz hat der Bergmann zu Beginn einer Welt

// ---------- Licht (zum Drehen!) ----------
const HELL_BIS = 10;                  // bis zu dieser Tiefe (Meter) ist es taghell
const DUNKEL_AB = 30;                 // ab dieser Tiefe ist es ganz dunkel
const FACKEL_RADIUS = 5;              // so viele Blöcke weit leuchtet eine Fackel
const GESEHEN_HELL = 0.22;            // so hell bleiben Blöcke, die man schon einmal gesehen hat
// Die Lampen am Helm. radius = so viele Blöcke weit leuchtet sie. Neue Lampe = neue Zeile.
const LAMPEN = [
  { name: 'Helmlampe',     radius: 3.5, preis: 0 },
  { name: 'Öllampe',       radius: 4.5, preis: 40 },
  { name: 'Grubenlampe',   radius: 6,   preis: 250 },
  { name: 'Kristalllampe', radius: 9,   preis: 1200 }
];

// ---------- Blockarten ----------
// farbe:    Grundfarbe des Blocks (null = unsichtbar)
// sprenkel: Farbe der Erzkörnchen (nur bei Erzen)
// haerte:   wie hart der Block ist (ab Abend 3). Erze sind mindestens so hart wie das Gestein ihrer Schicht.
// wert:     so viele Münzen bringt er beim Händler (ab Abend 5)
// fest:     kann man hindurchlaufen? (ab Abend 2)
// fund:     wie oft der Block einen Brocken für den Rucksack fallen lässt (1 = immer, 0.3 = 30 %)
// ab:       erst ab dieser Tiefe gibt es dieses Erz (Meter)
const LUFT = 0, ERDE = 1, STEIN = 2, KOHLE = 3, KUPFER = 4, ZINN = 5, GRAS = 6, FELSWAND = 7, EISEN = 8,
  FUNDAMENT = 9, LEITER = 10, SILBER = 11, GOLD = 12, RUBIN = 13, SMARAGD = 14,
  LEHM = 15, GRAUFELS = 16, TIEFSTEIN = 17, BASALT = 18, SCHIEFER = 19, FACKEL = 20, KIES = 21, TRUHE = 22,
  KUPFERBARREN = 23, ZINNBARREN = 24, EISENBARREN = 25, SILBERBARREN = 26, GOLDBARREN = 27,
  TREPPE_RECHTS = 28, TREPPE_LINKS = 29, STUETZE = 30, SCHACHT = 31;
const BLOECKE = [
  { name: 'Luft',        farbe: null,      sprenkel: null,      haerte: 0,  wert: 0,   fest: false, fund: 0   },
  { name: 'Erde',        farbe: '#7a5233', sprenkel: null,      haerte: 1,  wert: 0,   fest: true,  fund: 0   },
  { name: 'Stein',       farbe: '#7d7b78', sprenkel: null,      haerte: 1,  wert: 1,   fest: true,  fund: 0.3 },
  { name: 'Kohle',       farbe: '#7d7b78', sprenkel: '#1f1c1a', haerte: 1,  wert: 3,   fest: true,  fund: 1   },
  { name: 'Kupfer',      farbe: '#7d7b78', sprenkel: '#e07a3c', haerte: 1,  wert: 6,   fest: true,  fund: 1   },
  { name: 'Zinn',        farbe: '#7d7b78', sprenkel: '#b9cdd8', haerte: 1,  wert: 9,   fest: true,  fund: 1, ab: 20 },
  { name: 'Gras',        farbe: '#7a5233', sprenkel: null,      haerte: 1,  wert: 0,   fest: true,  fund: 0   },
  { name: 'Felswand',    farbe: '#3d3532', sprenkel: null,      haerte: 99, wert: 0,   fest: true,  fund: 0   },
  { name: 'Eisen',       farbe: '#7d7b78', sprenkel: '#a4482c', haerte: 2,  wert: 15,  fest: true,  fund: 1, ab: 40 },
  { name: 'Fundament',   farbe: '#8d8478', sprenkel: null,      haerte: 99, wert: 0,   fest: true,  fund: 0   },
  { name: 'Leiter',      farbe: null,      sprenkel: null,      haerte: 0,  wert: 0,   fest: false, fund: 0   },
  { name: 'Silber',      farbe: '#7d7b78', sprenkel: '#f4f7fb', haerte: 2,  wert: 30,  fest: true,  fund: 1, ab: 60 },
  { name: 'Gold',        farbe: '#7d7b78', sprenkel: '#f5c542', haerte: 3,  wert: 60,  fest: true,  fund: 1, ab: 110 },
  { name: 'Rubin',       farbe: '#7d7b78', sprenkel: '#e0283f', haerte: 4,  wert: 110, fest: true,  fund: 1, ab: 160 },
  { name: 'Smaragd',     farbe: '#7d7b78', sprenkel: '#2fd07a', haerte: 5,  wert: 180, fest: true,  fund: 1, ab: 210 },
  { name: 'Lehm',        farbe: '#b0714a', sprenkel: null,      haerte: 2,  wert: 1,   fest: true,  fund: 0.3 },
  { name: 'Grauer Fels', farbe: '#666c74', sprenkel: null,      haerte: 3,  wert: 2,   fest: true,  fund: 0.3 },
  { name: 'Tiefstein',   farbe: '#56495a', sprenkel: null,      haerte: 4,  wert: 3,   fest: true,  fund: 0.3 },
  { name: 'Basalt',      farbe: '#3a3c42', sprenkel: null,      haerte: 5,  wert: 4,   fest: true,  fund: 0.3 },
  { name: 'Schiefer',    farbe: '#3d4a57', sprenkel: null,      haerte: 6,  wert: 5,   fest: true,  fund: 0.3 },
  { name: 'Fackel',      farbe: null,      sprenkel: null,      haerte: 0,  wert: 0,   fest: false, fund: 0   },
  { name: 'Kies',        farbe: '#8f8577', sprenkel: null,      haerte: 1,  wert: 0,   fest: true,  fund: 0   },
  { name: 'Schatztruhe', farbe: null,      sprenkel: null,      haerte: 0,  wert: 0,   fest: false, fund: 0   },
  // Barren gibt es nicht in der Erde, nur aus der Schmelze (barren: true = als Barren malen)
  { name: 'Kupferbarren', farbe: '#d9773a', sprenkel: null,     haerte: 0,  wert: 25,  fest: false, fund: 0, barren: true },
  { name: 'Zinnbarren',   farbe: '#c3d3dc', sprenkel: null,     haerte: 0,  wert: 36,  fest: false, fund: 0, barren: true },
  { name: 'Eisenbarren',  farbe: '#8d8683', sprenkel: null,     haerte: 0,  wert: 60,  fest: false, fund: 0, barren: true },
  { name: 'Silberbarren', farbe: '#e8edf2', sprenkel: null,     haerte: 0,  wert: 120, fest: false, fund: 0, barren: true },
  { name: 'Goldbarren',   farbe: '#f5c542', sprenkel: null,     haerte: 0,  wert: 240, fest: false, fund: 0, barren: true },
  // Selbst gebaut (Abend 12): Treppen füllen ein halbes Dreieck, man läuft auf ihnen schräg
  { name: 'Treppe',       farbe: null,      sprenkel: null,     haerte: 0,  wert: 0,   fest: false, fund: 0 },   // steigt nach rechts
  { name: 'Treppe',       farbe: null,      sprenkel: null,     haerte: 0,  wert: 0,   fest: false, fund: 0 },   // steigt nach links
  { name: 'Stützbalken',  farbe: null,      sprenkel: null,     haerte: 0,  wert: 0,   fest: false, fund: 0 },
  // Der Aufzugsschacht (Abend 13): fest, außer dort, wo gerade die Kabine ist (siehe istFest in bergmann.js)
  { name: 'Aufzugsschacht', farbe: null,    sprenkel: null,     haerte: 0,  wert: 0,   fest: true,  fund: 0 }
];
// Aus diesen Brocken kann man Treppenstufen bauen
const BAUSTEINE = [STEIN, LEHM, GRAUFELS, TIEFSTEIN, BASALT, SCHIEFER];

// ---------- Die Spitzhacken (zum Drehen!) ----------
// stufe:       Blöcke mit höherer Härte schafft sie nicht
// staerke:     so viel Schaden macht ein Schlag (Stein hat 3 Lebenspunkte, Eisen 6)
// haltbarkeit: so viele Blöcke hält sie, dann ist sie stumpf und muss zum Schmied
// preis:       so viele Münzen will der Schmied dafür
// barren:      dazu noch so viele Barren aus der Schmelze (ab der Eisenhacke)
// kopf:        Farbe des Hackenkopfs
// Eine neue Hacke = eine neue Zeile. Mehr muss man nicht ändern.
const HACKEN = [
  { name: 'Alte Hacke',  stufe: 1, staerke: 1, haltbarkeit: 10, preis: 0,   kopf: '#9aa1a6' },
  { name: 'Kupferhacke', stufe: 2, staerke: 2, haltbarkeit: 20, preis: 25,  kopf: '#e07a3c' },
  { name: 'Zinnhacke',   stufe: 2, staerke: 3, haltbarkeit: 30, preis: 80,  kopf: '#cfe0ea' },
  { name: 'Eisenhacke',  stufe: 3, staerke: 4, haltbarkeit: 45, preis: 300, kopf: '#5d6166', barren: { art: EISENBARREN, anzahl: 5 } },
  { name: 'Stahlhacke',  stufe: 4, staerke: 6, haltbarkeit: 70, preis: 600, kopf: '#aeb6bf', barren: { art: EISENBARREN, anzahl: 10 } },
  { name: 'Goldhacke',   stufe: 5, staerke: 8, haltbarkeit: 100, preis: 1500, kopf: '#f5c542', barren: { art: GOLDBARREN, anzahl: 6 } },
  { name: 'Rubinhacke',  stufe: 6, staerke: 11, haltbarkeit: 140, preis: 4000, kopf: '#d6243a', barren: { art: GOLDBARREN, anzahl: 10 } }
];
// ---------- Die Schmelze (zum Drehen!) ----------
// aus:   was in den Ofen kommt (Blockart: Anzahl)
// wird:  welcher Barren herauskommt
// dauer: so viele Sekunden braucht ein Barren
// Ein neues Rezept = eine neue Zeile.
const REZEPTE = [
  { aus: { [KUPFER]: 3, [KOHLE]: 1 }, wird: KUPFERBARREN, dauer: 4 },
  { aus: { [ZINN]: 3,   [KOHLE]: 1 }, wird: ZINNBARREN,   dauer: 5 },
  { aus: { [EISEN]: 3,  [KOHLE]: 1 }, wird: EISENBARREN,  dauer: 6 },
  { aus: { [SILBER]: 3, [KOHLE]: 1 }, wird: SILBERBARREN, dauer: 8 },
  { aus: { [GOLD]: 3,   [KOHLE]: 1 }, wird: GOLDBARREN,   dauer: 10 }
];

// ---------- Höhlen, Adern, Kies und Truhen (zum Drehen!) ----------
const HOEHLEN_AB = 10;          // erst ab dieser Tiefe gibt es Höhlen
const HOEHLEN_SCHWELLE = 0.7;   // je kleiner, desto mehr Höhle (0.5 = halbe Welt ist Höhle)
const HOEHLEN_WACHSTUM = 1500;  // alle so viele Meter wird die Schwelle um 1 kleiner – tiefer = größere Höhlen
const ADER_LAENGE = [3, 12];    // so viele Blöcke lang wird eine Erzader (kürzeste, längste)
const KIES_AB = 15;             // erst ab dieser Tiefe gibt es Kies
const KIES_SCHWELLE = 0.84;     // je kleiner, desto mehr Kies
const TRUHEN_ANTEIL = 0.03;     // so oft steht auf einem Höhlenboden eine Schatztruhe

// ---------- Gesteinsschichten (zum Drehen!) ----------
// Alle SCHICHT_DICKE Meter beginnt eine neue Schicht. Die Grenze ist leicht gewellt.
// gestein: woraus die Schicht besteht – seine Härte bestimmt, welche Hacke man braucht
// erze:    welche Erze darin stecken und wie oft (0.02 = 2 % der Blöcke)
// Unter der letzten Schicht geht es mit ihr immer weiter.
const SCHICHT_DICKE = 50;
const SCHICHTEN = [
  { name: 'Mutterboden',    gestein: STEIN,     erze: [[KOHLE, 0.04], [KUPFER, 0.02], [ZINN, 0.02], [EISEN, 0.015]] },
  { name: 'Lehmschicht',    gestein: LEHM,      erze: [[KOHLE, 0.03], [KUPFER, 0.015], [ZINN, 0.02], [EISEN, 0.025], [SILBER, 0.015]] },
  { name: 'Grauer Fels',    gestein: GRAUFELS,  erze: [[KOHLE, 0.02], [EISEN, 0.03], [SILBER, 0.02], [GOLD, 0.012]] },
  { name: 'Tiefstein',      gestein: TIEFSTEIN, erze: [[EISEN, 0.02], [SILBER, 0.02], [GOLD, 0.015], [RUBIN, 0.01]] },
  { name: 'Basalt',         gestein: BASALT,    erze: [[SILBER, 0.015], [GOLD, 0.015], [RUBIN, 0.012], [SMARAGD, 0.008]] },
  { name: 'Schieferkeller', gestein: SCHIEFER,  erze: [[GOLD, 0.015], [RUBIN, 0.015], [SMARAGD, 0.012]] }
];

// Diese Blöcke können in der Legende oben stehen – aber erst, wenn man sie entdeckt hat
const LEGENDE = [ERDE, STEIN, LEHM, GRAUFELS, TIEFSTEIN, BASALT, SCHIEFER,
  KOHLE, KUPFER, ZINN, EISEN, SILBER, GOLD, RUBIN, SMARAGD];
const AM_ANFANG_BEKANNT = [ERDE, STEIN, KOHLE, KUPFER, ZINN, EISEN];

// ---------- Der Rucksack (zum Drehen!) ----------
// Die Rucksäcke beim Schneider. plaetze = so viele Plätze, stapel = so viele gleiche Brocken passen auf einen Platz.
// Neuer Rucksack = neue Zeile.
const RUCKSAECKE = [
  { name: 'Stoffbeutel',    plaetze: 8,  stapel: 10, preis: 0 },
  { name: 'Lederranzen',    plaetze: 12, stapel: 15, preis: 150 },
  { name: 'Bergmannskiepe', plaetze: 18, stapel: 20, preis: 700 },
  { name: 'Riesenkiepe',    plaetze: 24, stapel: 25, preis: 2500 }
];

// ---------- Spielzustand ----------
let samen = 1 + Math.floor(Math.random() * 99999);  // die Nummer der Welt
const abschnitte = new Map();   // Abschnittsnummer -> Uint8Array mit WELT_BREITE × ABSCHNITT_HOEHE Blöcken

const canvas = document.getElementById('spiel');
const ctx = canvas.getContext('2d');
