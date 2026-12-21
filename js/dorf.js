// Grubenwerk – dorf.js
// Das Dorf an der Oberfläche: das Haus des Händlers, die Schmiede, Münzen und die Ladenfenster.
// Lagerhaus und Schneider stehen in lager.js.

let muenzen = 0;                // so viele Münzen hat der Bergmann
let naheTuer = null;            // vor welcher Tür steht er gerade? 'haendler', 'schmied', 'lager', 'schneider' oder null
let offenerLaden = null;        // welches Ladenfenster ist offen?

const HAEUSER = {
  lager:     { spalte: LAGER_SPALTE,     name: 'Lagerhaus' },
  haendler:  { spalte: HAENDLER_SPALTE,  name: 'Händler' },
  schmied:   { spalte: SCHMIED_SPALTE,   name: 'Schmied' },
  schneider: { spalte: SCHNEIDER_SPALTE, name: 'Schneider' }
};
const tuerX = haus => (haus.spalte + HAUS_BREITE / 2) * BLOCK;   // Mitte der Tür in Pixeln

const muenzenEl = document.getElementById('muenzen');
const handelnEl = document.getElementById('handeln');
const ladenEl = document.getElementById('laden');

// ---------- Jede Runde: Steht der Bergmann vor einer Tür? ----------
function aktualisiereDorf() {
  const b = bergmann, mitte = b.x + BERGMANN_BREITE / 2;
  let tuer = null;
  if (b.y < 0 && b.y > -BERGMANN_HOEHE - 24) {
    for (const [art, haus] of Object.entries(HAEUSER)) if (Math.abs(mitte - tuerX(haus)) < 24) tuer = art;
  }
  if (tuer === naheTuer) return;
  naheTuer = tuer;
  if (tuer) speichere(true);                           // an einer Tür im Dorf: Spielstand merken
  if (offenerLaden && offenerLaden !== tuer) schliesseLaden();   // weggelaufen: Laden zu
  zeigeHandelnKnopf();
}

function zeigeHandelnKnopf() {
  const zeigen = naheTuer && !offenerLaden;
  handelnEl.hidden = !zeigen;
  document.body.classList.toggle('anTuer', !!naheTuer);
  if (zeigen) handelnEl.innerHTML = `Zum ${HAEUSER[naheTuer].name} <small>Taste E</small>`;
}
handelnEl.onclick = () => { if (naheTuer) oeffneLaden(naheTuer); };

// ---------- Ladenfenster ----------
function oeffneLaden(art) {
  offenerLaden = art;
  ladenEl.hidden = false;
  zeigeLaden();
  zeigeHandelnKnopf();
}
function schliesseLaden() {
  offenerLaden = null;
  ladenEl.hidden = true;
  speichere(false);                                    // nach dem Einkaufen merken
  zeigeHandelnKnopf();
}
function zeigeLaden() {
  if (offenerLaden === 'haendler') ladenEl.innerHTML = haendlerFenster();
  else if (offenerLaden === 'schmied') ladenEl.innerHTML = schmiedFenster();
  else if (offenerLaden === 'lager') ladenEl.innerHTML = lagerFenster();
  else if (offenerLaden === 'schneider') ladenEl.innerHTML = schneiderFenster();
}
// Ein kleines Bildchen eines Blocks (wie im Rucksack)
const blockBild = art => {
  const b = BLOECKE[art];
  return `<i class="bild" style="background:${b.farbe}">${b.sprenkel ? `<em style="background:${b.sprenkel}"></em>` : ''}</i>`;
};
const leiterBild = '<svg class="leiterbild" viewBox="0 0 20 24" aria-hidden="true"><path d="M4 0h3v24H4zM13 0h3v24h-3zM7 3h6v2H7zM7 9h6v2H7zM7 15h6v2H7zM7 21h6v2H7z"/></svg>';
const fackelBild = '<svg class="leiterbild" viewBox="0 0 20 24" aria-hidden="true"><path d="M8 11h4v13H8z" fill="#6b4325"/><path d="M10 0C6 5 6 9 10 11c4-2 4-6 0-11z" fill="#ff8a1f"/><path d="M10 5c-2 2-2 4 0 5 2-1 2-3 0-5z" fill="#ffe27a"/></svg>';
const kopf = titel => `<header><h2 id="ladenTitel">${titel}</h2>
  <button type="button" class="zu" data-aktion="zu" aria-label="Schließen">✕</button></header>`;

// Was liegt im Rucksack? Gleiche Arten zusammengezählt: [{ art, anzahl }]
function waren() {
  const zaehler = new Map();
  for (const p of rucksack) if (p) zaehler.set(p.art, (zaehler.get(p.art) || 0) + p.anzahl);
  return [...zaehler].map(([art, anzahl]) => ({ art, anzahl })).filter(w => BLOECKE[w.art].wert > 0);
}

function haendlerFenster() {
  const liste = waren();
  const summe = liste.reduce((s, w) => s + w.anzahl * BLOECKE[w.art].wert, 0);
  const preise = LEGENDE.filter(a => entdeckt.has(a) && BLOECKE[a].wert > 0)
    .map(a => `<span>${blockBild(a)}${BLOECKE[a].wert}</span>`).join('');
  return kopf('Händler') + (liste.length
    ? `<p class="sagt">„Glück auf! Zeig mal, was du gefunden hast.“</p>
       <ul class="waren">${liste.map(w => {
         const b = BLOECKE[w.art];
         return `<li>${blockBild(w.art)}<span class="name">${w.anzahl} × ${b.name}</span>
           <button type="button" data-aktion="verkaufen" data-art="${w.art}">${w.anzahl * b.wert} <i class="muenze"></i></button></li>`;
       }).join('')}</ul>
       <button type="button" class="gross" data-aktion="alles">Alles verkaufen: ${summe} <i class="muenze"></i></button>`
    : `<p class="sagt">„Dein Rucksack ist leer. Bring mir Kohle, Kupfer und Zinn aus der Grube!“</p>`) +
    `<p class="preise"><b>Ich zahle pro Stück:</b> ${preise}</p>`;
}

// Eine Zeile zum Kaufen von Leitern oder Fackeln: 1 Stück oder 10 Stück
function vorratReihe(bild, name, preis, aktion) {
  return `<li>${bild}<span class="name">${name}<small>${preis} Münzen das Stück</small></span>
    ${[1, 10].map(n => `<button type="button" data-aktion="${aktion}" data-anzahl="${n}" ${muenzen < n * preis ? 'disabled' : ''}>
      ${n} Stück: ${n * preis} <i class="muenze"></i></button>`).join('')}</li>`;
}
// Die Lampen: wie die Hacken – was man hat, was man kaufen kann
function lampenReihen() {
  return LAMPEN.map((l, i) => {
    let rechts;
    if (i === lampeNr) rechts = '<span class="hast">Hast du</span>';
    else if (i < lampeNr) rechts = '<span class="alt">✓</span>';
    else if (muenzen >= l.preis) rechts = `<button type="button" data-aktion="lampe" data-nr="${i}">${l.preis} <i class="muenze"></i></button>`;
    else rechts = `<span class="fehlt"><span>${l.preis} <i class="muenze"></i></span><small>noch ${l.preis - muenzen}</small></span>`;
    const klasse = i === lampeNr ? 'jetzt' : i > lampeNr && muenzen < l.preis ? 'zuteuer' : '';
    return `<li class="${klasse}"><i class="lampenbild" style="--weite:${l.radius / 9}"></i>
      <span class="name">${l.name}<small>leuchtet ${String(l.radius).replace('.', ',')} Blöcke weit</small></span>${rechts}</li>`;
  }).join('');
}
function kaufeLampe(nr) {
  const l = LAMPEN[nr];
  if (!l || nr <= lampeNr || muenzen < l.preis) return;
  muenzen -= l.preis;
  lampeNr = nr;
  zeigeMuenzen();
  meldung(`Deine neue ${l.name}! Jetzt siehst du weiter.`, true);
}

// Bis wohin kommt man mit einer Hacke dieser Stufe? Bis zur ersten Schicht, deren Gestein zu hart ist.
function reichtBis(stufe) {
  const n = SCHICHTEN.findIndex(sch => BLOECKE[sch.gestein].haerte > stufe);
  if (n < 0) return 'schafft alle Schichten';
  return `reicht bis ${n * SCHICHT_DICKE} m · ${SCHICHTEN[n - 1].name}`;
}
function schmiedFenster() {
  const scharf = hacke.haltbarkeit >= hacke.maxHaltbarkeit;
  const reihen = HACKEN.map((h, i) => {
    let rechts;
    if (i === hacke.nr) rechts = '<span class="hast">Hast du</span>';
    else if (i < hacke.nr) rechts = '<span class="alt">✓</span>';
    else if (muenzen >= h.preis) rechts = `<button type="button" data-aktion="kaufen" data-nr="${i}">${h.preis} <i class="muenze"></i></button>`;
    else rechts = `<span class="fehlt"><span>${h.preis} <i class="muenze"></i></span><small>noch ${h.preis - muenzen}</small></span>`;
    const klasse = i === hacke.nr ? 'jetzt' : i > hacke.nr && muenzen < h.preis ? 'zuteuer' : '';
    return `<li class="${klasse}"><i class="hackenkopf" style="background:${h.kopf}"></i>
      <span class="name">${h.name}<small>Stufe ${h.stufe} · Stärke ${h.staerke} · hält ${h.haltbarkeit} Blöcke</small>
      <small class="reicht">${reichtBis(h.stufe)}</small></span>${rechts}</li>`;
  }).join('');
  return kopf('Schmied') +
    `<p class="sagt">„Glück auf! Gib mal deine Hacke her.“</p>
     <button type="button" class="gross" data-aktion="schaerfen" ${scharf ? 'disabled' : ''}>
       ${scharf ? 'Deine Hacke ist scharf' : `Hacke schärfen (${hacke.haltbarkeit} von ${hacke.maxHaltbarkeit}) – kostenlos`}</button>
     <ul class="waren hacken">${reihen}</ul>
     <h3>Lampen <small>so weit leuchtet sie</small></h3>
     <ul class="waren">${lampenReihen()}</ul>
     <h3>Leitern und Fackeln <small>du hast ${leitern} Leitern und ${fackeln} Fackeln</small></h3>
     <ul class="waren">
       ${vorratReihe(leiterBild, 'Leiter', LEITER_PREIS, 'leitern')}
       ${vorratReihe(fackelBild, 'Fackel', FACKEL_PREIS, 'fackeln')}</ul>`;
}

// Klicks im Ladenfenster
ladenEl.addEventListener('click', e => {
  const knopf = e.target.closest('button');
  if (!knopf) return;
  knopf.blur();                                    // sonst drückt die Leertaste den Knopf noch einmal
  const aktion = knopf.dataset.aktion;
  if (aktion === 'zu') return schliesseLaden();
  if (aktion === 'verkaufen') verkaufe([Number(knopf.dataset.art)]);
  if (aktion === 'alles') verkaufe(waren().map(w => w.art));
  if (aktion === 'schaerfen') schaerfe();
  if (aktion === 'kaufen') kaufeHacke(Number(knopf.dataset.nr));
  if (aktion === 'leitern') kaufeLeitern(Number(knopf.dataset.anzahl));
  if (aktion === 'fackeln') kaufeFackeln(Number(knopf.dataset.anzahl));
  if (aktion === 'lampe') kaufeLampe(Number(knopf.dataset.nr));
  if (aktion === 'einlagern') einlagern([Number(knopf.dataset.art)]);
  if (aktion === 'allesEinlagern') einlagern(rucksackInhalt().map(w => w.art));
  if (aktion === 'mitnehmen') mitnehmen(Number(knopf.dataset.art));
  if (aktion === 'rucksack') kaufeRucksack(Number(knopf.dataset.nr));
  zeigeLaden();
});

// ---------- Handeln ----------
function verkaufe(arten) {
  let summe = 0, stueck = 0;
  rucksack.forEach((p, i) => {
    if (p && arten.includes(p.art)) { summe += p.anzahl * BLOECKE[p.art].wert; stueck += p.anzahl; rucksack[i] = null; }
  });
  if (!summe) return;
  muenzen += summe;
  zeigeRucksack();
  zeigeMuenzen(true);
  schwebeText(tuerX(HAEUSER.haendler), -60, `+${summe}`, '#ffd34d');
  meldung(`${stueck} Brocken verkauft: +${summe} Münzen!`, true);
}
function schaerfe() {
  hacke.haltbarkeit = hacke.maxHaltbarkeit;
  funken(ambossX(), -16, 14);
  zeigeHacke();
  meldung('Hacke geschärft! Glück auf!', true);
}
function kaufeHacke(nr) {
  const h = HACKEN[nr];
  if (!h || nr <= hacke.nr || muenzen < h.preis) return;
  muenzen -= h.preis;
  nimmHacke(nr);
  funken(ambossX(), -16, 24);
  zeigeHacke();
  zeigeMuenzen();
  meldung(`Deine neue ${h.name}! Glück auf!`, true);
}

function zeigeMuenzen(klimpern) {
  muenzenEl.innerHTML = `<i class="muenze"></i><b>${muenzen}</b><small>Münzen</small>`;
  if (klimpern) { muenzenEl.classList.remove('neu'); void muenzenEl.offsetWidth; muenzenEl.classList.add('neu'); }
}

// ---------- Zeichnen ----------
const ambossX = () => SCHMIED_SPALTE * BLOCK + 20;

function zeichneDorf(zeit) {
  zeichneLagerhaus(LAGER_SPALTE * BLOCK, HAUS_BREITE * BLOCK);
  zeichneHaendler(HAENDLER_SPALTE * BLOCK, HAUS_BREITE * BLOCK);
  zeichneSchneider(SCHNEIDER_SPALTE * BLOCK, HAUS_BREITE * BLOCK, zeit);
  zeichneSchmiede(SCHMIED_SPALTE * BLOCK, HAUS_BREITE * BLOCK, zeit);
  // Hüpfender Pfeil über der Tür, vor der der Bergmann steht
  if (naheTuer && !offenerLaden) {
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
  for (const [kx, ky, g] of [[x0 - 18, -18, 18], [x0 - 12, -32, 14]]) {
    ctx.fillStyle = '#b98a55'; ctx.fillRect(kx, ky, g, g);
    ctx.strokeStyle = '#6b4325'; ctx.lineWidth = 2; ctx.strokeRect(kx + 1, ky + 1, g - 2, g - 2);
    ctx.beginPath(); ctx.moveTo(kx + 1, ky + 1); ctx.lineTo(kx + g - 1, ky + g - 1); ctx.stroke();
  }
}

// Die Schmiede: Steinhaus mit Schornstein, Rauch, glühender Esse im Fenster und Amboss
function zeichneSchmiede(x0, w, zeit) {
  const cx = x0 + w / 2;
  // Schornstein mit Rauch (hinter dem Dach)
  const sx = x0 + w - 44;
  for (let i = 0; i < 4; i++) {
    const t = (zeit * 0.35 + i / 4) % 1;
    ctx.fillStyle = `rgba(200,200,200,${0.55 * (1 - t)})`;
    ctx.beginPath(); ctx.arc(sx + 9 + Math.sin(t * 6 + i) * 5 + t * 18, -146 - t * 70, 6 + t * 12, 0, Math.PI * 2); ctx.fill();
  }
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
