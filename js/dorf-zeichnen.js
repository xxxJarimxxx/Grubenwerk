// Grubenwerk – dorf-zeichnen.js
// Die Häuser im Dorf zeichnen: Schmelze, Lagerhaus, Händler, Schmiede und Schneider.

function zeichneDorf(zeit) {
  zeichneSchmelze(SCHMELZE_SPALTE * BLOCK, HAUS_BREITE * BLOCK, zeit);  zeichneLagerhaus(LAGER_SPALTE * BLOCK, HAUS_BREITE * BLOCK);
  zeichneHaendler(HAENDLER_SPALTE * BLOCK, HAUS_BREITE * BLOCK);
  zeichneSchneider(SCHNEIDER_SPALTE * BLOCK, HAUS_BREITE * BLOCK, zeit);
  zeichneSchmiede(SCHMIED_SPALTE * BLOCK, HAUS_BREITE * BLOCK, zeit);
  zeichneHuepfendeBarren();
  // Hüpfender Pfeil über der Tür, vor der der Bergmann steht
  if (naheTuer && HAEUSER[naheTuer] && !offenerLaden) {
    const x = tuerX(HAEUSER[naheTuer]), y = -114 - Math.abs(Math.sin(zeit * 5)) * 6;   // über dem Schild
    ctx.fillStyle = '#f2b63d'; ctx.strokeStyle = '#3a281b'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - 9, y - 10); ctx.lineTo(x + 9, y - 10); ctx.lineTo(x, y); ctx.closePath();
    ctx.fill(); ctx.stroke();
  }
}

// Dach: ein Dreieck mit Ziegelreihen
function zeichneDach(x0, w, hoehe, farbe, linien) {
  ctx.fillStyle = farbe;
  ctx.beginPath(); ctx.moveTo(x0 - 8, -84); ctx.lineTo(x0 + w + 8, -84); ctx.lineTo(x0 + w / 2, -84 - hoehe); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = linien; ctx.lineWidth = 2;
  for (let r = 1; r < 4; r++) {
    const y = -84 - hoehe * r / 4, halb = (w / 2 + 8) * (1 - r / 4);
    ctx.beginPath(); ctx.moveTo(x0 + w / 2 - halb, y); ctx.lineTo(x0 + w / 2 + halb, y); ctx.stroke();
  }
}
function zeichneTuer(cx) {
  ctx.fillStyle = '#3a2516'; ctx.fillRect(cx - 15, -46, 30, 46);          // Rahmen
  ctx.fillStyle = '#6b4325'; ctx.fillRect(cx - 12, -43, 24, 43);          // Tür
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(cx - 1, -43, 2, 43);
  ctx.fillStyle = '#f2c230'; ctx.fillRect(cx + 6, -22, 3, 3);             // Klinke
}
function zeichneFenster(x, y, licht) {
  ctx.fillStyle = '#3a2516'; ctx.fillRect(x - 2, y - 2, 30, 26);
  ctx.fillStyle = licht; ctx.fillRect(x, y, 26, 22);
  ctx.fillStyle = '#3a2516'; ctx.fillRect(x + 12, y, 2, 22); ctx.fillRect(x, y + 10, 26, 2);
}
// Rauchwolken, die aus einem Schornstein aufsteigen. staerke 1 = viel Rauch, 0.2 = ein dünnes Fädchen
function zeichneRauch(x, y, zeit, staerke = 1) {
  for (let i = 0; i < 4; i++) {
    const t = (zeit * 0.35 + i / 4) % 1;
    ctx.fillStyle = `rgba(200,200,200,${0.55 * staerke * (1 - t)})`;
    ctx.beginPath(); ctx.arc(x + Math.sin(t * 6 + i) * 5 + t * 18, y - t * 70, (6 + t * 12) * (0.5 + 0.5 * staerke), 0, Math.PI * 2); ctx.fill();
  }
}
// Ein Barren: ein Trapez mit Glanzstreifen. x, y = Mitte unten
function zeichneBarren(x, y, farbe, g = 1) {
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.moveTo(x - 9 * g, y + 1); ctx.lineTo(x + 11 * g, y + 1); ctx.lineTo(x + 7 * g, y - 7 * g); ctx.lineTo(x - 5 * g, y - 7 * g); ctx.fill();
  ctx.fillStyle = farbe;
  ctx.beginPath(); ctx.moveTo(x - 10 * g, y); ctx.lineTo(x + 10 * g, y); ctx.lineTo(x + 6 * g, y - 8 * g); ctx.lineTo(x - 6 * g, y - 8 * g); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(x - 5 * g, y - 7 * g, 8 * g, 2 * g);
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(x - 10 * g, y - 2 * g, 20 * g, 2 * g);
}
// Eine Holzkiste mit Schrägbalken, g = Größe in Pixeln
function zeichneKiste(kx, ky, g) {
  ctx.fillStyle = '#b98a55'; ctx.fillRect(kx, ky, g, g);
  ctx.strokeStyle = '#6b4325'; ctx.lineWidth = 2; ctx.strokeRect(kx + 1, ky + 1, g - 2, g - 2);
  ctx.beginPath(); ctx.moveTo(kx + 1, ky + 1); ctx.lineTo(kx + g - 1, ky + g - 1); ctx.stroke();
}
function zeichneSchild(cx, y, text) {
  ctx.fillStyle = '#8a5a32'; ctx.fillRect(cx - 42, y, 84, 22);
  ctx.strokeStyle = '#4a2e18'; ctx.lineWidth = 2; ctx.strokeRect(cx - 42, y, 84, 22);
  ctx.fillStyle = '#f6ecd9'; ctx.font = '800 15px "Alegreya Sans", sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, cx, y + 12);
}

// Das Haus des Händlers: Holzhaus mit rotem Dach, gestreifter Markise und Kisten
function zeichneHaendler(x0, w) {
  const cx = x0 + w / 2;
  ctx.fillStyle = '#a8744a'; ctx.fillRect(x0 + 4, -84, w - 8, 84);         // Bretterwand
  ctx.fillStyle = 'rgba(0,0,0,0.13)';
  for (let y = -80; y < 0; y += 10) ctx.fillRect(x0 + 4, y, w - 8, 2);
  zeichneDach(x0, w, 44, '#a8432f', '#7e2f20');
  zeichneFenster(x0 + 16, -70, '#ffe9a8');
  zeichneFenster(x0 + w - 42, -70, '#ffe9a8');
  zeichneTuer(cx);
  // Markise über der Tür
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? '#f6ecd9' : '#c0392b';
    ctx.fillRect(cx - 30 + i * 10, -56, 10, 8);
    ctx.beginPath(); ctx.arc(cx - 25 + i * 10, -48, 5, 0, Math.PI); ctx.fill();
  }
  zeichneSchild(cx, -110, 'Händler');
  // Zwei Kisten neben dem Haus
  zeichneKiste(x0 - 18, -18, 18); zeichneKiste(x0 - 12, -32, 14);
}

// Die Schmiede: Steinhaus mit Schornstein, Rauch, glühender Esse im Fenster und Amboss
function zeichneSchmiede(x0, w, zeit) {
  const cx = x0 + w / 2;
  // Schornstein mit Rauch (hinter dem Dach)
  const sx = x0 + w - 44;
  zeichneRauch(sx + 9, -146, zeit);
  ctx.fillStyle = '#7a4a3a'; ctx.fillRect(sx, -146, 18, 60);
  ctx.fillStyle = '#5b3427'; ctx.fillRect(sx - 2, -150, 22, 6);
  // Steinwand mit Fugen
  ctx.fillStyle = '#8c857c'; ctx.fillRect(x0 + 4, -84, w - 8, 84);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let r = 0; r < 7; r++) {
    const y = -84 + r * 12;
    ctx.fillRect(x0 + 4, y, w - 8, 2);
    for (let x = x0 + 4 + (r % 2 ? 10 : 22); x < x0 + w - 4; x += 24) ctx.fillRect(x, y, 2, 12);
  }
  zeichneDach(x0, w, 40, '#4a4f57', '#33373d');
  // Fenster mit flackernder Glut der Esse
  const glut = 0.75 + 0.25 * Math.sin(zeit * 9) * Math.sin(zeit * 3.7);
  zeichneFenster(x0 + w - 42, -70, `rgb(255,${Math.round(110 + 60 * glut)},40)`);
  ctx.fillStyle = `rgba(255,150,50,${0.18 * glut})`;
  ctx.beginPath(); ctx.arc(x0 + w - 29, -59, 26, 0, Math.PI * 2); ctx.fill();
  zeichneTuer(cx);
  zeichneSchild(cx, -110, 'Schmied');
  // Amboss vor der Schmiede
  const ax = ambossX();
  ctx.fillStyle = '#3b3f45';
  ctx.fillRect(ax - 6, -10, 12, 10);                     // Fuß
  ctx.fillRect(ax - 12, -18, 24, 8);                     // Oberteil
  ctx.beginPath(); ctx.moveTo(ax + 12, -18); ctx.lineTo(ax + 20, -16); ctx.lineTo(ax + 12, -12); ctx.fill();   // Horn
  ctx.fillStyle = '#6b7178'; ctx.fillRect(ax - 12, -18, 24, 2);
}

// Das Lagerhaus: eine breite Scheune mit großem Tor, Balkenkreuzen und Kisten davor
function zeichneLagerhaus(x0, w) {
  const cx = x0 + w / 2;
  ctx.fillStyle = '#8e3b2c'; ctx.fillRect(x0 + 2, -84, w - 4, 84);          // rote Bretterwand
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  for (let x = x0 + 10; x < x0 + w - 2; x += 12) ctx.fillRect(x, -84, 2, 84);
  zeichneDach(x0, w, 48, '#5b4636', '#3f3025');
  // Großes Tor mit Kreuzbalken
  ctx.fillStyle = '#3a2516'; ctx.fillRect(cx - 26, -56, 52, 56);
  ctx.fillStyle = '#c28a4e'; ctx.fillRect(cx - 23, -53, 22, 53); ctx.fillRect(cx + 1, -53, 22, 53);
  ctx.strokeStyle = '#7a5130'; ctx.lineWidth = 3;
  for (const s of [-1, 1]) {
    const l = cx + (s < 0 ? -23 : 1);
    ctx.strokeRect(l + 1.5, -51.5, 19, 50);
    ctx.beginPath(); ctx.moveTo(l + 2, -51); ctx.lineTo(l + 20, -2); ctx.moveTo(l + 20, -51); ctx.lineTo(l + 2, -2); ctx.stroke();
  }
  zeichneSchild(cx, -110, 'Lagerhaus');
  // Kistenstapel und ein Fass neben dem Tor
  zeichneKiste(x0 + w + 2, -20, 20); zeichneKiste(x0 + w + 24, -16, 16); zeichneKiste(x0 + w + 6, -38, 16);
  ctx.fillStyle = '#7a5130'; ctx.fillRect(x0 - 16, -24, 16, 24);
  ctx.fillStyle = '#3b3f45'; ctx.fillRect(x0 - 16, -20, 16, 2); ctx.fillRect(x0 - 16, -6, 16, 2);
}

// Das Haus des Schneiders: Fachwerk mit grünem Dach, Schaufenster und einer Wäscheleine mit Rucksack
function zeichneSchneider(x0, w, zeit) {
  const cx = x0 + w / 2;
  ctx.fillStyle = '#efe4cf'; ctx.fillRect(x0 + 4, -84, w - 8, 84);          // weißer Putz
  ctx.fillStyle = '#5a3a22';                                                 // dunkle Balken
  ctx.fillRect(x0 + 4, -84, w - 8, 5); ctx.fillRect(x0 + 4, -44, w - 8, 5);
  for (const x of [x0 + 4, x0 + 50, x0 + w - 52, x0 + w - 10]) ctx.fillRect(x, -84, 6, 84);
  ctx.strokeStyle = '#5a3a22'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x0 + 10, -79); ctx.lineTo(x0 + 50, -44); ctx.moveTo(x0 + w - 10, -79); ctx.lineTo(x0 + w - 46, -44); ctx.stroke();
  zeichneDach(x0, w, 42, '#3f7a4a', '#2c5a35');
  zeichneFenster(x0 + 16, -36, '#ffe9a8');
  zeichneFenster(x0 + w - 42, -36, '#ffe9a8');
  zeichneTuer(cx);
  zeichneSchild(cx, -110, 'Schneider');
  // Wäscheleine rechts neben dem Haus, ein Rucksack schaukelt im Wind
  const lx = x0 + w + 4, rx = x0 + w + 44, wind = Math.sin(zeit * 1.6) * 0.12;
  ctx.fillStyle = '#6b4325'; ctx.fillRect(lx, -64, 4, 64); ctx.fillRect(rx, -64, 4, 64);
  ctx.strokeStyle = '#d9cfbf'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(lx + 2, -62); ctx.quadraticCurveTo((lx + rx) / 2, -54, rx + 2, -62); ctx.stroke();
  ctx.save(); ctx.translate((lx + rx) / 2 + 2, -57); ctx.rotate(wind);
  ctx.fillStyle = '#8a5a32'; ctx.fillRect(-9, 2, 18, 20);                  // Beutel
  ctx.fillStyle = '#6b4325'; ctx.fillRect(-9, 2, 18, 7);                   // Klappe
  ctx.fillStyle = '#f2c230'; ctx.fillRect(-2, 7, 4, 4);                    // Schnalle
  ctx.strokeStyle = '#4a2e18'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-5, 2); ctx.lineTo(0, -3); ctx.lineTo(5, 2); ctx.stroke();   // Schlaufe an der Leine
  ctx.restore();
}

// Die Schmelze: Ziegelhaus mit hohem Schornstein und einem Ofenloch, das glüht, solange der Ofen arbeitet.
// Darüber ein Fortschrittsbalken für den Barren, der gerade schmilzt.
const ofenLochX = () => SCHMELZE_SPALTE * BLOCK + 32;
function zeichneSchmelze(x0, w, zeit) {
  const cx = x0 + w / 2, an = ofen.auftraege.length > 0;
  // Schornstein mit Rauch (dicker Rauch nur, wenn der Ofen brennt)
  const sx = x0 + w - 46;
  zeichneRauch(sx + 11, -172, zeit, an ? 1 : 0.2);
  ctx.fillStyle = '#8a3f2c'; ctx.fillRect(sx, -172, 22, 92);
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  for (let y = -166; y < -84; y += 10) ctx.fillRect(sx, y, 22, 2);
  ctx.fillStyle = '#5b2a1e'; ctx.fillRect(sx - 3, -176, 28, 7);
  // Ziegelwand
  ctx.fillStyle = '#a3523a'; ctx.fillRect(x0 + 4, -84, w - 8, 84);
  ctx.fillStyle = 'rgba(255,220,190,0.25)';
  for (let r = 0; r < 9; r++) {
    const y = -84 + r * 10;
    ctx.fillRect(x0 + 4, y, w - 8, 2);
    for (let x = x0 + 4 + (r % 2 ? 8 : 18); x < x0 + w - 4; x += 20) ctx.fillRect(x, y, 2, 10);
  }
  zeichneDach(x0, w, 36, '#4a4f57', '#33373d');
  // Ofenloch mit flackerndem Feuer
  const glut = an ? 0.75 + 0.25 * Math.sin(zeit * 11) * Math.sin(zeit * 4.3) : 0.18;
  const lx = ofenLochX();
  if (an) {
    const schein = ctx.createRadialGradient(lx, -24, 4, lx, -24, 46);
    schein.addColorStop(0, `rgba(255,150,50,${0.45 * glut})`); schein.addColorStop(1, 'rgba(255,150,50,0)');
    ctx.fillStyle = schein; ctx.fillRect(lx - 46, -70, 92, 70);
  }
  ctx.fillStyle = '#3b2318'; ctx.beginPath(); ctx.arc(lx, -26, 20, Math.PI, 0); ctx.lineTo(lx + 20, -6); ctx.lineTo(lx - 20, -6); ctx.fill();
  ctx.fillStyle = '#1c120d'; ctx.beginPath(); ctx.arc(lx, -26, 15, Math.PI, 0); ctx.lineTo(lx + 15, -9); ctx.lineTo(lx - 15, -9); ctx.fill();
  ctx.fillStyle = `rgba(255,${Math.round(90 + 80 * glut)},30,${glut})`;
  for (let i = 0; i < 3; i++) {
    const fx = lx - 9 + i * 9, fh = 8 + 6 * Math.abs(Math.sin(zeit * (7 + i * 2) + i));
    ctx.beginPath(); ctx.moveTo(fx - 5, -9); ctx.lineTo(fx, -9 - (an ? fh : 3)); ctx.lineTo(fx + 5, -9); ctx.fill();
  }
  ctx.fillStyle = '#5b5f66'; ctx.fillRect(lx - 22, -8, 44, 8);              // Steinsockel
  zeichneTuer(cx);
  zeichneFenster(x0 + w - 40, -70, an ? `rgb(255,${Math.round(120 + 60 * glut)},50)` : '#ffe9a8');
  zeichneSchild(cx, -110, 'Schmelze');
  // Fortschrittsbalken über dem Dach
  if (an) {
    const r = REZEPTE[ofen.auftraege[0]], anteil = Math.min(1, ofen.uhr / r.dauer);
    ctx.fillStyle = '#1a120c'; ctx.fillRect(cx - 40, -150, 80, 12);
    ctx.fillStyle = '#f2b63d'; ctx.fillRect(cx - 38, -148, 76 * anteil, 8);
    zeichneBarren(cx + 52, -138, BLOECKE[r.wird].farbe, 0.9);
  }
}
// Fertige Barren fliegen in einem Bogen vom Ofen zum Lagerhaus
function zeichneHuepfendeBarren() {
  const x0 = ofenLochX(), x1 = tuerX(HAEUSER.lager);
  for (const h of huepfendeBarren) {
    const p = Math.min(1, h.zeit);
    zeichneBarren(x0 + (x1 - x0) * p, -10 - Math.sin(p * Math.PI) * 90, BLOECKE[h.art].farbe, 1.2);
  }
}
