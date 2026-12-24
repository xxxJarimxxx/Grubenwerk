// Grubenwerk – welt.js
// Zufall mit Samen, Abschnitte, Blöcke lesen und setzen, Weltgenerator.

// ---------- Zufall mit Samen ----------
// Gleicher Samen = gleiche Zahlenfolge. So sieht dieselbe Welt jedes Mal gleich aus.
// (Das Verfahren heißt „mulberry32“.)
function zufallMitSamen(s) {
  return function () {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Eine feste Zufallszahl (0 bis 1) für einen Block: immer dieselbe für x, y und k.
// Gut für Dinge, die nur gut aussehen sollen, z. B. Körnchen im Stein.
function streu(x, y, k) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(k + samen, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// ---------- Rauschen: weiche Zufallsflächen ----------
// Auf einem groben Gitter liegen feste Zufallszahlen. Dazwischen wird weich übergeblendet.
// Weil es nur nach Weltkoordinaten fragt, passen benachbarte Abschnitte immer zusammen.
const glatt = t => t * t * (3 - 2 * t);
function wertRauschen(x, y, breite, hoehe, k) {
  const gx = x / breite, gy = y / hoehe;
  const x0 = Math.floor(gx), y0 = Math.floor(gy);
  const fx = glatt(gx - x0), fy = glatt(gy - y0);
  const oben = streu(x0, y0, k) + (streu(x0 + 1, y0, k) - streu(x0, y0, k)) * fx;
  const unten = streu(x0, y0 + 1, k) + (streu(x0 + 1, y0 + 1, k) - streu(x0, y0 + 1, k)) * fx;
  return oben + (unten - oben) * fy;
}
// Liegt hier eine natürliche Höhle? Zwei Rauschen übereinander: ein grobes und ein feines.
function hoehleBei(x, y) {
  if (y < HOEHLEN_AB) return false;
  const n = 0.65 * wertRauschen(x, y, 14, 9, 700) + 0.35 * wertRauschen(x, y, 5, 4, 701);
  const groesse = Math.min(0.1, (y - HOEHLEN_AB) / HOEHLEN_WACHSTUM);
  return n > HOEHLEN_SCHWELLE - groesse;
}
const kiesBei = (x, y) => y >= KIES_AB && wertRauschen(x, y, 6, 4, 800) > KIES_SCHWELLE;

// ---------- Blöcke lesen und setzen ----------
function holeBlock(x, y) {
  if (x < 0 || x >= WELT_BREITE) return FELSWAND;   // links und rechts: unzerstörbare Felswand
  if (y < 0) return LUFT;                           // über der Grasnarbe: Himmel
  const nr = Math.floor(y / ABSCHNITT_HOEHE);
  if (!abschnitte.has(nr)) erzeugeAbschnitt(nr);   // fehlt der Abschnitt, entsteht er jetzt
  return abschnitte.get(nr)[(y % ABSCHNITT_HOEHE) * WELT_BREITE + x];
}

function setzeBlock(x, y, art) {
  if (x < 0 || x >= WELT_BREITE || y < 0) return;
  holeBlock(x, y);                                  // sorgt dafür, dass der Abschnitt da ist
  const nr = Math.floor(y / ABSCHNITT_HOEHE);
  abschnitte.get(nr)[(y % ABSCHNITT_HOEHE) * WELT_BREITE + x] = art;
  vergissAbschnittBild(nr);                         // Bild muss neu gezeichnet werden
}

// ---------- Weltgenerator ----------
// In welcher Schicht liegt dieser Block? Die Grenzen sind gewellt: mal ein paar Meter höher, mal tiefer.
const schichtGrenze = (n, x) => SCHICHT_DICKE * n + Math.round(3 * Math.sin(x * 0.25 + n * 2) + Math.sin(x * 0.7 + n));
function schichtNr(x, y) {
  let n = 0;
  while (n + 1 < SCHICHTEN.length && y >= schichtGrenze(n + 1, x)) n++;
  return n;
}
// Grundfarbe eines Erzblocks ist die Farbe des Gesteins seiner Schicht
const gesteinBei = (x, y) => BLOECKE[SCHICHTEN[schichtNr(x, y)].gestein];
// Wie hart ist der Block hier wirklich? Ein Erz ist mindestens so hart wie das Gestein drumherum.
function haerteBei(x, y, art) {
  const b = BLOECKE[art];
  if (!b.sprenkel) return b.haerte;
  return Math.max(b.haerte, gesteinBei(x, y).haerte);
}

// Bis zu welcher Tiefe reicht die Erde in dieser Spalte? Mal etwas tiefer, mal flacher.
function erdGrenze(x) {
  const r = streu(x, 0, 99);
  return ERDE_DICKE + (r < 0.3 ? 1 : 0) + (r < 0.08 ? 1 : 0);
}

// Kleine Mulden in der Wiese: hier liegt die Grasnarbe 1 oder 2 Blöcke tiefer.
// Neben der Startspalte und im Dorf gibt es keine, damit der Bergmann auf festem Boden beginnt
// und die Häuser gerade stehen.
const unterHaus = x => [SCHMELZE_SPALTE, LAGER_SPALTE, HAENDLER_SPALTE, SCHMIED_SPALTE, SCHNEIDER_SPALTE]
  .some(s => x >= s && x < s + HAUS_BREITE);
function muldenTiefe(x) {
  for (let i = 0; i < MULDEN; i++) {
    const mitte = 3 + Math.floor(streu(i, 0, 200) * (WELT_BREITE - 6));
    if (Math.abs(mitte - START_SPALTE) < 4) continue;
    if (mitte >= LAGER_SPALTE - 3 && mitte <= SCHNEIDER_SPALTE + HAUS_BREITE + 2) continue;   // nicht im Dorf
    const breite = 1 + Math.floor(streu(i, 1, 201) * 2);
    if (Math.abs(x - mitte) <= breite - 1) return 1 + Math.floor(streu(i, 2, 202) * 2);
  }
  return 0;
}

function waehleBlock(x, y, zufall) {
  const mulde = muldenTiefe(x);
  if (y < mulde) return LUFT;
  if (y === 0 && unterHaus(x)) return FUNDAMENT;      // die Häuser stehen auf festem Stein
  if (y === mulde) return GRAS;
  if (y <= erdGrenze(x)) return ERDE;
  if (hoehleBei(x, y)) return LUFT;                   // natürliche Höhle
  if (kiesBei(x, y)) return KIES;                     // lockerer Kies
  return SCHICHTEN[schichtNr(x, y)].gestein;          // sonst das Gestein der Schicht
}

// Ein Abschnitt entsteht immer gleich aus Samen und Abschnittsnummer.
// 1. Gestein, Höhlen und Kies  2. Erzadern  3. Kies über Höhlen wird zu Fels  4. Schatztruhen
function erzeugeAbschnitt(nr) {
  const zufall = zufallMitSamen(Math.imul(samen, 7919) + Math.imul(nr, 104729));
  const bloecke = new Uint8Array(WELT_BREITE * ABSCHNITT_HOEHE);
  const y0 = nr * ABSCHNITT_HOEHE;
  const i = (x, zeile) => zeile * WELT_BREITE + x;
  for (let zeile = 0; zeile < ABSCHNITT_HOEHE; zeile++) {
    for (let x = 0; x < WELT_BREITE; x++) bloecke[i(x, zeile)] = waehleBlock(x, y0 + zeile, zufall);
  }
  // Erzadern: An manchen Stellen beginnt eine Ader und wandert ein paar Blöcke weiter.
  // Die Chance pro Block ist so gewählt, dass es insgesamt so viel Erz gibt wie in der Schicht-Tabelle.
  const mittel = (ADER_LAENGE[0] + ADER_LAENGE[1]) / 2;
  for (let zeile = 0; zeile < ABSCHNITT_HOEHE; zeile++) {
    for (let x = 0; x < WELT_BREITE; x++) {
      const y = y0 + zeile, schicht = SCHICHTEN[schichtNr(x, y)];
      if (bloecke[i(x, zeile)] !== schicht.gestein) continue;
      const r = zufall();
      let summe = 0;
      for (const [art, anteil] of schicht.erze) {
        summe += anteil / mittel;
        if (r >= summe) continue;
        if (y >= (BLOECKE[art].ab || 0)) legeAder(bloecke, x, zeile, art, schicht.gestein, zufall);
        break;
      }
    }
  }
  // Kies darf nicht über einer Höhle schweben, sonst fiele er sofort herunter
  for (let zeile = ABSCHNITT_HOEHE - 2; zeile >= 0; zeile--) {
    for (let x = 0; x < WELT_BREITE; x++) {
      if (bloecke[i(x, zeile)] === KIES && !BLOECKE[bloecke[i(x, zeile + 1)]].fest) {
        bloecke[i(x, zeile)] = SCHICHTEN[schichtNr(x, y0 + zeile)].gestein;
      }
    }
  }
  // Schatztruhen: ganz selten auf einem Höhlenboden
  for (let zeile = 0; zeile < ABSCHNITT_HOEHE - 1; zeile++) {
    for (let x = 1; x < WELT_BREITE - 1; x++) {
      if (bloecke[i(x, zeile)] !== LUFT || !hoehleBei(x, y0 + zeile)) continue;
      if (!BLOECKE[bloecke[i(x, zeile + 1)]].fest) continue;
      if (zufall() < TRUHEN_ANTEIL) bloecke[i(x, zeile)] = TRUHE;
    }
  }
  if (nr === 0) baueSchacht(bloecke, i);
  abschnitte.set(nr, bloecke);
}

// Der Aufzugsschacht: eine Spalte SCHACHT von der Grasnarbe bis SCHACHT_UNTEN,
// an jeder Haltestelle unten ein kleiner Absatz links und rechts mit festem Boden.
function baueSchacht(bloecke, i) {
  for (let y = 0; y <= SCHACHT_UNTEN; y++) bloecke[i(AUFZUG_SPALTE, y)] = SCHACHT;
  for (const h of HALTESTELLEN) {
    if (h.zeile < 0) continue;
    for (let d = 1; d <= ABSATZ_BREITE; d++) for (const x of [AUFZUG_SPALTE - d, AUFZUG_SPALTE + d]) {
      bloecke[i(x, h.zeile)] = LUFT;
      if (!BLOECKE[bloecke[i(x, h.zeile + 1)]].fest) bloecke[i(x, h.zeile + 1)] = SCHICHTEN[schichtNr(x, h.zeile + 1)].gestein;
    }
  }
}

// Eine Erzader: Sie wandert vom Startpunkt aus zufällig weiter und ersetzt dabei nur Gestein.
function legeAder(bloecke, x, zeile, art, gestein, zufall) {
  const laenge = ADER_LAENGE[0] + Math.floor(zufall() * (ADER_LAENGE[1] - ADER_LAENGE[0] + 1));
  for (let n = 0; n < laenge; n++) {
    if (x >= 0 && x < WELT_BREITE && zeile >= 0 && zeile < ABSCHNITT_HOEHE &&
      bloecke[zeile * WELT_BREITE + x] === gestein) bloecke[zeile * WELT_BREITE + x] = art;
    const r = zufall();                                 // ein Schritt in eine der 8 Richtungen
    x += r < 0.33 ? -1 : r < 0.66 ? 1 : 0;
    zeile += zufall() < 0.5 ? (zufall() < 0.5 ? -1 : 1) : 0;
  }
}

// Neue Welt mit anderem Samen: alles Erzeugte vergessen
function neueWelt(neuerSamen) {
  samen = neuerSamen;
  abschnitte.clear();
  abschnittBilder.clear();
}
