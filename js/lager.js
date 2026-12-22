// Grubenwerk – lager.js
// Das Lagerhaus (hebt Funde auf, so viele man will) und der Schneider (verkauft größere Rucksäcke).
// Gezeichnet werden die Häuser in dorf-zeichnen.js.

const lager = new Map();          // was im Lagerhaus liegt: Blockart -> Anzahl

// Wie viele davon hat der Bergmann insgesamt – im Rucksack und im Lager?
function imBesitz(art) {
  return (lager.get(art) || 0) + rucksack.reduce((s, p) => s + (p && p.art === art ? p.anzahl : 0), 0);
}
// So viele wegnehmen (für die Schmelze oder den Schmied): erst aus dem Rucksack, dann aus dem Lager
function nimmAusBesitz(art, anzahl) {
  for (let i = rucksack.length - 1; i >= 0 && anzahl > 0; i--) {
    const p = rucksack[i];
    if (!p || p.art !== art) continue;
    const k = Math.min(anzahl, p.anzahl);
    p.anzahl -= k; anzahl -= k;
    if (!p.anzahl) rucksack[i] = null;
  }
  if (anzahl > 0) { lager.set(art, (lager.get(art) || 0) - anzahl); if (lager.get(art) <= 0) lager.delete(art); }
  zeigeRucksack();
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
  if (!r || nr <= rucksackNr || !bezahle(r.preis)) return;
  nimmRucksack(nr);
  zeigeRucksack();
  meldung(`Dein neuer Rucksack: ${r.name} mit ${r.plaetze} Plätzen!`, true);
}
function schneiderFenster() {
  const reihen = RUCKSAECKE.map((r, i) => stufenZeile(i, rucksackNr, r.preis, 'rucksack',
    `<i class="beutelbild" style="--groesse:${0.6 + i * 0.14}"></i>`,
    `${r.name}<small>${r.plaetze} Plätze · ${r.stapel} Brocken pro Platz</small>`)).join('');
  return kopf('Schneider') +
    `<p class="sagt">„Glück auf! Dein Beutel platzt ja aus allen Nähten. Wie wär's mit etwas Größerem?“</p>
     <ul class="waren">${reihen}</ul>`;
}
