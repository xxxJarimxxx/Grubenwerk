// Grubenwerk – lager.js
// Das Lagerhaus (hebt Funde auf, so viele man will) und der Schneider (verkauft größere Rucksäcke).

const lager = new Map();          // was im Lagerhaus liegt: Blockart -> Anzahl

// Was liegt im Rucksack? Alle Arten zusammengezählt, auch Stein und Erde: [{ art, anzahl }]
function rucksackInhalt() {
  const zaehler = new Map();
  for (const p of rucksack) if (p) zaehler.set(p.art, (zaehler.get(p.art) || 0) + p.anzahl);
  return [...zaehler].map(([art, anzahl]) => ({ art, anzahl }));
}

// ---------- Lagerhaus ----------
function einlagern(arten) {
  let stueck = 0;
  rucksack.forEach((p, i) => {
    if (p && arten.includes(p.art)) { lager.set(p.art, (lager.get(p.art) || 0) + p.anzahl); stueck += p.anzahl; rucksack[i] = null; }
  });
  if (!stueck) return;
  zeigeRucksack();
  meldung(`${stueck} Brocken eingelagert.`, true);
}
// So viele mitnehmen, wie in den Rucksack passen
function mitnehmen(art) {
  let stueck = 0;
  while ((lager.get(art) || 0) > 0 && hatPlatzFuer(art)) {
    legeInRucksack(art);
    lager.set(art, lager.get(art) - 1);
    stueck++;
  }
  if (!lager.get(art)) lager.delete(art);
  if (!stueck) return meldung('Im Rucksack ist kein Platz mehr.');
  zeigeRucksack();
  meldung(`${stueck} × ${BLOECKE[art].name} mitgenommen.`, true);
}

function lagerFenster() {
  const drin = rucksackInhalt();
  const imLager = [...lager].filter(([, n]) => n > 0).sort((a, b) => BLOECKE[b[0]].wert - BLOECKE[a[0]].wert);
  const gesamt = imLager.reduce((s, [, n]) => s + n, 0);
  return kopf('Lagerhaus') +
    `<p class="sagt">„Hier ist Platz für alles. Was soll ins Regal?“</p>
     <h3>Im Rucksack</h3>` +
    (drin.length
      ? `<ul class="waren">${drin.map(w => `<li>${blockBild(w.art)}<span class="name">${w.anzahl} × ${BLOECKE[w.art].name}</span>
           <button type="button" data-aktion="einlagern" data-art="${w.art}">Einlagern</button></li>`).join('')}</ul>
         <button type="button" class="gross" data-aktion="allesEinlagern">Alles einlagern</button>`
      : '<p class="leer">Dein Rucksack ist leer.</p>') +
    `<h3>Im Lager <small>${gesamt} Brocken</small></h3>` +
    (imLager.length
      ? `<ul class="waren">${imLager.map(([art, n]) => `<li>${blockBild(art)}<span class="name">${n} × ${BLOECKE[art].name}</span>
           <button type="button" data-aktion="mitnehmen" data-art="${art}" ${hatPlatzFuer(art) ? '' : 'disabled'}>Mitnehmen</button></li>`).join('')}</ul>`
      : '<p class="leer">Das Lager ist noch leer.</p>');
}

// ---------- Schneider ----------
function kaufeRucksack(nr) {
  const r = RUCKSAECKE[nr];
  if (!r || nr <= rucksackNr || muenzen < r.preis) return;
  muenzen -= r.preis;
  nimmRucksack(nr);
  zeigeMuenzen();
  zeigeRucksack();
  meldung(`Dein neuer Rucksack: ${r.name} mit ${r.plaetze} Plätzen!`, true);
}
function schneiderFenster() {
  const reihen = RUCKSAECKE.map((r, i) => {
    let rechts;
    if (i === rucksackNr) rechts = '<span class="hast">Hast du</span>';
    else if (i < rucksackNr) rechts = '<span class="alt">✓</span>';
    else if (muenzen >= r.preis) rechts = `<button type="button" data-aktion="rucksack" data-nr="${i}">${r.preis} <i class="muenze"></i></button>`;
    else rechts = `<span class="fehlt"><span>${r.preis} <i class="muenze"></i></span><small>noch ${r.preis - muenzen}</small></span>`;
    const klasse = i === rucksackNr ? 'jetzt' : i > rucksackNr && muenzen < r.preis ? 'zuteuer' : '';
    return `<li class="${klasse}"><i class="beutelbild" style="--groesse:${0.6 + i * 0.14}"></i>
      <span class="name">${r.name}<small>${r.plaetze} Plätze · ${r.stapel} Brocken pro Platz</small></span>${rechts}</li>`;
  }).join('');
  return kopf('Schneider') +
    `<p class="sagt">„Glück auf! Dein Beutel platzt ja aus allen Nähten. Wie wär's mit etwas Größerem?“</p>
     <ul class="waren">${reihen}</ul>`;
}

// ---------- Zeichnen ----------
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
  for (const [kx, ky, g] of [[x0 + w + 2, -20, 20], [x0 + w + 24, -16, 16], [x0 + w + 6, -38, 16]]) {
    ctx.fillStyle = '#b98a55'; ctx.fillRect(kx, ky, g, g);
    ctx.strokeStyle = '#6b4325'; ctx.lineWidth = 2; ctx.strokeRect(kx + 1, ky + 1, g - 2, g - 2);
    ctx.beginPath(); ctx.moveTo(kx + 1, ky + 1); ctx.lineTo(kx + g - 1, ky + g - 1); ctx.stroke();
  }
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
