// Grubenwerk – graben.js
// Die Spitzhacke: Ziel suchen, zuschlagen, Risse, Krümel, Haltbarkeit, Härte und der Schleifstein.

// Die Hacke des Bergmanns. stufe = so harte Blöcke schafft sie, staerke = so viel Schaden pro Schlag
const hacke = { name: 'Alte Hacke', stufe: HACKE_START_STUFE, staerke: HACKE_START_STAERKE,
  haltbarkeit: HACKE_START_HALTBARKEIT, maxHaltbarkeit: HACKE_START_HALTBARKEIT };

const schaden = new Map();      // "x,y" -> so viel Schaden hat dieser Block schon
const gegraben = [];            // alle weggehackten Blöcke als [x, y] (für das Neuladen der Seite)
const krumen = [];              // fliegende Steinkrümel und Funken
const schwebeTexte = [];        // kurze Wörter wie „Kling!“, die nach oben schweben
let schlagUhr = 0;              // Zeit bis zum nächsten Schlag
let tippZiel = null;            // Block, auf dem Maus oder Finger gerade liegt
const lebenspunkte = art => BLOECKE[art].haerte * 3;

// ---------- Welchen Block will der Bergmann gerade weghacken? ----------
function grabZiel(b, e) {
  const mitte = Math.floor((b.x + BERGMANN_BREITE / 2) / BLOCK);
  const fuss = Math.floor((b.y + BERGMANN_HOEHE - 1) / BLOCK);    // Zeile, in der er steht
  if (tippZiel && istGrabbar(tippZiel.x, tippZiel.y)) return tippZiel;
  if (!b.amBoden) return null;
  const vorne = b.blick > 0 ? Math.floor((b.x + BERGMANN_BREITE + 1) / BLOCK) : Math.floor((b.x - 1) / BLOCK);
  if (e.richtung && istFest(vorne, fuss)) return { x: vorne, y: fuss };                  // seitlich
  if (e.runter && e.richtung && istFest(vorne, fuss + 1)) return { x: vorne, y: fuss + 1 }; // schräg nach unten
  if (e.runter && istFest(mitte, fuss + 1)) return { x: mitte, y: fuss + 1 };            // nach unten
  return null;
}

// Darf dieser Block angetippt werden? Nur direkt daneben, darunter oder schräg darunter.
function istGrabbar(x, y) {
  const b = bergmann;
  const mitte = Math.floor((b.x + BERGMANN_BREITE / 2) / BLOCK);
  const fuss = Math.floor((b.y + BERGMANN_HOEHE - 1) / BLOCK);
  const dx = x - mitte, dy = y - fuss;
  return Math.abs(dx) <= 1 && (dy === 0 || dy === 1) && !(dx === 0 && dy === 0) && istFest(x, y);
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
    // Beim Graben nach unten rutscht er in die Mitte der Spalte, damit er ins Loch passt
    if (ziel.x === Math.floor((b.x + BERGMANN_BREITE / 2) / BLOCK) && ziel.y > b.y / BLOCK) {
      const soll = ziel.x * BLOCK + (BLOCK - BERGMANN_BREITE) / 2;
      b.x += (soll - b.x) * Math.min(1, dt * 12);
    }
    if (schlagUhr <= 0) { schlage(ziel.x, ziel.y); schlagUhr = SCHLAG_PAUSE; }
  }
  bewegeKrumen(dt);
  bewegeBrocken(dt);
  pruefeSchleifstein();
}

// ---------- Ein Schlag mit der Hacke ----------
function schlage(x, y) {
  const art = holeBlock(x, y), blockArt = BLOECKE[art];
  const b = bergmann;
  b.schwung = 1;
  b.schlagNachUnten = y * BLOCK > b.y + BERGMANN_HOEHE - 2;
  const mx = x * BLOCK + BLOCK / 2, my = y * BLOCK + BLOCK / 2;
  if (blockArt.haerte > hacke.stufe) {                     // zu hart: die Hacke prallt ab
    funken(mx, my, 8);
    schwebeText(mx, my - 10, 'Kling!', '#fff6b0');
    meldung(art === FELSWAND ? 'Die Felswand ist unzerstörbar.' : 'Zu hart! Dafür brauchst du eine bessere Hacke.');
    return;
  }
  if (hacke.haltbarkeit <= 0) {                            // stumpf: kein Schaden mehr
    schwebeText(mx, my - 10, 'tock', '#d8cbb8');
    meldung('Deine Hacke ist stumpf! Zurück nach oben zum Schleifstein.');
    return;
  }
  const schluessel = x + ',' + y;
  const neu = (schaden.get(schluessel) || 0) + hacke.staerke;
  krumelWolke(mx, my, blockArt, 4);
  if (neu < lebenspunkte(art)) { schaden.set(schluessel, neu); return; }
  // Block zerbricht
  schaden.delete(schluessel);
  setzeBlock(x, y, LUFT);
  gegraben.push([x, y]);
  brockenFallenLassen(x, y, art);
  krumelWolke(mx, my, blockArt, 14);
  hacke.haltbarkeit--;
  zeigeHacke();
  if (hacke.haltbarkeit === 0) meldung('Deine Hacke ist stumpf! Zurück nach oben zum Schleifstein.');
  else if (hacke.haltbarkeit === 3) meldung('Vorsicht: Die Hacke hält nur noch 3 Blöcke.', true);
}

// ---------- Schleifstein an der Oberfläche ----------
// Bis es einen Schmied gibt (Abend 5), schärft der Schleifstein neben dem Schild die Hacke.
const SCHLEIFSTEIN_SPALTE = 19;
function pruefeSchleifstein() {
  const b = bergmann, mitte = (b.x + BERGMANN_BREITE / 2) / BLOCK;
  if (hacke.haltbarkeit < hacke.maxHaltbarkeit && b.amBoden && b.y < 0 && Math.abs(mitte - SCHLEIFSTEIN_SPALTE - 0.5) < 1.2) {
    hacke.haltbarkeit = hacke.maxHaltbarkeit;
    funken(SCHLEIFSTEIN_SPALTE * BLOCK + 16, -22, 12);
    meldung('Hacke geschärft! Glück auf!', true);
    zeigeHacke();
  }
}
function zeichneSchleifstein(zeit) {
  const x = SCHLEIFSTEIN_SPALTE * BLOCK + 16, y = -20;
  ctx.fillStyle = '#5a3a22';                               // Holzgestell
  ctx.fillRect(x - 15, -6, 4, 6); ctx.fillRect(x + 11, -6, 4, 6); ctx.fillRect(x - 15, -8, 30, 4);
  ctx.save(); ctx.translate(x, y); ctx.rotate(zeit * 2);   // der Stein dreht sich
  ctx.fillStyle = '#b9b2a6'; ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a8378'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#8a8378'; ctx.fillRect(-1, -11, 2, 22);
  ctx.restore();
  ctx.fillStyle = '#4a2e18'; ctx.beginPath(); ctx.arc(x, y, 2.5, 0, Math.PI * 2); ctx.fill();
}

// ---------- Risse in angeschlagenen Blöcken ----------
function zeichneRisse() {
  ctx.strokeStyle = 'rgba(20,14,10,0.85)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (const [schluessel, s] of schaden) {
    const [x, y] = schluessel.split(',').map(Number);
    const anteil = s / lebenspunkte(holeBlock(x, y));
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
