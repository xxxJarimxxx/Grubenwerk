// Grubenwerk – dorf.js
// Das Dorf an der Oberfläche: das Haus des Händlers, die Schmiede, Münzen und die Ladenfenster.
// Lagerhaus und Schneider stehen in lager.js, gezeichnet wird in dorf-zeichnen.js.

let muenzen = 0;                // so viele Münzen hat der Bergmann
let naheTuer = null;            // vor welcher Tür steht er gerade? 'schmelze', 'lager', 'haendler', 'schmied', 'schneider' oder null
let offenerLaden = null;        // welches Ladenfenster ist offen?

const HAEUSER = {
  schmelze:  { spalte: SCHMELZE_SPALTE,  name: 'Schmelze', knopf: 'Zur Schmelze' },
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
  if (!tuer && haltestelleAmBergmann()) tuer = 'aufzug';   // am Aufzug (oben oder an einer Haltestelle unten)
  if (tuer === naheTuer) return;
  naheTuer = tuer;
  if (tuer) speichere(true);                           // an einer Tür im Dorf: Spielstand merken
  if (offenerLaden && offenerLaden !== tuer) schliesseLaden();   // weggelaufen: Laden zu
  zeigeHandelnKnopf();
}

function zeigeHandelnKnopf() {
  const zeigen = naheTuer && !offenerLaden && !kabine.mitfahrer;
  handelnEl.hidden = !zeigen;
  document.body.classList.toggle('anTuer', !!naheTuer);
  const ort = HAEUSER[naheTuer] || AUFZUG_ORT;
  if (zeigen) handelnEl.innerHTML = `${ort.knopf || 'Zum ' + ort.name} <small>Taste E</small>`;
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
  else if (offenerLaden === 'schmelze') ladenEl.innerHTML = schmelzeFenster();
  else if (offenerLaden === 'aufzug') ladenEl.innerHTML = aufzugFenster();
}
// Ein kleines Bildchen eines Blocks (wie im Rucksack)
const blockBild = art => {
  const b = BLOECKE[art];
  return `<i class="bild${b.barren ? ' barren' : ''}" style="background:${b.farbe}">${b.sprenkel ? `<em style="background:${b.sprenkel}"></em>` : ''}</i>`;
};
const leiterBild = '<svg class="leiterbild" viewBox="0 0 20 24" aria-hidden="true"><path d="M4 0h3v24H4zM13 0h3v24h-3zM7 3h6v2H7zM7 9h6v2H7zM7 15h6v2H7zM7 21h6v2H7z"/></svg>';
const holzBild = '<svg class="leiterbild" viewBox="0 0 20 24" aria-hidden="true"><path d="M1 8h15v10H1z" fill="#8a5a32"/><ellipse cx="16" cy="13" rx="3.5" ry="5" fill="#d9a265"/><ellipse cx="16" cy="13" rx="1.5" ry="2.5" fill="#a8743f"/><path d="M1 11h13v1H1zM1 15h13v1H1z" fill="#6b4325"/></svg>';
const fackelBild = '<svg class="leiterbild" viewBox="0 0 20 24" aria-hidden="true"><path d="M8 11h4v13H8z" fill="#6b4325"/><path d="M10 0C6 5 6 9 10 11c4-2 4-6 0-11z" fill="#ff8a1f"/><path d="M10 5c-2 2-2 4 0 5 2-1 2-3 0-5z" fill="#ffe27a"/></svg>';
const kopf = titel => `<header><h2 id="ladenTitel">${titel}</h2>
  <button type="button" class="zu" data-aktion="zu" aria-label="Schließen">✕</button></header>`;

// Was kann man dem Händler verkaufen? Gleiche Arten zusammengezählt: [{ art, anzahl }]
// (nur was der Händler kauft: Erde ist nichts wert)
const waren = () => rucksackInhalt().filter(w => BLOECKE[w.art].wert > 0);

function haendlerFenster() {
  const liste = waren();
  const summe = liste.reduce((s, w) => s + w.anzahl * BLOECKE[w.art].wert, 0);
  const barren = REZEPTE.filter(r => entdeckt.has(erzVon(r))).map(r => r.wird);
  const preise = [...LEGENDE.filter(a => entdeckt.has(a) && BLOECKE[a].wert > 0), ...barren]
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
    `<p class="preise"><b>Ich zahle pro Stück:</b> ${preise}</p>
     <h3>Holz für Treppen und Stützbalken <small>du hast ${holz}</small></h3>
     <ul class="waren">${vorratReihe(holzBild, 'Holz', HOLZ_PREIS, 'holz')}</ul>`;
}

// Eine Zeile zum Kaufen von Leitern oder Fackeln: 1 Stück oder 10 Stück
function vorratReihe(bild, name, preis, aktion) {
  return `<li>${bild}<span class="name">${name}<small>${preis} Münzen das Stück</small></span>
    ${[1, 10].map(n => `<button type="button" data-aktion="${aktion}" data-anzahl="${n}" ${muenzen < n * preis ? 'disabled' : ''}>
      ${n} Stück: ${n * preis} <i class="muenze"></i></button>`).join('')}</li>`;
}
// Eine Zeile in einer Liste mit Stufen (Hacken, Lampen, Rucksäcke):
// i = welche Stufe, jetzt = welche man gerade hat. Rechts steht „Hast du“, ✓, ein Kaufknopf oder was noch fehlt.
// barren = { art, anzahl }, wenn es außer Münzen auch Barren kostet
function stufenZeile(i, jetzt, preis, aktion, bild, text, barren) {
  const fehlenBarren = barren ? Math.max(0, barren.anzahl - imBesitz(barren.art)) : 0;
  const kannKaufen = muenzen >= preis && !fehlenBarren;
  const kosten = `${preis} <i class="muenze"></i>${barren ? ` + ${barren.anzahl} ${blockBild(barren.art)}` : ''}`;
  let rechts;
  if (i === jetzt) rechts = '<span class="hast">Hast du</span>';
  else if (i < jetzt) rechts = '<span class="alt">✓</span>';
  else if (kannKaufen) rechts = `<button type="button" data-aktion="${aktion}" data-nr="${i}">${kosten}</button>`;
  else {
    const noch = barren
      ? [muenzen < preis ? `${preis - muenzen} Münzen` : '', fehlenBarren ? `${fehlenBarren} ${BLOECKE[barren.art].name}` : ''].filter(Boolean).join(' + ')
      : preis - muenzen;
    rechts = `<span class="fehlt"><span>${kosten}</span><small>noch ${noch}</small></span>`;
  }
  const klasse = i === jetzt ? 'jetzt' : i > jetzt && !kannKaufen ? 'zuteuer' : '';
  return `<li class="${klasse}">${bild}<span class="name">${text}</span>${rechts}</li>`;
}
// Bezahlen: reicht es, werden Münzen (und Barren) abgezogen und es gibt true
function bezahle(preis, barren) {
  if (muenzen < preis || (barren && imBesitz(barren.art) < barren.anzahl)) return false;
  muenzen -= preis;
  if (barren) nimmAusBesitz(barren.art, barren.anzahl);
  zeigeMuenzen();
  return true;
}

// Die Lampen: wie die Hacken – was man hat, was man kaufen kann
function lampenReihen() {
  return LAMPEN.map((l, i) => stufenZeile(i, lampeNr, l.preis, 'lampe',
    `<i class="lampenbild" style="--weite:${l.radius / 9}"></i>`,
    `${l.name}<small>leuchtet ${String(l.radius).replace('.', ',')} Blöcke weit</small>`)).join('');
}
function kaufeLampe(nr) {
  const l = LAMPEN[nr];
  if (!l || nr <= lampeNr || !bezahle(l.preis)) return;
  lampeNr = nr;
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
  const reihen = HACKEN.map((h, i) => stufenZeile(i, hacke.nr, h.preis, 'kaufen',
    `<i class="hackenkopf" style="background:${h.kopf}"></i>`,
    `${h.name}<small>Stufe ${h.stufe} · Stärke ${h.staerke} · hält ${h.haltbarkeit} Blöcke</small>
      <small class="reicht">${reichtBis(h.stufe)}</small>`, h.barren)).join('');
  return kopf('Schmied') +
    `<p class="sagt">„Glück auf! Gib mal deine Hacke her.“</p>
     <button type="button" class="gross" data-aktion="schaerfen" ${scharf ? 'disabled' : ''}>
       ${scharf ? 'Deine Hacke ist scharf' : `Hacke schärfen (${hacke.haltbarkeit} von ${hacke.maxHaltbarkeit}) – kostenlos`}</button>
     ${HACKEN.some((h, i) => i > hacke.nr && h.barren) ? '<p class="leer">Ab der Eisenhacke brauche ich Barren aus der Schmelze.</p>' : ''}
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
  if (aktion === 'holz') kaufeHolz(Number(knopf.dataset.anzahl));
  if (aktion === 'aufzugRufen') rufeAufzug();
  if (aktion === 'aufzugFahren') fahreZu(HALTESTELLEN[Number(knopf.dataset.nr)]);
  if (aktion === 'aufzugTempo') waehleAufzugTempo(Number(knopf.dataset.nr));
  if (aktion === 'kabinenFarbe') kabinenFarbe = Number(knopf.dataset.nr);
  if (aktion === 'schmelzen') schmelze(Number(knopf.dataset.nr), Number(knopf.dataset.anzahl));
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
  if (!h || nr <= hacke.nr || !bezahle(h.preis, h.barren)) return;
  nimmHacke(nr);
  funken(ambossX(), -16, 24);
  zeigeHacke();
  meldung(`Deine neue ${h.name}! Glück auf!`, true);
}

function zeigeMuenzen(klimpern) {
  muenzenEl.innerHTML = `<i class="muenze"></i><b>${muenzen}</b><small>Münzen</small>`;
  if (klimpern) { muenzenEl.classList.remove('neu'); void muenzenEl.offsetWidth; muenzenEl.classList.add('neu'); }
}

// Wo der Amboss vor der Schmiede steht (für die Funken beim Schärfen)
const ambossX = () => SCHMIED_SPALTE * BLOCK + 20;
