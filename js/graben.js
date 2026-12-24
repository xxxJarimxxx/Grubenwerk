// Grubenwerk – graben.js
// Die Spitzhacke: Ziel suchen, zuschlagen, Risse, Krümel, Haltbarkeit und Härte.

// Die Hacke des Bergmanns. nr = welche Zeile aus HACKEN (daten.js) er gerade hat.
const hacke = { nr: 0, name: '', stufe: 1, staerke: 1, haltbarkeit: 0, maxHaltbarkeit: 0 };
// Eine Hacke aus der Tabelle in die Hand nehmen – frisch geschärft
function nimmHacke(nr) {
  const h = HACKEN[nr];
  Object.assign(hacke, { nr, name: h.name, stufe: h.stufe, staerke: h.staerke,
    haltbarkeit: h.haltbarkeit, maxHaltbarkeit: h.haltbarkeit });
}
nimmHacke(0);

const schaden = new Map();      // "x,y" -> so viel Schaden hat dieser Block schon
const gegraben = [];            // alle weggehackten Blöcke als [x, y] (für das Neuladen der Seite)
const krumen = [];              // fliegende Steinkrümel und Funken
const schwebeTexte = [];        // kurze Wörter wie „Kling!“, die nach oben schweben
let schlagUhr = 0;              // Zeit bis zum nächsten Schlag
let tippZiel = null;            // Block, auf dem Maus oder Finger gerade liegt
const lebenspunkte = (x, y, art) => haerteBei(x, y, art) * 3;

// ---------- Welchen Block will der Bergmann gerade weghacken? ----------
function grabZiel(b, e) {
  const mitte = spalteVon(b);
  const fuss = fussZeile(b);    // Zeile, in der er steht
  if (assistentZiel) return assistentZiel;                         // der Treppen-Assistent gräbt
  if (tippZiel && istGrabbar(tippZiel.x, tippZiel.y)) return tippZiel;
  // Im Sprung oder Fall wird nicht gegraben – außer er stößt gerade mit dem Kopf an die Decke
  if (!b.amBoden && !b.amLeiter && !b.anDecke) return null;
  const vorne = b.blick > 0 ? Math.floor((b.x + BERGMANN_BREITE + 1) / BLOCK) : Math.floor((b.x - 1) / BLOCK);
  const oben = kopfZeile(b) - 1;                                  // Zeile über seinem Kopf
  if (e.hoch && e.richtung && istFest(vorne, oben) && !istFest(vorne, fuss)) return { x: vorne, y: oben };  // schräg nach oben
  if (e.hoch && istFest(mitte, oben)) return { x: mitte, y: oben };                       // nach oben
  // Auf einer Treppe, die in Laufrichtung ansteigt, ist der Block vorne die nächste Stufe: nicht weghacken
  const hier = holeBlock(mitte, fuss);
  const treppeHoch = istTreppe(hier) && (hier === TREPPE_RECHTS) === (e.richtung > 0);
  if (treppeHoch && istFest(vorne, fuss - 1)) return { x: vorne, y: fuss - 1 };          // auf der Treppe weiter nach oben
  if (e.richtung && !treppeHoch && istFest(vorne, fuss)) return { x: vorne, y: fuss };   // seitlich
  if (e.runter && e.richtung && istFest(vorne, fuss + 1)) return { x: vorne, y: fuss + 1 }; // schräg nach unten
  if (e.runter && istFest(mitte, fuss + 1)) return { x: mitte, y: fuss + 1 };            // nach unten
  return null;
}

// In welcher Zeile ist sein Kopf? (3 Pixel Luft, weil er etwas kleiner ist als ein Block)
const kopfZeile = b => Math.floor((b.y - 3) / BLOCK) + 1;
// Ist direkt über seinem Kopf fester Fels?
function deckeUeberKopf(b) {
  return istFest(spalteVon(b), kopfZeile(b) - 1);
}

// Darf dieser Block angetippt werden? Nur direkt daneben, darüber, darunter oder schräg.
// Leitern, Fackeln, Treppen und Stützbalken zählen auch: so baut man sie wieder ab.
function istGrabbar(x, y) {
  const b = bergmann;
  const mitte = spalteVon(b);
  const fuss = fussZeile(b);
  const dx = x - mitte, dy = y - fuss;
  return Math.abs(dx) <= 1 && Math.abs(dy) <= 1 && !(dx === 0 && dy === 0) &&
    (istFest(x, y) || [LEITER, FACKEL, TREPPE_RECHTS, TREPPE_LINKS, STUETZE].includes(holeBlock(x, y)));
}

// ---------- Jede Runde der Spielschleife ----------
function aktualisiereGraben(dt, e) {
  const b = bergmann;
  schlagUhr -= dt;
  if (b.schwung > 0) b.schwung = Math.max(0, b.schwung - dt / SCHLAG_PAUSE);
  const ziel = grabZiel(b, e);
  if (ziel) {
    b.blick = ziel.x * BLOCK + BLOCK / 2 > b.x + BERGMANN_BREITE / 2 ? 1
      : ziel.x * BLOCK + BLOCK / 2 < b.x + BERGMANN_BREITE / 2 ? -1 : b.blick;
    // Beim Graben nach unten oder oben rutscht er in die Mitte der Spalte, damit er ins Loch passt
    const fuss = fussZeile(b);
    if (ziel.x === spalteVon(b) && ziel.y !== fuss) {
      const soll = ziel.x * BLOCK + (BLOCK - BERGMANN_BREITE) / 2;
      b.x += (soll - b.x) * Math.min(1, dt * 12);
    }
    if (schlagUhr <= 0) { schlage(ziel.x, ziel.y); schlagUhr = SCHLAG_PAUSE; }
  }
  bewegeKrumen(dt);
  bewegeBrocken(dt);
  bewegeKies(dt);
  pruefeTruhen();
}

// ---------- Ein Schlag mit der Hacke ----------
function schlage(x, y) {
  const art = holeBlock(x, y), blockArt = BLOECKE[art];
  const b = bergmann;
  b.schwung = 1;
  b.schlagNachUnten = y * BLOCK > b.y + BERGMANN_HOEHE - 2;
  const mx = x * BLOCK + BLOCK / 2, my = y * BLOCK + BLOCK / 2;
  if (art === LEITER) { nimmLeiter(x, y); return; }        // Leiter abbauen: kostet keine Haltbarkeit
  if (art === FACKEL) { nimmFackel(x, y); return; }        // Fackel abnehmen
  if (istTreppe(art) || art === STUETZE) { nimmGebautes(x, y); return; }   // Treppe oder Stütze abbauen
  if (art === SCHACHT) {                                   // Aufzugsschacht: wird nicht gegraben
    schwebeText(mx, my - 10, 'Klong!', '#d8cbb8');
    meldung(HALTESTELLEN.some(h => h.zeile === y) ? 'Hier ist die Tür zum Aufzug. Ruf ihn mit „Zum Aufzug“ (Taste E)!' : 'Das ist der Aufzugsschacht – hier wird nicht gegraben.');
    return;
  }
  const haerte = haerteBei(x, y, art);
  // Krümel in den Farben des Blocks (Erze liegen im Gestein ihrer Schicht)
  const krumelArt = blockArt.sprenkel ? { farbe: gesteinBei(x, y).farbe, sprenkel: blockArt.sprenkel } : blockArt;
  if (haerte > hacke.stufe) {                              // zu hart: die Hacke prallt ab
    funken(mx, my, 8);
    schwebeText(mx, my - 10, 'Kling!', '#fff6b0');
    meldung(art === FELSWAND ? 'Die Felswand ist unzerstörbar.'
      : art === FUNDAMENT ? 'Das Fundament trägt das Haus. Hier wird nicht gegraben!'
      : `Zu hart! Hier brauchst du eine Hacke der Stufe ${haerte} vom Schmied.`);
    return;
  }
  if (hacke.haltbarkeit <= 0) {                            // stumpf: kein Schaden mehr
    schwebeText(mx, my - 10, 'tock', '#d8cbb8');
    meldung('Deine Hacke ist stumpf! Zurück nach oben zum Schmied.');
    return;
  }
  const schluessel = x + ',' + y;
  const neu = (schaden.get(schluessel) || 0) + hacke.staerke;
  krumelWolke(mx, my, krumelArt, 4);
  if (neu < lebenspunkte(x, y, art)) { schaden.set(schluessel, neu); return; }
  // Block zerbricht
  schaden.delete(schluessel);
  setzeBlock(x, y, LUFT);
  gegraben.push([x, y]);
  pruefeKies(x, y - 1);                                    // Kies darüber? Der fällt jetzt herunter.
  brockenFallenLassen(x, y, art);
  krumelWolke(mx, my, krumelArt, 14);
  entdecke(art);
  hacke.haltbarkeit--;
  zeigeHacke();
  if (hacke.haltbarkeit === 0) meldung('Deine Hacke ist stumpf! Zurück nach oben zum Schmied.');
  else if (hacke.haltbarkeit === 3) meldung('Vorsicht: Die Hacke hält nur noch 3 Blöcke.', true);
}

// ---------- Risse in angeschlagenen Blöcken ----------
function zeichneRisse() {
  ctx.strokeStyle = 'rgba(20,14,10,0.85)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (const [schluessel, s] of schaden) {
    const [x, y] = schluessel.split(',').map(Number);
    const anteil = s / lebenspunkte(x, y, holeBlock(x, y));
    const risse = anteil < 0.34 ? 1 : anteil < 0.67 ? 2 : 3;    // 1, 2 oder 3 Risslinien
    const bx = x * BLOCK, by = y * BLOCK;
    ctx.beginPath();
    for (let r = 0; r < risse; r++) {
      let px = bx + 6 + streu(x, y, 500 + r) * 20, py = by + 4 + streu(x, y, 510 + r) * 8;
      ctx.moveTo(px, py);
      for (let k = 0; k < 3; k++) {
        px += (streu(x, y, 520 + r * 5 + k) - 0.5) * 14; py += 6 + streu(x, y, 540 + r * 5 + k) * 4;
        ctx.lineTo(Math.min(bx + BLOCK - 3, Math.max(bx + 3, px)), Math.min(by + BLOCK - 3, py));
      }
    }
    ctx.stroke();
  }
}

// ---------- Krümel, Funken und schwebende Wörter ----------
function krumelWolke(x, y, blockArt, n) {
  for (let i = 0; i < n; i++) {
    const farbe = blockArt.sprenkel && Math.random() < 0.4 ? blockArt.sprenkel : blockArt.farbe;
    krumen.push({ x: x + (Math.random() - 0.5) * 20, y: y + (Math.random() - 0.5) * 20,
      vx: (Math.random() - 0.5) * 160, vy: -60 - Math.random() * 140, leben: 0.6 + Math.random() * 0.4, farbe, groesse: 3 });
  }
}
function funken(x, y, n) {
  for (let i = 0; i < n; i++) {
    krumen.push({ x, y, vx: (Math.random() - 0.5) * 260, vy: -Math.random() * 220, leben: 0.35, farbe: '#ffe07a', groesse: 2 });
  }
}
function schwebeText(x, y, text, farbe) { schwebeTexte.push({ x, y, text, farbe, leben: 0.9 }); }
function bewegeKrumen(dt) {
  for (const k of krumen) { k.vy += SCHWERKRAFT * 0.6 * dt; k.x += k.vx * dt; k.y += k.vy * dt; k.leben -= dt; }
  for (const t of schwebeTexte) { t.y -= 30 * dt; t.leben -= dt; }
  for (let i = krumen.length - 1; i >= 0; i--) if (krumen[i].leben <= 0) krumen.splice(i, 1);
  for (let i = schwebeTexte.length - 1; i >= 0; i--) if (schwebeTexte[i].leben <= 0) schwebeTexte.splice(i, 1);
}
function zeichneKrumen() {
  for (const k of krumen) {
    ctx.globalAlpha = Math.min(1, k.leben * 3);
    ctx.fillStyle = k.farbe; ctx.fillRect(k.x, k.y, k.groesse, k.groesse);
  }
  ctx.font = '800 15px "Alegreya Sans", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const t of schwebeTexte) {
    ctx.globalAlpha = Math.min(1, t.leben * 2);
    ctx.fillStyle = '#000a'; ctx.fillText(t.text, t.x + 1, t.y + 1);
    ctx.fillStyle = t.farbe; ctx.fillText(t.text, t.x, t.y);
  }
  ctx.globalAlpha = 1;
}
